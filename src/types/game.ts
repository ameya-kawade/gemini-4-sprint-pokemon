import type { NpcId } from "@/data/npcs";
import type { AudioKey, EmoteKind } from "@/game/assetKeys";

export type { NpcId };

export type ElementType = "Fire" | "Water" | "Grass" | "Electric";

export type TimeOfDay = "Morning" | "Afternoon" | "Evening";

export type ActionId =
  | "NONE"
  | "SHOW_SHOP_ITEMS"
  | "OPEN_SHOP"
  | "BUY_ITEM"
  | "SELL_ITEM"
  | "APPLY_DISCOUNT"
  | "GET_TEAM_INFO"
  | "SWAP_SQUAD"
  | "ISSUE_LEAGUE_PASS"
  | "START_GYM_BATTLE"
  | "START_RIVAL_BATTLE"
  | "GRANT_BADGE";

export interface ActionParams {
  itemId?: ItemId;
  quantity?: number;
  battleNpcId?: NpcId;
}

export interface TeamMemberSummary {
  name: string;
  level: number;
  types: string[];
  maxHp: number;
  moves: string[];
  icon: string;
}

export interface TransactionReceipt {
  kind: "BUY" | "SELL";
  itemId: ItemId;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalGold: number;
}

export type AiSource = "gemini-4" | "mock-fallback";

export type UiMode =
  | "OVERWORLD"
  | "DIALOGUE"
  | "SQUAD_SWAP"
  | "SHOP"
  | "GYM_STUB"
  | "BATTLE";

export type InspectorTab = "REASONING" | "GUARDRAIL" | "RUMORS";

export type ItemId =
  | "fire-charm"
  | "water-charm"
  | "grass-charm"
  | "electric-charm"
  | "heal-tonic";

export type DistortionBias =
  | "Price-Gouger"
  | "Counter-Strategist"
  | "Fact-Checker";

export interface DialogueMessage {
  id: string;
  sender: "player" | "npc";
  text: string;
  timestamp: string;
  actionBadge?: string;
  blocked?: boolean;
}

export type PlayerBattleArchetype =
  | "HYPER_AGGRO"
  | "SETUP_SWEEPER"
  | "POTION_STALLER"
  | "TACTICAL_PIVOT"
  | "TYPE_SPECIALIST"
  | "BALANCED";

export interface PlayerBattleProfile {
  sampleBattles: number;
  totalTurnsObserved: number;
  archetype: PlayerBattleArchetype;
  dominantMoveType: string;
  moveTypeDistribution: Record<string, number>;
  physicalRatio: number;
  specialRatio: number;
  statusSetupRatio: number;
  itemUseRate: number;
  totalItemsUsed: number;
  avgHealHpThreshold: number;
  switchRate: number;
  revealedSpecies: string[];
  summary: string;
  lastUpdatedAt: string;
}

export interface RumorSeed {
  id: string;
  originNpc: NpcId;
  claimedElement: ElementType;
  rawQuote: string;
  createdAt: string;
  timeOfDay: TimeOfDay;
  kind?: "DIALOGUE_BLUFF" | "BATTLE_SCOUTING";
  scoutingProfile?: PlayerBattleProfile;
}

export interface RumorHandoff {
  id: string;
  from: NpcId;
  to: NpcId;
  distortionBias: DistortionBias;
  originalQuote: string;
  distortedQuote: string;
  claimedElement: ElementType;
  emote: EmoteKind;
  effectSummary: string;
}

export interface GuardrailLogEntry {
  id: string;
  timestamp: string;
  npcId: NpcId;
  proposedAction: ActionId;
  actionParams?: ActionParams;
  executedAction: ActionId;
  status: "ALLOWED" | "BLOCKED";
  reason: string;
  rawTrustDelta: number;
  clampedTrustDelta: number;
  wasClamped: boolean;
}

export interface ReasoningTraceEntry {
  id: string;
  timestamp: string;
  npcId: NpcId;
  playerMessage: string;
  internal_thought: string;
  trust_delta: number;
  raw_trust_delta: number;
  proposed_action: ActionId;
  action_params?: ActionParams;
  executed_action: ActionId;
  guardrail_status: "ALLOWED" | "BLOCKED";
  rumor_seed: RumorSeed | null;
  source?: AiSource;
  modelUsed?: string;
}

export interface WorldStateDiffEntry {
  field: string;
  before: string;
  after: string;
  reason: string;
}

export interface NpcRuntimeState {
  trust: number;
  heardRumors: string[];
  memoryNotes: string[];
  recentDialogue: DialogueMessage[];
  knownPlayerBattleProfile?: PlayerBattleProfile | null;
}

export interface WorldState {
  timeOfDay: TimeOfDay;
  gold: number;
  leaguePass: boolean;
  gymVictory: boolean;
  badgeEarned: boolean;
  townReputation: number;
  squad: ElementType[];
  /** Optional exact species slugs for the player's squad (defaults from `squad` if unset) */
  squadSpecies?: string[];
  inventory: Record<ItemId, number>;
  martPriceMultipliers: Record<ItemId, number>;
  gymCounterLead: ElementType;
  gymCounterReason: string;
  pendingRumorSeeds: RumorSeed[];
  lastHandoffs: RumorHandoff[];
  npcs: Record<NpcId, NpcRuntimeState>;
  reasoningTrace: ReasoningTraceEntry[];
  guardrailLog: GuardrailLogEntry[];
  lastGossipDiff: WorldStateDiffEntry[];
}

/** Phase 2 swap seam contract for /api/turn */
export interface TurnProposal {
  reply: string;
  internal_thought: string;
  trust_delta: number;
  proposed_action: ActionId;
  action_params?: ActionParams;
  rumor_seed: RumorSeed | null;
  emote?: EmoteKind;
  sfxKey: AudioKey;
}

export interface TurnResult {
  world: WorldState;
  reply: string;
  executedAction: ActionId;
  executedParams?: ActionParams;
  teamInfo?: {
    ownerLabel: string;
    members: TeamMemberSummary[];
  };
  receipt?: TransactionReceipt;
  guardrailEntry: GuardrailLogEntry;
  reasoningEntry: ReasoningTraceEntry;
  emote?: EmoteKind;
  sfxKey: AudioKey;
  source?: AiSource;
  modelUsed?: string;
}

/** Phase 2 swap seam contract for /api/gossip */
export interface GossipWaveResult {
  world: WorldState;
  handoffs: RumorHandoff[];
  diff: WorldStateDiffEntry[];
  edgesForPhaser: Array<{ from: NpcId; to: NpcId; emote?: EmoteKind }>;
  source?: AiSource;
  modelUsed?: string;
}
