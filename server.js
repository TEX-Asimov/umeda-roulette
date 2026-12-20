import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import {
  UMEDA_CENTER,
  SPONSORED_COUPONS,
  filterMockPlaces,
} from "./data/mockUmedaPlaces.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = Number(process.env.PORT) || 8080;
const GOOGLE_MAPS_API_KEY = (process.env.GOOGLE_MAPS_API_KEY || "").trim();
const GOOGLE_CLOUD_PROJECT = (process.env.GOOGLE_CLOUD_PROJECT || "").trim();
const GOOGLE_CLOUD_LOCATION = (process.env.GOOGLE_CLOUD_LOCATION || "global").trim();
const USE_ENTERPRISE = process.env.GOOGLE_GENAI_USE_ENTERPRISE !== "false";
const VERTEX_AI_API_KEY = (process.env.VERTEX_AI_API_KEY || "").trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-4-hydrogen").trim();
const GEMINI_FAST_MODEL = (process.env.GEMINI_FAST_MODEL || "gemini-3.5-flash-lite").trim();
const GEMINI_THINKING_LEVEL = (process.env.GEMINI_THINKING_LEVEL || "").trim();
const CLOUD_RUN_REGION = (process.env.CLOUD_RUN_REGION || "asia-northeast2").trim();

function resolveThinkingLevel(model) {
  if (GEMINI_THINKING_LEVEL) return GEMINI_THINKING_LEVEL;
  const m = String(model || "").toLowerCase();
  if (m.startsWith("gemini-4") || m.startsWith("gemini-3.8")) return "low";
  return "minimal";
}

function getGeminiModelOrder() {
  return [...new Set([GEMINI_FAST_MODEL, GEMINI_MODEL].filter(Boolean))];
}

async function withTimeout(promise, ms, label) {
  let timer = null;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// --- Credit-Saving In-Memory TTL Caches ---
const PLACES_CACHE_TTL_MS = 5 * 60 * 1000;
const PLACES_CACHE_MAX = 40;
const MEDIA_CACHE_TTL_MS = 30 * 60 * 1000;
const MEDIA_CACHE_MAX = 60;
const placesCache = new Map();
const mediaCache = new Map();

function getCache(cache, key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCache(cache, key, value, ttlMs, maxSize) {
  if (cache.size >= maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// --- Geo Helpers ---
function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad) {
  return (rad * 180) / Math.PI;
}

function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function calculateBearing(lat1, lng1, lat2, lng2) {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return Math.round(((toDeg(Math.atan2(y, x)) % 360) + 360) % 360);
}

function estimateWalkingMinutes(distanceMeters) {
  return Math.max(1, Math.round(distanceMeters / 80));
}

function formatPriceLabel(priceLevel, lang) {
  const isKo = lang === "ko";
  switch (priceLevel) {
    case "PRICE_LEVEL_FREE":
      return isKo ? "무료" : "無料";
    case "PRICE_LEVEL_INEXPENSIVE":
      return "~¥1,000";
    case "PRICE_LEVEL_MODERATE":
      return "¥1,000~2,500";
    case "PRICE_LEVEL_EXPENSIVE":
      return "¥2,500~5,000";
    case "PRICE_LEVEL_VERY_EXPENSIVE":
      return "¥5,000+";
    default:
      return isKo ? "가격 미정" : "価格帯不明";
  }
}

function parseValidOrigin(lat, lng) {
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180 &&
    !(parsedLat === 0 && parsedLng === 0)
  ) {
    return { lat: parsedLat, lng: parsedLng, isGps: true };
  }
  return { ...UMEDA_CENTER, isGps: false };
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// --- GenAI Client Factory (Ordered Auth Chain) ---
function createGenAIClientCandidates() {
  const list = [];
  if (GOOGLE_CLOUD_PROJECT && USE_ENTERPRISE) {
    list.push({
      client: new GoogleGenAI({
        enterprise: true,
        project: GOOGLE_CLOUD_PROJECT,
        location: GOOGLE_CLOUD_LOCATION,
      }),
      mode: "vertex-ai",
    });
  }
  if (VERTEX_AI_API_KEY) {
    list.push({
      client: new GoogleGenAI({
        vertexai: true,
        apiKey: VERTEX_AI_API_KEY,
      }),
      mode: "vertex-express",
    });
  }
  if (GEMINI_API_KEY) {
    list.push({
      client: new GoogleGenAI({ apiKey: GEMINI_API_KEY }),
      mode: "gemini-api",
    });
  }
  return list;
}

function detectAiMode() {
  if (GOOGLE_CLOUD_PROJECT && USE_ENTERPRISE) return "vertex-ai";
  if (VERTEX_AI_API_KEY) return "vertex-express";
  if (GEMINI_API_KEY) return "gemini-api";
  return "demo";
}

// --- SVG Fallback Artwork (Editorial Listening-Room Aesthetic, Zero Broken Images) ---
function renderStreetViewFallbackSvg({ name, lat, lng, reason = "preview" }) {
  const safeName = escapeXml((name || "Umeda Spot").slice(0, 26));
  const coordText =
    Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
      ? `${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`
      : "34.7025, 135.4960";
  const badge = reason === "error" ? "ENTRANCE PREVIEW" : "STREET VIEW DEMO";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <radialGradient id="svAuraA" cx="22%" cy="18%" r="58%">
      <stop offset="0%" stop-color="#e66121" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#101012" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="svAuraB" cx="80%" cy="22%" r="52%">
      <stop offset="0%" stop-color="#e64468" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#101012" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="doorGlow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f7f4ef" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#e66121" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="fadeBottom" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#101012" stop-opacity="0"/>
      <stop offset="100%" stop-color="#101012" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="#101012"/>
  <rect width="640" height="360" fill="url(#svAuraA)"/>
  <rect width="640" height="360" fill="url(#svAuraB)"/>
  <!-- Architectural perspective lines -->
  <line x1="0" y1="358" x2="225" y2="208" stroke="#303032" stroke-width="1"/>
  <line x1="640" y1="358" x2="415" y2="208" stroke="#303032" stroke-width="1"/>
  <line x1="320" y1="208" x2="320" y2="358" stroke="#303032" stroke-width="1" stroke-dasharray="8,10"/>
  <!-- Minimalist flanking elevations -->
  <rect x="28" y="88" width="96" height="162" fill="#151518" stroke="#28282a" stroke-width="1"/>
  <rect x="136" y="128" width="68" height="106" fill="#17171a" stroke="#28282a" stroke-width="1"/>
  <rect x="516" y="76" width="96" height="174" fill="#151518" stroke="#28282a" stroke-width="1"/>
  <rect x="436" y="120" width="68" height="114" fill="#17171a" stroke="#28282a" stroke-width="1"/>
  <!-- Subtle window grid -->
  <rect x="48" y="112" width="16" height="24" fill="#252529" opacity="0.55"/>
  <rect x="78" y="112" width="16" height="24" fill="#252529" opacity="0.35"/>
  <rect x="48" y="152" width="16" height="24" fill="#252529" opacity="0.3"/>
  <rect x="536" y="102" width="16" height="24" fill="#252529" opacity="0.45"/>
  <rect x="566" y="102" width="16" height="24" fill="#252529" opacity="0.3"/>
  <!-- Central Storefront Elevation -->
  <rect x="228" y="118" width="184" height="132" rx="10" fill="#19191b" stroke="#333335" stroke-width="1.2"/>
  <rect x="248" y="148" width="144" height="102" rx="4" fill="url(#doorGlow)" stroke="#303032" stroke-width="1"/>
  <line x1="320" y1="148" x2="320" y2="250" stroke="#303032" stroke-width="1"/>
  <!-- Minimalist awning rule -->
  <rect x="240" y="130" width="160" height="4" rx="2" fill="#f7f4ef" opacity="0.75"/>
  <!-- Subtle location beacon -->
  <circle cx="320" cy="96" r="18" fill="#02d95c" opacity="0.14"/>
  <circle cx="320" cy="96" r="6" fill="#02d95c"/>
  <circle cx="320" cy="96" r="2.2" fill="#101012"/>
  <!-- Bottom fade -->
  <rect y="200" width="640" height="160" fill="url(#fadeBottom)"/>
  <!-- Tiny semantic status tag -->
  <rect x="24" y="22" width="52" height="20" rx="6" fill="#183526"/>
  <text x="50" y="36" text-anchor="middle" fill="#02d95c" font-family="sans-serif" font-size="10" font-weight="600" letter-spacing="0.6">OPEN</text>
  <rect x="84" y="22" width="136" height="20" rx="6" fill="#19191b" fill-opacity="0.88" stroke="#303032"/>
  <text x="152" y="36" text-anchor="middle" fill="#c2c2c1" font-family="sans-serif" font-size="10" font-weight="500" letter-spacing="0.5">${badge}</text>
  <!-- Editorial typography -->
  <text x="28" y="308" fill="#f7f4ef" font-family="sans-serif" font-size="22" font-weight="500" letter-spacing="-0.3">${safeName}</text>
  <text x="28" y="332" fill="#a3a3a3" font-family="monospace" font-size="11.5" letter-spacing="0.3">UMEDA ENTRANCE  ·  ${escapeXml(coordText)}</text>
</svg>`;
}

function renderPlacePhotoFallbackSvg({ name, category, accentColor = "#e66121" }) {
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#e66121";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <radialGradient id="coverA" cx="72%" cy="28%" r="64%">
      <stop offset="0%" stop-color="${safeColor}" stop-opacity="0.62"/>
      <stop offset="60%" stop-color="#19191b" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#101012" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coverB" cx="18%" cy="12%" r="54%">
      <stop offset="0%" stop-color="#e64468" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#101012" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coverC" cx="46%" cy="98%" r="56%">
      <stop offset="0%" stop-color="#d89a38" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#101012" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="coverFade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#101012" stop-opacity="0"/>
      <stop offset="100%" stop-color="#19191b" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="#101012"/>
  <rect width="640" height="360" fill="url(#coverA)"/>
  <rect width="640" height="360" fill="url(#coverB)"/>
  <rect width="640" height="360" fill="url(#coverC)"/>
  <!-- Pure geometric listening-room cover rings (no duplicate text) -->
  <circle cx="485" cy="145" r="150" fill="none" stroke="#f7f4ef" stroke-opacity="0.08" stroke-width="1"/>
  <circle cx="485" cy="145" r="108" fill="none" stroke="#f7f4ef" stroke-opacity="0.12" stroke-width="1"/>
  <circle cx="485" cy="145" r="68" fill="none" stroke="#f7f4ef" stroke-opacity="0.17" stroke-width="1"/>
  <circle cx="485" cy="145" r="32" fill="none" stroke="#f7f4ef" stroke-opacity="0.22" stroke-width="1"/>
  <circle cx="485" cy="145" r="7" fill="#f7f4ef" fill-opacity="0.78"/>
  <line x1="40" y1="145" x2="310" y2="145" stroke="#f7f4ef" stroke-opacity="0.09" stroke-width="1"/>
  <!-- Bottom vignette into card surface -->
  <rect y="160" width="640" height="200" fill="url(#coverFade)"/>
  <rect x="24" y="24" width="592" height="312" rx="14" fill="none" stroke="#f7f4ef" stroke-opacity="0.07" stroke-width="1"/>
</svg>`;
}

// --- Places API (New) ---
function buildSearchQuery({ budget, party, purpose, mood, lang }) {
  const parts = ["梅田"];
  if (purpose === "cafe") {
    parts.push("カフェ 静か");
  } else if (party === "afterparty") {
    parts.push("レストラン 大人数 食事");
  } else if (party === "solo") {
    parts.push("一人 ご飯");
  } else {
    parts.push("ランチ ディナー グルメ");
  }

  if (purpose === "quick30") parts.push("早い");
  if (purpose === "hearty") parts.push("ゆっくり食事 テーブル席");
  if (budget !== "any") parts.push("一人" + budget + "円以内");

  if (mood && String(mood).trim()) {
    parts.push(Array.from(String(mood).trim()).slice(0, 120).join(""));
  }

  return parts.join(" ");
}

async function callPlacesSearchText({
  textQuery,
  languageCode,
  lat,
  lng,
  openNow,
  priceLevels,
  maxResultCount = 10,
  signal,
}) {
  const body = {
    textQuery,
    languageCode,
    openNow,
    maxResultCount,
    locationBias: {
      circle: {
        center: { latitude: lat, longitude: lng },
        radius: 650.0,
      },
    },
  };
  if (Array.isArray(priceLevels) && priceLevels.length > 0) {
    body.priceLevels = priceLevels;
  }

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
      "X-Goog-FieldMask": [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.location",
        "places.rating",
        "places.userRatingCount",
        "places.priceLevel",
        "places.primaryTypeDisplayName",
        "places.primaryType",
        "places.currentOpeningHours.openNow",
        "places.photos.name",
        "places.googleMapsUri",
        "places.editorialSummary",
      ].join(","),
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Places API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return Array.isArray(data.places) ? data.places : [];
}

async function fetchLivePlaces({ budget, party, purpose, mood, lat, lng, lang }) {
  const cacheKey = [
    budget,
    party,
    purpose,
    String(mood || "").trim().toLowerCase(),
    lang,
    lat.toFixed(3),
    lng.toFixed(3),
  ].join("|");
  const cached = getCache(placesCache, cacheKey);
  if (cached) return cached;

  const textQuery = buildSearchQuery({ budget, party, purpose, mood, lang });
  const languageCode = lang === "ko" ? "ko" : "ja";

  let priceLevels = [];
  if (Number(budget) <= 1000) priceLevels = ["PRICE_LEVEL_INEXPENSIVE"];
  else if (Number(budget) <= 2500) {
    priceLevels = ["PRICE_LEVEL_INEXPENSIVE", "PRICE_LEVEL_MODERATE"];
  }

  let places = await callPlacesSearchText({
    textQuery,
    languageCode,
    lat,
    lng,
    openNow: true,
    priceLevels,
  });

  if (places.length === 0 && priceLevels.length > 0) {
    places = await callPlacesSearchText({
      textQuery,
      languageCode,
      lat,
      lng,
      openNow: true,
      priceLevels: [],
    });
  }

  if (places.length === 0) {
    places = await callPlacesSearchText({
      textQuery,
      languageCode,
      lat,
      lng,
      openNow: false,
      priceLevels: [],
    });
  }

  const normalized = places
    .filter((p) => p?.location?.latitude && p?.location?.longitude)
    .filter((p) => /(^|_)(restaurant|cafe|coffee_shop|bakery|food_court)$/.test(p.primaryType))
    .map((p) => {
      const pLat = p.location.latitude;
      const pLng = p.location.longitude;
      const name = p.displayName?.text || "Umeda Spot";
      const category = p.primaryTypeDisplayName?.text || (lang === "ko" ? "음식점" : "グルメ");
      const dist = calculateDistanceMeters(lat, lng, pLat, pLng);
      const bearing = calculateBearing(lat, lng, pLat, pLng);
      const walkMin = estimateWalkingMinutes(dist);
      const photoName = p.photos?.[0]?.name || "";

      return {
        id: p.id || `${pLat}-${pLng}`,
        name,
        category,
        address: p.formattedAddress || "",
        lat: pLat,
        lng: pLng,
        rating: p.rating ?? 4.2,
        userRatingCount: p.userRatingCount ?? 0,
        priceLevel: p.priceLevel || "",
        priceLabel: formatPriceLabel(p.priceLevel, lang),
        openNow: p.currentOpeningHours?.openNow ?? null,
        editorialSummary: p.editorialSummary?.text || "",
        distanceMeters: dist,
        walkingMinutes: walkMin,
        bearing,
        photoUrl: photoName
          ? `/api/place-photo?name=${encodeURIComponent(photoName)}&title=${encodeURIComponent(name)}&category=${encodeURIComponent(category)}`
          : `/api/place-photo?title=${encodeURIComponent(name)}&category=${encodeURIComponent(category)}`,
        streetViewUrl: `/api/streetview?lat=${pLat}&lng=${pLng}&name=${encodeURIComponent(name)}`,
        googleMapsUri:
          p.googleMapsUri ||
          `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}&travelmode=walking`,
        directionsUri: `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}&travelmode=walking`,
        accentColor: "#FF5A36",
      };
    });

  if (normalized.length > 0) {
    setCache(placesCache, cacheKey, normalized, PLACES_CACHE_TTL_MS, PLACES_CACHE_MAX);
  }
  return normalized;
}

// --- Normalize Mock Places ---
function normalizeMockPlace(place, origin, lang) {
  const localized = lang === "ko" ? place.ko : place.ja;
  const dist = calculateDistanceMeters(origin.lat, origin.lng, place.lat, place.lng);
  const bearing = calculateBearing(origin.lat, origin.lng, place.lat, place.lng);
  const walkMin = estimateWalkingMinutes(dist);

  return {
    id: place.id,
    name: localized.name,
    category: localized.category,
    address: localized.address,
    lat: place.lat,
    lng: place.lng,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    priceLevel: place.priceLevel,
    priceLabel: formatPriceLabel(place.priceLevel, lang),
    openNow: null,
    editorialSummary: "",
    distanceMeters: dist,
    walkingMinutes: walkMin,
    bearing,
    photoUrl: `/api/place-photo?title=${encodeURIComponent(localized.name)}&category=${encodeURIComponent(localized.category)}&accent=${encodeURIComponent(place.accentColor)}`,
    streetViewUrl: `/api/streetview?lat=${place.lat}&lng=${place.lng}&name=${encodeURIComponent(localized.name)}`,
    googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(localized.name + " " + localized.address)}`,
    directionsUri: `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=walking`,
    accentColor: place.accentColor,
    _defaultCatchphrase: localized.catchphrase,
    _defaultVibeTags: localized.vibeTags,
    _defaultFriendDirections: localized.friendDirections,
  };
}

// --- Gemini Selection & Friend Directions ---
async function pickWithGemini({ candidates, conditions, lang }) {
  const clientCandidates = createGenAIClientCandidates();
  if (clientCandidates.length === 0 || candidates.length === 0) return null;

  const langName = lang === "ko" ? "Korean (natural, upbeat friend tone)" : "Japanese (natural, upbeat friend tone)";
  const compactList = candidates.map((c, idx) => ({
    index: idx,
    name: c.name,
    category: c.category,
    rating: c.rating,
    price: c.priceLabel,
    walkMinutes: c.walkingMinutes,
    distanceMeters: c.distanceMeters,
    openNow: c.openNow,
    address: c.address,
    note: c.editorialSummary || "",
  }));

  const schema = {
    type: "object",
    properties: {
      selectedIndex: {
        type: "integer",
        description: "0-based index of the single best matching restaurant from candidates.",
      },
      catchphrase: {
        type: "string",
        description: "One punchy sentence explaining why this spot fits the user right now.",
      },
      vibeTags: {
        type: "array",
        items: { type: "string" },
        description: "2 to 3 short badge tags (each under 10 chars).",
      },
      friendDirections: {
        type: "array",
        items: { type: "string" },
        description: "Exactly 3 casual walking tips like a friend texting. Do NOT use north/south/east/west.",
      },
    },
    required: ["selectedIndex", "catchphrase", "vibeTags", "friendDirections"],
  };

  const prompt = [
    `Recommend meals and cafes only. Do not suggest alcohol or claim that a venue is open or has free seats. Local guide AI for "Umeda 10s Roulette" (Osaka). Pick the single BEST candidate for: budget=${conditions.budget}, party=${conditions.party}, purpose=${conditions.purpose}, mood="${conditions.mood || "none"}".`,
    `Language: ${langName}.`,
    `Rules for friendDirections: NEVER use compass words (北/南/東/西/북/남/동/서/north/south/east/west). Write 3 short casual steps: (1) walk ~X min following the arrow, (2) landmark/area cue from the address, (3) match the Street View entrance photo above and step in.`,
    `Candidates: ${JSON.stringify(compactList)}`,
  ].join("\n");

  const modelOrder = getGeminiModelOrder();
  let lastErr = null;
  for (const model of modelOrder) {
    const thinkingLevel = resolveThinkingLevel(model);
    const timeoutMs = model === GEMINI_FAST_MODEL ? 8000 : 12000;
    for (const { client, mode } of clientCandidates) {
      try {
        const interaction = await withTimeout(
          client.interactions.create({
            model,
            input: prompt,
            store: false,
            generation_config: { thinking_level: thinkingLevel },
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema,
            },
          }),
          timeoutMs,
          `Gemini ${model}`
        );

        const rawText = String(interaction.output_text || "").trim();
        const cleaned = rawText
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/```\s*$/i, "")
          .trim();

        const parsed = JSON.parse(cleaned);
        const idx = Number.isInteger(parsed.selectedIndex)
          ? Math.max(0, Math.min(candidates.length - 1, parsed.selectedIndex))
          : 0;

        return {
          selectedIndex: idx,
          catchphrase: String(parsed.catchphrase || "").trim(),
          vibeTags: Array.isArray(parsed.vibeTags)
            ? parsed.vibeTags.map((t) => String(t).trim()).filter(Boolean).slice(0, 3)
            : [],
          friendDirections: Array.isArray(parsed.friendDirections)
            ? parsed.friendDirections.map((d) => String(d).trim()).filter(Boolean).slice(0, 3)
            : [],
          aiMode: mode,
          aiModel: model,
        };
      } catch (err) {
        lastErr = err;
        console.warn(`[Gemini fallback: ${mode}/${model}]`, err.message);
      }
    }
  }

  if (lastErr) throw lastErr;
  return null;
}

function buildFallbackCopy(winner, conditions, lang) {
  if (winner._defaultCatchphrase && winner._defaultFriendDirections) {
    return {
      catchphrase: winner._defaultCatchphrase,
      vibeTags: winner._defaultVibeTags || [],
      friendDirections: winner._defaultFriendDirections,
    };
  }

  const moodBit = conditions.mood
    ? lang === "ko"
      ? ` '${conditions.mood}' 기분에도 찰떡!`
      : ` 「${conditions.mood}」気分にもピッタリ！`
    : "";

  if (lang === "ko") {
    return {
      catchphrase: `우메다 ${winner.category}! 평점 ★${winner.rating}, 도보 ${winner.walkingMinutes}분으로 고민 끝.${moodBit}`,
      vibeTags: [winner.priceLabel, `도보 ${winner.walkingMinutes}분`, `★ ${winner.rating}`],
      friendDirections: [
        `화면 위 큰 화살표 방향으로 가볍게 ${winner.walkingMinutes}분(${winner.distanceMeters}m)만 걸어가 봐.`,
        `${winner.address || "우메다 중심가"} 근처로 가면 가게 간판이 금방 눈에 띌 거야.`,
        `도착 직전에 위 입구 미리보기 사진이랑 똑같은 문을 찾아 들어가면 끝!`,
      ],
    };
  }

  return {
    catchphrase: `梅田の${winner.category}！評価★${winner.rating}、徒歩${winner.walkingMinutes}分で迷いゼロ。${moodBit}`,
    vibeTags: [winner.priceLabel, `徒歩${winner.walkingMinutes}分`, `★ ${winner.rating}`],
    friendDirections: [
      `画面の矢印に従って、まずは気軽に${winner.walkingMinutes}分（${winner.distanceMeters}m）歩こう。`,
      `${winner.address || "梅田中心エリア"}の近くに入ると雰囲気のある看板が見えてくるよ。`,
      `着いたら上の入口プレビュー写真と見比べて、そのままドアを開ければOK！`,
    ],
  };
}

// --- API Routes ---
app.get("/healthz", (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    region: CLOUD_RUN_REGION,
    model: GEMINI_MODEL,
    fastModel: GEMINI_FAST_MODEL,
    thinkingLevel: resolveThinkingLevel(GEMINI_FAST_MODEL),
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/config", (_req, res) => {
  res.json({
    placesLive: Boolean(GOOGLE_MAPS_API_KEY),
    streetViewLive: Boolean(GOOGLE_MAPS_API_KEY),
    aiMode: detectAiMode(),
    model: GEMINI_MODEL,
    fastModel: GEMINI_FAST_MODEL,
    thinkingLevel: resolveThinkingLevel(GEMINI_FAST_MODEL),
    region: CLOUD_RUN_REGION,
    defaultCenter: UMEDA_CENTER,
  });
});

// Live GCP Service Probe (never leaks API keys)
app.get("/api/gcp-check", async (_req, res) => {
  const probePlaces = async () => {
    if (!GOOGLE_MAPS_API_KEY) {
      return {
        status: "not_configured",
        hint: "Set GOOGLE_MAPS_API_KEY in .env or Cloud Run env vars",
      };
    }
    try {
      const sample = await callPlacesSearchText({
        textQuery: "梅田 ランチ",
        languageCode: "ja",
        lat: UMEDA_CENTER.lat,
        lng: UMEDA_CENTER.lng,
        openNow: false,
        priceLevels: [],
        maxResultCount: 1,
        signal: AbortSignal.timeout(8000),
      });
      return {
        status: "ok",
        sampleCount: sample.length,
        sampleName: sample[0]?.displayName?.text || null,
      };
    } catch (err) {
      return {
        status: "error",
        error: err.message,
        hint: "Enable Places API (New) and link the hackathon promo billing account",
      };
    }
  };

  const probeStreetView = async () => {
    if (!GOOGLE_MAPS_API_KEY) {
      return {
        status: "not_configured",
        hint: "Set GOOGLE_MAPS_API_KEY in .env or Cloud Run env vars",
      };
    }
    try {
      const metaUrl = new URL("https://maps.googleapis.com/maps/api/streetview/metadata");
      metaUrl.searchParams.set("location", `${UMEDA_CENTER.lat},${UMEDA_CENTER.lng}`);
      metaUrl.searchParams.set("key", GOOGLE_MAPS_API_KEY);
      const r = await fetch(metaUrl.toString(), { signal: AbortSignal.timeout(8000) });
      const data = await r.json().catch(() => ({}));
      if (r.ok && data.status === "OK") {
        return { status: "ok", apiStatus: data.status };
      }
      return {
        status: "error",
        apiStatus: data.status || `HTTP_${r.status}`,
        error: data.error_message || null,
        hint: "Enable Street View Static API and verify key API restrictions",
      };
    } catch (err) {
      return {
        status: "error",
        error: err.message,
        hint: "Enable Street View Static API and verify key API restrictions",
      };
    }
  };

  const probeGemini = async () => {
    const candidates = createGenAIClientCandidates();
    if (candidates.length === 0) {
      return {
        status: "not_configured",
        hint: "Set GOOGLE_CLOUD_PROJECT (Vertex AI on Cloud Run) or VERTEX_AI_API_KEY / GEMINI_API_KEY",
      };
    }
    const modelOrder = getGeminiModelOrder();
    let lastErr = null;
    let lastMode = candidates[0].mode;
    let lastModel = modelOrder[0] || GEMINI_MODEL;
    for (const model of modelOrder) {
      const thinkingLevel = resolveThinkingLevel(model);
      for (const { client, mode } of candidates) {
        lastMode = mode;
        lastModel = model;
        try {
          const result = await withTimeout(
            client.interactions.create({
              model,
              input: "Reply with OK only.",
              store: false,
              generation_config: { thinking_level: thinkingLevel },
            }),
            8000,
            `Gemini ${model}`
          );
          return {
            status: "ok",
            mode,
            model,
            thinkingLevel,
            reply: String(result.output_text || "").trim().slice(0, 30),
          };
        } catch (err) {
          lastErr = err;
        }
      }
    }
    return {
      status: "error",
      mode: lastMode,
      model: lastModel,
      thinkingLevel: resolveThinkingLevel(lastModel),
      error: lastErr?.message || "Unknown Gemini error",
      hint: "Enable Vertex AI API (aiplatform.googleapis.com) and grant roles/aiplatform.user",
    };
  };

  const [places, streetView, gemini] = await Promise.all([
    probePlaces(),
    probeStreetView(),
    probeGemini(),
  ]);

  res.json({
    ok: true,
    allLive: places.status === "ok" && streetView.status === "ok" && gemini.status === "ok",
    region: CLOUD_RUN_REGION,
    model: GEMINI_MODEL,
    fastModel: GEMINI_FAST_MODEL,
    thinkingLevel: resolveThinkingLevel(GEMINI_FAST_MODEL),
    checks: { places, streetView, gemini },
  });
});

app.post("/api/roulette", async (req, res) => {
  try {
    const {
      budget = "any",
      party = "solo",
      purpose = "quick30",
      mood = "",
      lang = "ja",
      lat,
      lng,
      excludeIds = [],
      forcePr = false,
      forceDemo = false,
    } = req.body || {};

    if (budget !== "any" && (!(typeof budget === "string" || typeof budget === "number") ||
        !/^[1-9][0-9]{0,5}$/.test(String(budget)))) {
      return res.status(400).json({ error: "Invalid budget in yen" });
    }
    const safeLang = lang === "ko" ? "ko" : "ja";
    const origin = parseValidOrigin(lat, lng);
    const excludeSet = new Set(Array.isArray(excludeIds) ? excludeIds : []);

    let candidates = [];
    let placesMode = "demo";
    let fallbackReason = null;

    if (GOOGLE_MAPS_API_KEY && !forceDemo) {
      try {
        const live = await fetchLivePlaces({
          budget,
          party,
          purpose,
          mood,
          lat: origin.lat,
          lng: origin.lng,
          lang: safeLang,
        });
        if (live.length > 0) {
          candidates = live;
          placesMode = "live";
        } else {
          fallbackReason = "places-empty";
        }
      } catch (err) {
        console.warn("[Places API fallback]", err.message);
        fallbackReason = "places-error";
      }
    }

    if (candidates.length === 0) {
      const mockPool = filterMockPlaces({ budget, party, purpose, mood, excludeIds });
      candidates = mockPool.map((p) => normalizeMockPlace(p, origin, safeLang));
      placesMode = "demo";
    }

    const unexcluded = candidates.filter((c) => !excludeSet.has(c.id));
    const pickPool = unexcluded.length > 0 ? unexcluded : candidates;

    let selectedIndex = Math.floor(Math.random() * pickPool.length);
    let aiMode = "demo";
    let aiCopy = null;

    if (!forceDemo && detectAiMode() !== "demo") {
      try {
        const picked = await pickWithGemini({
          candidates: pickPool,
          conditions: { budget, party, purpose, mood },
          lang: safeLang,
        });
        if (picked) {
          selectedIndex = picked.selectedIndex;
          aiMode = picked.aiMode;
          aiCopy = picked;
        }
      } catch (err) {
        console.warn("[Gemini fallback]", err.message);
        fallbackReason = fallbackReason || "ai-error";
      }
    }

    const rawWinner = pickPool[selectedIndex] || pickPool[0];
    const fallbackCopy = buildFallbackCopy(rawWinner, { budget, party, purpose, mood }, safeLang);

    const isSponsored = Boolean(forcePr) || Math.random() < 0.3;
    const couponTemplate = SPONSORED_COUPONS[Math.floor(Math.random() * SPONSORED_COUPONS.length)];
    const coupon = isSponsored
      ? {
          code: couponTemplate.code,
          expiresInSeconds: couponTemplate.expiresInSeconds,
          ...(safeLang === "ko" ? couponTemplate.ko : couponTemplate.ja),
        }
      : null;

    const winner = {
      id: rawWinner.id,
      name: rawWinner.name,
      category: rawWinner.category,
      address: rawWinner.address,
      lat: rawWinner.lat,
      lng: rawWinner.lng,
      rating: rawWinner.rating,
      userRatingCount: rawWinner.userRatingCount,
      priceLabel: rawWinner.priceLabel,
      openNow: rawWinner.openNow,
      distanceMeters: rawWinner.distanceMeters,
      walkingMinutes: rawWinner.walkingMinutes,
      bearing: rawWinner.bearing,
      photoUrl: rawWinner.photoUrl,
      streetViewUrl: rawWinner.streetViewUrl,
      googleMapsUri: rawWinner.googleMapsUri,
      directionsUri: rawWinner.directionsUri,
      catchphrase: aiCopy?.catchphrase || fallbackCopy.catchphrase,
      vibeTags: aiCopy?.vibeTags?.length ? aiCopy.vibeTags : fallbackCopy.vibeTags,
      friendDirections:
        aiCopy?.friendDirections?.length === 3
          ? aiCopy.friendDirections
          : fallbackCopy.friendDirections,
      isSponsored,
      coupon,
    };

    const roulettePool = candidates.map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      isSponsored: c.id === winner.id ? isSponsored : false,
    }));

    res.json({
      winner,
      roulettePool,
      origin,
      meta: {
        placesMode,
        aiMode,
        aiModel: aiCopy?.aiModel || null,
        lang: safeLang,
        fallbackReason,
      },
    });
  } catch (err) {
    console.error("[POST /api/roulette error]", err);
    res.status(500).json({ error: "Failed to spin roulette", detail: err.message });
  }
});

// Street View Static API Proxy with SVG fallback
function mapPoint(point) {
  if (!Number.isFinite(point?.lat) || !Number.isFinite(point?.lng) ||
      Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) return null;
  return { latitude: point.lat, longitude: point.lng };
}

async function walkingRoute(origin, destination) {
  const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
      "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
    },
    body: JSON.stringify({
      origin: { location: { latLng: origin } },
      destination: { location: { latLng: destination } },
      travelMode: "WALK",
    }),
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) return null;
  return (await response.json()).routes?.[0];
}

app.post("/api/walking-map", async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  const origin = mapPoint(req.body?.origin);
  const destination = mapPoint(req.body?.destination);
  if (!origin || !destination) return res.sendStatus(400);
  if (!GOOGLE_MAPS_API_KEY) return res.sendStatus(503);

  // A missing route still leaves the two locations visible on the map.
  const route = await walkingRoute(origin, destination).catch(() => null);
  const map = new URL("https://maps.googleapis.com/maps/api/staticmap");
  const params = map.searchParams;
  params.set("maptype", "hybrid");
  params.set("size", "420x380");
  params.set("scale", "2");
  params.set("language", req.body.lang === "ko" ? "ko" : "ja");
  params.append("markers", `color:blue|label:A|${origin.latitude},${origin.longitude}`);
  params.append("markers", `color:red|label:B|${destination.latitude},${destination.longitude}`);
  params.set("key", GOOGLE_MAPS_API_KEY);
  if (route?.polyline?.encodedPolyline) {
    params.set("path", "weight:6|color:0x00e5ffff|enc:" + route.polyline.encodedPolyline);
    if (map.href.length > 16000) params.delete("path");
  }
  try {
    const image = await fetch(map, { signal: AbortSignal.timeout(6000) });
    const type = image.headers.get("content-type");
    if (!image.ok || !type?.startsWith("image/") || image.headers.has("x-staticmap-api-warning")) {
      return res.sendStatus(502);
    }
    const bytes = Buffer.from(await image.arrayBuffer());
    if (params.has("path")) {
      res.set("X-Walking-Route", "yes");
      if (Number.isFinite(route.distanceMeters)) res.set("X-Walking-Meters", String(route.distanceMeters));
      const seconds = parseFloat(route.duration);
      if (Number.isFinite(seconds)) res.set("X-Walking-Minutes", String(Math.ceil(seconds / 60)));
    }
    res.type(type).send(bytes);
  } catch {
    res.sendStatus(502);
  }
});

app.get("/api/streetview", async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const name = String(req.query.name || "Umeda Spot");

  if (!GOOGLE_MAPS_API_KEY || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.send(renderStreetViewFallbackSvg({ name, lat, lng, reason: "preview" }));
  }

  const cacheKey = `sv:${lat.toFixed(5)},${lng.toFixed(5)}`;
  const cachedMedia = getCache(mediaCache, cacheKey);
  if (cachedMedia) {
    res.setHeader("Content-Type", cachedMedia.contentType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(cachedMedia.buf);
  }

  try {
    const svUrl = new URL("https://maps.googleapis.com/maps/api/streetview");
    svUrl.searchParams.set("size", "640x360");
    svUrl.searchParams.set("location", `${lat},${lng}`);
    svUrl.searchParams.set("fov", "90");
    svUrl.searchParams.set("pitch", "5");
    svUrl.searchParams.set("source", "outdoor");
    svUrl.searchParams.set("return_error_code", "true");
    svUrl.searchParams.set("key", GOOGLE_MAPS_API_KEY);

    const upstream = await fetch(svUrl.toString());
    if (!upstream.ok) {
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      return res.send(renderStreetViewFallbackSvg({ name, lat, lng, reason: "error" }));
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await upstream.arrayBuffer());
    setCache(mediaCache, cacheKey, { contentType, buf }, MEDIA_CACHE_TTL_MS, MEDIA_CACHE_MAX);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(buf);
  } catch (err) {
    console.warn("[Street View fallback]", err.message);
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    return res.send(renderStreetViewFallbackSvg({ name, lat, lng, reason: "error" }));
  }
});

// Places API (New) Photo Media Proxy with SVG fallback
app.get("/api/place-photo", async (req, res) => {
  const photoName = String(req.query.name || "");
  const title = String(req.query.title || "Umeda Gourmet");
  const category = String(req.query.category || "UMEDA SPOT");
  const accentColor = String(req.query.accent || "#FF5A36");

  const validPhotoName = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(photoName);

  if (!GOOGLE_MAPS_API_KEY || !validPhotoName) {
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.send(renderPlacePhotoFallbackSvg({ name: title, category, accentColor }));
  }

  const cacheKey = `ph:${photoName}`;
  const cachedMedia = getCache(mediaCache, cacheKey);
  if (cachedMedia) {
    res.setHeader("Content-Type", cachedMedia.contentType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(cachedMedia.buf);
  }

  try {
    const mediaUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=800&key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}`;
    const upstream = await fetch(mediaUrl);
    if (!upstream.ok) {
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      return res.send(renderPlacePhotoFallbackSvg({ name: title, category, accentColor }));
    }
    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await upstream.arrayBuffer());
    setCache(mediaCache, cacheKey, { contentType, buf }, MEDIA_CACHE_TTL_MS, MEDIA_CACHE_MAX);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(buf);
  } catch (err) {
    console.warn("[Place Photo fallback]", err.message);
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    return res.send(renderPlacePhotoFallbackSvg({ name: title, category, accentColor }));
  }
});

// Serve frontend SPA
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`🎰 Umeda 10s Roulette listening on http://localhost:${PORT}`);
  console.log(
    `   Places API: ${GOOGLE_MAPS_API_KEY ? "LIVE" : "DEMO"} | AI: ${detectAiMode().toUpperCase()} (${GEMINI_MODEL}) | Region: ${CLOUD_RUN_REGION}`
  );
});
