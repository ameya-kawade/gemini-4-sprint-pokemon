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
  --memory=512Mi \
  --cpu=1 \
  --min-instances=0 \
  --max-instances=4 \
  --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars="NODE_ENV=production,NEXT_TELEMETRY_DISABLED=1,GEMINI_TURN_MODEL=gemini-helium,GEMINI_GOSSIP_MODEL=gemini-helium,GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1,GEMINI_STRATEGY_MODEL=gemini-4-neon,GEMINI_RIDDLE_MODEL=gemini-4-neon"
```

### Option C: Continuous deployment via Cloud Build trigger
Connect your GitHub repository in Google Cloud Build and point a trigger on `main` to `cloudbuild.yaml`.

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
