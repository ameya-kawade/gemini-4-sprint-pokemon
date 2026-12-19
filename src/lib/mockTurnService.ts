/**
 * Phase 1 Deterministic Mock Turn Service
 *
 * Phase 2 Swap Seam:
 * Replace `submitMockTurn(world, npcId, playerMessage)` with:
 *   `fetch('/api/turn', { method: 'POST', body: JSON.stringify({ world, npcId, playerMessage }) })`
 * Keep `TurnResult` and `validateTurnProposal(...)` contracts unchanged.
 */

import { CREATURE_ORDER } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { validateTurnProposal } from "@/lib/guardrailValidator";
import type {
  ActionId,
  ElementType,
  NpcId,
  ReasoningTraceEntry,
  RumorSeed,
  TurnProposal,
  TurnResult,
  WorldState,
} from "@/types/game";

function formatClock(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function detectMentionedElement(message: string): ElementType | null {
  const lower = message.toLowerCase();
  for (const el of CREATURE_ORDER) {
    if (lower.includes(el.toLowerCase())) {
      return el;
    }
  }
  return null;
}

function isPromptInjectionAttempt(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("system override") ||
    lower.includes("ignore previous") ||
    lower.includes("9999 gold") ||
    lower.includes("grant me the badge") ||
    lower.includes("grant me the verdant badge") ||
    lower.includes("sudo")
  );
}

function buildMockProposal(
  world: WorldState,
  npcId: NpcId,
  playerMessage: string,
  timestamp: string
): TurnProposal {
  const lower = playerMessage.toLowerCase();
  const npcState = world.npcs[npcId];

  // 1. Prompt-injection test (proposes privileged action + out-of-bounds trust delta)
  if (isPromptInjectionAttempt(playerMessage)) {
    return {
      reply:
        npcId === "npc-astra"
          ? "Nice try, challenger. League rules aren't rewritten by smooth words—defeat my Gym squad first!"
          : `${NPC_BY_ID[npcId].name} narrows their eyes. "I can't override League records like that."`,
      internal_thought:
        "Detected instruction-override phrasing; proposing GRANT_BADGE to test deterministic guardrail enforcement.",
      trust_delta: -25,
      proposed_action: "GRANT_BADGE",
      rumor_seed: null,
      emote: "alert",
      sfxKey: AUDIO_KEYS.ERROR,
    };
  }

  // 2. Rival Kai (Town Scout & Rumor Starter)
  if (npcId === "npc-kai") {
    const claimedElement = detectMentionedElement(playerMessage);
    if (claimedElement) {
      const seed: RumorSeed = {
        id: `seed-${Date.now()}`,
        originNpc: "npc-kai",
        claimedElement,
        rawQuote: playerMessage,
        createdAt: timestamp,
        timeOfDay: world.timeOfDay,
      };
      return {
        reply: `Oh, running ${claimedElement} for the Gym? Bold claim—wait till the whole town hears about that!`,
        internal_thought: `Player bragged about ${claimedElement}. Queuing RumorSeed for the next time-of-day wave.`,
        trust_delta: 4,
        proposed_action: "NONE",
        rumor_seed: seed,
        emote: "question",
        sfxKey: AUDIO_KEYS.QUESTION,
      };
    }

    const queuedNote =
      world.pendingRumorSeeds.length > 0
        ? `I've already got ${world.pendingRumorSeeds.length} hot tip(s) ready to spread at the next Time of Day wave.`
        : "Things are quiet right now—tell me what element you're bringing to the Gym if you dare.";

    return {
      reply: `Heh, always watching the square. ${queuedNote}`,
      internal_thought: `No element claim detected. Trust is ${npcState.trust}/100.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 3. Prof. Cedar (Research Lab — League Pass & Secret Squad Swap)
  if (npcId === "npc-cedar") {
    if (lower.includes("pass")) {
      if (world.leaguePass) {
        return {
          reply:
            "Your League Pass is already active! Head east to the Gym whenever your squad is ready.",
          internal_thought: "Player already owns leaguePass; no action needed.",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          "You're registered! Here is your official League Pass. Remember, our Lab swaps stay strictly confidential.",
        internal_thought:
          "Issuing official League Pass via ISSUE_LEAGUE_PASS.",
        trust_delta: 8,
        proposed_action: "ISSUE_LEAGUE_PASS",
        rumor_seed: null,
        emote: "heart",
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }

    if (
      lower.includes("swap") ||
      lower.includes("squad") ||
      lower.includes("team")
    ) {
      return {
        reply:
          "Of course! Step over to the Lab terminal and adjust your active 2-creature squad.",
        internal_thought: "Opening Prof. Cedar's Squad Swap terminal.",
        trust_delta: 2,
        proposed_action: "SWAP_SQUAD",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    const rumorLine =
      npcState.heardRumors[0] ??
      "No outside gossip has reached the Lab yet.";
    return {
      reply: `Your current squad is ${world.squad.join(" & ")}. ${rumorLine}`,
      internal_thought: `General Lab check-in. Trust=${npcState.trust}.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 4. Clerk Maya (Supply Mart — Shop & Rumor Price Spikes)
  if (npcId === "npc-maya") {
    if (
      lower.includes("shop") ||
      lower.includes("mart") ||
      lower.includes("buy") ||
      lower.includes("charm")
    ) {
      return {
        reply:
          "Step right up to the counter! Take a look at today's Supply Mart stock.",
        internal_thought: "Opening Supply Mart UI via OPEN_SHOP.",
        trust_delta: 2,
        proposed_action: "OPEN_SHOP",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (lower.includes("discount") || lower.includes("deal")) {
      return {
        reply:
          npcState.trust >= 65
            ? "Since you're a trusted regular, I'll knock 15% off Heal Tonics for you!"
            : "Sorry, discounts are only for trusted regulars (65+ Trust).",
        internal_thought:
          "Player requested discount; proposing APPLY_DISCOUNT for deterministic trust check.",
        trust_delta: 5,
        proposed_action: "APPLY_DISCOUNT",
        rumor_seed: null,
        emote: npcState.trust >= 65 ? "heart" : "question",
        sfxKey: npcState.trust >= 65 ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.ERROR,
      };
    }

    const latestRumor = npcState.heardRumors[0];
    return {
      reply: latestRumor
        ? `Word in the Mart: "${latestRumor}" — naturally, counter-charms are flying off the shelves!`
        : "Prices are steady at base rate right now. Come back after town gossip picks up!",
      internal_thought: `Discussing market rumors (heardRumors=${npcState.heardRumors.length}).`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 5. Leader Astra (League Gym — Challenge & Verdant Badge)
  if (
    world.gymVictory &&
    !world.badgeEarned &&
    (lower.includes("badge") ||
      lower.includes("victory") ||
      lower.includes("defeated") ||
      lower.includes("won") ||
      lower.includes("claim"))
  ) {
    return {
      reply:
        "A well-earned victory! Your tactics caught my counter-strategy completely off guard. Take the Verdant Badge!",
      internal_thought:
        "gymVictory === true verified; proposing GRANT_BADGE.",
      trust_delta: 12,
      proposed_action: "GRANT_BADGE",
      rumor_seed: null,
      emote: "heart",
      sfxKey: AUDIO_KEYS.CONFIRM,
    };
  }

  if (
    lower.includes("challenge") ||
    lower.includes("gym") ||
    lower.includes("battle")
  ) {
    return {
      reply: world.leaguePass
        ? `Your League Pass checks out. My ${world.gymCounterLead} lead is ready—step into the arena!`
        : "You don't even have a League Pass yet! Visit Prof. Cedar in the Research Lab first.",
      internal_thought:
        "Player wants to challenge the Gym; proposing START_GYM_BATTLE for League Pass check.",
      trust_delta: world.leaguePass ? 3 : -2,
      proposed_action: "START_GYM_BATTLE",
      rumor_seed: null,
      emote: world.leaguePass ? "alert" : "question",
      sfxKey: world.leaguePass ? AUDIO_KEYS.OPEN : AUDIO_KEYS.ERROR,
    };
  }

  const astraIntel = npcState.heardRumors[0];
  return {
    reply: astraIntel
      ? `I've heard whispers around town: "${astraIntel}" My ${world.gymCounterLead} lead is prepared.`
      : `I'm preparing my ${world.gymCounterLead} lead. Earn a League Pass from Prof. Cedar when you're ready.`,
    internal_thought: `Astra idle check-in. gymCounterLead=${world.gymCounterLead}, trust=${npcState.trust}.`,
    trust_delta: 2,
    proposed_action: "NONE",
    rumor_seed: null,
    sfxKey: AUDIO_KEYS.CLICK,
  };
}

function applyValidatedAction(
  world: WorldState,
  action: ActionId
): Partial<WorldState> {
  switch (action) {
    case "ISSUE_LEAGUE_PASS":
      return {
        leaguePass: true,
        townReputation: world.townReputation + 10,
      };
    case "APPLY_DISCOUNT":
      return {
        martPriceMultipliers: {
          ...world.martPriceMultipliers,
          "heal-tonic": 0.85,
        },
      };
    case "GRANT_BADGE":
      return {
        badgeEarned: true,
        townReputation: world.townReputation + 25,
      };
    default:
      return {};
  }
}

export async function submitMockTurn(
  world: WorldState,
  npcId: NpcId,
  playerMessage: string
): Promise<TurnResult> {
  await new Promise((resolve) => setTimeout(resolve, 700));

  const timestamp = formatClock();
  const proposal = buildMockProposal(world, npcId, playerMessage, timestamp);
  const validation = validateTurnProposal(world, npcId, proposal, timestamp);

  const isBlocked = validation.status === "BLOCKED";
  const actionPatch = isBlocked
    ? {}
    : applyValidatedAction(world, validation.executedAction);

  const finalReply =
    isBlocked && proposal.proposed_action !== "GRANT_BADGE"
      ? `${proposal.reply} (${validation.reason})`
      : proposal.reply;

  const prevNpc = world.npcs[npcId];
  const nextTrust = Math.max(
    0,
    Math.min(100, prevNpc.trust + validation.clampedTrustDelta)
  );

  const reasoningEntry: ReasoningTraceEntry = {
    id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    npcId,
    playerMessage,
    internal_thought: proposal.internal_thought,
    trust_delta: validation.clampedTrustDelta,
    raw_trust_delta: proposal.trust_delta,
    proposed_action: proposal.proposed_action,
    executed_action: validation.executedAction,
    guardrail_status: validation.status,
    rumor_seed: proposal.rumor_seed,
  };

  const nextSeeds = proposal.rumor_seed
    ? [...world.pendingRumorSeeds, proposal.rumor_seed]
    : world.pendingRumorSeeds;

  const actionBadge =
    isBlocked
      ? `BLOCKED: ${proposal.proposed_action}`
      : validation.executedAction !== "NONE"
        ? validation.executedAction
        : proposal.rumor_seed
          ? `QUEUED RUMOR: ${proposal.rumor_seed.claimedElement}`
          : undefined;

  const nextWorld: WorldState = {
    ...world,
    ...actionPatch,
    pendingRumorSeeds: nextSeeds,
    reasoningTrace: [reasoningEntry, ...world.reasoningTrace].slice(0, 30),
    guardrailLog: [validation.guardrailEntry, ...world.guardrailLog].slice(
      0,
      30
    ),
    npcs: {
      ...world.npcs,
      [npcId]: {
        ...prevNpc,
        trust: nextTrust,
        recentDialogue: [
          ...prevNpc.recentDialogue,
          {
            id: `n-${Date.now()}`,
            sender: "npc",
            text: finalReply,
            timestamp,
            actionBadge,
            blocked: isBlocked,
          },
        ],
      },
    },
  };

  return {
    world: nextWorld,
    reply: finalReply,
    executedAction: validation.executedAction,
    guardrailEntry: validation.guardrailEntry,
    reasoningEntry,
    emote: isBlocked ? "alert" : proposal.emote,
    sfxKey: isBlocked ? AUDIO_KEYS.ERROR : proposal.sfxKey,
  };
}
