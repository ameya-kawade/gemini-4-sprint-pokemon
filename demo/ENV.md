# Demo Environment Verification (`demo/ENV.md`)

## Toolchain Versions
- **Node.js:** `v24.24.0` (mise install; >= 22.19 required by HyperFrames)
- **npm:** `11.21.3`
- **uv:** `0.13.15`
- **FFmpeg / FFprobe:** `9.1` (installed via Homebrew to `/opt/homebrew/bin`)
- **Python (TTS venv):** `CPython 3.12.16` at `demo/.venv/bin/python` (`kokoro-onnx==0.6.1`, `soundfile==0.14.0`, `onnxruntime==1.32.0`)
- **App dependencies:** `node_modules/` already present (skipped reinstall)

## Installed Skills
- `playwright-cli` → `.agents/skills/playwright-cli/` (plus Chromium + WebKit + ffmpeg installed via `playwright-cli install-browser`)
- HyperFrames (`v0.10.59`) → `~/.agents/skills/` (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`)
- **Restart `agy` note:** Restart `agy` before starting Phase 3/4 if you want the newly installed `playwright-cli` skill in `.agents/skills/` registered into the active skill list.

## `hyperframes doctor --json` Summary (`demo/raw/doctor.json`)
- **Overall:** `ok: true`, `renderReady: false` (only because `chrome-headless-shell 158.0.8127.107` downloads automatically on first render — run `npx hyperframes browser ensure` ahead of Phase 5 if desired).
- **Pass:** CLI `0.10.59`, Node `v24.24.0`, CPU `Apple M5` (10 cores), Memory `16.0 GB` (6.6 GB free), Disk `382.1 GB free`, FFmpeg `9.1`, FFprobe `9.1`, Docker `29.8.2`.
- **Optional Warnings:** `TTS (Kokoro)` checked global Python instead of `demo/.venv` (verified working below via `HYPERFRAMES_PYTHON`); `BGM (MusicGen)` not installed; `Docker running` false.

## Active Voiceover Engine
- **Engine:** `KOKORO_LOCAL` (via `HYPERFRAMES_PYTHON="$PWD/demo/.venv/bin/python" npx hyperframes tts`)
- **Voice:** `am_michael` (`en-US`, male)
- **Smoke Test:** Passed — generated `4.37s` of `24000 Hz`, mono, `pcm_s16le` WAV cleanly (Kokoro ONNX model weights cached in `~/.cache/hyperframes/tts/`).
- **Fallback (not needed):** `EDGE_TTS` (`en-US-AndrewNeural`)

## HyperFrames CLI Flags (`v0.10.59`)
- `tts`: `npx hyperframes tts <text-file> --voice am_michael --output <out.wav> [--speed 1.0] [--lang en-us] [--json]`
- `transcribe`: `npx hyperframes transcribe <input.wav> --model small.en --language en [--engine auto|parakeet|whisper|heygen] [--dir <dir>] [--json]`
- `snapshot`: `npx hyperframes snapshot --at <t1,t2,...> [--no-end] [--keep] [--zoom <sel|x,y,w,h>] [--review] [--elements <out.json>]`
- `render`: `npx hyperframes render --help` (check exact flags before Phase 5 export)

## App Runtime Health (`GET http://localhost:3000/api/health`)
- **Status:** `200 OK`
- **`geminiConfigured`:** `true`
- **`groqConfigured`:** `true`
- Note: Port `3000` already had a running `badge-and-bluff` server during Phase 1/2 health check. Never print or inspect `.env.local` values.

## Repo Hygiene
- Created: `demo/raw/`, `demo/scripts/`, `demo/assets/`, `demo/hyperframes/`, `demo/out/`
- `.gitignore` updated with `demo/raw/`, `demo/out/`, `demo/.venv/` (plus `.playwright-cli/` added by `playwright-cli install`).
