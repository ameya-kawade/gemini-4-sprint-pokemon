/**
 * Lightweight browser audio recorder for Gemini multimodal voice dictation.
 * Produces base64-encoded WebM/Ogg audio directly in Chromium/Firefox, and
 * falls back to 16 kHz mono PCM WAV conversion for Safari (`audio/mp4`).
 */

export interface RecordedAudioPayload {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
}

export interface VoiceRecordingSession {
  stop: () => Promise<RecordedAudioPayload>;
  cancel: () => void;
}

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
] as const;

const NATIVE_GEMINI_WEB_MIMES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/wav",
]);

export function isVoiceRecordingSupported(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    typeof window.navigator?.mediaDevices?.getUserMedia === "function" &&
      typeof window.MediaRecorder !== "undefined"
  );
}

function selectRecorderMimeType(): string {
  if (typeof window.MediaRecorder?.isTypeSupported !== "function") {
    return "";
  }
  for (const candidate of PREFERRED_MIME_TYPES) {
    if (window.MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return "";
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return window.btoa(binary);
}

function encodeMonoWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeString = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(
      offset,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
  }

  return buffer;
}

async function convertBlobToWav16k(blob: Blob): Promise<{
  buffer: ArrayBuffer;
  mimeType: string;
}> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    return {
      buffer: await blob.arrayBuffer(),
      mimeType: blob.type.split(";")[0] || "audio/m4a",
    };
  }

  const audioCtx = new AudioCtx();
  try {
    const rawBuffer = await blob.arrayBuffer();
    const decoded = await audioCtx.decodeAudioData(rawBuffer.slice(0));
    const targetRate = 16000;
    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, targetLength, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const resampled = await offline.startRendering();
    const wavBuffer = encodeMonoWav(resampled.getChannelData(0), targetRate);
    return { buffer: wavBuffer, mimeType: "audio/wav" };
  } finally {
    void audioCtx.close();
  }
}

export async function startVoiceRecording(options?: {
  maxDurationMs?: number;
  onAutoStop?: (payload: RecordedAudioPayload) => void;
  onError?: (error: Error) => void;
}): Promise<VoiceRecordingSession> {
  if (!isVoiceRecordingSupported()) {
    throw new Error("Voice recording is not supported in this browser.");
  }

  const maxDurationMs = options?.maxDurationMs ?? 15000;
  const stream = await window.navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const preferredMime = selectRecorderMimeType();
  const recorder = preferredMime
    ? new MediaRecorder(stream, { mimeType: preferredMime })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  const startedAt = performance.now();
  let stopped = false;
  let cancelled = false;
  let autoStopTimer: ReturnType<typeof setTimeout> | null = null;
  let stopPromise: Promise<RecordedAudioPayload> | null = null;

  const releaseResources = () => {
    if (autoStopTimer) {
      clearTimeout(autoStopTimer);
      autoStopTimer = null;
    }
    for (const track of stream.getTracks()) {
      track.stop();
    }
  };

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const finalize = (): Promise<RecordedAudioPayload> => {
    if (stopPromise) return stopPromise;

    stopPromise = new Promise<RecordedAudioPayload>((resolve, reject) => {
      const handleStop = async () => {
        try {
          releaseResources();
          const durationMs = Math.round(performance.now() - startedAt);
          const rawMime = recorder.mimeType || preferredMime || "audio/webm";
          const baseMime = rawMime.split(";")[0]?.trim().toLowerCase() || "audio/webm";
          const blob = new Blob(chunks, { type: rawMime });

          if (NATIVE_GEMINI_WEB_MIMES.has(baseMime)) {
            const buffer = await blob.arrayBuffer();
            resolve({
              audioBase64: arrayBufferToBase64(buffer),
              mimeType: baseMime,
              durationMs,
            });
            return;
          }

          // Safari `audio/mp4` fallback -> 16 kHz mono PCM WAV
          const wav = await convertBlobToWav16k(blob);
          resolve({
            audioBase64: arrayBufferToBase64(wav.buffer),
            mimeType: wav.mimeType,
            durationMs,
          });
        } catch (err) {
          reject(
            err instanceof Error
              ? err
              : new Error("Failed to encode recorded audio.")
          );
        }
      };

      recorder.addEventListener("stop", handleStop, { once: true });
      if (recorder.state !== "inactive") {
        recorder.stop();
      } else {
        void handleStop();
      }
    });

    return stopPromise;
  };

  recorder.start(200);

  autoStopTimer = setTimeout(() => {
    if (stopped || cancelled) return;
    stopped = true;
    void finalize()
      .then((payload) => {
        if (!cancelled) {
          options?.onAutoStop?.(payload);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          options?.onError?.(
            err instanceof Error ? err : new Error("Voice recording failed.")
          );
        }
      });
  }, maxDurationMs);

  return {
    stop: async () => {
      if (cancelled) {
        throw new Error("Recording was cancelled.");
      }
      stopped = true;
      return finalize();
    },
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      stopped = true;
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // ignore if already stopped
        }
      }
      releaseResources();
    },
  };
}
