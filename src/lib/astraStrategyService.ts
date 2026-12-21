import { Type, type Schema } from "@google/genai";
import {
  PLAYABLE_POKEMON_BY_SLUG,
  PLAYABLE_POKEMON_SLUGS,
  buildDeterministicAstraStrategyPlan,
} from "@/data/battlePresets";
import { formatMartSalesSummary } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import {
  getFastThinkingConfig,
  getGeminiApiKey,
  getGeminiClient,
} from "@/lib/geminiClient";
import {
  generateGroqJson,
  getGroqApiKey,
  getGroqChatCandidateModels,
} from "@/lib/groqClient";
import type {
  AstraCounterItemFocus,
  AstraDualStrategyPlan,
  WorldState,
} from "@/types/game";

const DEFAULT_STRATEGY_MODEL = "gemini-4-neon";

const ITEM_FOCUS_ENUM: readonly AstraCounterItemFocus[] = [
  "OFFENSE_BREAK",
  "PHYSICAL_WALL",
  "SPEED_CONTROL",
  "BALANCED",
];

const ASTRA_STRATEGY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    switchTriggerSummary: {
      type: Type.STRING,
      description:
        "One short line describing when Astra abandons Plan A for Plan B (<= 115 chars).",
    },
    counterStrategy: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: "Short tactical name for Plan A (2-4 words).",
        },
        summary: {
          type: Type.STRING,
          description: "1 concise sentence describing Plan A (<= 130 chars).",
        },
        leadSlug: {
          type: Type.STRING,
          enum: [...PLAYABLE_POKEMON_SLUGS],
          description: "Best opening Pokémon slug to hard-counter the expected threat.",
        },
        aceSlug: {
          type: Type.STRING,
          enum: [...PLAYABLE_POKEMON_SLUGS],
          description: "Best closer Pokémon slug for Plan A (distinct from leadSlug).",
        },
        counterItemFocus: {
          type: Type.STRING,
          enum: [...ITEM_FOCUS_ENUM],
          description: "Item focus inside Astra's strict 3-item cap (1 heal + 2 X-Items).",
        },
        temperature: {
          type: Type.NUMBER,
          description: "Softmax temperature for Plan A (between 0.16 and 0.30).",
        },
        aggressionBoost: {
          type: Type.NUMBER,
          description: "Utility bonus for super-effective pressure (0.3 to 0.9).",
        },
      },
      required: [
        "name",
        "summary",
        "leadSlug",
        "aceSlug",
        "counterItemFocus",
        "temperature",
        "aggressionBoost",
      ],
    },
    versatileStrategy: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: "Short tactical name for Plan B (2-4 words).",
        },
        summary: {
          type: Type.STRING,
          description:
            "1 concise sentence describing how Plan B minimizes damage if the player pulls a clever surprise (<= 130 chars).",
        },
        safePivotSlug: {
          type: Type.STRING,
          enum: [...PLAYABLE_POKEMON_SLUGS],
          description:
            "Resilient pivot Pokémon slug for Plan B (distinct from leadSlug and aceSlug).",
        },
        temperature: {
          type: Type.NUMBER,
          description: "Softmax temperature for Plan B (between 0.24 and 0.42).",
        },
        damageMinimizationBoost: {
          type: Type.NUMBER,
          description: "Utility bonus for defensive pivots/debuffs (1.0 to 1.9).",
        },
        neutralCoverageBoost: {
          type: Type.NUMBER,
          description: "Utility bonus for reliable neutral coverage (0.5 to 1.2).",
        },
      },
      required: [
        "name",
        "summary",
        "safePivotSlug",
        "temperature",
        "damageMinimizationBoost",
        "neutralCoverageBoost",
      ],
    },
  },
  required: ["switchTriggerSummary", "counterStrategy", "versatileStrategy"],
};

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const num = typeof val === "number" && Number.isFinite(val) ? val : fallback;
  return Math.round(Math.max(min, Math.min(max, num)) * 100) / 100;
}

function getStrategyCandidateModels(): string[] {
  const primary =
    process.env.GEMINI_STRATEGY_MODEL?.trim() || DEFAULT_STRATEGY_MODEL;
  return Array.from(
    new Set([
      primary,
      "gemini-4-neon",
      "gemini-4-hydrogen",
      "gemini-4-carbon",
      "gemini-helium",
    ])
  );
}

/**
 * Generates Leader Astra's dual battle strategy plan using Gemini 4:
 * - Plan A (`counterStrategy`): hard counter based on peer-trust-selected intel + anonymized Mart sales.
 * - Plan B (`versatileStrategy`): damage-minimizing contingency switched to mid-battle on clever player plays.
 *
 * STRICT EPISTEMIC BOUNDARY: Never passes `world.inventory` or `world.squad`.
 * Clerk Maya's Mart sales are strictly aggregate items sold (buyer unconfirmed).
 */
export async function generateAstraDualStrategyWithGemini(
  world: WorldState
): Promise<{
  plan: AstraDualStrategyPlan;
  modelUsed: string;
  latencyMs: number;
}> {
  const fallback = buildDeterministicAstraStrategyPlan(world);
  const groqKey = getGroqApiKey();
  const apiKey = getGeminiApiKey();
  if (!groqKey && !apiKey) {
    return {
      plan: fallback,
      modelUsed: fallback.modelUsed,
      latencyMs: 0,
    };
  }

  const ai = apiKey ? getGeminiClient(apiKey) : null;
  const astraState = world.npcs["npc-astra"];
  const lastRumor = astraState?.lastUsedRumor;
  const trustedInformant = lastRumor?.sourceNpc ?? null;
  const informantTrustScore =
    trustedInformant && astraState?.peerTrust
      ? astraState.peerTrust[trustedInformant] ?? null
      : null;

  const martSalesSummary = formatMartSalesSummary(world.martSalesLedger);
  const scoutingSummary =
    astraState?.knownPlayerBattleProfile?.summary ?? "No prior battle scouting yet.";

  const prompt = [
    "You are Leader Astra's tactical Gym battle planner in the Gen 3 GBA game 'Badge & Bluff'.",
    "Design TWO distinct battle strategies for Astra's 3-Pokémon Gym team (hard cap: 3 items total, 1 Super Potion + 2 X-Items, 0 Revives).",
    "",
    "[EPISTEMICALLY SCOPED INTEL AVAILABLE TO ASTRA]",
    `- Trusted informant: ${trustedInformant ? `${NPC_BY_ID[trustedInformant].name} (peer trust: ${informantTrustScore ?? 50}/100, kind: ${lastRumor?.kind})` : "None (default Gym opener)"}`,
    `- Expected element to counter: ${world.gymCounterLead} lead countering ${lastRumor?.claimedElement ?? fallback.counterStrategy.targetElementCountered}`,
    `- Scouted player battle profile: ${scoutingSummary}`,
    `- Clerk Maya's ANONYMIZED Supply Mart shelf sales (ONLY aggregate items sold — Maya does NOT know whether the challenger actually bought them): ${martSalesSummary}`,
    "",
    "[AVAILABLE POKÉMON ROSTER (pick 3 DISTINCT slugs)]",
    PLAYABLE_POKEMON_SLUGS.map((slug) => {
      const m = PLAYABLE_POKEMON_BY_SLUG[slug]!;
      return `- ${slug} (${m.types.join("/")}, Lv${m.level}, strong vs ${m.strongAgainst})`;
    }).join("\n"),
    "",
    "[REQUIREMENTS]",
    "1. `counterStrategy` (Plan A): Hard counter to the expected element/playstyle and Mart-sold trends (leadSlug + aceSlug + counterItemFocus).",
    "2. `versatileStrategy` (Plan B): Adaptive damage-minimizing contingency (safePivotSlug distinct from leadSlug & aceSlug) if the player pulls something clever, pivots, or overwhelms Plan A.",
    "3. Keep all names 2–4 words and summaries <= 130 chars.",
  ].join("\n");

  const strategyCandidates: string[] = [
    ...(groqKey ? ["__groq__"] : []),
    ...(ai ? getStrategyCandidateModels() : []),
  ];
  let lastErr: unknown;
  for (const candidateModel of strategyCandidates) {
    try {
      let rawText: string;
      let modelName: string;
      let latencyMs: number;
      if (candidateModel === "__groq__" && groqKey) {
        const res = await generateGroqJson({
          apiKey: groqKey,
          userPrompt: prompt,
          jsonSchemaHint: JSON.stringify({
            switchTriggerSummary: "string (<= 115 chars)",
            counterStrategy: {
              name: "string (2-4 words)",
              summary: "string (<= 130 chars)",
              leadSlug: [...PLAYABLE_POKEMON_SLUGS],
              aceSlug: [...PLAYABLE_POKEMON_SLUGS],
              counterItemFocus: [...ITEM_FOCUS_ENUM],
              temperature: "number 0.1-1.0",
              aggressionBoost: "number 0-0.5",
            },
            versatileStrategy: {
              name: "string (2-4 words)",
              summary: "string (<= 130 chars)",
              safePivotSlug: [...PLAYABLE_POKEMON_SLUGS],
              temperature: "number 0.1-1.0",
              damageMinimizationBoost: "number 0-0.5",
              neutralCoverageBoost: "number 0-0.5",
            },
          }),
          candidateModels: getGroqChatCandidateModels(
            process.env.GROQ_STRATEGY_MODEL
          ),
          maxTokens: 768,
          temperature: 0.4,
        });
        rawText = res.text;
        modelName = res.modelUsed;
        latencyMs = res.latencyMs;
      } else {
        modelName = candidateModel;
        const startedAt = performance.now();
        const response = await ai!.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: ASTRA_STRATEGY_SCHEMA,
            thinkingConfig: getFastThinkingConfig(modelName),
          },
        });
        latencyMs = Math.round(performance.now() - startedAt);
        if (!response.text) {
          throw new Error(`Empty strategy response from ${modelName}`);
        }
        rawText = response.text;
      }

      const raw = JSON.parse(rawText) as {
        switchTriggerSummary?: string;
        counterStrategy?: {
          name?: string;
          summary?: string;
          leadSlug?: string;
          aceSlug?: string;
          counterItemFocus?: string;
          temperature?: number;
          aggressionBoost?: number;
        };
        versatileStrategy?: {
          name?: string;
          summary?: string;
          safePivotSlug?: string;
          temperature?: number;
          damageMinimizationBoost?: number;
          neutralCoverageBoost?: number;
        };
      };

      const validSlug = (candidate: string | undefined, fb: string): string =>
        candidate && candidate in PLAYABLE_POKEMON_BY_SLUG ? candidate : fb;

      const leadSlug = validSlug(
        raw.counterStrategy?.leadSlug,
        fallback.counterStrategy.leadSlug
      );
      let safePivotSlug = validSlug(
        raw.versatileStrategy?.safePivotSlug,
        fallback.versatileStrategy.safePivotSlug
      );
      if (safePivotSlug === leadSlug) {
        safePivotSlug =
          PLAYABLE_POKEMON_SLUGS.find((s) => s !== leadSlug) ?? "lapras";
      }
      let aceSlug = validSlug(
        raw.counterStrategy?.aceSlug,
        fallback.counterStrategy.aceSlug
      );
      if (aceSlug === leadSlug || aceSlug === safePivotSlug) {
        aceSlug =
          PLAYABLE_POKEMON_SLUGS.find(
            (s) => s !== leadSlug && s !== safePivotSlug
          ) ?? "venusaur";
      }

      const rawFocus = raw.counterStrategy?.counterItemFocus;
      const counterItemFocus: AstraCounterItemFocus = ITEM_FOCUS_ENUM.includes(
        rawFocus as AstraCounterItemFocus
      )
        ? (rawFocus as AstraCounterItemFocus)
        : fallback.counterStrategy.counterItemFocus;

      const plan: AstraDualStrategyPlan = {
        id: `astra-plan-g4-${Date.now()}`,
        generatedAt: new Date().toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        source: "gemini-4",
        modelUsed: modelName,
        trustedInformant,
        informantTrustScore,
        martSalesVersion: world.martSalesVersion ?? 0,
        martSalesSummary,
        switchTriggerSummary: (
          raw.switchTriggerSummary?.trim() || fallback.switchTriggerSummary
        ).slice(0, 140),
        counterStrategy: {
          name: (
            raw.counterStrategy?.name?.trim() || fallback.counterStrategy.name
          ).slice(0, 48),
          summary: (
            raw.counterStrategy?.summary?.trim() ||
            fallback.counterStrategy.summary
          ).slice(0, 160),
          leadSlug,
          aceSlug,
          targetElementCountered: fallback.counterStrategy.targetElementCountered,
          counterItemFocus,
          temperature: clampNum(
            raw.counterStrategy?.temperature,
            fallback.counterStrategy.temperature,
            0.16,
            0.3
          ),
          aggressionBoost: clampNum(
            raw.counterStrategy?.aggressionBoost,
            fallback.counterStrategy.aggressionBoost,
            0.3,
            0.9
          ),
        },
        versatileStrategy: {
          name: (
            raw.versatileStrategy?.name?.trim() ||
            fallback.versatileStrategy.name
          ).slice(0, 48),
          summary: (
            raw.versatileStrategy?.summary?.trim() ||
            fallback.versatileStrategy.summary
          ).slice(0, 160),
          safePivotSlug,
          temperature: clampNum(
            raw.versatileStrategy?.temperature,
            fallback.versatileStrategy.temperature,
            0.24,
            0.42
          ),
          damageMinimizationBoost: clampNum(
            raw.versatileStrategy?.damageMinimizationBoost,
            fallback.versatileStrategy.damageMinimizationBoost,
            1.0,
            1.9
          ),
          neutralCoverageBoost: clampNum(
            raw.versatileStrategy?.neutralCoverageBoost,
            fallback.versatileStrategy.neutralCoverageBoost,
            0.5,
            1.2
          ),
          earlyHealThreshold: 0.52,
          switchHpLossThreshold: 0.38,
        },
      };

      return { plan, modelUsed: modelName, latencyMs };
    } catch (err) {
      lastErr = err;
    }
  }

  console.warn(
    "[astraStrategyService] Gemini 4 strategy generation failed, using deterministic fallback:",
    lastErr instanceof Error ? lastErr.message : lastErr
  );
  return {
    plan: fallback,
    modelUsed: fallback.modelUsed,
    latencyMs: 0,
  };
}
