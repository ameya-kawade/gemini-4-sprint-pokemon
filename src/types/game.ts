import type { NpcId } from "@/data/npcs";
import type { AudioKey, EmoteKind } from "@/game/assetKeys";

export type { NpcId };

export type CoreElementType = "Fire" | "Water" | "Grass" | "Electric";

export type ElementType =
  | CoreElementType
  | "Flying"
  | "Fighting"
  | "Ice"
  | "Poison"
  | "Psychic"
  | "Ghost"
  | "Dragon"
  | "Ground"
  | "Rock";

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
  | "START_SCOUT_BATTLE"
  | "START_RIDDLE_CHALLENGE"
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

export type NpcActionOutcomeKind =
  | "BUY_ITEM"
  | "SELL_ITEM"
  | "APPLY_DISCOUNT"
  | "SWAP_SQUAD"
  | "ISSUE_LEAGUE_PASS"
  | "GRANT_BADGE"
  | "BATTLE_RESULT"
  | "RIDDLE_SOLVED";

export interface NpcActionOutcome {
  kind: NpcActionOutcomeKind;
  summary: string;
  actionBadge?: string;
  itemId?: ItemId;
  itemName?: string;
  quantity?: number;
  unitPrice?: number;
  totalGold?: number;
  goldAfter?: number;
  stockAfter?: number;
  previousTeam?: string[];
  newTeam?: string[];
  leadPokemon?: string;
  winner?: "PLAYER" | "NPC";
  turns?: number;
  rewardGold?: number;
  gymVictory?: boolean;
  badgeEarned?: boolean;
  scoutedArchetype?: PlayerBattleArchetype;
  failed?: boolean;
}

export interface NpcReactionToast {
  id: string;
  npcId: NpcId;
  text: string;
  actionBadge?: string;
  emote?: EmoteKind;
  timestamp: string;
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
  | "Fact-Checker"
  | "Trusted-Advisor"
  | "Reliability-Filter";

export type RumorReliabilityLabel =
  | "VERIFIED_BATTLE"
  | "TRUSTED_WITNESS"
  | "UNVERIFIED_BOAST";

export interface ReliableRumorEntry {
  id: string;
  summary: string;
  claimedElement: ElementType;
  reliabilityScore: number;
  reliabilityLabel: RumorReliabilityLabel;
  originNpc: NpcId;
  recordedAt: string;
}

export interface OpenEndedRiddle {
  id: string;
  question: string;
  referenceAnswer: string;
  category: string;
  hint: string;
}

export interface FixedOptionRiddle {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  category: string;
}

export interface RiddleChallenge {
  id: string;
  openEnded: OpenEndedRiddle[];
  fixedChoice: FixedOptionRiddle[];
  source: AiSource;
  modelUsed: string;
}

export interface OpenEndedGradeResult {
  correct: boolean;
  feedback: string;
  source: AiSource;
  modelUsed: string;
}

export interface ActiveRiddleSession {
  challenge: RiddleChallenge;
  step: "LOADING" | "OPEN_ENDED" | "FIXED_OPTIONS" | "GRADING_FINAL" | "RESULT";
  openIndex: number;
  fixedIndex: number;
  openAnswers: string[];
  openEvalStatuses: Array<"IDLE" | "PENDING" | "READY">;
  openGrades: Array<OpenEndedGradeResult | null>;
  selectedOptionIndices: Array<number | null>;
  fixedResults: Array<boolean | null>;
  unlockedHint: string | null;
  totalCorrect: number;
  totalQuestions: number;
  passed: boolean;
}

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
  reliabilityScore?: number;
  reliabilityLabel?: RumorReliabilityLabel;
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

export interface UsedRumorRecord {
  sourceNpc: NpcId;
  claimedElement: ElementType;
  kind: "DIALOGUE_BLUFF" | "BATTLE_SCOUTING";
  spikedItemId?: ItemId;
  salesBaselineAtUse?: number;
  evaluated: boolean;
  usedAt: string;
}

export type AstraCounterItemFocus =
  | "OFFENSE_BREAK"
  | "PHYSICAL_WALL"
  | "SPEED_CONTROL"
  | "BALANCED";

export interface AstraCounterStrategy {
  name: string;
  summary: string;
  leadSlug: string;
  aceSlug: string;
  targetElementCountered: ElementType;
  counterItemFocus: AstraCounterItemFocus;
  temperature: number;
  aggressionBoost: number;
}

export interface AstraVersatileStrategy {
  name: string;
  summary: string;
  safePivotSlug: string;
  temperature: number;
  damageMinimizationBoost: number;
  neutralCoverageBoost: number;
  earlyHealThreshold: number;
  switchHpLossThreshold: number;
}

export interface AstraDualStrategyPlan {
  id: string;
  generatedAt: string;
  source: AiSource;
  modelUsed: string;
  trustedInformant: NpcId | null;
  informantTrustScore: number | null;
  martSalesVersion: number;
  martSalesSummary: string;
  switchTriggerSummary: string;
  counterStrategy: AstraCounterStrategy;
  versatileStrategy: AstraVersatileStrategy;
}

export interface NpcRuntimeState {
  trust: number;
  peerTrust?: Record<NpcId, number>;
  lastUsedRumor?: UsedRumorRecord | null;
  heardRumors: string[];
  memoryNotes: string[];
  recentDialogue: DialogueMessage[];
  knownPlayerBattleProfile?: PlayerBattleProfile | null;
  reliableRumors?: ReliableRumorEntry[];
  riddlesSolved?: number;
  askedRiddleQuestions?: string[];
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
  martSalesLedger: Record<ItemId, number>;
  martSalesVersion: number;
  gymCounterLead: ElementType;
  gymCounterReason: string;
  astraIntelSource?: "DEFAULT" | "KAI_BLUFF" | "KAI_SCOUT" | "MILO_TRUSTED";
  astraStrategyPlan?: AstraDualStrategyPlan | null;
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
  edgesForPhaser: Array<{
    from: NpcId;
    to: NpcId;
    emote?: EmoteKind;
    label?: string;
    accepted?: boolean;
  }>;
  source?: AiSource;
  modelUsed?: string;
}
