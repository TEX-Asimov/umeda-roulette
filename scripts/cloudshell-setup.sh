#!/usr/bin/env bash
set -euo pipefail

# One-shot Cloud Shell setup & Cloud Run deploy for Umeda 10s Roulette
# Uses the Google Cloud Mini Hackathon in Osaka promo credit:
#   https://g.dev/credits/promo-a6ddc3cc0627fb58

REGION="asia-northeast2"
SERVICE_NAME="umeda-roulette"
GEMINI_MODEL="gemini-4-hydrogen"
KEY_DISPLAY_NAME="umeda-roulette-maps-key"

echo "============================================================"
echo " Umeda 10s Roulette — Cloud Shell Live GCP Setup & Deploy"
echo "============================================================"
echo "Make sure you have already redeemed the hackathon credit at:"
echo "  https://g.dev/credits/promo-a6ddc3cc0627fb58"
echo ""

# 1. Choose or create project (auto-detects Google Builders Hub active project)
echo "[1/7] Selecting / creating GCP project..."
ACTIVE_PROJECT="${DEVSHELL_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
if [[ "$ACTIVE_PROJECT" == "(unset)" ]]; then
  ACTIVE_PROJECT=""
fi

if [[ -n "$ACTIVE_PROJECT" ]]; then
  DEFAULT_PROJECT_ID="$ACTIVE_PROJECT"
  echo "Detected active project: $DEFAULT_PROJECT_ID"
  read -r -p "Project ID (press Enter to use '${DEFAULT_PROJECT_ID}'): " INPUT_PROJECT_ID
else
  DEFAULT_PROJECT_ID="umeda-roulette-$(date +%m%d%H%M)"
  read -r -p "Project ID (press Enter to create '${DEFAULT_PROJECT_ID}'): " INPUT_PROJECT_ID
fi
PROJECT_ID="${INPUT_PROJECT_ID:-$DEFAULT_PROJECT_ID}"

if gcloud projects describe "$PROJECT_ID" >/dev/null 2>&1; then
  echo "Using existing project: $PROJECT_ID"
else
  echo "Creating project: $PROJECT_ID ..."
  gcloud projects create "$PROJECT_ID" --name="Umeda 10s Roulette"
fi

gcloud config set project "$PROJECT_ID"

# 2. Check billing (skip linking if Google Builders Hub already attached it)
echo ""
echo "[2/7] Checking billing status for $PROJECT_ID ..."
BILLING_ENABLED="$(gcloud billing projects describe "$PROJECT_ID" --format='value(billingEnabled)' 2>/dev/null || true)"
if [[ "$BILLING_ENABLED" == "True" || "$BILLING_ENABLED" == "true" ]]; then
  echo "Billing is already enabled on $PROJECT_ID — skipping billing link."
else
  echo "Billing not yet enabled on $PROJECT_ID. Checking open billing accounts..."
  BILLING_LIST="$(gcloud billing accounts list --filter='open=true' --format='value(ACCOUNT_ID,NAME)' 2>/dev/null || true)"
  if [[ -z "$BILLING_LIST" ]]; then
    echo "ERROR: No open billing account found (and project billing is not enabled)."
    echo "Please finish 'Create Project' on https://g.dev/credits/promo-a6ddc3cc0627fb58 and re-run this script."
    exit 1
  fi

  mapfile -t BILLING_LINES <<< "$BILLING_LIST"
  SELECTED_BILLING=""
  for line in "${BILLING_LINES[@]}"; do
    if echo "$line" | grep -iqE "trial|promo|credit|hackathon|osaka|gdg"; then
      SELECTED_BILLING="$(echo "$line" | awk '{print $1}')"
      echo "Auto-matched credit billing account: $line"
      break
    fi
  done

  if [[ -z "$SELECTED_BILLING" ]]; then
    echo "Open billing accounts:"
    i=1
    for line in "${BILLING_LINES[@]}"; do
      echo "  $i) $line"
      i=$((i + 1))
    done
    if [[ "${#BILLING_LINES[@]}" -eq 1 ]]; then
      SELECTED_BILLING="$(echo "${BILLING_LINES[0]}" | awk '{print $1}')"
      echo "Using the only open billing account: $SELECTED_BILLING"
    else
      read -r -p "Select billing account number [1]: " BILLING_CHOICE
      BILLING_CHOICE="${BILLING_CHOICE:-1}"
      idx=$((BILLING_CHOICE - 1))
      SELECTED_BILLING="$(echo "${BILLING_LINES[$idx]}" | awk '{print $1}')"
    fi
  fi

  echo "Linking billing account $SELECTED_BILLING to $PROJECT_ID ..."
  gcloud billing projects link "$PROJECT_ID" --billing-account="$SELECTED_BILLING"
fi

# 3. Enable required APIs
echo ""
echo "[3/7] Enabling required GCP APIs..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  aiplatform.googleapis.com \
  places.googleapis.com \
  street-view-image-backend.googleapis.com \
  static-maps-backend.googleapis.com \
  routes.googleapis.com \
  apikeys.googleapis.com || echo "Warning: some APIs could not be enabled automatically — continuing..."

# 4. Create or reuse restricted Google Maps API key
echo ""
echo "[4/7] Provisioning restricted Google Maps API key..."
MAPS_API_KEY=""
EXISTING_KEY_NAME="$(gcloud services api-keys list \
  --filter="displayName='${KEY_DISPLAY_NAME}'" \
  --format='value(name)' 2>/dev/null | head -n 1 || true)"

if [[ -n "$EXISTING_KEY_NAME" ]]; then
  echo "Reusing existing key: $KEY_DISPLAY_NAME"
  echo "For aerial walking maps, check that this key allows Maps Static API and Routes API."
  MAPS_API_KEY="$(gcloud services api-keys get-key-string "$EXISTING_KEY_NAME" --format='value(keyString)' 2>/dev/null || true)"
else
  set +e
  KEY_OP_OUT="$(gcloud services api-keys create \
    --display-name="$KEY_DISPLAY_NAME" \
    --api-target=service=places.googleapis.com \
    --api-target=service=street-view-image-backend.googleapis.com \
    --api-target=service=static-maps-backend.googleapis.com \
    --api-target=service=routes.googleapis.com \
    --format='value(response.name)' 2>/dev/null)"
  KEY_RC=$?
  set -e
  if [[ "$KEY_RC" -eq 0 && -n "$KEY_OP_OUT" ]]; then
    MAPS_API_KEY="$(gcloud services api-keys get-key-string "$KEY_OP_OUT" --format='value(keyString)' 2>/dev/null || true)"
  fi
fi

if [[ -z "$MAPS_API_KEY" ]]; then
  echo "Note: could not auto-create Maps API key via CLI (you can create one in Console -> Credentials)."
  echo "Paste an existing Google Maps API key (Places API New + Street View Static API + Maps Static API + Routes API), or press Enter to continue in Demo fallback mode:"
  read -r -p "GOOGLE_MAPS_API_KEY: " MAPS_API_KEY
fi

# 5. Grant Cloud Build + Vertex AI roles to default compute SA (best-effort before first deploy)
echo ""
echo "[5/7] Granting Cloud Build & Vertex AI roles to Cloud Run service account..."
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)' 2>/dev/null || true)"
RUNTIME_SA=""
if [[ -n "$PROJECT_NUMBER" ]]; then
  RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
  for ROLE in \
    roles/cloudbuild.builds.builder \
    roles/storage.objectAdmin \
    roles/artifactregistry.writer \
    roles/logging.logWriter \
    roles/aiplatform.user; do
    gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="serviceAccount:${RUNTIME_SA}" \
      --role="$ROLE" \
      --quiet >/dev/null 2>&1 || echo "Note: could not bind $ROLE yet (will retry if needed)."
  done
else
  echo "Note: could not read project number yet; skipping pre-deploy IAM binding."
fi

# 6. Deploy to Cloud Run (Osaka asia-northeast2) with credit-safety caps
echo ""
echo "[6/7] Deploying ${SERVICE_NAME} to Cloud Run (${REGION})..."
ENV_VARS="GOOGLE_GENAI_USE_ENTERPRISE=true,GOOGLE_CLOUD_PROJECT=${PROJECT_ID},GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=${GEMINI_MODEL},CLOUD_RUN_REGION=${REGION}"
if [[ -n "$MAPS_API_KEY" ]]; then
  ENV_VARS="GOOGLE_MAPS_API_KEY=${MAPS_API_KEY},${ENV_VARS}"
fi

gcloud run deploy "$SERVICE_NAME" \
  --source . \
  --region "$REGION" \
  --allow-unauthenticated \
  --memory 512Mi \
  --max-instances 3 \
  --set-env-vars="$ENV_VARS" \
  --quiet

# Retry IAM binding in case Cloud Run just provisioned the default compute SA
if [[ -n "$RUNTIME_SA" ]]; then
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${RUNTIME_SA}" \
    --role="roles/aiplatform.user" \
    --quiet >/dev/null 2>&1 || true
fi

# 7. Verify live deployment & print QR + local .env snippet
echo ""
echo "[7/7] Verifying live GCP integration..."
SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" --region "$REGION" --format='value(status.url)')"
echo "Live HTTPS URL: $SERVICE_URL"
echo "QR Code (open on smartphone for real compass): https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${SERVICE_URL}"
echo ""
echo "--- /api/gcp-check ---"
curl -s "${SERVICE_URL}/api/gcp-check" || true
echo ""
echo ""
echo "--- Optional local .env snippet ---"
echo "GOOGLE_MAPS_API_KEY=${MAPS_API_KEY}"
echo "GOOGLE_GENAI_USE_ENTERPRISE=true"
echo "GOOGLE_CLOUD_PROJECT=${PROJECT_ID}"
echo "GOOGLE_CLOUD_LOCATION=global"
echo "GEMINI_MODEL=${GEMINI_MODEL}"
echo "CLOUD_RUN_REGION=${REGION}"
echo ""
echo "DONE! Open ${SERVICE_URL} on your phone to test the real compass."
