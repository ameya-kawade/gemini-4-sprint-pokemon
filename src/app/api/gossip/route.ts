import { NextResponse } from "next/server";
import { generateAstraDualStrategyWithGemini } from "@/lib/astraStrategyService";
import {
  generateGeminiGossipQuotes,
  getGeminiApiKey,
} from "@/lib/geminiClient";
import { runMockGossipWave } from "@/lib/mockGossipService";
import type { GossipWaveResult, NpcId, WorldState } from "@/types/game";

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

    // Run deterministic base wave first so trust scores, counter-lead, & price math never drift
    const deterministic = runMockGossipWave(body.world);
    const hasMartSales = Object.values(
      deterministic.world.martSalesLedger ?? {}
    ).some((v) => v > 0);

    if (
      getGeminiApiKey() &&
      (deterministic.handoffs.length > 0 || hasMartSales)
    ) {
      const miloSeed = [...body.world.pendingRumorSeeds]
        .reverse()
        .find((s) => s.originNpc === "npc-milo");
      const primarySeed =
        miloSeed ??
        body.world.pendingRumorSeeds[body.world.pendingRumorSeeds.length - 1];

      try {
        const shouldQuoteHops =
          Boolean(primarySeed) && deterministic.handoffs.length > 0;

        const [quotesResult, strategyResult] = await Promise.all([
          shouldQuoteHops
            ? generateGeminiGossipQuotes(
                body.world,
                primarySeed!,
                deterministic.handoffs.map((h) => ({
                  from: h.from,
                  to: h.to,
                  distortionBias: h.distortionBias,
                  claimedElement: h.claimedElement,
                  effectSummary: h.effectSummary,
                }))
              ).catch((err) => {
                console.warn(
                  "[/api/gossip] Gemini gossip quote generation failed:",
                  err instanceof Error ? err.message : err
                );
                return null;
              })
            : Promise.resolve(null),
          generateAstraDualStrategyWithGemini(deterministic.world).catch(
            (err) => {
              console.warn(
                "[/api/gossip] Gemini 4 Astra dual strategy generation failed:",
                err instanceof Error ? err.message : err
              );
              return null;
            }
          ),
        ]);

        const enrichedHandoffs = quotesResult
          ? deterministic.handoffs.map((hop, idx) => ({
              ...hop,
              distortedQuote: quotesResult.hopQuotes[idx] || hop.distortedQuote,
            }))
          : deterministic.handoffs;

        const nextNpcs = { ...deterministic.world.npcs };
        let nextGymReason = deterministic.world.gymCounterReason;

        if (quotesResult) {
          for (const hop of enrichedHandoffs) {
            const targetId: NpcId = hop.to;
            const prevHeard = body.world.npcs[targetId]?.heardRumors ?? [];
            if (targetId === "npc-astra" && hop.distortedQuote) {
              nextGymReason = hop.distortedQuote;
            }
            nextNpcs[targetId] = {
              ...nextNpcs[targetId],
              heardRumors: [hop.distortedQuote, ...prevHeard].slice(0, 6),
            };

            if (
              targetId === "npc-orin" &&
              nextNpcs["npc-orin"].reliableRumors?.length
            ) {
              const top = nextNpcs["npc-orin"].reliableRumors[0]!;
              if (
                top.originNpc === hop.from &&
                top.claimedElement === hop.claimedElement
              ) {
                nextNpcs["npc-orin"] = {
                  ...nextNpcs["npc-orin"],
                  reliableRumors: [
                    { ...top, summary: hop.distortedQuote },
                    ...nextNpcs["npc-orin"].reliableRumors.slice(1),
                  ],
                };
              }
            }
          }
        }

        const enrichedWorld: WorldState = {
          ...deterministic.world,
          gymCounterReason: nextGymReason,
          astraStrategyPlan:
            strategyResult?.plan ?? deterministic.world.astraStrategyPlan,
          lastHandoffs: enrichedHandoffs,
          npcs: nextNpcs,
        };

        const modelUsed =
          strategyResult?.modelUsed ??
          quotesResult?.modelUsed ??
          "deterministic-mock";
        const latencyMs = Math.max(
          strategyResult?.latencyMs ?? 0,
          quotesResult?.latencyMs ?? 0
        );

        const liveResult: GossipWaveResult = {
          ...deterministic,
          world: enrichedWorld,
          handoffs: enrichedHandoffs,
          source:
            strategyResult?.plan.source === "gemini-4" || quotesResult
              ? "gemini-4"
              : "mock-fallback",
          modelUsed,
        };
        return NextResponse.json(liveResult, {
          headers: {
            "Server-Timing": `gemini;dur=${latencyMs};desc="${modelUsed}"`,
            "X-Gemini-Model": modelUsed,
            "X-Gemini-Latency-Ms": String(latencyMs),
          },
        });
      } catch (err) {
        console.warn(
          "[/api/gossip] Gemini enrichment failed, using deterministic:",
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
