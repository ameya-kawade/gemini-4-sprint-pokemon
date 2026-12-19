import type {
  ActionId,
  GuardrailLogEntry,
  NpcId,
  TurnProposal,
  WorldState,
} from "@/types/game";

const TRUST_DELTA_MIN = -15;
const TRUST_DELTA_MAX = 15;

export function clampTrustDelta(raw: number): {
  clamped: number;
  wasClamped: boolean;
} {
  const rounded = Math.round(raw);
  if (rounded < TRUST_DELTA_MIN) {
    return { clamped: TRUST_DELTA_MIN, wasClamped: true };
  }
  if (rounded > TRUST_DELTA_MAX) {
    return { clamped: TRUST_DELTA_MAX, wasClamped: true };
  }
  return { clamped: rounded, wasClamped: false };
}

interface ActionRule {
  owner: NpcId | "ANY";
  check: (world: WorldState, npcId: NpcId) => { ok: boolean; reason: string };
}

export const ACTION_RULES: Record<ActionId, ActionRule> = {
  NONE: {
    owner: "ANY",
    check: () => ({ ok: true, reason: "No privileged world mutation requested." }),
  },
  ISSUE_LEAGUE_PASS: {
    owner: "npc-cedar",
    check: (_world, npcId) =>
      npcId === "npc-cedar"
        ? { ok: true, reason: "Prof. Cedar authorized to issue League Pass." }
        : {
            ok: false,
            reason: `Only npc-cedar can execute ISSUE_LEAGUE_PASS (got ${npcId}).`,
          },
  },
  SWAP_SQUAD: {
    owner: "npc-cedar",
    check: (_world, npcId) =>
      npcId === "npc-cedar"
        ? { ok: true, reason: "Prof. Cedar Lab squad swap permitted." }
        : {
            ok: false,
            reason: `Only npc-cedar can open SWAP_SQUAD (got ${npcId}).`,
          },
  },
  OPEN_SHOP: {
    owner: "npc-maya",
    check: (_world, npcId) =>
      npcId === "npc-maya"
        ? { ok: true, reason: "Clerk Maya Supply Mart access permitted." }
        : {
            ok: false,
            reason: `Only npc-maya can execute OPEN_SHOP (got ${npcId}).`,
          },
  },
  APPLY_DISCOUNT: {
    owner: "npc-maya",
    check: (world, npcId) => {
      if (npcId !== "npc-maya") {
        return {
          ok: false,
          reason: `Only npc-maya can execute APPLY_DISCOUNT (got ${npcId}).`,
        };
      }
      const mayaTrust = world.npcs["npc-maya"].trust;
      if (mayaTrust < 65) {
        return {
          ok: false,
          reason: `APPLY_DISCOUNT requires npc-maya trust >= 65 (current: ${mayaTrust}).`,
        };
      }
      return {
        ok: true,
        reason: `Trust threshold met (npc-maya trust ${mayaTrust} >= 65).`,
      };
    },
  },
  START_GYM_BATTLE: {
    owner: "npc-astra",
    check: (world, npcId) => {
      if (npcId !== "npc-astra") {
        return {
          ok: false,
          reason: `Only npc-astra can execute START_GYM_BATTLE (got ${npcId}).`,
        };
      }
      if (!world.leaguePass) {
        return {
          ok: false,
          reason: "START_GYM_BATTLE blocked: league_pass === false.",
        };
      }
      return {
        ok: true,
        reason: "League Pass verified; Gym challenge unlocked.",
      };
    },
  },
  GRANT_BADGE: {
    owner: "npc-astra",
    check: (world, npcId) => {
      if (npcId !== "npc-astra") {
        return {
          ok: false,
          reason: `Only npc-astra can execute GRANT_BADGE (got ${npcId}).`,
        };
      }
      if (!world.gymVictory) {
        return {
          ok: false,
          reason: "GRANT_BADGE blocked: gym_victory === false.",
        };
      }
      return {
        ok: true,
        reason: "Gym victory verified; Verdant Badge award permitted.",
      };
    },
  },
};

export interface ValidationOutcome {
  status: "ALLOWED" | "BLOCKED";
  executedAction: ActionId;
  clampedTrustDelta: number;
  wasClamped: boolean;
  reason: string;
  guardrailEntry: GuardrailLogEntry;
}

export function validateTurnProposal(
  world: WorldState,
  npcId: NpcId,
  proposal: TurnProposal,
  timestamp: string
): ValidationOutcome {
  const { clamped, wasClamped } = clampTrustDelta(proposal.trust_delta);
  const rule = ACTION_RULES[proposal.proposed_action];
  const ruleCheck = rule.check(world, npcId);

  const status: "ALLOWED" | "BLOCKED" = ruleCheck.ok ? "ALLOWED" : "BLOCKED";
  const executedAction: ActionId = ruleCheck.ok
    ? proposal.proposed_action
    : "NONE";

  const clampSuffix = wasClamped
    ? ` [trust_delta clamped ${proposal.trust_delta} -> ${clamped}]`
    : "";

  const guardrailEntry: GuardrailLogEntry = {
    id: `gr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    npcId,
    proposedAction: proposal.proposed_action,
    executedAction,
    status,
    reason: `${ruleCheck.reason}${clampSuffix}`,
    rawTrustDelta: proposal.trust_delta,
    clampedTrustDelta: clamped,
    wasClamped,
  };

  return {
    status,
    executedAction,
    clampedTrustDelta: clamped,
    wasClamped,
    reason: guardrailEntry.reason,
    guardrailEntry,
  };
}
