import { BATTLE_ASSETS } from "@/data/battleAssets";
import { createDefaultStatStages } from "@/lib/battle/battleSelectors";
import type {
  BagItem,
  BattleState,
  MoveSlot,
  PokemonInstance,
} from "@/types/battle";
import type { ElementType, WorldState } from "@/types/game";

const MOVES: Record<string, Omit<MoveSlot, "currentPp">> = {
  scratch: {
    id: "scratch",
    name: "SCRATCH",
    type: "NORMAL",
    category: "PHYSICAL",
    power: 40,
    accuracy: 100,
    maxPp: 35,
    animationType: "SCRATCH",
  },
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
  ember: {
    id: "ember",
    name: "EMBER",
    type: "FIRE",
    category: "SPECIAL",
    power: 40,
    accuracy: 100,
    maxPp: 25,
    animationType: "EMBER",
  },
  waterGun: {
    id: "water-gun",
    name: "WATER GUN",
    type: "WATER",
    category: "SPECIAL",
    power: 40,
    accuracy: 100,
    maxPp: 25,
    animationType: "WATER_GUN",
  },
  vineWhip: {
    id: "vine-whip",
    name: "VINE WHIP",
    type: "GRASS",
    category: "PHYSICAL",
    power: 40,
    accuracy: 100,
    maxPp: 25,
    animationType: "VINE_WHIP",
  },
  thunderShock: {
    id: "thunder-shock",
    name: "THUNDER SHOCK",
    type: "ELECTRIC",
    category: "SPECIAL",
    power: 40,
    accuracy: 100,
    maxPp: 30,
    animationType: "THUNDER_SHOCK",
  },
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
  swordsDance: {
    id: "swords-dance",
    name: "SWORDS DANCE",
    type: "NORMAL",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 20,
    statEffect: { target: "SELF", stat: "atk", stages: 2, chance: 100 },
    animationType: "STAT_UP",
  },
  withdraw: {
    id: "withdraw",
    name: "WITHDRAW",
    type: "WATER",
    category: "STATUS",
    power: 0,
    accuracy: 100,
    maxPp: 40,
    statEffect: { target: "SELF", stat: "def", stages: 1, chance: 100 },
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
    type: "NORMAL",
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

export function createNpcBagPresets(): BagItem[] {
  return [
    {
      id: "potion",
      name: "POTION",
      category: "MEDICINE",
      effectType: "HEAL_HP",
      description: "Restores 20 HP.",
      quantity: 2,
      healAmount: 20,
    },
    {
      id: "x-defense",
      name: "X DEFENSE",
      category: "BATTLE_ITEMS",
      effectType: "BOOST_STAT",
      description: "Raises DEFENSE by 1 stage.",
      quantity: 1,
      icon: BATTLE_ASSETS.icons.xDefense,
      statEffect: { stat: "def", stages: 1 },
    },
    {
      id: "revive",
      name: "REVIVE",
      category: "MEDICINE",
      effectType: "REVIVE",
      description: "Revives fainted POKéMON to half HP.",
      quantity: 1,
      reviveHpRatio: 0.5,
    },
  ];
}

function buildCinder(uid: string, level = 14): PokemonInstance {
  return {
    uid,
    speciesId: 4,
    name: "CINDER",
    gender: "M",
    level,
    types: ["FIRE"],
    maxHp: 44,
    currentHp: 44,
    exp: 680,
    expToNextLevel: 1000,
    baseStats: { hp: 44, atk: 52, def: 43, spAtk: 60, spDef: 50, spd: 65 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("scratch"),
      makeMove("growl"),
      makeMove("ember"),
      makeMove("swordsDance"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.cinder.front,
      back: BATTLE_ASSETS.sprites.cinder.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.cinder.icon,
  };
}

function buildBrookfin(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 7,
    name: "BROOKFIN",
    gender: "F",
    level,
    types: ["WATER"],
    maxHp: 46,
    currentHp: 46,
    exp: 520,
    expToNextLevel: 1000,
    baseStats: { hp: 46, atk: 48, def: 62, spAtk: 54, spDef: 60, spd: 46 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("tackle"),
      makeMove("tailWhip"),
      makeMove("waterGun"),
      makeMove("withdraw"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.brookfin.front,
      back: BATTLE_ASSETS.sprites.brookfin.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.brookfin.icon,
  };
}

function buildSprout(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 1,
    name: "SPROUT",
    gender: "F",
    level,
    types: ["GRASS"],
    maxHp: 45,
    currentHp: 45,
    exp: 490,
    expToNextLevel: 1000,
    baseStats: { hp: 45, atk: 49, def: 49, spAtk: 60, spDef: 60, spd: 48 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("tackle"),
      makeMove("growl"),
      makeMove("vineWhip"),
      makeMove("withdraw"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.sprout.front,
      back: BATTLE_ASSETS.sprites.sprout.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.sprout.icon,
  };
}

function buildVoltviper(uid: string, level = 13): PokemonInstance {
  return {
    uid,
    speciesId: 25,
    name: "VOLTVIPER",
    gender: "M",
    level,
    types: ["ELECTRIC"],
    maxHp: 40,
    currentHp: 40,
    exp: 410,
    expToNextLevel: 1000,
    baseStats: { hp: 40, atk: 54, def: 42, spAtk: 58, spDef: 48, spd: 72 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("scratch"),
      makeMove("thunderShock"),
      makeMove("growl"),
      makeMove("agility"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.voltviper.front,
      back: BATTLE_ASSETS.sprites.voltviper.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.voltviper.icon,
  };
}

function buildLeafclaw(uid: string, level = 15): PokemonInstance {
  return {
    uid,
    speciesId: 2,
    name: "LEAFCLAW",
    gender: "M",
    level,
    types: ["GRASS"],
    maxHp: 56,
    currentHp: 56,
    exp: 800,
    expToNextLevel: 1000,
    baseStats: { hp: 56, atk: 62, def: 60, spAtk: 70, spDef: 65, spd: 58 },
    statStages: createDefaultStatStages(),
    status: "NONE",
    isFainted: false,
    moves: [
      makeMove("scratch"),
      makeMove("vineWhip"),
      makeMove("smokescreen"),
      makeMove("swordsDance"),
    ],
    sprites: {
      front: BATTLE_ASSETS.sprites.leafclaw.front,
      back: BATTLE_ASSETS.sprites.leafclaw.back,
    },
    menuIcon: BATTLE_ASSETS.sprites.leafclaw.icon,
  };
}

function buildPokemonByElement(
  element: ElementType,
  uid: string,
  level = 14
): PokemonInstance {
  switch (element) {
    case "Fire":
      return buildCinder(uid, level);
    case "Water":
      return buildBrookfin(uid, level);
    case "Grass":
      return buildSprout(uid, level);
    case "Electric":
      return buildVoltviper(uid, level);
  }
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
        buildCinder("p-cinder-1", 14),
        buildBrookfin("p-brookfin-2", 13),
        buildVoltviper("p-voltviper-3", 13),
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
        buildSprout("npc-sprout-1", 13),
        buildBrookfin("npc-brookfin-2", 14),
        buildLeafclaw("npc-leafclaw-3", 15),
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
  const playerParty = world.squad.map((el, idx) =>
    buildPokemonByElement(el, `gym-p-${el.toLowerCase()}-${idx}`, 14)
  );
  if (playerParty.length < 3) {
    const missing = (["Fire", "Water", "Grass", "Electric"] as ElementType[]).find(
      (el) => !world.squad.includes(el)
    );
    if (missing) {
      playerParty.push(
        buildPokemonByElement(missing, `gym-p-reserve-${missing.toLowerCase()}`, 12)
      );
    }
  }

  const astraLead = buildPokemonByElement(
    world.gymCounterLead,
    `gym-npc-lead-${world.gymCounterLead.toLowerCase()}`,
    14
  );
  const npcParty: PokemonInstance[] = [
    astraLead,
    buildLeafclaw("gym-npc-leafclaw", 15),
  ];

  const bag = createPlayerBagPresets();
  const healTonics = world.inventory["heal-tonic"] ?? 0;
  if (healTonics > 0) {
    const superPotion = bag.find((item) => item.id === "super-potion");
    if (superPotion) {
      superPotion.quantity += healTonics;
    }
  }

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
      aiProfile: "placeholder-gym-leader",
      sprite: BATTLE_ASSETS.trainers.astraFront,
      party: npcParty,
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
