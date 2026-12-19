import {
  buildNpcTeamSummary,
  buildPlayerTeamSummary,
} from "@/data/battlePresets";
import { SHOP_ITEMS } from "@/data/catalog";
import {
  NPC_KNOWLEDGE_BASE,
  type NpcKnowledgeProfile,
} from "@/data/npcKnowledge";
import type {
  DialogueMessage,
  ItemId,
  NpcId,
  TeamMemberSummary,
  WorldState,
} from "@/types/game";

export interface ShopItemQuote {
  id: ItemId;
  name: string;
  element: string | null;
  basePrice: number;
  liveBuyPrice: number;
  sellBackPrice: number;
  priceMultiplier: number;
  playerOwnedQty: number;
  description: string;
}

export interface ScopedWorldView {
  timeOfDay: string;
  townReputation: number;
  leaguePassActive: boolean;
  badgeEarned: boolean;
  /** Strictly populated ONLY for Prof. Cedar (Lab secrecy boundary) */
  secretLabSquad?: {
    activeElements: string[];
    partyDetails: TeamMemberSummary[];
  };
  /** Populated ONLY for Clerk Maya at the Supply Mart counter */
  martCounterView?: {
    playerGold: number;
    catalog: ShopItemQuote[];
    discountUnlocked: boolean;
  };
  /** Populated ONLY for Rival Kai */
  rivalScoutView?: {
    queuedRumorsCount: number;
    kaiParty: TeamMemberSummary[];
    scoutedPlayerStyle: string | null;
  };
  /** Populated ONLY for Leader Astra */
  gymLeaderView?: {
    gymVictoryRecorded: boolean;
    lockedCounterLeadElement: string;
    lockedCounterReason: string;
    astraParty: TeamMemberSummary[];
    scoutedPlayerStyle: string | null;
  };
}

export interface NpcContextPacket {
  profile: NpcKnowledgeProfile;
  trust: number;
  heardRumors: string[];
  memoryNotes: string[];
  recentDialogue: DialogueMessage[];
  scopedWorld: ScopedWorldView;
}

export function getItemBuyPrice(world: WorldState, itemId: ItemId): number {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item) return 0;
  const mult = world.martPriceMultipliers[itemId] ?? 1;
  return Math.round(item.basePrice * mult);
}

export function getItemSellPrice(itemId: ItemId): number {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item) return 0;
  return Math.floor(item.basePrice * 0.5);
}

export function buildShopCatalogQuotes(world: WorldState): ShopItemQuote[] {
  return SHOP_ITEMS.map((item) => {
    const mult = world.martPriceMultipliers[item.id] ?? 1;
    return {
      id: item.id,
      name: item.name,
      element: item.element,
      basePrice: item.basePrice,
      liveBuyPrice: getItemBuyPrice(world, item.id),
      sellBackPrice: getItemSellPrice(item.id),
      priceMultiplier: mult,
      playerOwnedQty: world.inventory[item.id] ?? 0,
      description: item.description,
    };
  });
}

/**
 * Projects `WorldState` through strict per-NPC epistemic visibility rules.
 * Ensures `world.squad` is NEVER exposed to Kai, Maya, or Astra.
 */
export function buildScopedWorldView(
  world: WorldState,
  npcId: NpcId
): ScopedWorldView {
  const base: ScopedWorldView = {
    timeOfDay: world.timeOfDay,
    townReputation: world.townReputation,
    leaguePassActive: world.leaguePass,
    badgeEarned: world.badgeEarned,
  };

  if (npcId === "npc-cedar") {
    return {
      ...base,
      secretLabSquad: {
        activeElements: [...world.squad],
        partyDetails: buildPlayerTeamSummary(world),
      },
    };
  }

  if (npcId === "npc-maya") {
    const mayaTrust = world.npcs["npc-maya"].trust;
    return {
      ...base,
      martCounterView: {
        playerGold: world.gold,
        catalog: buildShopCatalogQuotes(world),
        discountUnlocked: mayaTrust >= 65,
      },
    };
  }

  if (npcId === "npc-kai") {
    return {
      ...base,
      rivalScoutView: {
        queuedRumorsCount: world.pendingRumorSeeds.length,
        kaiParty: buildNpcTeamSummary("npc-kai", world),
        scoutedPlayerStyle:
          world.npcs["npc-kai"].knownPlayerBattleProfile?.summary ?? null,
      },
    };
  }

  // npc-astra
  return {
    ...base,
    gymLeaderView: {
      gymVictoryRecorded: world.gymVictory,
      lockedCounterLeadElement: world.gymCounterLead,
      lockedCounterReason: world.gymCounterReason,
      astraParty: buildNpcTeamSummary("npc-astra", world),
      scoutedPlayerStyle:
        world.npcs["npc-astra"].knownPlayerBattleProfile?.summary ?? null,
    },
  };
}

export function buildNpcContextPacket(
  world: WorldState,
  npcId: NpcId
): NpcContextPacket {
  const profile = NPC_KNOWLEDGE_BASE[npcId];
  const runtime = world.npcs[npcId];

  return {
    profile,
    trust: runtime.trust,
    heardRumors: runtime.heardRumors.slice(0, 5),
    memoryNotes: runtime.memoryNotes.slice(0, 6),
    recentDialogue: runtime.recentDialogue.slice(-8),
    scopedWorld: buildScopedWorldView(world, npcId),
  };
}
