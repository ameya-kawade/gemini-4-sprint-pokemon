#!/usr/bin/env bash
set -euo pipefail

# Deploy Badge & Bluff to Google Cloud Run (source-based or Artifact Registry via Cloud Build).
# Prerequisites:
#   - gcloud CLI installed and authenticated (`gcloud auth login`)
#   - Target GCP project selected (`export PROJECT_ID=your-project-id`)
#   - Billing enabled on the project
#
# Optional env vars:
#   REGION=us-central1
#   SERVICE=badge-and-bluff
#   REPO=cloud-run-source-deploy
#   SECRET_NAME=GEMINI_API_KEY
#   ALLOW_UNAUTHENTICATED=true

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-badge-and-bluff}"
REPO="${REPO:-cloud-run-source-deploy}"
SECRET_NAME="${SECRET_NAME:-GEMINI_API_KEY}"

if [[ -z "${PROJECT_ID}" ]]; then
  echo "Error: PROJECT_ID is not set. Run: export PROJECT_ID=your-gcp-project-id" >&2
  exit 1
fi

echo "==> Enabling required Google Cloud APIs on ${PROJECT_ID}..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  --project="${PROJECT_ID}"

echo "==> Ensuring Artifact Registry Docker repository (${REPO}) exists in ${REGION}..."
if ! gcloud artifacts repositories describe "${REPO}" \
  --location="${REGION}" \
  --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud artifacts repositories create "${REPO}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="Container images for Badge & Bluff" \
    --project="${PROJECT_ID}"
fi

if ! gcloud secrets describe "${SECRET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  echo ""
  echo "WARNING: Secret '${SECRET_NAME}' does not exist in Secret Manager."
  echo "Create it before deploying (or run without Gemini key for deterministic fallback mode):"
  echo "  printf '%s' 'YOUR_GEMINI_API_KEY' | gcloud secrets create ${SECRET_NAME} --data-file=- --project=${PROJECT_ID}"
  echo ""
  read -r -p "Deploy now WITHOUT ${SECRET_NAME} (fallback mode)? [y/N] " reply
  if [[ ! "${reply}" =~ ^[Yy]$ ]]; then
    exit 1
  fi
  DEPLOY_WITH_SECRET="false"
else
  DEPLOY_WITH_SECRET="true"
fi

echo "==> Submitting Cloud Build for ${SERVICE}..."
if [[ "${DEPLOY_WITH_SECRET}" == "true" ]]; then
  IMAGE_TAG="$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)"
  gcloud builds submit \
    --project="${PROJECT_ID}" \
    --config=cloudbuild.yaml \
    --substitutions="_REGION=${REGION},_SERVICE=${SERVICE},_REPO=${REPO},_IMAGE_TAG=${IMAGE_TAG},_GEMINI_SECRET=${SECRET_NAME}"
else
  gcloud run deploy "${SERVICE}" \
    --source=. \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --platform=managed \
    --no-invoker-iam-check \
    --port=8080 \
    --cpu=1 \
    --memory=512Mi \
    --min-instances=0 \
    --max-instances=4 \
    --concurrency=80 \
    --timeout=60 \
    --set-env-vars="NODE_ENV=production,NEXT_TELEMETRY_DISABLED=1,GEMINI_TURN_MODEL=gemini-helium,GEMINI_GOSSIP_MODEL=gemini-helium,GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1,GEMINI_STRATEGY_MODEL=gemini-4-neon,GEMINI_RIDDLE_MODEL=gemini-4-neon"
fi

echo ""
echo "==> Deployed URL:"
gcloud run services describe "${SERVICE}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --format="value(status.url)"
