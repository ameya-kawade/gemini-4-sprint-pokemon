import { NextResponse } from "next/server";
import { NPC_BY_ID } from "@/data/npcs";
import {
  hasLlmApiKey,
  normalizeAudioMimeType,
  transcribePlayerVoiceWithGemini,
} from "@/lib/geminiClient";
import type { NpcId } from "@/types/game";

interface TranscribeRequestBody {
  audioBase64?: string;
  mimeType?: string;
  npcId?: NpcId;
}

const MAX_AUDIO_BASE64_CHARS = 5_500_000; // ~4 MB decoded

export async function POST(request: Request) {
  try {
    if (!hasLlmApiKey()) {
      return NextResponse.json(
        {
          error:
            "Configure GROQ_API_KEY (or groq_api) / GEMINI_API_KEY in .env.local to use voice dictation.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as TranscribeRequestBody;
    const { audioBase64, mimeType, npcId } = body;

    if (
      typeof audioBase64 !== "string" ||
      audioBase64.trim().length === 0 ||
      audioBase64.length > MAX_AUDIO_BASE64_CHARS
    ) {
      return NextResponse.json(
        { error: "Invalid or oversized audio payload." },
        { status: 400 }
      );
    }

    if (typeof mimeType !== "string" || !normalizeAudioMimeType(mimeType)) {
      return NextResponse.json(
        { error: `Unsupported audio format: ${String(mimeType)}` },
        { status: 400 }
      );
    }

    const npcName = npcId && npcId in NPC_BY_ID ? NPC_BY_ID[npcId].name : undefined;

    const result = await transcribePlayerVoiceWithGemini(
      audioBase64.trim(),
      mimeType,
      npcName
    );

    return NextResponse.json(result, {
      headers: {
        "Server-Timing": `gemini;dur=${result.latencyMs};desc="${result.modelUsed}"`,
        "X-Gemini-Model": result.modelUsed,
        "X-Gemini-Latency-Ms": String(result.latencyMs),
      },
    });
  } catch (err) {
    console.warn(
      "[/api/transcribe] Voice transcription failed:",
      err instanceof Error ? err.message : err
    );
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to transcribe voice input.",
      },
      { status: 500 }
    );
  }
}
