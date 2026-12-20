# Umeda 10s Roulette — 해커톤 크레딧 기반 GCP 실연동 & 배포 가이드

오늘 제공받은 **Google Cloud Mini Hackathon in Osaka 크레딧**(`https://g.dev/credits/promo-a6ddc3cc0627fb58`) 기준으로 **3분 만에 실연동 + Cloud Run (`asia-northeast2`) HTTPS 배포**까지 끝내는 가장 빠른 방법입니다.

---

## ⚡ 3분 원샷 루트 (추천 — Cloud Shell 자동 세팅)

로컬에 `gcloud` CLI를 설치할 필요 없이, Cloud Shell에서 결제 연결 → API 7개 활성화 → 제한된 Maps API 키 발급 → Vertex AI IAM 권한 → Cloud Run 배포 → `/api/gcp-check` 라이브 검증까지 한 번에 자동 실행됩니다.

### 1단계. 해커톤 크레딧 수령 (1분)
1. 브라우저에서 `https://g.dev/credits/promo-a6ddc3cc0627fb58` 접속 및 구글 계정 로그인
2. 크레딧 수령(Redeem) 완료 → Google Cloud 콘솔(`https://console.cloud.google.com`) 이동

### 2단계. 배포용 ZIP 생성 (로컬 준비 완료!)
이미 `umeda-roulette-deploy.zip`이 생성되어 있습니다. (나중에 코드를 고친 뒤 다시 묶을 때만 아래 실행)
```powershell
npm.cmd run pack:deploy
```

### 3단계. Cloud Shell에 업로드 후 한 줄 실행 (2분)
1. Google Cloud 콘솔 오른쪽 상단 **`>_` (Cloud Shell)** 클릭
2. Cloud Shell 메뉴(`⋮`) → **업로드(Upload)** → 프로젝트 폴더의 `umeda-roulette-deploy.zip` 선택
3. Cloud Shell 터미널에 아래 한 줄 그대로 복사·붙여넣기:
   ```bash
   unzip -o umeda-roulette-deploy.zip -d umeda-roulette && cd umeda-roulette && bash scripts/cloudshell-setup.sh
   ```
4. 프로젝트 ID는 **Enter만 눌러 자동 생성**하면 끝!
5. 완료되면 아래 3가지가 한 번에 출력됩니다:
   - **Live HTTPS URL** (`https://umeda-roulette-xxxx.a.run.app`)
   - **모바일 QR 코드 링크** (스마트폰으로 열어서 실제 나침반 테스트!)
   - **`/api/gcp-check` 라이브 진단 결과** & 로컬 `.env` 복붙 스니펫

> 🛡️ **크레딧 보호 설계 포함**: `server.js`에 `placesCache`(5분 TTL) + `mediaCache`(30분 TTL)가 들어가 있고, Cloud Run 배포 시 `--max-instances 3 --memory 512Mi`가 자동 적용되어 50명이 동시에 돌려도 크레딧이 넉넉합니다.

---

## 🔍 로컬 `.env` 실연동 확인 (선택)

Cloud Shell에서 출력된 `.env` 스니펫을 로컬 `.env` 파일에 붙여넣은 뒤, 서버 재시작 후 아래 명령어로 3개 GCP 서비스 실연동 상태를 바로 점검할 수 있습니다.

```powershell
# PowerShell에서는 npm 대신 npm.cmd 사용
npm.cmd start
npm.cmd run check:gcp
```

배포된 Cloud Run URL을 직접 진단하려면:
```powershell
npm.cmd run check:gcp -- --url=https://umeda-roulette-xxxx.a.run.app
```

> 💡 로컬 Windows에서 `gcloud` ADC 로그인 없이 **Vertex AI**를 쓰고 싶다면 `.env`의 `VERTEX_AI_API_KEY=`(Express Mode 키) 또는 `GEMINI_API_KEY=`(AI Studio 키)를 넣으면 자동으로 인증 체인이 동작합니다.

---

## 수동 설정 참고 (자동 스크립트 없이 할 경우)

1. 해커톤 크레딧 링크 접속: `https://g.dev/credits/promo-a6ddc3cc0627fb58`
2. Google Cloud 콘솔(`https://console.cloud.google.com`) 접속 → 왼쪽 메뉴 `결제(Billing)`에서 크레딧 잔액 확인.
3. 상단 프로젝트 선택기 → `새 프로젝트` 생성 (예: `umeda-roulette`).
4. `결제(Billing)` → **방금 받은 크레딧 결제 계정을 `umeda-roulette` 프로젝트에 연결** (필수!).

---

## 2. 필수 GCP API 5개 한 번에 켜기 (1분)

로컬에 `gcloud`가 없으므로 **GCP 콘솔 오른쪽 상단의 Cloud Shell(`>_`) 아이콘**을 열어서 아래 명령어를 그대로 복사·붙여넣기 하세요.

```bash
export PROJECT_ID="여기에-본인-프로젝트ID"
gcloud config set project $PROJECT_ID

gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  aiplatform.googleapis.com \
  places.googleapis.com \
  street-view-image-backend.googleapis.com
```

---

## 3. Google Maps API 키 발급 (1분)

1. GCP 콘솔 검색창 → `사용자 인증 정보(Credentials)` 이동
2. `+ 사용자 인증 정보 만들기` → `API 키` 클릭
3. 키 이름 수정 (예: `umeda-roulette-server-key`) → **API 제한사항**에서 아래 2개만 체크 후 저장:
   - `Places API (New)`
   - `Street View Static API`
4. 발급된 키를 복사해 둡니다. (절대 GitHub 등 공개 저장소에 올리지 마세요!)

> 💡 `Vertex AI (Gemini)`는 Cloud Run 서비스 계정 인증(ADC)으로 자동 호출되므로 별도 API 키가 필요 없습니다!

---

## 4. 로컬 실행 확인 (선택)

프로젝트 폴더에서 `.env.example`을 `.env`로 복사한 뒤 키를 입력하거나, **키 없이 바로** 실행할 수 있습니다.

> Windows PowerShell에서는 실행 정책 때문에 `npm` 대신 **`npm.cmd`**를 사용하세요.

```powershell
Copy-Item .env.example .env
# 필요 시 .env에 GOOGLE_MAPS_API_KEY / GOOGLE_CLOUD_PROJECT / GEMINI_API_KEY 입력
npm.cmd install
npm.cmd start
```

브라우저에서 `http://localhost:8080` 접속!

---

## 5. Cloud Run (`asia-northeast2`, 오사카 리전) 원스톱 배포 (3분)

나침반 센서(`DeviceOrientation`)와 GPS(`Geolocation`)는 **HTTPS 환경에서만 동작**하므로, Cloud Run 배포가 핵심입니다.

1. 현재 폴더에서 `node_modules`와 `.env`를 제외한 파일들(`package.json`, `package-lock.json`, `server.js`, `Dockerfile`, `.dockerignore`, `data/`, `public/`)을 압축(`.zip`)합니다.
2. **Cloud Shell** 메뉴(`⋮`) → `업로드`로 zip 파일을 올린 뒤, 압축을 풀고 폴더로 이동합니다.
   ```bash
   unzip umeda-roulette.zip -d umeda-roulette
   cd umeda-roulette
   ```
3. **Vertex AI 호출 IAM 권한 부여** (Cloud Run 기본 서비스 계정):
   ```bash
   export PROJECT_ID="여기에-본인-프로젝트ID"
   export PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")

   gcloud projects add-iam-policy-binding $PROJECT_ID \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/aiplatform.user"
   ```
4. **오사카 리전(`asia-northeast2`) Cloud Run 배포**:
   ```bash
   gcloud run deploy umeda-roulette \
     --source . \
     --region asia-northeast2 \
     --allow-unauthenticated \
     --set-env-vars="GOOGLE_MAPS_API_KEY=발급받은_MAPS_API_KEY,GOOGLE_GENAI_USE_ENTERPRISE=true,GOOGLE_CLOUD_PROJECT=${PROJECT_ID},GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-4-hydrogen"
   ```
5. 출력되는 `https://umeda-roulette-xxxx.a.run.app` 주소를 휴대폰으로 열거나 발표 슬라이드에 **QR 코드**로 띄우면 완성!
   - 헤더 우측 상단에 **`🟢 GCP LIVE`** 배지가 뜨면 실연동 성공입니다.

> ⚠️ 만약 현장 와이파이/API 장애가 나더라도 백엔드가 자동으로 `Mock Umeda Places + SVG 입구 미리보기`로 폴백하므로 **발표 중 500 에러가 나지 않습니다.**

---

## 6. 발표용 Archify 아키텍처 다이어그램 구성안

16:00쯤 **Archify**로 아래 노드 연결만 깔끔하게 그려 넣으면 기술 어필 완성!

```text
[User (Mobile Web / QR)]
  ├─ 条件入力・ワンタッププリセット
  └─ DeviceOrientation / GPS (デカ矢印ナビ)
          │  HTTPS
          ▼
[Cloud Run (asia-northeast2 · Osaka)]
  ├─ Frontend: Single HTML + Tailwind (JP/KR)
  └─ Backend: Node.js Express API
          │
          ├──► [Places API (New)]       → 梅田周辺の営業中店舗をリアルタイム取得
          ├──► [Vertex AI (Gemini)]     → 最適店舗選定 + 一言推薦 + 友達スタイル3行ガイド
          └──► [Street View Static API] → 到着時の実際の入口写真プレビュー
          │
   (dotted) ──► [Google Ads (Future O2O)] → PRラッキースポット・クーポン送客モデル
```

### 2분 라이브 데모 추천 흐름
1. **공감 훅 (20초)**: "우메다에서 밥 고르다 20분 날리고, 골라도 우메다 던전에서 길 잃어본 적 있죠?"
2. **데모 #1 — 혼밥 프리셋 (30초)**: `🍜 梅田¥1000・一人・30分` 원탭 클릭 (`🎁 PRクーポン体験` ON) → 룰렛 당첨 → AI 한 줄 추천 + PR 럭키 쿠폰 노출
3. **데모 #2 — 왕 큰 화살표 & 입구 사진 (30초)**: 폰으로 돌리거나 `🔄 360° 自動回転デモ` 실행 → `Street View` 입구 사진 & 친구 스타일 3줄 길안내 소개
4. **데모 #3 — 뒤풀이 & GCP 어필 (20초)**: `🍻 打ち上げ 5人+` 한 번 더 → Archify 아키텍처로 `Cloud Run(오사카) + Places API + Vertex AI + Street View` 강조
5. **비즈니스 확장 & 마무리 (20초)**: Google Ads 지역 광고 결합 O2O 모델 제시 + 종료!
