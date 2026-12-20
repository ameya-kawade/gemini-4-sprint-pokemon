import { NextResponse } from "next/server";
import { generateAstraDualStrategyWithGemini } from "@/lib/astraStrategyService";
import type { WorldState } from "@/types/game";

interface AstraStrategyRequestBody {
  world?: WorldState;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AstraStrategyRequestBody;
    if (!body.world) {
      return NextResponse.json(
        { error: "Missing world state." },
        { status: 400 }
      );
    }

    const { plan, modelUsed, latencyMs } =
      await generateAstraDualStrategyWithGemini(body.world);

    return NextResponse.json(
      { plan, modelUsed, latencyMs },
      {
        headers: {
          "Server-Timing": `gemini;dur=${latencyMs};desc="${modelUsed}"`,
          "X-Gemini-Model": modelUsed,
          "X-Gemini-Latency-Ms": String(latencyMs),
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate Astra dual strategy.",
      },
      { status: 500 }
    );
  }
}
