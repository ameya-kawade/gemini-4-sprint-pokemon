import type {
  BagItem,
  BattleLogEntry,
  BattlePhase,
  BattleSide,
  BattleState,
  PokemonInstance,
  StatKey,
  StatStages,
  TrainerState,
} from "@/types/battle";

export function createDefaultStatStages(): StatStages {
  return {
    atk: 0,
    def: 0,
    spAtk: 0,
    spDef: 0,
    spd: 0,
    accuracy: 0,
    evasion: 0,
  };
}

export function clampStatStage(stage: number): number {
  return Math.max(-6, Math.min(6, stage));
}

export function getStatStageMultiplier(stage: number): number {
  const clamped = clampStatStage(stage);
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

export function getActivePokemon(trainer: TrainerState): PokemonInstance {
  return trainer.party[trainer.activePartyIndex] ?? trainer.party[0];
}

export function getEffectiveStat(
  pokemon: PokemonInstance,
  stat: StatKey
): number {
  if (stat === "accuracy" || stat === "evasion") {
    const stage = pokemon.statStages[stat];
    const mult = stage >= 0 ? (3 + stage) / 3 : 3 / (3 - stage);
    return Math.round(100 * mult);
  }
  const base = pokemon.baseStats[stat];
  const mult = getStatStageMultiplier(pokemon.statStages[stat]);
  return Math.max(1, Math.floor(base * mult));
}

export function hasHealthyBenchPokemon(trainer: TrainerState): boolean {
  return trainer.party.some(
    (mon, idx) => idx !== trainer.activePartyIndex && !mon.isFainted && mon.currentHp > 0
  );
}

export function hasAnyHealthyPokemon(trainer: TrainerState): boolean {
  return trainer.party.some((mon) => !mon.isFainted && mon.currentHp > 0);
}

export function getFirstHealthyPartyIndex(trainer: TrainerState): number {
  return trainer.party.findIndex((mon) => !mon.isFainted && mon.currentHp > 0);
}

export interface SerializableTrainerSnapshot {
  id: string;
  name: string;
  title: string;
  isNpc: boolean;
  aiProfile?: string;
  activePartyIndex: number;
  activePokemon: PokemonInstance;
  party: PokemonInstance[];
  bag: BagItem[];
}

export interface SerializableBattleSnapshot {
  phase: BattlePhase;
  turnNumber: number;
  winner: BattleSide | null;
  player: SerializableTrainerSnapshot;
  npc: SerializableTrainerSnapshot;
  battleLog: BattleLogEntry[];
}

function clonePokemon(mon: PokemonInstance): PokemonInstance {
  return {
    ...mon,
    types: [...mon.types],
    baseStats: { ...mon.baseStats },
    statStages: { ...mon.statStages },
    moves: mon.moves.map((m) => ({
      ...m,
      statEffect: m.statEffect ? { ...m.statEffect } : undefined,
    })),
    sprites: { ...mon.sprites },
  };
}

function cloneTrainerSnapshot(trainer: TrainerState): SerializableTrainerSnapshot {
  const party = trainer.party.map(clonePokemon);
  const activePokemon = party[trainer.activePartyIndex] ?? party[0];
  return {
    id: trainer.id,
    name: trainer.name,
    title: trainer.title,
    isNpc: trainer.isNpc,
    aiProfile: trainer.aiProfile,
    activePartyIndex: trainer.activePartyIndex,
    activePokemon: clonePokemon(activePokemon),
    party,
    bag: trainer.bag.map((item) => ({
      ...item,
      statEffect: item.statEffect ? { ...item.statEffect } : undefined,
    })),
  };
}

export function getSerializableBattleSnapshot(
  state: BattleState
): SerializableBattleSnapshot {
  return {
    phase: state.phase,
    turnNumber: state.turnNumber,
    winner: state.winner,
    player: cloneTrainerSnapshot(state.player),
    npc: cloneTrainerSnapshot(state.npc),
    battleLog: state.battleLog.map((entry) => ({
      ...entry,
      statChange: entry.statChange ? { ...entry.statChange } : undefined,
    })),
  };
}
