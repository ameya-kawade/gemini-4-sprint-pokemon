export type StatKey =
  | "atk"
  | "def"
  | "spAtk"
  | "spDef"
  | "spd"
  | "accuracy"
  | "evasion";

export interface StatStages {
  atk: number; // clamped -6 to +6
  def: number; // clamped -6 to +6
  spAtk: number; // clamped -6 to +6
  spDef: number; // clamped -6 to +6
  spd: number; // clamped -6 to +6
  accuracy: number; // clamped -6 to +6
  evasion: number; // clamped -6 to +6
}

export type ItemCategory = "MEDICINE" | "BATTLE_ITEMS";
export type ItemEffectType = "HEAL_HP" | "BOOST_STAT" | "REVIVE";

export interface BagItem {
  id: string;
  name: string;
  category: ItemCategory;
  effectType: ItemEffectType;
  description: string;
  quantity: number;
  icon?: string; // path to local downloaded asset if available
  healAmount?: number; // flat HP for HEAL_HP (9999 for Max Potion)
  reviveHpRatio?: number; // 0.5 for Revive, 1.0 for Max Revive
  statEffect?: {
    stat: StatKey;
    stages: number; // e.g., +1 or +2
  };
}

export interface MoveSlot {
  id: string;
  name: string;
  type: string;
  category: "PHYSICAL" | "SPECIAL" | "STATUS";
  power: number; // 0 for status moves
  accuracy: number;
  currentPp: number;
  maxPp: number;
  statEffect?: {
    target: "SELF" | "OPPONENT";
    stat: StatKey;
    stages: number; // e.g., +1, +2, -1, -2
    chance: number; // 0-100
  };
  animationType:
    | "TACKLE"
    | "SCRATCH"
    | "EMBER"
    | "WATER_GUN"
    | "VINE_WHIP"
    | "THUNDER_SHOCK"
    | "STAT_UP"
    | "STAT_DOWN";
}

export interface PokemonInstance {
  uid: string;
  speciesId: number;
  name: string;
  gender: "M" | "F" | "NONE";
  level: number;
  types: string[];
  maxHp: number;
  currentHp: number;
  exp: number;
  expToNextLevel: number;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spAtk: number;
    spDef: number;
    spd: number;
  };
  statStages: StatStages;
  status: "NONE" | "PAR" | "BRN" | "PSN" | "SLP" | "FRZ";
  isFainted: boolean;
  moves: MoveSlot[];
  sprites: { front: string; back: string };
  menuIcon?: string;
}

export interface TrainerState {
  id: string;
  name: string;
  title: string; // e.g., "TRAINER", "RIVAL", "CHAMPION"
  isNpc: boolean;
  aiProfile?: string; // placeholder metadata for future AI/deterministic logic
  sprite?: string;
  party: PokemonInstance[];
  activePartyIndex: number;
  bag: BagItem[];
}

export type BattleSide = "PLAYER" | "NPC";

export type BattlePhase =
  | "INTRO"
  | "SEND_OUT"
  | "ACTION_SELECT"
  | "MOVE_SELECT"
  | "PARTY_SELECT"
  | "BAG_SELECT"
  | "ITEM_TARGET_SELECT"
  | "TURN_EXECUTION"
  | "FORCED_SWITCH"
  | "BATTLE_END";

export type BattleAction =
  | { type: "USE_MOVE"; moveIndex: number }
  | { type: "SWITCH_POKEMON"; partyIndex: number }
  | { type: "USE_ITEM"; itemId: string; targetPartyIndex: number };

export interface BattleLogEntry {
  turn: number;
  actor: BattleSide;
  actionType: "MOVE" | "SWITCH" | "ITEM";
  detail: string;
  hpDelta?: number;
  statChange?: { target: BattleSide; stat: StatKey; delta: number };
  // Structured telemetry for Player Battle-Style Analyzer
  moveId?: string;
  moveType?: string;
  moveCategory?: "PHYSICAL" | "SPECIAL" | "STATUS";
  effectivenessMultiplier?: number;
  itemId?: string;
  itemEffectType?: ItemEffectType;
  actorHpRatioBefore?: number;
  switchedSpecies?: string;
}

export interface SoftmaxCandidateDebug {
  label: string;
  action: BattleAction;
  utility: number;
  probability: number;
  reasonTag: string;
  outplayCallout?: string;
}

export interface NpcDecisionTrace {
  turn: number;
  temperature: number;
  usedScoutingProfile: boolean;
  archetypeCountered?: string;
  strategyMode?: "COUNTER" | "VERSATILE";
  strategyName?: string;
  chosenLabel: string;
  chosenProbability: number;
  outplayTag?: string;
  outplayCallout?: string;
  candidates: SoftmaxCandidateDebug[];
}

export type AnimationEvent =
  | { type: "INTRO_SLIDE" }
  | { type: "SEND_OUT"; actor: BattleSide; isSwitch?: boolean }
  | { type: "RECALL"; actor: BattleSide }
  | {
      type: "ATTACK";
      actor: BattleSide;
      target: BattleSide;
      animationType: MoveSlot["animationType"];
    }
  | { type: "HIT_BLINK"; target: BattleSide }
  | { type: "STAT_CHANGE"; target: BattleSide; direction: "UP" | "DOWN" }
  | { type: "HEAL"; target: BattleSide; partyIndex?: number }
  | { type: "REVIVE"; target: BattleSide; partyIndex: number }
  | { type: "FAINT"; target: BattleSide };

export interface BattleState {
  phase: BattlePhase;
  turnNumber: number;
  player: TrainerState;
  npc: TrainerState;
  selectedItemId: string | null;
  dialogueQueue: string[];
  activeAnimation: AnimationEvent | null;
  battleLog: BattleLogEntry[];
  winner: BattleSide | null;
}
