import type { NpcId } from "@/data/npcs";
import type { AudioKey, EmoteKind } from "@/game/assetKeys";

export type { NpcId };

export type ElementType = "Fire" | "Water" | "Grass" | "Electric";

export type TimeOfDay = "Morning" | "Afternoon" | "Evening";

export type ActionId =
  | "NONE"
  | "ISSUE_LEAGUE_PASS"
  | "SWAP_SQUAD"
  | "OPEN_SHOP"
  | "APPLY_DISCOUNT"
  | "START_GYM_BATTLE"
  | "GRANT_BADGE";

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

export interface RumorSeed {
  id: string;
  originNpc: NpcId;
  claimedElement: ElementType;
  rawQuote: string;
  createdAt: string;
  timeOfDay: TimeOfDay;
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
  executed_action: ActionId;
  guardrail_status: "ALLOWED" | "BLOCKED";
  rumor_seed: RumorSeed | null;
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
}

export interface WorldState {
  timeOfDay: TimeOfDay;
  gold: number;
  leaguePass: boolean;
  gymVictory: boolean;
  badgeEarned: boolean;
  townReputation: number;
  squad: ElementType[];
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
  rumor_seed: RumorSeed | null;
  emote?: EmoteKind;
  sfxKey: AudioKey;
}

export interface TurnResult {
  world: WorldState;
  reply: string;
  executedAction: ActionId;
  guardrailEntry: GuardrailLogEntry;
  reasoningEntry: ReasoningTraceEntry;
  emote?: EmoteKind;
  sfxKey: AudioKey;
}

/** Phase 2 swap seam contract for /api/gossip */
export interface GossipWaveResult {
  world: WorldState;
  handoffs: RumorHandoff[];
  diff: WorldStateDiffEntry[];
  edgesForPhaser: Array<{ from: NpcId; to: NpcId; emote?: EmoteKind }>;
}
