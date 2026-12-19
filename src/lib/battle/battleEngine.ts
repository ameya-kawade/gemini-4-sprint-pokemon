import {
  clampStatStage,
  createDefaultStatStages,
  getActivePokemon,
  getEffectiveStat,
} from "@/lib/battle/battleSelectors";
import type {
  BagItem,
  BattleAction,
  BattleSide,
  BattleState,
  MoveSlot,
  PokemonInstance,
  StatKey,
  TrainerState,
} from "@/types/battle";

export const STAT_LABELS: Record<StatKey, string> = {
  atk: "ATTACK",
  def: "DEFENSE",
  spAtk: "SP. ATK",
  spDef: "SP. DEF",
  spd: "SPEED",
  accuracy: "accuracy",
  evasion: "evasion",
};

const SUPER_EFFECTIVE: Record<string, string[]> = {
  FIRE: ["GRASS", "BUG", "ICE", "STEEL"],
  WATER: ["FIRE", "GROUND", "ROCK"],
  GRASS: ["WATER", "GROUND", "ROCK"],
  ELECTRIC: ["WATER", "FLYING"],
  FLYING: ["GRASS", "FIGHTING", "BUG"],
  FIGHTING: ["NORMAL", "ICE", "ROCK", "STEEL", "DARK"],
  POISON: ["GRASS"],
  STEEL: ["ICE", "ROCK"],
  ICE: ["GRASS", "GROUND", "FLYING", "DRAGON"],
  PSYCHIC: ["FIGHTING", "POISON"],
  GHOST: ["PSYCHIC", "GHOST"],
  GROUND: ["FIRE", "ELECTRIC", "POISON", "ROCK", "STEEL"],
  ROCK: ["FIRE", "ICE", "FLYING", "BUG"],
  DRAGON: ["DRAGON"],
};

const NOT_VERY_EFFECTIVE: Record<string, string[]> = {
  FIRE: ["WATER", "FIRE", "ROCK", "DRAGON"],
  WATER: ["GRASS", "WATER", "DRAGON"],
  GRASS: ["FIRE", "GRASS", "POISON", "FLYING", "BUG", "DRAGON", "STEEL"],
  ELECTRIC: ["GRASS", "ELECTRIC", "DRAGON"],
  FLYING: ["ELECTRIC", "ROCK", "STEEL"],
  FIGHTING: ["POISON", "FLYING", "PSYCHIC", "BUG"],
  POISON: ["POISON", "GROUND", "ROCK", "GHOST"],
  STEEL: ["FIRE", "WATER", "ELECTRIC", "STEEL"],
  ICE: ["FIRE", "WATER", "ICE", "STEEL"],
  PSYCHIC: ["PSYCHIC", "STEEL"],
  GHOST: ["DARK", "STEEL"],
  GROUND: ["GRASS", "BUG"],
  ROCK: ["FIGHTING", "GROUND", "STEEL"],
  DRAGON: ["STEEL"],
};

const NO_EFFECT: Record<string, string[]> = {
  NORMAL: ["GHOST"],
  ELECTRIC: ["GROUND"],
  FIGHTING: ["GHOST"],
  POISON: ["STEEL"],
  GHOST: ["NORMAL"],
  GROUND: ["FLYING"],
  PSYCHIC: ["DARK"],
};

export function getTypeEffectiveness(
  moveType: string,
  defenderTypes: string[]
): { multiplier: number; message: string | null } {
  const mType = moveType.toUpperCase();
  let multiplier = 1;

  for (const dTypeRaw of defenderTypes) {
    const dType = dTypeRaw.toUpperCase();
    if (NO_EFFECT[mType]?.includes(dType)) {
      multiplier = 0;
      break;
    }
    if (SUPER_EFFECTIVE[mType]?.includes(dType)) {
      multiplier *= 2;
    } else if (NOT_VERY_EFFECTIVE[mType]?.includes(dType)) {
      multiplier *= 0.5;
    }
  }

  let message: string | null = null;
  if (multiplier === 0) {
    message = "It doesn't affect the foe...";
  } else if (multiplier > 1) {
    message = "It's super effective!";
  } else if (multiplier < 1) {
    message = "It's not very effective...";
  }

  return { multiplier, message };
}

export function calculateDamage(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveSlot,
  randomRoll = 0.92 + Math.random() * 0.08
): { damage: number; effectivenessMessage: string | null } {
  if (move.category === "STATUS" || move.power <= 0) {
    return { damage: 0, effectivenessMessage: null };
  }

  const atkStat =
    move.category === "PHYSICAL"
      ? getEffectiveStat(attacker, "atk")
      : getEffectiveStat(attacker, "spAtk");
  const defStat =
    move.category === "PHYSICAL"
      ? getEffectiveStat(defender, "def")
      : getEffectiveStat(defender, "spDef");

  const levelFactor = (2 * attacker.level) / 5 + 2;
  const baseDamage = ((levelFactor * move.power * (atkStat / Math.max(1, defStat))) / 50) + 2;
  const stab = attacker.types.includes(move.type.toUpperCase()) ? 1.5 : 1.0;
  const { multiplier, message } = getTypeEffectiveness(move.type, defender.types);

  if (multiplier === 0) {
    return { damage: 0, effectivenessMessage: message };
  }

  const finalDamage = Math.max(
    1,
    Math.floor(baseDamage * stab * multiplier * randomRoll)
  );

  return { damage: finalDamage, effectivenessMessage: message };
}

export function applyStatStageChange(
  pokemon: PokemonInstance,
  stat: StatKey,
  stages: number
): { updatedPokemon: PokemonInstance; actualDelta: number; message: string } {
  const current = pokemon.statStages[stat];
  const next = clampStatStage(current + stages);
  const actualDelta = next - current;
  const statLabel = STAT_LABELS[stat];

  if (actualDelta === 0) {
    const capMsg =
      stages > 0
        ? `${pokemon.name}'s ${statLabel} won't go any higher!`
        : `${pokemon.name}'s ${statLabel} won't go any lower!`;
    return { updatedPokemon: pokemon, actualDelta: 0, message: capMsg };
  }

  const updatedPokemon: PokemonInstance = {
    ...pokemon,
    statStages: {
      ...pokemon.statStages,
      [stat]: next,
    },
  };

  let verb = "rose!";
  if (actualDelta >= 2) {
    verb = "sharply rose!";
  } else if (actualDelta === 1) {
    verb = "rose!";
  } else if (actualDelta <= -2) {
    verb = "harshly fell!";
  } else if (actualDelta === -1) {
    verb = "fell!";
  }

  return {
    updatedPokemon,
    actualDelta,
    message: `${pokemon.name}'s ${statLabel} ${verb}`,
  };
}

export function resetPokemonStatStages(
  pokemon: PokemonInstance
): PokemonInstance {
  return {
    ...pokemon,
    statStages: createDefaultStatStages(),
  };
}

export interface ItemValidationResult {
  valid: boolean;
  reason?: string;
  item?: BagItem;
}

export function validateItemUse(
  trainer: TrainerState,
  itemId: string,
  targetPartyIndex: number
): ItemValidationResult {
  const item = trainer.bag.find((entry) => entry.id === itemId);
  if (!item || item.quantity <= 0) {
    return { valid: false, reason: "You don't have any left!" };
  }

  if (item.effectType === "BOOST_STAT") {
    const active = getActivePokemon(trainer);
    if (!active || active.isFainted || !item.statEffect) {
      return { valid: false, reason: "It won't have any effect." };
    }
    if (active.statStages[item.statEffect.stat] >= 6) {
      return { valid: false, reason: "It won't have any effect." };
    }
    return { valid: true, item };
  }

  const target = trainer.party[targetPartyIndex];
  if (!target) {
    return { valid: false, reason: "It won't have any effect." };
  }

  if (item.effectType === "HEAL_HP") {
    if (target.isFainted || target.currentHp >= target.maxHp) {
      return { valid: false, reason: "It won't have any effect." };
    }
    return { valid: true, item };
  }

  if (item.effectType === "REVIVE") {
    if (!target.isFainted) {
      return { valid: false, reason: "It won't have any effect." };
    }
    return { valid: true, item };
  }

  return { valid: false, reason: "It won't have any effect." };
}

export interface AppliedItemResult {
  updatedTrainer: TrainerState;
  item: BagItem;
  targetIndex: number;
  hpDelta: number;
  statChange?: { stat: StatKey; delta: number };
  messages: string[];
}

export function applyItemEffect(
  trainer: TrainerState,
  itemId: string,
  targetPartyIndex: number
): AppliedItemResult | null {
  const validation = validateItemUse(trainer, itemId, targetPartyIndex);
  if (!validation.valid || !validation.item) {
    return null;
  }

  const item = validation.item;
  const resolvedIndex =
    item.effectType === "BOOST_STAT"
      ? trainer.activePartyIndex
      : targetPartyIndex;

  const target = trainer.party[resolvedIndex];
  if (!target) {
    return null;
  }

  const nextBag = trainer.bag.map((entry) =>
    entry.id === item.id ? { ...entry, quantity: entry.quantity - 1 } : entry
  );
  const nextParty = [...trainer.party];
  const trainerLabel = trainer.isNpc
    ? `${trainer.title} ${trainer.name}`
    : trainer.name;

  if (item.effectType === "HEAL_HP") {
    const amount = item.healAmount ?? 20;
    const nextHp = Math.min(target.maxHp, target.currentHp + amount);
    const hpDelta = nextHp - target.currentHp;
    nextParty[resolvedIndex] = { ...target, currentHp: nextHp };
    return {
      updatedTrainer: { ...trainer, party: nextParty, bag: nextBag },
      item,
      targetIndex: resolvedIndex,
      hpDelta,
      messages: [
        `${trainerLabel} used ${item.name}!`,
        `${target.name}'s HP was restored!`,
      ],
    };
  }

  if (item.effectType === "REVIVE") {
    const ratio = item.reviveHpRatio ?? 0.5;
    const restoredHp =
      ratio >= 1
        ? target.maxHp
        : Math.max(1, Math.floor(target.maxHp * ratio));
    nextParty[resolvedIndex] = {
      ...target,
      isFainted: false,
      status: "NONE",
      statStages: createDefaultStatStages(),
      currentHp: restoredHp,
    };
    return {
      updatedTrainer: { ...trainer, party: nextParty, bag: nextBag },
      item,
      targetIndex: resolvedIndex,
      hpDelta: restoredHp,
      messages: [
        `${trainerLabel} used ${item.name}!`,
        `${target.name} regained health!`,
      ],
    };
  }

  if (item.effectType === "BOOST_STAT" && item.statEffect) {
    const { updatedPokemon, actualDelta, message } = applyStatStageChange(
      target,
      item.statEffect.stat,
      item.statEffect.stages
    );
    nextParty[resolvedIndex] = updatedPokemon;
    return {
      updatedTrainer: { ...trainer, party: nextParty, bag: nextBag },
      item,
      targetIndex: resolvedIndex,
      hpDelta: 0,
      statChange: { stat: item.statEffect.stat, delta: actualDelta },
      messages: [`${trainerLabel} used ${item.name}!`, message],
    };
  }

  return null;
}

function getActionPriority(action: BattleAction): number {
  if (action.type === "SWITCH_POKEMON") {
    return 6;
  }
  if (action.type === "USE_ITEM") {
    return 5;
  }
  return 0;
}

export function resolveTurnOrder(
  state: BattleState,
  playerAction: BattleAction,
  npcAction: BattleAction
): Array<{ actor: BattleSide; action: BattleAction }> {
  const playerPrio = getActionPriority(playerAction);
  const npcPrio = getActionPriority(npcAction);

  if (playerPrio !== npcPrio) {
    return playerPrio > npcPrio
      ? [
          { actor: "PLAYER", action: playerAction },
          { actor: "NPC", action: npcAction },
        ]
      : [
          { actor: "NPC", action: npcAction },
          { actor: "PLAYER", action: playerAction },
        ];
  }

  const playerSpd = getEffectiveStat(getActivePokemon(state.player), "spd");
  const npcSpd = getEffectiveStat(getActivePokemon(state.npc), "spd");

  if (playerSpd >= npcSpd) {
    return [
      { actor: "PLAYER", action: playerAction },
      { actor: "NPC", action: npcAction },
    ];
  }

  return [
    { actor: "NPC", action: npcAction },
    { actor: "PLAYER", action: playerAction },
  ];
}
