import { NextResponse } from "next/server";
import { NPC_BY_ID } from "@/data/npcs";
import {
  generateGeminiTurnProposal,
  hasLlmApiKey,
} from "@/lib/geminiClient";
import { validateTurnProposal } from "@/lib/guardrailValidator";
import { buildMockProposal, formatClock } from "@/lib/mockTurnService";
import { executeValidatedTurn } from "@/lib/transactionExecutor";
import type { NpcId, WorldState } from "@/types/game";

interface TurnRequestBody {
  world?: WorldState;
  npcId?: NpcId;
  playerMessage?: string;
  lastNpcMessage?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TurnRequestBody;
    const { world, npcId, playerMessage, lastNpcMessage } = body;

    if (
      !world ||
      !npcId ||
      !(npcId in NPC_BY_ID) ||
      typeof playerMessage !== "string" ||
      !playerMessage.trim()
    ) {
      return NextResponse.json(
        { error: "Invalid turn request payload." },
        { status: 400 }
      );
    }

    const trimmed = playerMessage.trim().slice(0, 400);
    const sanitizedLastNpcMessage =
      typeof lastNpcMessage === "string" && lastNpcMessage.trim()
        ? lastNpcMessage.trim().slice(0, 300)
        : undefined;
    const timestamp = formatClock();

    if (hasLlmApiKey()) {
      try {
        const { proposal, modelUsed, latencyMs } =
          await generateGeminiTurnProposal(
            world,
            npcId,
            trimmed,
            timestamp,
            sanitizedLastNpcMessage
          );
        const validation = validateTurnProposal(
          world,
          npcId,
          proposal,
          timestamp
        );
        const result = executeValidatedTurn(
          world,
          npcId,
          trimmed,
          proposal,
          validation,
          timestamp,
          { source: "gemini-4", modelUsed }
        );
        return NextResponse.json(result, {
          headers: {
            "Server-Timing": `gemini;dur=${latencyMs};desc="${modelUsed}"`,
            "X-Gemini-Model": modelUsed,
            "X-Gemini-Latency-Ms": String(latencyMs),
          },
        });
      } catch (err) {
        console.warn(
          "[/api/turn] Gemini 4 call failed, falling back to deterministic mock:",
          err instanceof Error ? err.message : err
        );
      }
    }

    const fallbackProposal = buildMockProposal(
      world,
      npcId,
      trimmed,
      timestamp,
      sanitizedLastNpcMessage
    );
    const validation = validateTurnProposal(
      world,
      npcId,
      fallbackProposal,
      timestamp
    );
    const fallbackResult = executeValidatedTurn(
      world,
      npcId,
      trimmed,
      fallbackProposal,
      validation,
      timestamp,
      { source: "mock-fallback", modelUsed: "deterministic-mock" }
    );

    return NextResponse.json(fallbackResult);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to process NPC turn.",
      },
      { status: 500 }
    );
  }
}
