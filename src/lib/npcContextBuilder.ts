import { buildPlayerTeamSummary } from "@/data/battlePresets";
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
    scoutedPlayerStyle: string | null;
  };
  /** Populated ONLY for Sage Orin (never exposes world.squad or raw exploit numbers) */
  orinSageView?: {
    riddlesSolved: number;
    wisdomUnlocked: boolean;
    reliableRumors: Array<{
      summary: string;
      claimedElement: string;
      reliabilityScore: number;
      reliabilityLabel: string;
      originNpc: NpcId;
    }>;
    veiledTownGuide: string[] | null;
  };
  /** Populated ONLY for Trainer Milo */
  miloScoutView?: {
    queuedRumorsCount: number;
    scoutedPlayerStyle: string | null;
  };
  /** Populated ONLY for Leader Astra */
  gymLeaderView?: {
    gymVictoryRecorded: boolean;
    scoutedPlayerStyle: string | null;
    intelSource: "DEFAULT" | "KAI_BLUFF" | "KAI_SCOUT" | "MILO_TRUSTED";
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
        scoutedPlayerStyle:
          world.npcs["npc-kai"].knownPlayerBattleProfile?.summary ?? null,
      },
    };
  }

  if (npcId === "npc-orin") {
    const riddlesSolved = world.npcs["npc-orin"].riddlesSolved ?? 0;
    const reliableRumors = (world.npcs["npc-orin"].reliableRumors ?? [])
      .slice(0, 4)
      .map((r) => ({
        summary: r.summary,
        claimedElement: r.claimedElement,
        reliabilityScore: r.reliabilityScore,
        reliabilityLabel: r.reliabilityLabel,
        originNpc: r.originNpc,
      }));
    const veiledTownGuide =
      riddlesSolved > 0
        ? [
            "Square winds carry careless boasts straight to the Mart counter and the Gym's doorstep—choose what you boast with care.",
            "The Mart keeper rewards steady politeness and reacts swiftly when demand rumors echo through the square.",
            "The Lab professor locks away both team rosters and town hearsay; ask him for guidance on your own team, never for others' gossip.",
            "Mind the quiet, humble trainer by the Gym Meadow—his kind questions test how you fight, and his quiet word carries great weight.",
          ]
        : null;
    return {
      ...base,
      orinSageView: {
        riddlesSolved,
        wisdomUnlocked: riddlesSolved > 0,
        reliableRumors,
        veiledTownGuide,
      },
    };
  }

  if (npcId === "npc-milo") {
    return {
      ...base,
      miloScoutView: {
        queuedRumorsCount: world.pendingRumorSeeds.filter(
          (s) => s.originNpc === "npc-milo"
        ).length,
        scoutedPlayerStyle:
          world.npcs["npc-milo"].knownPlayerBattleProfile?.summary ?? null,
      },
    };
  }

  // npc-astra
  return {
    ...base,
    gymLeaderView: {
      gymVictoryRecorded: world.gymVictory,
      scoutedPlayerStyle:
        world.npcs["npc-astra"].knownPlayerBattleProfile?.summary ?? null,
      intelSource: world.astraIntelSource ?? "DEFAULT",
    },
  };
}

export function buildNpcContextPacket(
  world: WorldState,
  npcId: NpcId
): NpcContextPacket {
  const profile = NPC_KNOWLEDGE_BASE[npcId];
  const runtime = world.npcs[npcId];

  // Prof. Cedar keeps all rumors strictly private and never repeats them to the player
  const scopedRumors =
    npcId === "npc-cedar" ? [] : runtime.heardRumors.slice(0, 5);

  return {
    profile,
    trust: runtime.trust,
    heardRumors: scopedRumors,
    memoryNotes: runtime.memoryNotes.slice(0, 6),
    recentDialogue: runtime.recentDialogue.slice(-8),
    scopedWorld: buildScopedWorldView(world, npcId),
  };
}
