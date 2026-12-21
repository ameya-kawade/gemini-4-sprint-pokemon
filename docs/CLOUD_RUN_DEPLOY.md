# Deploying Badge & Bluff to Google Cloud Run

This project builds as a Next.js **standalone** server (`output: "standalone"` in `next.config.ts`) packaged into a minimal multi-stage Alpine Docker image listening on `0.0.0.0:8080`.

## Files Added for Cloud Run
- `Dockerfile` — 3-stage build (`deps` → `builder` → non-root `runner`), `HEALTHCHECK` on `/api/health`.
- `.dockerignore` & `.gcloudignore` — exclude `node_modules`, `.next*`, raw `assets/`, `.env*`, docs, and agent caches.
- `docker-compose.yml` — local container run with `.env.local` loaded at runtime (never baked into the image).
- `cloudbuild.yaml` — Cloud Build pipeline that builds (`linux/amd64`), pushes to Artifact Registry, and deploys to Cloud Run with Secret Manager.
- `scripts/deploy-cloud-run.sh` — one-command setup and deploy wrapper (enables APIs, creates Artifact Registry repo, checks secret, deploys).
- `src/app/api/health/route.ts` — `GET /api/health` returning `{ status: "ok", service, geminiConfigured, timestamp }`.

## 1. Test Locally with Docker

```bash
# Build the image
docker build -t badge-and-bluff:local .

# Run with your local .env.local (optional — falls back to deterministic mock mode without a key)
docker run --rm -p 8080:8080 --env-file .env.local badge-and-bluff:local

# Or via Docker Compose
docker compose up --build
```

Verify:
- Health endpoint: `curl http://localhost:8080/api/health`
- Landing page: `http://localhost:8080/`
- Game: `http://localhost:8080/play`
- Battle Arena: `http://localhost:8080/battle`

## 2. Deploy to Google Cloud Run

### Option A: Automated script (recommended)
Install `gcloud` CLI (e.g., `brew install --cask google-cloud-sdk`), authenticate, and run:

```bash
gcloud auth login
export PROJECT_ID="your-gcp-project-id"
export REGION="us-central1"

# Create your Gemini API key secret in Secret Manager
printf '%s' 'YOUR_GEMINI_API_KEY' | gcloud secrets create GEMINI_API_KEY \
  --data-file=- \
  --project="${PROJECT_ID}"

# Grant the Cloud Run runtime service account access to the secret
PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --project="${PROJECT_ID}" \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

# Enable APIs, create Artifact Registry repo, build, and deploy
./scripts/deploy-cloud-run.sh
```

> If your Cloud Build service account needs permission to deploy to Cloud Run or push to Artifact Registry, grant `roles/run.admin`, `roles/iam.serviceAccountUser`, and `roles/artifactregistry.writer` to `${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com` (or `${PROJECT_NUMBER}-compute@developer.gserviceaccount.com` depending on your project's default Cloud Build account).

### Option B: Direct source deploy (`gcloud run deploy --source .`)

```bash
gcloud run deploy badge-and-bluff \
  --source=. \
  --region=us-central1 \
  --no-invoker-iam-check \
  --port=8080 \
  --memory=1Gi \
  --cpu=1 \
  --cpu-throttling \
  --min-instances=0 \
  --max-instances=2 \
  --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars="NODE_ENV=production,NEXT_TELEMETRY_DISABLED=1,GEMINI_TURN_MODEL=gemini-helium,GEMINI_GOSSIP_MODEL=gemini-helium,GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1,GEMINI_STRATEGY_MODEL=gemini-4-neon,GEMINI_RIDDLE_MODEL=gemini-4-neon"
```

### Option C: Continuous deployment via Cloud Build trigger
Connect your GitHub repository in Google Cloud Build and point a trigger on `main` to `cloudbuild.yaml`.

## Free Tier Configuration & Cost Safety

The default deployment settings are tuned to stay inside GCP's Always Free tier (per billing account, monthly):

- **Cloud Build:** `cloudbuild.yaml` omits `machineType` so builds run on the default `e2-standard-2` pool (2,500 free build-minutes/month; larger machines like `E2_HIGHCPU_8` bill from minute 0).
- **Cloud Run compute:** `us-central1`, `cpu=1`, `memory=1Gi`, `min-instances=0`, `max-instances=2`, and `--cpu-throttling` (request-based billing). With 180,000 vCPU-s and 360,000 GiB-s free per month, `1 vCPU` + `1Gi` gives ~50 hours of active request compute/month with extra headroom to avoid OOMs (V8 heap capped at 768 MB in `Dockerfile`).
- **Egress caching:** `next.config.ts` serves `/assets/*` with `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` in production so repeat loads stay well under the 1 GB/month free North America egress limit.
- **Artifact Registry:** `scripts/deploy-cloud-run.sh` applies a cleanup policy keeping only the 2 most recent image versions (`delete-old-images` after 1 day) to stay under the 500 MB free storage limit.
- **Secret Manager:** 1 `GEMINI_API_KEY` secret stays well inside the 6 active versions and 10,000 access ops/month free limits.
- **Separate billing & guardrails:** An active billing account is still required for Always Free, and Gemini API usage (`GEMINI_API_KEY`) is billed/quota'd separately via Google AI Studio / Gemini API. Set a small GCP budget alert (e.g., $1–$5) since `--max-instances=2` limits scale rather than hard-capping spend.

## Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | Recommended | _(none → mock fallback)_ | Gemini API access via Secret Manager |
| `GEMINI_TURN_MODEL` | No | `gemini-helium` | NPC dialogue turns (`/api/turn`) |
| `GEMINI_GOSSIP_MODEL` | No | `gemini-helium` | Rumor wave quotes (`/api/gossip`) |
| `GEMINI_TRANSCRIBE_MODEL` | No | `gemini-transcribe-1` | Voice dictation (`/api/transcribe`) |
| `GEMINI_STRATEGY_MODEL` | No | `gemini-4-neon` | Leader Astra dual strategy (`/api/astra-strategy`) |
| `GEMINI_RIDDLE_MODEL` | No | `gemini-4-neon` | Sage Orin riddle generation & grading (`/api/riddle`) |
| `PORT` | Injected by Cloud Run | `8080` | Listening port |
