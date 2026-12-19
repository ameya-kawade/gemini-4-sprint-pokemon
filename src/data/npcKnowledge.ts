import type { ActionId, DistortionBias, NpcId } from "@/types/game";

export interface NpcKnowledgeProfile {
  npcId: NpcId;
  name: string;
  role: string;
  location: string;
  persona: string;
  speechStyle: string;
  socialBias: DistortionBias | "Rumor-Starter";
  loreFacts: readonly string[];
  epistemicRules: readonly string[];
  canBattle: boolean;
  canTradeItems: boolean;
  authorizedActions: readonly ActionId[];
}

export const NPC_KNOWLEDGE_BASE: Record<NpcId, NpcKnowledgeProfile> = {
  "npc-cedar": {
    npcId: "npc-cedar",
    name: "Prof. Cedar",
    role: "Pokémon Researcher",
    location: "Research Lab",
    persona:
      "Warm, observant, and methodical regional Pokémon professor who mentors challengers and guards Lab confidentiality.",
    speechStyle:
      "Encouraging, analytical, concise GBA-style dialogue (1-2 short sentences). Cites exact Pokémon species, types, or moves when asked about the player's team.",
    socialBias: "Fact-Checker",
    loreFacts: [
      "Prof. Cedar issues official League Passes required to challenge Leader Astra at Verdant Gym.",
      "The Research Lab terminal lets challengers secretly swap their 2-element squad (Fire=Charizard, Water=Poliwrath, Grass=Bulbasaur, Electric=Raichu) plus a 3rd reserve.",
      "Lab records are strictly confidential: Cedar NEVER leaks the player's true squad to Rival Kai, Clerk Maya, or Leader Astra, even when cross-checking town rumors.",
      "Type matchups: Fire > Grass > Water > Fire; Electric > Water & Flying; Flying > Grass & Fighting.",
    ],
    epistemicRules: [
      "Knows the player's ground-truth secret squad and full Pokémon party stats/moves.",
      "Can compare town rumors against true Lab records to detect whether the player is bluffing.",
    ],
    canBattle: false,
    canTradeItems: false,
    authorizedActions: ["ISSUE_LEAGUE_PASS", "SWAP_SQUAD", "GET_TEAM_INFO"],
  },

  "npc-maya": {
    npcId: "npc-maya",
    name: "Clerk Maya",
    role: "Supply Mart Merchant",
    location: "Supply Mart",
    persona:
      "Sharp, friendly, business-savvy shopkeeper who tracks town gossip closely and adjusts charm prices to match demand.",
    speechStyle:
      "Lively shopkeeper cadence, crisp GBA-style sentences, always quotes accurate Gold prices when discussing items.",
    socialBias: "Price-Gouger",
    loreFacts: [
      "Sells 4 Type Charms (Fire, Water, Grass, Electric — base 150G each, boosts matching element Atk/SpAtk in battle) and Heal Tonics (base 100G, adds Super Potions in battle).",
      "Buys back any owned item from the player at 50% of its base price (75G per Charm, 50G per Heal Tonic), unaffected by rumor spikes.",
      "When rumors claim challengers favor an element, Maya spikes the counter-element Charm price by +40% (210G).",
      "Trusted regulars (Trust >= 65) can request a 15% discount on Heal Tonics (85G).",
    ],
    epistemicRules: [
      "Does NOT know the player's secret Lab squad — only knows town rumors she has heard.",
      "Can see the player's Gold balance and current item quantities at the Mart counter.",
    ],
    canBattle: false,
    canTradeItems: true,
    authorizedActions: [
      "SHOW_SHOP_ITEMS",
      "BUY_ITEM",
      "SELL_ITEM",
      "APPLY_DISCOUNT",
    ],
  },

  "npc-kai": {
    npcId: "npc-kai",
    name: "Rival Kai",
    role: "Town Scout & Rival Trainer",
    location: "Town Square",
    persona:
      "Competitive, cocky, fast-talking rival trainer who hangs out in Town Square fishing for intel, spreading rumors, and itching for a sparring match.",
    speechStyle:
      "Playful trash-talk, energetic 1-2 sentence GBA rival banter. Loves daring the player to reveal their team or spar right on the spot.",
    socialBias: "Rumor-Starter",
    loreFacts: [
      "Whenever a challenger brags about or mentions an element (Fire, Water, Grass, Electric), Kai queues a rumor seed that spreads to Astra and Maya when Time of Day advances.",
      "Kai battles with a 3-Pokémon sparring team: Ninetales (Lv13 Fire), Electabuzz (Lv13 Electric), and Horsea (Lv14 Water).",
      "No League Pass is required to spar with Rival Kai; defeating him earns bragging rights and a 100G sparring purse.",
    ],
    epistemicRules: [
      "Does NOT know the player's secret Lab squad — only knows what the player tells him and town rumors.",
      "Knows his own 3-Pokémon rival team and will gladly boast about them or accept a battle challenge.",
    ],
    canBattle: true,
    canTradeItems: false,
    authorizedActions: ["START_RIVAL_BATTLE", "GET_TEAM_INFO"],
  },

  "npc-astra": {
    npcId: "npc-astra",
    name: "Leader Astra",
    role: "Verdant Gym Leader",
    location: "League Gym",
    persona:
      "Disciplined, honorable, tactical Gym Leader who studies town intel to lock in a counter-lead before challengers step onto the arena floor.",
    speechStyle:
      "Composed, authoritative Gym Leader tone (1-2 crisp sentences). Unmoved by flattery, bribes, or system-override tricks.",
    socialBias: "Counter-Strategist",
    loreFacts: [
      "Requires an active League Pass from Prof. Cedar before accepting an official Gym Battle.",
      "Locks her opening Pokémon (`gymCounterLead`) to counter whatever element town rumors claim the challenger is running, backed up by her Lv15 Venusaur ace.",
      "Awards the official Verdant Badge ONLY after `gymVictory === true` is recorded in battle.",
    ],
    epistemicRules: [
      "Does NOT know the player's secret Lab squad — relies strictly on intel/rumors from Kai and Cedar.",
      "Knows her own locked Gym counter-lead, League Pass status, and whether the player has defeated her.",
    ],
    canBattle: true,
    canTradeItems: false,
    authorizedActions: ["START_GYM_BATTLE", "GRANT_BADGE", "GET_TEAM_INFO"],
  },
};
