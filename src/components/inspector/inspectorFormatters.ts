import { PLAYABLE_POKEMON_BY_SLUG } from "@/data/battlePresets";
import { SHOP_ITEMS } from "@/data/catalog";
import type {
  ActionId,
  ActionParams,
  ElementType,
  ItemId,
  PlayerBattleArchetype,
  RumorHandoff,
  WorldState,
} from "@/types/game";

export interface ElementVisualStyle {
  dotClass: string;
  pillClass: string;
  hex: string;
}

export const ELEMENT_STYLES: Record<ElementType, ElementVisualStyle> = {
  Fire: {
    dotClass: "bg-[#d4572a]",
    pillClass: "border-[#d4572a]/35 bg-[#d4572a]/10 text-[#9c3614]",
    hex: "#d4572a",
  },
  Water: {
    dotClass: "bg-[#257db3]",
    pillClass: "border-[#257db3]/35 bg-[#257db3]/10 text-[#14557d]",
    hex: "#257db3",
  },
  Grass: {
    dotClass: "bg-[#1d8a56]",
    pillClass: "border-[#1d8a56]/35 bg-[#1d8a56]/10 text-[#0f5634]",
    hex: "#1d8a56",
  },
  Electric: {
    dotClass: "bg-[#b87c18]",
    pillClass: "border-[#b87c18]/35 bg-[#b87c18]/12 text-[#7a4b06]",
    hex: "#b87c18",
  },
  Flying: {
    dotClass: "bg-[#5b7ec9]",
    pillClass: "border-[#5b7ec9]/35 bg-[#5b7ec9]/10 text-[#2f4d8f]",
    hex: "#5b7ec9",
  },
  Fighting: {
    dotClass: "bg-[#b8402e]",
    pillClass: "border-[#b8402e]/35 bg-[#b8402e]/10 text-[#7d2417]",
    hex: "#b8402e",
  },
  Ice: {
    dotClass: "bg-[#2ea3b8]",
    pillClass: "border-[#2ea3b8]/35 bg-[#2ea3b8]/12 text-[#126270]",
    hex: "#2ea3b8",
  },
  Poison: {
    dotClass: "bg-[#8c47a6]",
    pillClass: "border-[#8c47a6]/35 bg-[#8c47a6]/10 text-[#5c2570]",
    hex: "#8c47a6",
  },
  Psychic: {
    dotClass: "bg-[#c94a7b]",
    pillClass: "border-[#c94a7b]/35 bg-[#c94a7b]/10 text-[#8a234c]",
    hex: "#c94a7b",
  },
  Ghost: {
    dotClass: "bg-[#5b4d91]",
    pillClass: "border-[#5b4d91]/35 bg-[#5b4d91]/12 text-[#3a2f66]",
    hex: "#5b4d91",
  },
  Dragon: {
    dotClass: "bg-[#4f52c4]",
    pillClass: "border-[#4f52c4]/35 bg-[#4f52c4]/12 text-[#2d2f87]",
    hex: "#4f52c4",
  },
  Ground: {
    dotClass: "bg-[#a87c3e]",
    pillClass: "border-[#a87c3e]/35 bg-[#a87c3e]/12 text-[#6e4c1d]",
    hex: "#a87c3e",
  },
  Rock: {
    dotClass: "bg-[#877859]",
    pillClass: "border-[#877859]/35 bg-[#877859]/12 text-[#544831]",
    hex: "#877859",
  },
};

const ITEM_NAME_BY_ID: Record<ItemId, string> = Object.fromEntries(
  SHOP_ITEMS.map((item) => [item.id, item.name])
) as Record<ItemId, string>;

export function formatItemName(itemId: ItemId): string {
  return ITEM_NAME_BY_ID[itemId] ?? itemId;
}

export function formatActionName(
  action: ActionId,
  params?: ActionParams
): string {
  const itemSuffix = params?.itemId
    ? ` (${params.quantity ?? 1}× ${formatItemName(params.itemId)})`
    : "";

  switch (action) {
    case "NONE":
      return "Chat Only";
    case "SHOW_SHOP_ITEMS":
      return "Show Mart Stock";
    case "OPEN_SHOP":
      return "Open Supply Mart";
    case "BUY_ITEM":
      return `Buy Item${itemSuffix}`;
    case "SELL_ITEM":
      return `Sell Item${itemSuffix}`;
    case "APPLY_DISCOUNT":
      return "Apply 15% Regular Discount";
    case "GET_TEAM_INFO":
      return "Inspect Secret Squad";
    case "SWAP_SQUAD":
      return "Swap Secret Squad";
    case "ISSUE_LEAGUE_PASS":
      return "Issue League Pass";
    case "START_GYM_BATTLE":
      return "Start Gym Battle";
    case "START_RIVAL_BATTLE":
      return "Start Rival Spar";
    case "START_SCOUT_BATTLE":
      return "Start Meadow Practice";
    case "START_RIDDLE_CHALLENGE":
      return "Start Riddle Trial";
    case "GRANT_BADGE":
      return "Grant Verdant Badge";
    default:
      return action;
  }
}

export function formatArchetype(archetype?: PlayerBattleArchetype): {
  label: string;
  hint: string;
} {
  switch (archetype) {
    case "HYPER_AGGRO":
      return {
        label: "All-Out Attacker",
        hint: "Favors high-damage attacks every turn",
      };
    case "SETUP_SWEEPER":
      return {
        label: "Setup Sweeper",
        hint: "Uses stat boosts before sweeping",
      };
    case "POTION_STALLER":
      return {
        label: "Healing Staller",
        hint: "Relies on tonics and attrition",
      };
    case "TACTICAL_PIVOT":
      return {
        label: "Tactical Switcher",
        hint: "Frequently pivots for type advantage",
      };
    case "TYPE_SPECIALIST":
      return {
        label: "Element Specialist",
        hint: "Leans heavily on one move type",
      };
    case "BALANCED":
      return {
        label: "Balanced Fighter",
        hint: "Mixes offense, switches, and utility",
      };
    default:
      return {
        label: "Unscouted",
        hint: "No battles observed yet",
      };
  }
}

export function formatIntelSource(
  source?: WorldState["astraIntelSource"]
): { label: string; tone: "neutral" | "warn" | "good" } {
  switch (source) {
    case "KAI_BLUFF":
      return { label: "Kai’s Rumor", tone: "warn" };
    case "KAI_SCOUT":
      return { label: "Kai’s Spar", tone: "warn" };
    case "MILO_TRUSTED":
      return { label: "Milo Verified", tone: "good" };
    default:
      return { label: "Default Read", tone: "neutral" };
  }
}

export function formatMartStatus(
  multipliers: Record<ItemId, number>
): { label: string; detail: string; tone: "neutral" | "spike" | "discount" } {
  const spikes: Array<{ name: string; pct: number }> = [];
  const discounts: Array<{ name: string; pct: number }> = [];

  for (const item of SHOP_ITEMS) {
    const mult = multipliers[item.id] ?? 1;
    if (mult > 1.01) {
      spikes.push({
        name: item.name.replace(" Charm", ""),
        pct: Math.round((mult - 1) * 100),
      });
    } else if (mult < 0.99) {
      discounts.push({
        name: item.name,
        pct: Math.round((1 - mult) * 100),
      });
    }
  }

  if (spikes.length > 0) {
    const top = spikes.sort((a, b) => b.pct - a.pct)[0]!;
    return {
      label: `${top.name} +${top.pct}%`,
      detail:
        spikes.length > 1
          ? `${spikes.length} items spiked by rumors`
          : "Rumor demand surge",
      tone: "spike",
    };
  }

  if (discounts.length > 0) {
    const top = discounts[0]!;
    return {
      label: `Tonic −${top.pct}%`,
      detail: "Trusted regular rate",
      tone: "discount",
    };
  }

  return {
    label: "Base Rates",
    detail: "No rumor surge",
    tone: "neutral",
  };
}

export function formatPokemonName(slug: string): string {
  const known = PLAYABLE_POKEMON_BY_SLUG[slug];
  if (known) return known.name;
  return slug
    .split("-")
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export function formatDiffField(field: string): string {
  if (field === "gymCounterLead") return "Astra’s Lead";
  if (field === "astraIntelSource") return "Astra’s Intel";
  if (field === "gymCounterReason") return "Gym Counter Note";
  if (field.startsWith("martPriceMultipliers.")) {
    const itemId = field.replace("martPriceMultipliers.", "") as ItemId;
    return `${formatItemName(itemId)} Price`;
  }
  if (field.includes("peerTrust")) return "Peer Trust";
  return field;
}

export function classifyHandoffForGraph(hop: RumorHandoff): {
  label: string;
  accepted: boolean;
} {
  const s = hop.effectSummary.toLowerCase();
  if (hop.to === "npc-cedar") {
    return { label: "Sealed", accepted: true };
  }
  if (hop.from === "npc-maya" && hop.to === "npc-astra") {
    return { label: "Sales", accepted: true };
  }
  if (hop.to === "npc-orin") {
    const rejected = s.includes("filtered") || s.includes("not stored");
    return {
      label: rejected ? "Filtered" : `Kept ${hop.claimedElement}`,
      accepted: !rejected,
    };
  }
  if (hop.to === "npc-maya") {
    const rejected = s.includes("ignores");
    return {
      label: rejected ? "Ignored" : `${hop.claimedElement} Spike`,
      accepted: !rejected,
    };
  }
  if (hop.to === "npc-astra") {
    const rejected =
      s.includes("distrusts") || s.includes("weighed") || s.includes("rejected");
    if (rejected) return { label: "Ignored", accepted: false };
    if (hop.from === "npc-milo") {
      return { label: `Trusted ${hop.claimedElement}`, accepted: true };
    }
    return {
      label: s.includes("scout")
        ? `Scout ${hop.claimedElement}`
        : `Read ${hop.claimedElement}`,
      accepted: true,
    };
  }
  return { label: hop.claimedElement, accepted: true };
}
