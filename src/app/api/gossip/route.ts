import { NextResponse } from "next/server";
import {
  generateGeminiGossipQuotes,
  getGeminiApiKey,
} from "@/lib/geminiClient";
import { runMockGossipWave } from "@/lib/mockGossipService";
import type { GossipWaveResult, WorldState } from "@/types/game";

interface GossipRequestBody {
  world?: WorldState;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as GossipRequestBody;
    if (!body.world) {
      return NextResponse.json(
        { error: "Missing world state." },
        { status: 400 }
      );
    }

    // Run deterministic base wave first so counter-lead & price math never drift
    const deterministic = runMockGossipWave(body.world);

    if (
      body.world.pendingRumorSeeds.length > 0 &&
      getGeminiApiKey() &&
      deterministic.handoffs.length === 4
    ) {
      const latestSeed =
        body.world.pendingRumorSeeds[body.world.pendingRumorSeeds.length - 1];
      try {
        const quotes = await generateGeminiGossipQuotes(body.world, latestSeed);
        const enrichedHandoffs = [
          { ...deterministic.handoffs[0], distortedQuote: quotes.astraQuote },
          { ...deterministic.handoffs[1], distortedQuote: quotes.mayaQuote },
          { ...deterministic.handoffs[2], distortedQuote: quotes.cedarQuote },
          {
            ...deterministic.handoffs[3],
            distortedQuote: quotes.astraFollowupQuote,
          },
        ];

        const enrichedWorld: WorldState = {
          ...deterministic.world,
          gymCounterReason: quotes.astraQuote,
          lastHandoffs: enrichedHandoffs,
          npcs: {
            ...deterministic.world.npcs,
            "npc-astra": {
              ...deterministic.world.npcs["npc-astra"],
              heardRumors: [
                quotes.astraQuote,
                ...body.world.npcs["npc-astra"].heardRumors,
              ].slice(0, 6),
            },
            "npc-maya": {
              ...deterministic.world.npcs["npc-maya"],
              heardRumors: [
                quotes.mayaQuote,
                ...body.world.npcs["npc-maya"].heardRumors,
              ].slice(0, 6),
            },
            "npc-cedar": {
              ...deterministic.world.npcs["npc-cedar"],
              heardRumors: [
                quotes.cedarQuote,
                ...body.world.npcs["npc-cedar"].heardRumors,
              ].slice(0, 6),
            },
          },
        };

        const liveResult: GossipWaveResult = {
          ...deterministic,
          world: enrichedWorld,
          handoffs: enrichedHandoffs,
          source: "gemini-4",
          modelUsed: quotes.modelUsed,
        };
        return NextResponse.json(liveResult, {
          headers: {
            "Server-Timing": `gemini;dur=${quotes.latencyMs};desc="${quotes.modelUsed}"`,
            "X-Gemini-Model": quotes.modelUsed,
            "X-Gemini-Latency-Ms": String(quotes.latencyMs),
          },
        });
      } catch (err) {
        console.warn(
          "[/api/gossip] Gemini 4 gossip generation failed, using deterministic quotes:",
          err instanceof Error ? err.message : err
        );
      }
    }

    return NextResponse.json({
      ...deterministic,
      source: "mock-fallback",
      modelUsed: "deterministic-mock",
    } satisfies GossipWaveResult);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to run town gossip wave.",
      },
      { status: 500 }
    );
  }
}
