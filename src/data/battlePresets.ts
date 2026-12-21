import { BATTLE_ASSETS } from "@/data/battleAssets";
import {
  COUNTER_ELEMENT_MAP,
  formatMartSalesSummary,
} from "@/data/catalog";
import { getTypeEffectiveness } from "@/lib/battle/battleEngine";
import { createDefaultStatStages } from "@/lib/battle/battleSelectors";
import type {
  BagItem,
  BattleState,
  MoveSlot,
  PokemonInstance,
} from "@/types/battle";
import type {
  AstraCounterItemFocus,
  AstraDualStrategyPlan,
  CoreElementType,
  ElementType,
  NpcId,
  PlayerBattleProfile,
  TeamMemberSummary,
  WorldState,
} from "@/types/game";

const MOVES: Record<string, Omit<MoveSlot, "currentPp">> = {
  // Normal
  tackle: {
    id: "tackle",
    name: "TACKLE",
    type: "NORMAL",
    category: "PHYSICAL",
    power: 35,
    accuracy: 95,
    maxPp: 35,
    animationType: "TACKLE",
  },
  quickAttack: {
    id: "quick-attack",
    name: "QUICK ATTACK",
    type: "NORMAL",
    category: "PHYSICAL",
    power: 40,
    accuracy: 100,
    maxPp: 30,
    animationType: "TACKLE",
  },
  takeDown: {
    id: "take-down",
    name: "TAKE DOWN",
    type: "NORMAL",
    category: "PHYSICAL",
    power: 55,
    accuracy: 85,
    maxPp: 20,
    animationType: "TACKLE",
  },
  bodySlam: {
    id: "body-slam",
    name: "BODY SLAM",
    type: "NORMAL",
    category: "PHYSICAL",
    power: 55,
    accuracy: 100,
    maxPp: 15,
    animationType: "TACKLE",
  },
  // Fire
  flamethrower: {
    id: "flamethrower",
    name: "FLAMETHROWER",
    type: "FIRE",
    category: "SPECIAL",
    power: 65,
    accuracy: 100,
    maxPp: 15,
    animationType: "EMBER",
  },
  // Flying
  wingAttack: {
    id: "wing-attack",
    name: "WING ATTACK",
    type: "FLYING",
    category: "PHYSICAL",
    power: 55,
    accuracy: 100,
    maxPp: 35,
    animationType: "SCRATCH",
  },
  // Steel
  metalClaw: {
    id: "metal-claw",
    name: "METAL CLAW",
    type: "STEEL",
    category: "PHYSICAL",
    power: 50,
    accuracy: 95,
    maxPp: 35,
    statEffect: { target: "SELF", stat: "atk", stages: 1, chance: 10 },
    animationType: "SCRATCH",
  },
  // Water
  bubbleBeam: {
    id: "bubble-beam",
    name: "BUBBLE BEAM",
    type: "WATER",
    category: "SPECIAL",
    power: 60,
    accuracy: 100,
    maxPp: 20,
    statEffect: { target: "OPPONENT", stat: "spd", stages: -1, chance: 10 },
    animationType: "WATER_GUN",
  },
  // Fighting
  brickBreak: {
    id: "brick-break",
    name: "BRICK BREAK",
    type: "FIGHTING",
    category: "PHYSICAL",
    power: 60,
    accuracy: 100,
    maxPp: 15,
    animationType: "TACKLE",
  },
  bulkUp: {
    id: "bulk-up",
    name: "BULK UP",
    type: "FIGHTING",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 20,
    statEffect: { target: "SELF", stat: "atk", stages: 1, chance: 100 },
    animationType: "STAT_UP",
  },
  // Grass (Gen 3 FRLG: Special)
  razorLeaf: {
    id: "razor-leaf",
    name: "RAZOR LEAF",
    type: "GRASS",
    category: "SPECIAL",
    power: 55,
    accuracy: 95,
    maxPp: 25,
    animationType: "VINE_WHIP",
  },
  // Poison (Gen 3 FRLG: Physical)
  sludgeBomb: {
    id: "sludge-bomb",
    name: "SLUDGE BOMB",
    type: "POISON",
    category: "PHYSICAL",
    power: 65,
    accuracy: 100,
    maxPp: 10,
    animationType: "TACKLE",
  },
  // Electric
  thunderbolt: {
    id: "thunderbolt",
    name: "THUNDERBOLT",
    type: "ELECTRIC",
    category: "SPECIAL",
    power: 65,
    accuracy: 100,
    maxPp: 15,
    animationType: "THUNDER_SHOCK",
  },
  // Ice / Psychic / Ghost / Dragon / Ground / Rock
  iceBeam: {
    id: "ice-beam",
    name: "ICE BEAM",
    type: "ICE",
    category: "SPECIAL",
    power: 65,
    accuracy: 100,
    maxPp: 15,
    animationType: "WATER_GUN",
  },
  psychic: {
    id: "psychic",
    name: "PSYCHIC",
    type: "PSYCHIC",
    category: "SPECIAL",
    power: 65,
    accuracy: 100,
    maxPp: 10,
    statEffect: { target: "OPPONENT", stat: "spDef", stages: -1, chance: 10 },
    animationType: "STAT_DOWN",
  },
  shadowBall: {
    id: "shadow-ball",
    name: "SHADOW BALL",
    type: "GHOST",
    category: "PHYSICAL",
    power: 60,
    accuracy: 100,
    maxPp: 15,
    statEffect: { target: "OPPONENT", stat: "spDef", stages: -1, chance: 20 },
    animationType: "TACKLE",
  },
  dragonClaw: {
    id: "dragon-claw",
    name: "DRAGON CLAW",
    type: "DRAGON",
    category: "SPECIAL",
    power: 60,
    accuracy: 100,
    maxPp: 15,
    animationType: "SCRATCH",
  },
  earthquake: {
    id: "earthquake",
    name: "EARTHQUAKE",
    type: "GROUND",
    category: "PHYSICAL",
    power: 65,
    accuracy: 100,
    maxPp: 10,
    animationType: "TACKLE",
  },
  rockSlide: {
    id: "rock-slide",
    name: "ROCK SLIDE",
    type: "ROCK",
    category: "PHYSICAL",
    power: 60,
    accuracy: 90,
    maxPp: 10,
    animationType: "TACKLE",
  },
  // Status
  growl: {
    id: "growl",
    name: "GROWL",
    type: "NORMAL",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 40,
    statEffect: { target: "OPPONENT", stat: "atk", stages: -1, chance: 100 },
    animationType: "STAT_DOWN",
  },
  tailWhip: {
    id: "tail-whip",
    name: "TAIL WHIP",
    type: "NORMAL",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 30,
    statEffect: { target: "OPPONENT", stat: "def", stages: -1, chance: 100 },
    animationType: "STAT_DOWN",
  },
  growth: {
    id: "growth",
    name: "GROWTH",
    type: "NORMAL",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 40,
    statEffect: { target: "SELF", stat: "spAtk", stages: 1, chance: 100 },
    animationType: "STAT_UP",
  },
  smokescreen: {
    id: "smokescreen",
    name: "SMOKESCREEN",
    type: "NORMAL",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 20,
    statEffect: {
      target: "OPPONENT",
      stat: "accuracy",
      stages: -1,
      chance: 100,
    },
    animationType: "STAT_DOWN",
  },
  agility: {
    id: "agility",
    name: "AGILITY",
    type: "PSYCHIC",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 30,
    statEffect: { target: "SELF", stat: "spd", stages: 2, chance: 100 },
    animationType: "STAT_UP",
  },
};

function makeMove(key: keyof typeof MOVES): MoveSlot {
  const template = MOVES[key];
  return { ...template, currentPp: template.maxPp };
}

export function createPlayerBagPresets(): BagItem[] {
  return [
    {
      id: "potion",
      name: "POTION",
      category: "MEDICINE",
      effectType: "HEAL_HP",
      description: "A spray-type medicine for wounds. It restores the HP of one POKéMON by 20 points.",
      quantity: 3,
      healAmount: 20,
    },
    {
      id: "super-potion",
      name: "SUPER POTION",
      category: "MEDICINE",
      effectType: "HEAL_HP",
      description: "A spray-type medicine for wounds. It restores the HP of one POKéMON by 50 points.",
      quantity: 2,
      healAmount: 50,
    },
    {
      id: "max-potion",
      name: "MAX POTION",
      category: "MEDICINE",
      effectType: "HEAL_HP",
      description: "A spray-type medicine for wounds. It completely restores the HP of a single POKéMON.",
      quantity: 1,
      healAmount: 9999,
    },
    {
      id: "revive",
      name: "REVIVE",
      category: "MEDICINE",
      effectType: "REVIVE",
      description: "A medicine that revives a fainted POKéMON, restoring half its maximum HP.",
      quantity: 2,
      reviveHpRatio: 0.5,
    },
    {
      id: "max-revive",
      name: "MAX REVIVE",
      category: "MEDICINE",
      effectType: "REVIVE",
      description: "A medicine that revives a fainted POKéMON, fully restoring its maximum HP.",
      quantity: 1,
      reviveHpRatio: 1.0,
    },
    {
      id: "x-attack",
      name: "X ATTACK",
      category: "BATTLE_ITEMS",
      effectType: "BOOST_STAT",
      description: "Raises the ATTACK stat of a POKéMON in battle. Wears off if the POKéMON is withdrawn.",
      quantity: 2,
      icon: BATTLE_ASSETS.icons.xAttack,
      statEffect: { stat: "atk", stages: 1 },
    },
    {
      id: "x-defense",
      name: "X DEFENSE",
      category: "BATTLE_ITEMS",
      effectType: "BOOST_STAT",
      description: "Raises the DEFENSE stat of a POKéMON in battle. Wears off if the POKéMON is withdrawn.",
      quantity: 2,
      icon: BATTLE_ASSETS.icons.xDefense,
      statEffect: { stat: "def", stages: 1 },
    },
    {
      id: "x-speed",
      name: "X SPEED",
      category: "BATTLE_ITEMS",
      effectType: "BOOST_STAT",
      description: "Raises the SPEED stat of a POKéMON in battle. Wears off if the POKéMON is withdrawn.",
      quantity: 2,
      icon: BATTLE_ASSETS.icons.xSpeed,
      statEffect: { stat: "spd", stages: 1 },
    },
    {
      id: "x-sp-atk",
      name: "X SP. ATK",
      category: "BATTLE_ITEMS",
      effectType: "BOOST_STAT",
      description: "Raises the SP. ATK stat of a POKéMON in battle. Wears off if the POKéMON is withdrawn.",
      quantity: 2,
      icon: BATTLE_ASSETS.icons.xSpAtk,
      statEffect: { stat: "spAtk", stages: 1 },
    },
  ];
}

export function enforceNpcBagCap(
  bag: BagItem[],
  maxTotalItems: number
): BagItem[] {
  let remaining = Math.max(0, maxTotalItems);
  const capped: BagItem[] = [];
  for (const item of bag) {
    if (remaining <= 0) break;
    if (item.effectType === "REVIVE") continue; // Keep NPC battles fair (no Revive stalling)
    const qty = Math.min(Math.max(0, item.quantity), remaining);
    if (qty > 0) {
      capped.push({ ...item, quantity: qty });
      remaining -= qty;
    }
  }
  return capped;
}

function makeNpcItem(
  id: "potion" | "super-potion" | "x-attack" | "x-defense" | "x-speed" | "x-sp-atk",
  quantity = 1
): BagItem {
  switch (id) {
    case "potion":
      return {
        id: "potion",
        name: "POTION",
        category: "MEDICINE",
        effectType: "HEAL_HP",
        description: "Restores 20 HP.",
        quantity,
        healAmount: 20,
      };
    case "super-potion":
      return {
        id: "super-potion",
        name: "SUPER POTION",
        category: "MEDICINE",
        effectType: "HEAL_HP",
        description: "Restores 50 HP.",
        quantity,
        healAmount: 50,
      };
    case "x-attack":
      return {
        id: "x-attack",
        name: "X ATTACK",
        category: "BATTLE_ITEMS",
        effectType: "BOOST_STAT",
        description: "Raises ATTACK by 1 stage.",
        quantity,
        icon: BATTLE_ASSETS.icons.xAttack,
        statEffect: { stat: "atk", stages: 1 },
      };
    case "x-defense":
      return {
        id: "x-defense",
        name: "X DEFENSE",
        category: "BATTLE_ITEMS",
        effectType: "BOOST_STAT",
        description: "Raises DEFENSE by 1 stage.",
        quantity,
        icon: BATTLE_ASSETS.icons.xDefense,
        statEffect: { stat: "def", stages: 1 },
      };
    case "x-speed":
      return {
        id: "x-speed",
        name: "X SPEED",
        category: "BATTLE_ITEMS",
        effectType: "BOOST_STAT",
        description: "Raises SPEED by 1 stage.",
        quantity,
        icon: BATTLE_ASSETS.icons.xSpeed,
        statEffect: { stat: "spd", stages: 1 },
      };
    case "x-sp-atk":
      return {
        id: "x-sp-atk",
        name: "X SP. ATK",
        category: "BATTLE_ITEMS",
        effectType: "BOOST_STAT",
        description: "Raises SP. ATK by 1 stage.",
        quantity,
        icon: BATTLE_ASSETS.icons.xSpAtk,
        statEffect: { stat: "spAtk", stages: 1 },
      };
  }
}

export function createNpcBagPresets(): BagItem[] {
  return enforceNpcBagCap([makeNpcItem("potion", 1), makeNpcItem("x-defense", 1)], 2);
}

/**
 * Strictly capped adaptive NPC bag (max 2 items total, 0 Revives) for Rival Kai.
 */
export function buildAdaptiveNpcBag(
  scoutedProfile?: PlayerBattleProfile | null
): BagItem[] {
  if (!scoutedProfile) {
    return createNpcBagPresets();
  }

  let statItem: BagItem = makeNpcItem("x-defense", 1);
  if (scoutedProfile.archetype === "POTION_STALLER") {
    statItem = makeNpcItem("x-attack", 1);
  } else if (scoutedProfile.archetype === "SETUP_SWEEPER") {
    statItem = makeNpcItem("x-speed", 1);
  } else if (
    scoutedProfile.archetype === "TACTICAL_PIVOT" ||
    scoutedProfile.archetype === "TYPE_SPECIALIST"
  ) {
    statItem = makeNpcItem("x-sp-atk", 1);
  } else if (scoutedProfile.physicalRatio >= 0.58) {
    statItem = makeNpcItem("x-defense", 1);
  }

  return enforceNpcBagCap([makeNpcItem("potion", 1), statItem], 2);
}

/**
 * Strictly capped Gym Leader Astra bag (max 3 items total: 1 heal + 2 tactical X-Items, 0 Revives).
 */
export function buildAstraGymBag(
  world: WorldState,
  plan?: AstraDualStrategyPlan | null
): BagItem[] {
  const focus: AstraCounterItemFocus =
    plan?.counterStrategy.counterItemFocus ?? "BALANCED";
  const sales = world.martSalesLedger;

  let itemA: BagItem;
  let itemB: BagItem;
  switch (focus) {
    case "OFFENSE_BREAK":
      itemA = makeNpcItem("x-sp-atk", 1);
      itemB = makeNpcItem("x-attack", 1);
      break;
    case "PHYSICAL_WALL":
      itemA = makeNpcItem("x-defense", 1);
      itemB = makeNpcItem("x-sp-atk", 1);
      break;
    case "SPEED_CONTROL":
      itemA = makeNpcItem("x-speed", 1);
      itemB = makeNpcItem("x-defense", 1);
      break;
    case "BALANCED":
    default:
      itemA =
        (sales?.["heal-tonic"] ?? 0) > 0
          ? makeNpcItem("x-sp-atk", 1)
          : makeNpcItem("x-defense", 1);
      itemB =
        (sales?.["fire-charm"] ?? 0) > 0 || (sales?.["electric-charm"] ?? 0) > 0
          ? makeNpcItem("x-speed", 1)
          : makeNpcItem("x-attack", 1);
      break;
  }

  return enforceNpcBagCap([makeNpcItem("super-potion", 1), itemA, itemB], 3);
}

function buildCharizard(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 6,
    name: "CHARIZARD",
    gender: "M",
    level,
    types: ["FIRE", "FLYING"],
    maxHp: 46,
    currentHp: 46,
    exp: 680,
    expToNextLevel: 1000,
    baseStats: { hp: 46, atk: 54, def: 48, spAtk: 64, spDef: 52, spd: 62 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("flamethrower"),
      makeMove("wingAttack"),
      makeMove("metalClaw"),
      makeMove("smokescreen"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.charizard.front,
      back: BATTLE_ASSETS.sprites.charizard.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.charizard.icon,
  };
}

function buildPoliwrath(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 62,
    name: "POLIWRATH",
    gender: "F",
    level,
    types: ["WATER", "FIGHTING"],
    maxHp: 50,
    currentHp: 50,
    exp: 520,
    expToNextLevel: 1000,
    baseStats: { hp: 50, atk: 56, def: 58, spAtk: 48, spDef: 54, spd: 46 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("bubbleBeam"),
      makeMove("brickBreak"),
      makeMove("bodySlam"),
      makeMove("bulkUp"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.poliwrath.front,
      back: BATTLE_ASSETS.sprites.poliwrath.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.poliwrath.icon,
  };
}

function buildBulbasaur(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 1,
    name: "BULBASAUR",
    gender: "F",
    level,
    types: ["GRASS", "POISON"],
    maxHp: 45,
    currentHp: 45,
    exp: 490,
    expToNextLevel: 1000,
    baseStats: { hp: 45, atk: 46, def: 46, spAtk: 56, spDef: 56, spd: 45 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("razorLeaf"),
      makeMove("tackle"),
      makeMove("growl"),
      makeMove("growth"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.bulbasaur.front,
      back: BATTLE_ASSETS.sprites.bulbasaur.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.bulbasaur.icon,
  };
}

function buildRaichu(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 26,
    name: "RAICHU",
    gender: "M",
    level,
    types: ["ELECTRIC"],
    maxHp: 42,
    currentHp: 42,
    exp: 410,
    expToNextLevel: 1000,
    baseStats: { hp: 42, atk: 56, def: 42, spAtk: 58, spDef: 50, spd: 70 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("thunderbolt"),
      makeMove("quickAttack"),
      makeMove("tailWhip"),
      makeMove("agility"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.raichu.front,
      back: BATTLE_ASSETS.sprites.raichu.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.raichu.icon,
  };
}

function buildVenusaur(uid: string, level = 15): PokemonInstance {
  return {
    uid,
    speciesId: 3,
    name: "VENUSAUR",
    gender: "M",
    level,
    types: ["GRASS", "POISON"],
    maxHp: 56,
    currentHp: 56,
    exp: 800,
    expToNextLevel: 1000,
    baseStats: { hp: 56, atk: 56, def: 58, spAtk: 64, spDef: 64, spd: 54 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("razorLeaf"),
      makeMove("sludgeBomb"),
      makeMove("takeDown"),
      makeMove("growth"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.venusaur.front,
      back: BATTLE_ASSETS.sprites.venusaur.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.venusaur.icon,
  };
}

function buildNinetales(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 38,
    name: "NINETALES",
    gender: "F",
    level,
    types: ["FIRE"],
    maxHp: 44,
    currentHp: 44,
    exp: 560,
    expToNextLevel: 1000,
    baseStats: { hp: 44, atk: 48, def: 48, spAtk: 58, spDef: 60, spd: 62 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("flamethrower"),
      makeMove("quickAttack"),
      makeMove("tailWhip"),
      makeMove("smokescreen"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.ninetales.front,
      back: BATTLE_ASSETS.sprites.ninetales.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.ninetales.icon,
  };
}

function buildElectabuzz(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 125,
    name: "ELECTABUZZ",
    gender: "M",
    level,
    types: ["ELECTRIC"],
    maxHp: 43,
    currentHp: 43,
    exp: 540,
    expToNextLevel: 1000,
    baseStats: { hp: 43, atk: 55, def: 44, spAtk: 60, spDef: 52, spd: 66 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("thunderbolt"),
      makeMove("quickAttack"),
      makeMove("brickBreak"),
      makeMove("tailWhip"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.electabuzz.front,
      back: BATTLE_ASSETS.sprites.electabuzz.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.electabuzz.icon,
  };
}

function buildHorsea(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 116,
    name: "HORSEA",
    gender: "M",
    level,
    types: ["WATER"],
    maxHp: 42,
    currentHp: 42,
    exp: 600,
    expToNextLevel: 1000,
    baseStats: { hp: 42, atk: 44, def: 54, spAtk: 58, spDef: 44, spd: 56 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("bubbleBeam"),
      makeMove("tackle"),
      makeMove("smokescreen"),
      makeMove("agility"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.horsea.front,
      back: BATTLE_ASSETS.sprites.horsea.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.horsea.icon,
  };
}

function buildFlareon(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 136,
    name: "FLAREON",
    gender: "M",
    level,
    types: ["FIRE"],
    maxHp: 46,
    currentHp: 46,
    exp: 620,
    expToNextLevel: 1000,
    baseStats: { hp: 46, atk: 64, def: 44, spAtk: 56, spDef: 58, spd: 46 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("flamethrower"),
      makeMove("bodySlam"),
      makeMove("quickAttack"),
      makeMove("tailWhip"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.flareon.front,
      back: BATTLE_ASSETS.sprites.flareon.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.flareon.icon,
  };
}

function buildTentacool(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 72,
    name: "TENTACOOL",
    gender: "F",
    level,
    types: ["WATER", "POISON"],
    maxHp: 42,
    currentHp: 42,
    exp: 470,
    expToNextLevel: 1000,
    baseStats: { hp: 42, atk: 42, def: 42, spAtk: 50, spDef: 64, spd: 58 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("bubbleBeam"),
      makeMove("sludgeBomb"),
      makeMove("quickAttack"),
      makeMove("tailWhip"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.tentacool.front,
      back: BATTLE_ASSETS.sprites.tentacool.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.tentacool.icon,
  };
}

function buildLapras(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 131,
    name: "LAPRAS",
    gender: "F",
    level,
    types: ["WATER", "ICE"],
    maxHp: 58,
    currentHp: 58,
    exp: 720,
    expToNextLevel: 1000,
    baseStats: { hp: 58, atk: 52, def: 54, spAtk: 58, spDef: 60, spd: 46 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("bubbleBeam"),
      makeMove("iceBeam"),
      makeMove("bodySlam"),
      makeMove("growl"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.lapras.front,
      back: BATTLE_ASSETS.sprites.lapras.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.lapras.icon,
  };
}

function buildExeggutor(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 103,
    name: "EXEGGUTOR",
    gender: "M",
    level,
    types: ["GRASS", "PSYCHIC"],
    maxHp: 54,
    currentHp: 54,
    exp: 690,
    expToNextLevel: 1000,
    baseStats: { hp: 54, atk: 56, def: 54, spAtk: 66, spDef: 48, spd: 44 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("razorLeaf"),
      makeMove("psychic"),
      makeMove("takeDown"),
      makeMove("growth"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.exeggutor.front,
      back: BATTLE_ASSETS.sprites.exeggutor.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.exeggutor.icon,
  };
}

function buildZapdos(uid: string, level = 15): PokemonInstance {
  return {
    uid,
    speciesId: 145,
    name: "ZAPDOS",
    gender: "NONE",
    level,
    types: ["ELECTRIC", "FLYING"],
    maxHp: 54,
    currentHp: 54,
    exp: 840,
    expToNextLevel: 1000,
    baseStats: { hp: 54, atk: 56, def: 54, spAtk: 68, spDef: 58, spd: 66 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("thunderbolt"),
      makeMove("wingAttack"),
      makeMove("quickAttack"),
      makeMove("agility"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.zapdos.front,
      back: BATTLE_ASSETS.sprites.zapdos.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.zapdos.icon,
  };
}

function buildGengar(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 94,
    name: "GENGAR",
    gender: "M",
    level,
    types: ["GHOST", "POISON"],
    maxHp: 45,
    currentHp: 45,
    exp: 700,
    expToNextLevel: 1000,
    baseStats: { hp: 45, atk: 46, def: 44, spAtk: 68, spDef: 52, spd: 68 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("shadowBall"),
      makeMove("sludgeBomb"),
      makeMove("thunderbolt"),
      makeMove("smokescreen"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.gengar.front,
      back: BATTLE_ASSETS.sprites.gengar.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.gengar.icon,
  };
}

function buildDragonite(uid: string, level = 15): PokemonInstance {
  return {
    uid,
    speciesId: 149,
    name: "DRAGONITE",
    gender: "F",
    level,
    types: ["DRAGON", "FLYING"],
    maxHp: 56,
    currentHp: 56,
    exp: 860,
    expToNextLevel: 1000,
    baseStats: { hp: 56, atk: 66, def: 56, spAtk: 60, spDef: 58, spd: 56 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("dragonClaw"),
      makeMove("wingAttack"),
      makeMove("flamethrower"),
      makeMove("agility"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.dragonite.front,
      back: BATTLE_ASSETS.sprites.dragonite.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.dragonite.icon,
  };
}

function buildRhydon(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 112,
    name: "RHYDON",
    gender: "M",
    level,
    types: ["GROUND", "ROCK"],
    maxHp: 56,
    currentHp: 56,
    exp: 710,
    expToNextLevel: 1000,
    baseStats: { hp: 56, atk: 66, def: 64, spAtk: 38, spDef: 42, spd: 38 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("earthquake"),
      makeMove("rockSlide"),
      makeMove("bodySlam"),
      makeMove("bulkUp"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.rhydon.front,
      back: BATTLE_ASSETS.sprites.rhydon.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.rhydon.icon,
  };
}

export type PokemonSlug = keyof typeof BATTLE_ASSETS.sprites;
export type RosterCategory = CoreElementType | "Special";

export interface PlayablePokemonMeta {
  slug: PokemonSlug;
  name: string;
  category: RosterCategory;
  elementTag: CoreElementType;
  types: readonly string[];
  level: number;
  strongAgainst: string;
  frontSprite: string;
  iconSprite: string;
  builder: (uid: string, level?: number) => PokemonInstance;
}

export const PLAYABLE_POKEMON_ROSTER: readonly PlayablePokemonMeta[] = [
  { slug: "charizard", name: "Charizard", category: "Fire", elementTag: "Fire", types: ["FIRE", "FLYING"], level: 14, strongAgainst: "Grass, Fighting", frontSprite: BATTLE_ASSETS.sprites.charizard.front, iconSprite: BATTLE_ASSETS.sprites.charizard.icon, builder: buildCharizard },
  { slug: "ninetales", name: "Ninetales", category: "Fire", elementTag: "Fire", types: ["FIRE"], level: 13, strongAgainst: "Grass, Ice", frontSprite: BATTLE_ASSETS.sprites.ninetales.front, iconSprite: BATTLE_ASSETS.sprites.ninetales.icon, builder: buildNinetales },
  { slug: "flareon", name: "Flareon", category: "Fire", elementTag: "Fire", types: ["FIRE"], level: 14, strongAgainst: "Grass, Ice", frontSprite: BATTLE_ASSETS.sprites.flareon.front, iconSprite: BATTLE_ASSETS.sprites.flareon.icon, builder: buildFlareon },

  { slug: "poliwrath", name: "Poliwrath", category: "Water", elementTag: "Water", types: ["WATER", "FIGHTING"], level: 13, strongAgainst: "Fire, Rock", frontSprite: BATTLE_ASSETS.sprites.poliwrath.front, iconSprite: BATTLE_ASSETS.sprites.poliwrath.icon, builder: buildPoliwrath },
  { slug: "lapras", name: "Lapras", category: "Water", elementTag: "Water", types: ["WATER", "ICE"], level: 14, strongAgainst: "Fire, Dragon, Ground", frontSprite: BATTLE_ASSETS.sprites.lapras.front, iconSprite: BATTLE_ASSETS.sprites.lapras.icon, builder: buildLapras },
  { slug: "horsea", name: "Horsea", category: "Water", elementTag: "Water", types: ["WATER"], level: 14, strongAgainst: "Fire, Ground", frontSprite: BATTLE_ASSETS.sprites.horsea.front, iconSprite: BATTLE_ASSETS.sprites.horsea.icon, builder: buildHorsea },
  { slug: "tentacool", name: "Tentacool", category: "Water", elementTag: "Water", types: ["WATER", "POISON"], level: 13, strongAgainst: "Fire, Grass", frontSprite: BATTLE_ASSETS.sprites.tentacool.front, iconSprite: BATTLE_ASSETS.sprites.tentacool.icon, builder: buildTentacool },

  { slug: "bulbasaur", name: "Bulbasaur", category: "Grass", elementTag: "Grass", types: ["GRASS", "POISON"], level: 13, strongAgainst: "Water, Ground", frontSprite: BATTLE_ASSETS.sprites.bulbasaur.front, iconSprite: BATTLE_ASSETS.sprites.bulbasaur.icon, builder: buildBulbasaur },
  { slug: "venusaur", name: "Venusaur", category: "Grass", elementTag: "Grass", types: ["GRASS", "POISON"], level: 15, strongAgainst: "Water, Rock", frontSprite: BATTLE_ASSETS.sprites.venusaur.front, iconSprite: BATTLE_ASSETS.sprites.venusaur.icon, builder: buildVenusaur },
  { slug: "exeggutor", name: "Exeggutor", category: "Grass", elementTag: "Grass", types: ["GRASS", "PSYCHIC"], level: 14, strongAgainst: "Water, Fighting", frontSprite: BATTLE_ASSETS.sprites.exeggutor.front, iconSprite: BATTLE_ASSETS.sprites.exeggutor.icon, builder: buildExeggutor },

  { slug: "raichu", name: "Raichu", category: "Electric", elementTag: "Electric", types: ["ELECTRIC"], level: 13, strongAgainst: "Water, Flying", frontSprite: BATTLE_ASSETS.sprites.raichu.front, iconSprite: BATTLE_ASSETS.sprites.raichu.icon, builder: buildRaichu },
  { slug: "electabuzz", name: "Electabuzz", category: "Electric", elementTag: "Electric", types: ["ELECTRIC"], level: 13, strongAgainst: "Water, Flying", frontSprite: BATTLE_ASSETS.sprites.electabuzz.front, iconSprite: BATTLE_ASSETS.sprites.electabuzz.icon, builder: buildElectabuzz },
  { slug: "zapdos", name: "Zapdos", category: "Electric", elementTag: "Electric", types: ["ELECTRIC", "FLYING"], level: 15, strongAgainst: "Water, Grass, Flying", frontSprite: BATTLE_ASSETS.sprites.zapdos.front, iconSprite: BATTLE_ASSETS.sprites.zapdos.icon, builder: buildZapdos },

  { slug: "gengar", name: "Gengar", category: "Special", elementTag: "Grass", types: ["GHOST", "POISON"], level: 14, strongAgainst: "Psychic, Ghost, Grass", frontSprite: BATTLE_ASSETS.sprites.gengar.front, iconSprite: BATTLE_ASSETS.sprites.gengar.icon, builder: buildGengar },
  { slug: "dragonite", name: "Dragonite", category: "Special", elementTag: "Fire", types: ["DRAGON", "FLYING"], level: 15, strongAgainst: "Dragon, Grass, Fighting", frontSprite: BATTLE_ASSETS.sprites.dragonite.front, iconSprite: BATTLE_ASSETS.sprites.dragonite.icon, builder: buildDragonite },
  { slug: "rhydon", name: "Rhydon", category: "Special", elementTag: "Water", types: ["GROUND", "ROCK"], level: 14, strongAgainst: "Electric, Fire, Flying", frontSprite: BATTLE_ASSETS.sprites.rhydon.front, iconSprite: BATTLE_ASSETS.sprites.rhydon.icon, builder: buildRhydon },
] as const;

export const PLAYABLE_POKEMON_BY_SLUG: Record<string, PlayablePokemonMeta> =
  Object.fromEntries(PLAYABLE_POKEMON_ROSTER.map((p) => [p.slug, p]));

export const PLAYABLE_POKEMON_SLUGS: readonly PokemonSlug[] =
  PLAYABLE_POKEMON_ROSTER.map((p) => p.slug);

const DEFAULT_SLUG_BY_ELEMENT: Record<ElementType, PokemonSlug> = {
  Fire: "charizard",
  Water: "poliwrath",
  Grass: "bulbasaur",
  Electric: "raichu",
  Flying: "charizard",
  Fighting: "poliwrath",
  Ice: "lapras",
  Poison: "venusaur",
  Psychic: "exeggutor",
  Ghost: "gengar",
  Dragon: "dragonite",
  Ground: "rhydon",
  Rock: "rhydon",
};

export function resolvePlayerSquadSpecies(world: WorldState): PokemonSlug[] {
  const fromSaved = (world.squadSpecies ?? []).filter(
    (s): s is PokemonSlug => s in PLAYABLE_POKEMON_BY_SLUG
  );
  if (fromSaved.length > 0) {
    return Array.from(new Set(fromSaved)).slice(0, 3);
  }
  const fromElements = world.squad.map(
    (el) => DEFAULT_SLUG_BY_ELEMENT[el] ?? "charizard"
  );
  return fromElements.length > 0 ? fromElements : ["charizard", "poliwrath"];
}

function buildPokemonBySlug(slug: PokemonSlug, uid: string): PokemonInstance {
  const meta = PLAYABLE_POKEMON_BY_SLUG[slug] ?? PLAYABLE_POKEMON_BY_SLUG.charizard;
  return meta.builder(uid, meta.level);
}

function buildPokemonByElement(
  element: ElementType,
  uid: string,
  level = 14
): PokemonInstance {
  const slug = DEFAULT_SLUG_BY_ELEMENT[element] ?? "charizard";
  const meta = PLAYABLE_POKEMON_BY_SLUG[slug] ?? PLAYABLE_POKEMON_BY_SLUG.charizard;
  return meta.builder(uid, level);
}

function getRotationIndex(world: WorldState): number {
  const timeIdx =
    world.timeOfDay === "Morning"
      ? 0
      : world.timeOfDay === "Afternoon"
        ? 1
        : 2;
  const battleCount =
    (world.npcs["npc-kai"]?.knownPlayerBattleProfile?.sampleBattles ?? 0) +
    (world.npcs["npc-milo"]?.knownPlayerBattleProfile?.sampleBattles ?? 0) +
    (world.npcs["npc-astra"]?.knownPlayerBattleProfile?.sampleBattles ?? 0);
  return timeIdx + battleCount;
}

const ELEMENT_LEAD_ALTERNATIVES: Record<ElementType, readonly PokemonSlug[]> = {
  Fire: ["charizard", "ninetales", "flareon"],
  Water: ["poliwrath", "lapras", "tentacool"],
  Grass: ["exeggutor", "bulbasaur", "venusaur"],
  Electric: ["raichu", "electabuzz", "zapdos"],
  Flying: ["charizard", "zapdos", "dragonite"],
  Fighting: ["poliwrath"],
  Ice: ["lapras"],
  Poison: ["gengar", "venusaur", "tentacool"],
  Psychic: ["exeggutor"],
  Ghost: ["gengar"],
  Dragon: ["dragonite"],
  Ground: ["rhydon"],
  Rock: ["rhydon"],
};

const ASTRA_PIVOT_ALTERNATIVES: readonly PokemonSlug[] = [
  "lapras",
  "gengar",
  "rhydon",
  "poliwrath",
  "ninetales",
];

const ASTRA_ACE_ALTERNATIVES: readonly PokemonSlug[] = [
  "venusaur",
  "dragonite",
  "zapdos",
];

const KAI_TEAM_ALTERNATIVES: readonly (readonly [PokemonSlug, PokemonSlug, PokemonSlug])[] = [
  ["ninetales", "electabuzz", "horsea"],
  ["flareon", "gengar", "lapras"],
  ["rhydon", "exeggutor", "electabuzz"],
  ["charizard", "tentacool", "dragonite"],
];

const MILO_TEAM_ALTERNATIVES: readonly (readonly [PokemonSlug, PokemonSlug, PokemonSlug])[] = [
  ["ninetales", "lapras", "gengar"],
  ["lapras", "exeggutor", "rhydon"],
  ["poliwrath", "ninetales", "electabuzz"],
  ["exeggutor", "lapras", "flareon"],
];

function toTeamSummary(mon: PokemonInstance): TeamMemberSummary {
  return {
    name: mon.name,
    level: mon.level,
    types: mon.types,
    maxHp: mon.maxHp,
    moves: mon.moves.map((m) => m.name),
    icon: mon.menuIcon ?? mon.sprites.front,
  };
}

export function buildPlayerBattleParty(world: WorldState): PokemonInstance[] {
  const charmBonusByElement: Record<CoreElementType, number> = {
    Fire: Math.min(6, (world.inventory["fire-charm"] ?? 0) * 3),
    Water: Math.min(6, (world.inventory["water-charm"] ?? 0) * 3),
    Grass: Math.min(6, (world.inventory["grass-charm"] ?? 0) * 3),
    Electric: Math.min(6, (world.inventory["electric-charm"] ?? 0) * 3),
  };

  const applyCharmBonus = (
    mon: PokemonInstance,
    el: CoreElementType
  ): PokemonInstance => {
    const bonus = charmBonusByElement[el] ?? 0;
    if (bonus <= 0) return mon;
    return {
      ...mon,
      baseStats: {
        ...mon.baseStats,
        atk: mon.baseStats.atk + bonus,
        spAtk: mon.baseStats.spAtk + bonus,
      },
    };
  };

  const selectedSlugs = resolvePlayerSquadSpecies(world);
  const playerParty = selectedSlugs.map((slug, idx) => {
    const meta = PLAYABLE_POKEMON_BY_SLUG[slug];
    return applyCharmBonus(
      buildPokemonBySlug(slug, `p-${slug}-${idx}`),
      meta.elementTag
    );
  });

  // Fill up to 3 battle slots if player only selected 1 or 2 Pokémon
  const fallbackFill: PokemonSlug[] = ["charizard", "poliwrath", "raichu", "bulbasaur"];
  for (const slug of fallbackFill) {
    if (playerParty.length >= 3) break;
    if (!selectedSlugs.includes(slug)) {
      const meta = PLAYABLE_POKEMON_BY_SLUG[slug];
      playerParty.push(
        applyCharmBonus(buildPokemonBySlug(slug, `p-reserve-${slug}`), meta.elementTag)
      );
      selectedSlugs.push(slug);
    }
  }
  return playerParty;
}

export function buildPlayerBagFromWorld(world: WorldState): BagItem[] {
  const bag = createPlayerBagPresets();
  const healTonics = world.inventory["heal-tonic"] ?? 0;
  if (healTonics > 0) {
    const superPotion = bag.find((item) => item.id === "super-potion");
    if (superPotion) {
      superPotion.quantity += healTonics;
    }
  }
  return bag;
}

export function buildPlayerTeamSummary(world: WorldState): TeamMemberSummary[] {
  return buildPlayerBattleParty(world).map(toTeamSummary);
}

/**
 * Pure client-safe deterministic builder for Leader Astra's dual strategy plan:
 * - Plan A (COUNTER): hard counter to the peerTrust-selected rumor + Mart shelf sales.
 * - Plan B (VERSATILE): adaptive damage-minimizing fallback when the player pulls a clever play.
 */
export function buildDeterministicAstraStrategyPlan(
  world: WorldState
): AstraDualStrategyPlan {
  const rot = getRotationIndex(world);
  const astraState = world.npcs["npc-astra"];
  const astraProfile = astraState?.knownPlayerBattleProfile;
  const lastRumor = astraState?.lastUsedRumor;
  const trustedInformant = lastRumor?.sourceNpc ?? null;
  const informantTrustScore =
    trustedInformant && astraState?.peerTrust
      ? astraState.peerTrust[trustedInformant] ?? null
      : null;

  const targetCounterLead: ElementType = world.gymCounterLead;
  const targetElementCountered: ElementType =
    lastRumor?.claimedElement ?? COUNTER_ELEMENT_MAP[targetCounterLead];

  const leadPool = ELEMENT_LEAD_ALTERNATIVES[targetCounterLead];
  const leadSlug: PokemonSlug = leadPool[rot % leadPool.length]!;

  const pivotCandidates = ASTRA_PIVOT_ALTERNATIVES.filter(
    (s) => s !== leadSlug
  );
  let safePivotSlug: PokemonSlug =
    pivotCandidates[rot % Math.max(1, pivotCandidates.length)] ?? "lapras";

  if (astraProfile) {
    const domType = astraProfile.dominantMoveType.toUpperCase();
    const resistPivot = pivotCandidates.find((slug) => {
      const candidate = buildPokemonBySlug(slug, `check-${slug}`);
      return getTypeEffectiveness(domType, candidate.types).multiplier <= 0.5;
    });
    if (resistPivot) {
      safePivotSlug = resistPivot;
    }
  }

  const aceCandidates = ASTRA_ACE_ALTERNATIVES.filter(
    (s) => s !== leadSlug && s !== safePivotSlug
  );
  const aceSlug: PokemonSlug =
    aceCandidates[rot % aceCandidates.length] ?? "venusaur";

  // Infer tactical item focus from Maya's anonymized Mart shelf sales + scouting profile
  const sales = world.martSalesLedger;
  let counterItemFocus: AstraCounterItemFocus = "BALANCED";
  if ((sales?.["heal-tonic"] ?? 0) >= 2 || astraProfile?.archetype === "POTION_STALLER") {
    counterItemFocus = "OFFENSE_BREAK";
  } else if (
    (astraProfile?.physicalRatio ?? 0) >= 0.58 ||
    (sales?.["water-charm"] ?? 0) >= 2
  ) {
    counterItemFocus = "PHYSICAL_WALL";
  } else if (
    (sales?.["electric-charm"] ?? 0) >= 1 ||
    (sales?.["fire-charm"] ?? 0) >= 1 ||
    astraProfile?.archetype === "SETUP_SWEEPER"
  ) {
    counterItemFocus = "SPEED_CONTROL";
  }

  const martSalesSummary = formatMartSalesSummary(sales);

  return {
    id: `astra-plan-det-${Date.now()}`,
    generatedAt: new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    source: "mock-fallback",
    modelUsed: "deterministic-strategist",
    trustedInformant,
    informantTrustScore,
    martSalesVersion: world.martSalesVersion ?? 0,
    martSalesSummary,
    switchTriggerSummary:
      "Switches to Versatile plan if lead faints by T4, HP lags >=14%, or player lands 2+ clever plays.",
    counterStrategy: {
      name: `${targetCounterLead} Vanguard`,
      summary: `Pressures expected ${targetElementCountered} threats with ${leadSlug.toUpperCase()} and closes with ${aceSlug.toUpperCase()} (${counterItemFocus}).`,
      leadSlug,
      aceSlug,
      targetElementCountered,
      counterItemFocus,
      temperature: 0.22,
      aggressionBoost: 0.55,
    },
    versatileStrategy: {
      name: "Iron-Pivot Contingency",
      summary: `Pivots to ${safePivotSlug.toUpperCase()}, lowers opponent output, favors reliable neutral hits, and heals early to curb losses.`,
      safePivotSlug,
      temperature: 0.3,
      damageMinimizationBoost: 1.45,
      neutralCoverageBoost: 0.85,
      earlyHealThreshold: 0.52,
      switchHpLossThreshold: 0.38,
    },
  };
}

function buildAstraGymParty(
  world: WorldState,
  planOverride?: AstraDualStrategyPlan | null
): PokemonInstance[] {
  const plan =
    planOverride ??
    world.astraStrategyPlan ??
    buildDeterministicAstraStrategyPlan(world);

  const normalizeSlug = (raw: string, fallback: PokemonSlug): PokemonSlug =>
    (raw in PLAYABLE_POKEMON_BY_SLUG ? raw : fallback) as PokemonSlug;

  const chosen: PokemonSlug[] = [];
  const pushUnique = (slug: PokemonSlug) => {
    if (!chosen.includes(slug)) {
      chosen.push(slug);
    }
  };

  pushUnique(normalizeSlug(plan.counterStrategy.leadSlug, "bulbasaur"));
  pushUnique(normalizeSlug(plan.versatileStrategy.safePivotSlug, "lapras"));
  pushUnique(normalizeSlug(plan.counterStrategy.aceSlug, "venusaur"));

  for (const backup of ASTRA_PIVOT_ALTERNATIVES) {
    if (chosen.length >= 3) break;
    pushUnique(backup);
  }

  return [
    buildPokemonBySlug(chosen[0]!, `gym-npc-lead-${chosen[0]}`),
    buildPokemonBySlug(chosen[1]!, `gym-npc-pivot-${chosen[1]}`),
    buildPokemonBySlug(chosen[2]!, `gym-npc-ace-${chosen[2]}`),
  ];
}

function buildKaiRivalParty(world: WorldState): PokemonInstance[] {
  const rot = getRotationIndex(world);
  const trio = KAI_TEAM_ALTERNATIVES[rot % KAI_TEAM_ALTERNATIVES.length];
  return trio.map((slug, idx) =>
    buildPokemonBySlug(slug, `rival-kai-${slug}-${idx}`)
  );
}

function buildMiloScoutParty(world: WorldState): PokemonInstance[] {
  const rot = getRotationIndex(world);
  const trio = MILO_TEAM_ALTERNATIVES[rot % MILO_TEAM_ALTERNATIVES.length];
  return trio.map((slug, idx) =>
    buildPokemonBySlug(slug, `scout-milo-${slug}-${idx}`)
  );
}

/**
 * Strictly capped Trainer Milo probing bag (max 2 items total, 0 Revives).
 */
export function buildMiloProbingBag(
  _scoutedProfile?: PlayerBattleProfile | null
): BagItem[] {
  return enforceNpcBagCap([makeNpcItem("potion", 1), makeNpcItem("x-defense", 1)], 2);
}

export function buildNpcTeamSummary(
  npcId: NpcId,
  world: WorldState
): TeamMemberSummary[] {
  if (npcId === "npc-astra") {
    return buildAstraGymParty(world).map(toTeamSummary);
  }
  if (npcId === "npc-kai") {
    return buildKaiRivalParty(world).map(toTeamSummary);
  }
  if (npcId === "npc-milo") {
    return buildMiloScoutParty(world).map(toTeamSummary);
  }
  return [];
}

export function createDefaultBattleState(): BattleState {
  return {
    phase: "INTRO",
    turnNumber: 1,
    player: {
      id: "player-red",
      name: "RED",
      title: "TRAINER",
      isNpc: false,
      sprite: BATTLE_ASSETS.trainers.playerBack,
      party: [
        buildCharizard("p-charizard-1", 14),
        buildPoliwrath("p-poliwrath-2", 13),
        buildRaichu("p-raichu-3", 13),
      ],
      activePartyIndex: 0,
      bag: createPlayerBagPresets(),
    },
    npc: {
      id: "npc-astra",
      name: "ASTRA",
      title: "LEADER",
      isNpc: true,
      aiProfile: "placeholder-gym-leader",
      sprite: BATTLE_ASSETS.trainers.astraFront,
      party: [
        buildBulbasaur("npc-bulbasaur-1", 13),
        buildPoliwrath("npc-poliwrath-2", 14),
        buildVenusaur("npc-venusaur-3", 15),
      ],
      activePartyIndex: 0,
      bag: createNpcBagPresets(),
    },
    selectedItemId: null,
    dialogueQueue: [],
    activeAnimation: null,
    battleLog: [],
    winner: null,
  };
}

export function createGymBattleState(world: WorldState): BattleState {
  const plan =
    world.astraStrategyPlan ?? buildDeterministicAstraStrategyPlan(world);
  const playerParty = buildPlayerBattleParty(world);
  const npcParty = buildAstraGymParty(world, plan);
  const bag = buildPlayerBagFromWorld(world);

  return {
    phase: "INTRO",
    turnNumber: 1,
    player: {
      id: "player-challenger",
      name: "RED",
      title: "TRAINER",
      isNpc: false,
      sprite: BATTLE_ASSETS.trainers.playerBack,
      party: playerParty,
      activePartyIndex: 0,
      bag,
    },
    npc: {
      id: "npc-astra",
      name: "ASTRA",
      title: "LEADER",
      isNpc: true,
      aiProfile: `dual:${plan.counterStrategy.name} / ${plan.versatileStrategy.name}`,
      sprite: BATTLE_ASSETS.trainers.astraFront,
      party: npcParty,
      activePartyIndex: 0,
      bag: buildAstraGymBag(world, plan),
    },
    selectedItemId: null,
    dialogueQueue: [],
    activeAnimation: null,
    battleLog: [],
    winner: null,
  };
}

export function createRivalBattleState(world: WorldState): BattleState {
  const playerParty = buildPlayerBattleParty(world);
  const npcParty = buildKaiRivalParty(world);
  const bag = buildPlayerBagFromWorld(world);
  const kaiScoutedProfile = world.npcs["npc-kai"]?.knownPlayerBattleProfile;

  return {
    phase: "INTRO",
    turnNumber: 1,
    player: {
      id: "player-challenger",
      name: "RED",
      title: "TRAINER",
      isNpc: false,
      sprite: BATTLE_ASSETS.trainers.playerBack,
      party: playerParty,
      activePartyIndex: 0,
      bag,
    },
    npc: {
      id: "npc-kai",
      name: "KAI",
      title: "RIVAL",
      isNpc: true,
      aiProfile: kaiScoutedProfile
        ? `adaptive-softmax:${kaiScoutedProfile.archetype}`
        : "softmax-rival-kai",
      sprite: BATTLE_ASSETS.trainers.kaiFront,
      party: npcParty,
      activePartyIndex: 0,
      bag: buildAdaptiveNpcBag(kaiScoutedProfile),
    },
    selectedItemId: null,
    dialogueQueue: [],
    activeAnimation: null,
    battleLog: [],
    winner: null,
  };
}

export function createMiloBattleState(world: WorldState): BattleState {
  const playerParty = buildPlayerBattleParty(world);
  const npcParty = buildMiloScoutParty(world);
  const bag = buildPlayerBagFromWorld(world);
  const miloScoutedProfile = world.npcs["npc-milo"]?.knownPlayerBattleProfile;

  return {
    phase: "INTRO",
    turnNumber: 1,
    player: {
      id: "player-challenger",
      name: "RED",
      title: "TRAINER",
      isNpc: false,
      sprite: BATTLE_ASSETS.trainers.playerBack,
      party: playerParty,
      activePartyIndex: 0,
      bag,
    },
    npc: {
      id: "npc-milo",
      name: "MILO",
      title: "TRAINER",
      isNpc: true,
      aiProfile: miloScoutedProfile
        ? `probing-softmax:${miloScoutedProfile.archetype}`
        : "probing-softmax-tactician",
      sprite: BATTLE_ASSETS.trainers.miloFront,
      party: npcParty,
      activePartyIndex: 0,
      bag: buildMiloProbingBag(miloScoutedProfile),
    },
    selectedItemId: null,
    dialogueQueue: [],
    activeAnimation: null,
    battleLog: [],
    winner: null,
  };
}

export function createBattleStateForNpc(
  npcId: NpcId,
  world: WorldState
): BattleState {
  if (npcId === "npc-kai") {
    return createRivalBattleState(world);
  }
  if (npcId === "npc-milo") {
    return createMiloBattleState(world);
  }
  return createGymBattleState(world);
}
