const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

export const DEFAULT_GROQ_CHAT_MODEL = "openai/gpt-oss-20b";
export const DEFAULT_GROQ_TRANSCRIBE_MODEL = "whisper-large-v3-turbo";

export function getGroqApiKey(): string | null {
  const key =
    process.env.GROQ_API_KEY?.trim() || process.env.groq_api?.trim() || "";
  return key.length > 0 ? key : null;
}

export function getGroqChatCandidateModels(envOverride?: string): string[] {
  const primary =
    envOverride?.trim() ||
    process.env.GROQ_MODEL?.trim() ||
    DEFAULT_GROQ_CHAT_MODEL;
  return Array.from(new Set([primary, "openai/gpt-oss-20b"]));
}

export interface GroqJsonOptions {
  apiKey: string;
  systemInstruction?: string;
  userPrompt: string;
  messages?: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  jsonSchemaHint?: string;
  candidateModels?: string[];
  maxTokens?: number;
  temperature?: number;
}

export interface GroqJsonResult {
  text: string;
  modelUsed: string;
  latencyMs: number;
}

export async function generateGroqJson(
  options: GroqJsonOptions
): Promise<GroqJsonResult> {
  const models = options.candidateModels ?? getGroqChatCandidateModels();
  const baseMessages: Array<{
    role: "system" | "user" | "assistant";
    content: string;
  }> = [];

  const systemParts: string[] = [];
  if (options.systemInstruction?.trim()) {
    systemParts.push(options.systemInstruction.trim());
  }
  systemParts.push(
    "You MUST respond with a single valid JSON object only. No markdown fences, no commentary."
  );
  if (options.jsonSchemaHint?.trim()) {
    systemParts.push(`Required JSON shape:\n${options.jsonSchemaHint.trim()}`);
  }
  baseMessages.push({ role: "system", content: systemParts.join("\n\n") });

  if (options.messages?.length) {
    baseMessages.push(...options.messages);
  } else {
    baseMessages.push({ role: "user", content: options.userPrompt });
  }

  let lastErr: unknown;
  for (const modelName of models) {
    try {
      const startedAt = performance.now();
      const isGptOss = modelName.toLowerCase().includes("gpt-oss");
      const tokenBudget = isGptOss
        ? Math.max(options.maxTokens ?? 1024, 1024)
        : (options.maxTokens ?? 1024);

      const requestBody: Record<string, unknown> = {
        model: modelName,
        messages: baseMessages,
        response_format: { type: "json_object" },
        max_completion_tokens: tokenBudget,
        temperature: options.temperature ?? 0.4,
      };
      if (isGptOss) {
        requestBody.reasoning_effort = "low";
      }

      const res = await fetch(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          "Content-Type": "application/json",
          "User-Agent": "badge-and-bluff/1.0",
        },
        body: JSON.stringify(requestBody),
      });
      const latencyMs = Math.round(performance.now() - startedAt);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(
          `Groq ${modelName} HTTP ${res.status}: ${errText.slice(0, 220)}`
        );
      }

      const payload = (await res.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const rawContent = payload.choices?.[0]?.message?.content?.trim() ?? "";
      const text = rawContent
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      if (!text) {
        throw new Error(`Empty JSON response from Groq ${modelName}`);
      }

      // Sanity-check JSON parses cleanly before returning
      JSON.parse(text);
      return { text, modelUsed: modelName, latencyMs };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("Groq JSON generation failed.");
}

const MIME_TO_EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/mp3": "mp3",
  "audio/mpeg": "mp3",
  "audio/m4a": "m4a",
  "audio/aac": "aac",
  "audio/opus": "opus",
  "audio/flac": "flac",
};

export async function transcribeAudioWithGroq(
  apiKey: string,
  audioBase64: string,
  normalizedMime: string,
  promptHint?: string
): Promise<{ transcript: string; modelUsed: string; latencyMs: number }> {
  const modelName =
    process.env.GROQ_TRANSCRIBE_MODEL?.trim() || DEFAULT_GROQ_TRANSCRIBE_MODEL;
  const buffer = Buffer.from(audioBase64, "base64");
  const ext = MIME_TO_EXT[normalizedMime] ?? "webm";
  const form = new FormData();
  form.append(
    "file",
    new Blob([buffer], { type: normalizedMime }),
    `voice.${ext}`
  );
  form.append("model", modelName);
  form.append("response_format", "json");
  if (promptHint?.trim()) {
    form.append("prompt", promptHint.trim().slice(0, 500));
  }

  const startedAt = performance.now();
  const res = await fetch(GROQ_TRANSCRIBE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "User-Agent": "badge-and-bluff/1.0",
    },
    body: form,
  });
  const latencyMs = Math.round(performance.now() - startedAt);

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Groq Whisper HTTP ${res.status}: ${errText.slice(0, 220)}`
    );
  }

  const data = (await res.json()) as { text?: string };
  return {
    transcript: (data.text ?? "").trim().slice(0, 400),
    modelUsed: modelName,
    latencyMs,
  };
}
