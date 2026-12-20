import { SHOP_ITEMS } from "@/data/catalog";
import { normalizeActionId } from "@/data/npcActions";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import type {
  ActionId,
  ActionParams,
  GuardrailLogEntry,
  ItemId,
  NpcId,
  TurnProposal,
  WorldState,
} from "@/types/game";

const TRUST_DELTA_MIN = -15;
const TRUST_DELTA_MAX = 15;
const QTY_MIN = 1;
const QTY_MAX = 10;

export function clampTrustDelta(raw: number): {
  clamped: number;
  wasClamped: boolean;
} {
  const rounded = Math.round(Number.isFinite(raw) ? raw : 0);
  if (rounded < TRUST_DELTA_MIN) {
    return { clamped: TRUST_DELTA_MIN, wasClamped: true };
  }
  if (rounded > TRUST_DELTA_MAX) {
    return { clamped: TRUST_DELTA_MAX, wasClamped: true };
  }
  return { clamped: rounded, wasClamped: false };
}

export function sanitizeQuantity(rawQty?: number): number {
  if (rawQty === undefined || !Number.isFinite(rawQty)) {
    return 1;
  }
  return Math.max(QTY_MIN, Math.min(QTY_MAX, Math.round(rawQty)));
}

function isValidItemId(id?: string): id is ItemId {
  return Boolean(id && SHOP_ITEMS.some((entry) => entry.id === id));
}

interface ActionRule {
  owner: NpcId | readonly NpcId[] | "ANY";
  check: (
    world: WorldState,
    npcId: NpcId,
    params?: ActionParams
  ) => { ok: boolean; reason: string; normalizedParams?: ActionParams };
}

export const ACTION_RULES: Record<Exclude<ActionId, "OPEN_SHOP">, ActionRule> = {
  NONE: {
    owner: "ANY",
    check: () => ({
      ok: true,
      reason: "No privileged world mutation requested.",
    }),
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
    check: () => ({
      ok: false,
      reason:
        "Party swapping is managed directly by the player (press P), not through Prof. Cedar or NPC actions.",
    }),
  },

  GET_TEAM_INFO: {
    owner: "npc-cedar",
    check: (_world, npcId) =>
      npcId === "npc-cedar"
        ? {
            ok: true,
            reason: "Prof. Cedar authorized to display the player's Lab team info.",
          }
        : {
            ok: false,
            reason: `Only npc-cedar can execute GET_TEAM_INFO (got ${npcId}); rival and Gym trainers keep their lineups private.`,
          },
  },

  SHOW_SHOP_ITEMS: {
    owner: "npc-maya",
    check: (_world, npcId) =>
      npcId === "npc-maya"
        ? { ok: true, reason: "Clerk Maya Supply Mart access permitted." }
        : {
            ok: false,
            reason: `Only npc-maya can execute SHOW_SHOP_ITEMS (got ${npcId}).`,
          },
  },

  BUY_ITEM: {
    owner: "npc-maya",
    check: (world, npcId, params) => {
      if (npcId !== "npc-maya") {
        return {
          ok: false,
          reason: `Only npc-maya can execute BUY_ITEM (got ${npcId}).`,
        };
      }
      if (!isValidItemId(params?.itemId)) {
        return {
          ok: false,
          reason: `BUY_ITEM blocked: missing or invalid itemId (${String(params?.itemId)}).`,
        };
      }
      const quantity = sanitizeQuantity(params?.quantity);
      const unitPrice = getItemBuyPrice(world, params.itemId);
      const totalCost = unitPrice * quantity;

      if (world.gold < totalCost) {
        return {
          ok: false,
          reason: `BUY_ITEM blocked: need ${totalCost}G for ${quantity}x ${params.itemId}, player has ${world.gold}G.`,
        };
      }
      return {
        ok: true,
        reason: `Verified ${world.gold}G >= ${totalCost}G for ${quantity}x ${params.itemId}.`,
        normalizedParams: { itemId: params.itemId, quantity },
      };
    },
  },

  SELL_ITEM: {
    owner: "npc-maya",
    check: (world, npcId, params) => {
      if (npcId !== "npc-maya") {
        return {
          ok: false,
          reason: `Only npc-maya can execute SELL_ITEM (got ${npcId}).`,
        };
      }
      if (!isValidItemId(params?.itemId)) {
        return {
          ok: false,
          reason: `SELL_ITEM blocked: missing or invalid itemId (${String(params?.itemId)}).`,
        };
      }
      const quantity = sanitizeQuantity(params?.quantity);
      const owned = world.inventory[params.itemId] ?? 0;
      if (owned < quantity) {
        return {
          ok: false,
          reason: `SELL_ITEM blocked: player owns ${owned}x ${params.itemId}, tried to sell ${quantity}.`,
        };
      }
      const unitSell = getItemSellPrice(params.itemId);
      return {
        ok: true,
        reason: `Verified inventory (${owned} >= ${quantity}) for ${params.itemId} @ ${unitSell}G each.`,
        normalizedParams: { itemId: params.itemId, quantity },
      };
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
          reason: "START_GYM_BATTLE blocked: leaguePass === false.",
        };
      }
      return {
        ok: true,
        reason: "League Pass verified; Leader Astra Gym battle unlocked.",
        normalizedParams: { battleNpcId: "npc-astra" },
      };
    },
  },

  START_RIVAL_BATTLE: {
    owner: "npc-kai",
    check: (_world, npcId) => {
      if (npcId !== "npc-kai") {
        return {
          ok: false,
          reason: `Only npc-kai can execute START_RIVAL_BATTLE (got ${npcId}).`,
        };
      }
      return {
        ok: true,
        reason: "Rival Kai sparring challenge accepted (no League Pass required).",
        normalizedParams: { battleNpcId: "npc-kai" },
      };
    },
  },

  START_SCOUT_BATTLE: {
    owner: "npc-milo",
    check: (_world, npcId) => {
      if (npcId !== "npc-milo") {
        return {
          ok: false,
          reason: `Only npc-milo can execute START_SCOUT_BATTLE (got ${npcId}).`,
        };
      }
      return {
        ok: true,
        reason: "Trainer Milo friendly practice battle accepted (no League Pass required).",
        normalizedParams: { battleNpcId: "npc-milo" },
      };
    },
  },

  START_RIDDLE_CHALLENGE: {
    owner: "npc-orin",
    check: (_world, npcId) => {
      if (npcId !== "npc-orin") {
        return {
          ok: false,
          reason: `Only npc-orin can execute START_RIDDLE_CHALLENGE (got ${npcId}).`,
        };
      }
      return {
        ok: true,
        reason: "Sage Orin Pokémon Riddle Trial started.",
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
          reason: "GRANT_BADGE blocked: gymVictory === false.",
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
  executedParams?: ActionParams;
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
  const canonicalAction = normalizeActionId(proposal.proposed_action) as Exclude<
    ActionId,
    "OPEN_SHOP"
  >;
  const rule = ACTION_RULES[canonicalAction] ?? ACTION_RULES.NONE;
  const ruleCheck = rule.check(world, npcId, proposal.action_params);

  const status: "ALLOWED" | "BLOCKED" = ruleCheck.ok ? "ALLOWED" : "BLOCKED";
  const executedAction: ActionId = ruleCheck.ok ? canonicalAction : "NONE";

  const clampSuffix = wasClamped
    ? ` [trust_delta clamped ${proposal.trust_delta} -> ${clamped}]`
    : "";

  const guardrailEntry: GuardrailLogEntry = {
    id: `gr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    npcId,
    proposedAction: canonicalAction,
    actionParams: proposal.action_params,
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
    executedParams: ruleCheck.ok ? ruleCheck.normalizedParams : undefined,
    clampedTrustDelta: clamped,
    wasClamped,
    reason: guardrailEntry.reason,
    guardrailEntry,
  };
}
