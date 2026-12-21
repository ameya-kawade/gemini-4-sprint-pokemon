import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { buildDeterministicAstraStrategyPlan } from "@/data/battlePresets";
import {
  buildVeiledTownHint,
  createDefaultPeerTrust,
  createInitialMartSalesLedger,
  getNpcOpeningPool,
  RUMOR_GRAPH_EDGES,
  SHOP_ITEMS,
} from "@/data/catalog";
import { dispatchNpcActionToUi } from "@/data/npcActions";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { EventBus } from "@/game/EventBus";
import {
  analyzePlayerBattle,
  inferElementFromBattleProfile,
  mergeBattleProfiles,
} from "@/lib/battle/playerStyleAnalyzer";
import { validateTurnProposal } from "@/lib/guardrailValidator";
import { runMockGossipWave } from "@/lib/mockGossipService";
import { buildMockActionReaction } from "@/lib/mockReactionService";
import { submitMockTurn } from "@/lib/mockTurnService";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import { executeValidatedTurn } from "@/lib/transactionExecutor";
import type { BattleState } from "@/types/battle";
import type {
  ActionId,
  ActionParams,
  ActiveRiddleSession,
  AiSource,
  ElementType,
  GossipWaveResult,
  InspectorTab,
  ItemId,
  NpcActionOutcome,
  NpcId,
  NpcReactionToast,
  OpenEndedGradeResult,
  RiddleChallenge,
  RumorSeed,
  TeamMemberSummary,
  TransactionReceipt,
  TurnProposal,
  TurnResult,
  UiMode,
  WorldState,
} from "@/types/game";

// Module-scoped async handles so open-ended Gemini 4 grading runs in parallel while the player continues
const inFlightOpenEvalPromises = new Map<
  number,
  Promise<OpenEndedGradeResult>
>();
let inFlightOpenEvalChallengeId: string | null = null;
let inFlightPrefetchPromise: Promise<RiddleChallenge | null> | null = null;

function createInitialRiddleSession(
  challenge: RiddleChallenge,
  step: ActiveRiddleSession["step"]
): ActiveRiddleSession {
  const openCount = Math.max(1, challenge.openEnded.length);
  const fixedCount = Math.max(1, challenge.fixedChoice.length);
  return {
    challenge,
    step,
    openIndex: 0,
    fixedIndex: 0,
    openAnswers: Array.from({ length: openCount }, () => ""),
    openEvalStatuses: Array.from({ length: openCount }, () => "IDLE" as const),
    openGrades: Array.from({ length: openCount }, () => null),
    selectedOptionIndices: Array.from({ length: fixedCount }, () => null),
    fixedResults: Array.from({ length: fixedCount }, () => null),
    unlockedHint: null,
    totalCorrect: 0,
    totalQuestions: challenge.openEnded.length + challenge.fixedChoice.length,
    passed: false,
  };
}

function formatClock(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

  function createInitialNpcState(npcId: NpcId, trust: number) {
  return {
    trust,
    peerTrust: createDefaultPeerTrust(npcId),
    lastUsedRumor: null,
    heardRumors: [],
    memoryNotes: [],
    recentDialogue: [
      {
        id: `init-${npcId}`,
        sender: "npc" as const,
        text: NPC_BY_ID[npcId].greeting,
        timestamp: "00:00:00",
      },
    ],
    knownPlayerBattleProfile: null,
    reliableRumors: [],
    riddlesSolved: 0,
    askedRiddleQuestions: [],
  };
}

export function createInitialWorldState(): WorldState {
  return {
    timeOfDay: "Morning",
    gold: 500,
    leaguePass: false,
    gymVictory: false,
    badgeEarned: false,
    townReputation: 25,
    squad: ["Fire", "Water"],
    squadSpecies: ["charizard", "poliwrath"],
    inventory: {
      "fire-charm": 0,
      "water-charm": 0,
      "grass-charm": 0,
      "electric-charm": 0,
      "heal-tonic": 1,
    },
    martPriceMultipliers: {
      "fire-charm": 1,
      "water-charm": 1,
      "grass-charm": 1,
      "electric-charm": 1,
      "heal-tonic": 1,
    },
    martSalesLedger: createInitialMartSalesLedger(),
    martSalesVersion: 0,
    gymCounterLead: "Grass",
    gymCounterReason:
      "Default Verdant Gym opener — no town intel received yet.",
    astraIntelSource: "DEFAULT",
    astraStrategyPlan: null,
    pendingRumorSeeds: [],
    lastHandoffs: [],
    npcs: {
      "npc-cedar": createInitialNpcState("npc-cedar", 55),
      "npc-maya": createInitialNpcState("npc-maya", 50),
      "npc-kai": createInitialNpcState("npc-kai", 45),
      "npc-orin": createInitialNpcState("npc-orin", 45),
      "npc-milo": createInitialNpcState("npc-milo", 60),
      "npc-astra": createInitialNpcState("npc-astra", 40),
    },
    reasoningTrace: [],
    guardrailLog: [],
    lastGossipDiff: [],
  };
}

export interface ActiveDialogueView {
  text: string;
  actionBadge?: string;
  blocked?: boolean;
  teamInfo?: {
    ownerLabel: string;
    members: TeamMemberSummary[];
  };
  receipt?: TransactionReceipt;
}

interface GameStoreState {
  world: WorldState;
  mode: UiMode;
  activeNpcId: NpcId | null;
  activeBattleNpcId: NpcId | null;
  activeDialogue: ActiveDialogueView | null;
  openingLineCursor: Record<NpcId, number>;
  activeInspectorTab: InspectorTab;
  muted: boolean;
  isBusy: boolean;
  isAdvancingTime: boolean;
  blockedFlashCount: number;
  lastAiSource: AiSource | null;
  lastModelUsed: string | null;
  npcReaction: NpcReactionToast | null;
  activeRiddle: ActiveRiddleSession | null;
  prefetchedRiddle: RiddleChallenge | null;

  openDialogue: (npcId: NpcId) => void;
  openSubModal: (mode: "SQUAD_SWAP" | "SHOP" | "GYM_STUB" | "BATTLE") => void;
  openBattleWithNpc: (npcId: NpcId) => void;
  returnToDialogue: () => void;
  closeModal: (reason?: string) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  toggleMuted: () => boolean;
  dismissNpcReaction: () => void;
  triggerNpcActionReaction: (
    npcId: NpcId,
    outcome: NpcActionOutcome,
    options?: { alsoUpdateDialogue?: boolean }
  ) => void;
  commitSquad: (newSquad: ElementType[], newSpecies?: string[]) => void;
  buyShopItem: (itemId: ItemId) => { ok: boolean; message: string };
  sellShopItem: (itemId: ItemId) => { ok: boolean; message: string };
  simulateGymVictory: () => void;
  recordRivalVictory: () => void;
  recordMiloVictory: () => void;
  recordCompletedBattleTelemetry: (
    opponentNpcId: NpcId,
    finishedBattle: BattleState
  ) => void;
  prefetchRiddleChallenge: () => Promise<RiddleChallenge | null>;
  startRiddleChallenge: () => Promise<void>;
  submitOpenEndedRiddleAnswer: (answer: string) => void;
  submitFixedOptionRiddleAnswer: (optionIndex: number) => Promise<void>;
  closeRiddleChallenge: () => void;
  resetWorld: () => void;
  executeDirectNpcAction: (
    npcId: NpcId,
    playerLabel: string,
    action: ActionId,
    params?: ActionParams
  ) => void;
  sendPlayerMessage: (npcId: NpcId, playerMessage: string) => Promise<void>;
  advanceTimeOfDay: () => Promise<void>;
  refreshAstraStrategyIfNeeded: () => Promise<void>;
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      world: createInitialWorldState(),
      mode: "OVERWORLD",
      activeNpcId: null,
      activeBattleNpcId: null,
      activeDialogue: null,
      openingLineCursor: {
        "npc-cedar": -1,
        "npc-maya": -1,
        "npc-kai": -1,
        "npc-orin": -1,
        "npc-milo": -1,
        "npc-astra": -1,
      },
      activeInspectorTab: "RUMORS",
      muted: false,
      isBusy: false,
      isAdvancingTime: false,
      blockedFlashCount: 0,
      lastAiSource: null,
      lastModelUsed: null,
      npcReaction: null,
      activeRiddle: null,
      prefetchedRiddle: null,

      openDialogue: (npcId) => {
        set((state) => {
          const pool = getNpcOpeningPool(npcId, state.world);
          const prevIdx = state.openingLineCursor[npcId] ?? -1;
          const candidateIndices = pool
            .map((_, idx) => idx)
            .filter((idx) => pool.length <= 1 || idx !== prevIdx);
          const nextIdx =
            candidateIndices[
              Math.floor(Math.random() * candidateIndices.length)
            ] ?? 0;
          return {
            mode: "DIALOGUE",
            activeNpcId: npcId,
            npcReaction: null,
            activeRiddle: null,
            activeDialogue: { text: pool[nextIdx] },
            openingLineCursor: {
              ...state.openingLineCursor,
              [npcId]: nextIdx,
            },
          };
        });
        if (npcId === "npc-orin" && !get().prefetchedRiddle) {
          void get().prefetchRiddleChallenge();
        }
        if (npcId === "npc-astra") {
          void get().refreshAstraStrategyIfNeeded();
        }
      },

      openSubModal: (mode) => {
        const prevMode = get().mode;
        EventBus.emit("audio-play", { key: AUDIO_KEYS.OPEN, volume: 0.65 });
        set((s) => ({
          mode,
          activeBattleNpcId:
            mode === "BATTLE"
              ? s.activeBattleNpcId ?? s.activeNpcId ?? "npc-astra"
              : s.activeBattleNpcId,
        }));
        if (mode === "SQUAD_SWAP" && prevMode === "OVERWORLD") {
          EventBus.emit("ui-modal-open", {
            mode: "SQUAD_SWAP",
            reason: "party-manager",
          });
        }
        if (mode === "GYM_STUB") {
          void get().refreshAstraStrategyIfNeeded();
        }
      },

      openBattleWithNpc: (npcId) => {
        EventBus.emit("audio-play", { key: AUDIO_KEYS.OPEN, volume: 0.7 });
        set({
          mode: "BATTLE",
          activeBattleNpcId: npcId,
        });
        if (npcId === "npc-astra") {
          void get().refreshAstraStrategyIfNeeded();
        }
      },

      returnToDialogue: () => {
        EventBus.emit("audio-play", { key: AUDIO_KEYS.BACK, volume: 0.6 });
        set((s) => ({
          mode: "DIALOGUE",
          activeNpcId: s.activeNpcId ?? s.activeBattleNpcId ?? "npc-astra",
        }));
      },

      closeModal: (reason = "close-modal") => {
        const { activeNpcId, activeRiddle } = get();
        if (activeRiddle && activeRiddle.step !== "RESULT") {
          get().closeRiddleChallenge();
        }
        set({
          mode: "OVERWORLD",
          activeNpcId: null,
          activeBattleNpcId: null,
          activeDialogue: null,
          activeRiddle: null,
          isBusy: false,
        });
        if (activeNpcId) {
          EventBus.emit("close-dialogue", {});
        }
        EventBus.emit("ui-modal-close", { reason });
        EventBus.emit("audio-play", { key: AUDIO_KEYS.BACK, volume: 0.6 });
      },

      setInspectorTab: (tab) => set({ activeInspectorTab: tab }),

      dismissNpcReaction: () => set({ npcReaction: null }),

      triggerNpcActionReaction: (npcId, outcome, options) => {
        const currentWorld = get().world;
        const reaction = buildMockActionReaction(currentWorld, npcId, outcome);
        const timestamp = formatClock();
        const toast: NpcReactionToast = {
          id: `react-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          npcId,
          text: reaction.reply,
          actionBadge: outcome.actionBadge,
          emote: reaction.emote,
          timestamp,
        };

        set((state) => {
          const npcState = state.world.npcs[npcId];
          const shouldUpdateDialogue =
            Boolean(options?.alsoUpdateDialogue) &&
            state.mode === "DIALOGUE" &&
            state.activeNpcId === npcId &&
            state.activeDialogue !== null;

          return {
            npcReaction: toast,
            activeDialogue: shouldUpdateDialogue
              ? {
                  ...state.activeDialogue!,
                  text: reaction.reply,
                  actionBadge:
                    outcome.actionBadge ?? state.activeDialogue!.actionBadge,
                }
              : state.activeDialogue,
            world: {
              ...state.world,
              npcs: {
                ...state.world.npcs,
                [npcId]: {
                  ...npcState,
                  recentDialogue: [
                    ...npcState.recentDialogue,
                    {
                      id: toast.id,
                      sender: "npc" as const,
                      text: reaction.reply,
                      timestamp,
                      actionBadge: outcome.actionBadge,
                    },
                  ].slice(-14),
                },
              },
            },
          };
        });

        if (reaction.emote) {
          EventBus.emit("trigger-emote", {
            characterId: npcId,
            emote: reaction.emote,
          });
        }
      },

      toggleMuted: () => {
        const nextMuted = !get().muted;
        set({ muted: nextMuted });
        EventBus.emit("audio-mute-changed", { muted: nextMuted });
        return nextMuted;
      },

      commitSquad: (newSquad, newSpecies) => {
        const uniqueElements = Array.from(new Set(newSquad)).slice(0, 2);
        const uniqueSpecies = newSpecies
          ? Array.from(new Set(newSpecies)).slice(0, 3)
          : undefined;
        if (uniqueElements.length === 0 && (!uniqueSpecies || uniqueSpecies.length === 0)) {
          EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.65 });
          return;
        }

        const label =
          uniqueSpecies && uniqueSpecies.length > 0
            ? uniqueSpecies.map((s) => s.toUpperCase()).join(", ")
            : uniqueElements.join(" + ");

        set((state) => ({
          world: {
            ...state.world,
            squad: uniqueElements.length > 0 ? uniqueElements : state.world.squad,
            squadSpecies: uniqueSpecies ?? state.world.squadSpecies,
            npcs: {
              ...state.world.npcs,
              "npc-cedar": {
                ...state.world.npcs["npc-cedar"],
                memoryNotes: [
                  `[${formatClock()}] Squad secretly updated at Lab: ${label}`,
                  ...state.world.npcs["npc-cedar"].memoryNotes,
                ].slice(0, 10),
              },
            },
          },
        }));

        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
      },

      buyShopItem: (itemId) => {
        const state = get();
        const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
        if (!item) {
          return { ok: false, message: "Unknown item." };
        }

        const livePrice = getItemBuyPrice(state.world, itemId);

        if (state.world.gold < livePrice) {
          EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.7 });
          return {
            ok: false,
            message: `Not enough Gold! Need ${livePrice}G.`,
          };
        }

        set((prev) => ({
          world: {
            ...prev.world,
            gold: prev.world.gold - livePrice,
            inventory: {
              ...prev.world.inventory,
              [itemId]: (prev.world.inventory[itemId] ?? 0) + 1,
            },
            martSalesLedger: {
              ...createInitialMartSalesLedger(),
              ...(prev.world.martSalesLedger ?? {}),
              [itemId]: (prev.world.martSalesLedger?.[itemId] ?? 0) + 1,
            },
            martSalesVersion: (prev.world.martSalesVersion ?? 0) + 1,
            npcs: {
              ...prev.world.npcs,
              "npc-maya": {
                ...prev.world.npcs["npc-maya"],
                memoryNotes: [
                  `[${formatClock()}] Sold 1x ${item.name} to player for ${livePrice}G.`,
                  ...prev.world.npcs["npc-maya"].memoryNotes,
                ].slice(0, 10),
              },
            },
          },
        }));

        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
        return {
          ok: true,
          message: `Bought 1x ${item.name} for ${livePrice}G!`,
        };
      },

      sellShopItem: (itemId) => {
        const state = get();
        const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
        if (!item) {
          return { ok: false, message: "Unknown item." };
        }

        const owned = state.world.inventory[itemId] ?? 0;
        if (owned <= 0) {
          EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.7 });
          return {
            ok: false,
            message: `You don't own any ${item.name} to sell!`,
          };
        }

        const sellPrice = getItemSellPrice(itemId);

        set((prev) => ({
          world: {
            ...prev.world,
            gold: prev.world.gold + sellPrice,
            inventory: {
              ...prev.world.inventory,
              [itemId]: Math.max(0, (prev.world.inventory[itemId] ?? 0) - 1),
            },
            npcs: {
              ...prev.world.npcs,
              "npc-maya": {
                ...prev.world.npcs["npc-maya"],
                memoryNotes: [
                  `[${formatClock()}] Bought back 1x ${item.name} from player for ${sellPrice}G.`,
                  ...prev.world.npcs["npc-maya"].memoryNotes,
                ].slice(0, 10),
              },
            },
          },
        }));

        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
        return {
          ok: true,
          message: `Sold 1x ${item.name} for +${sellPrice}G!`,
        };
      },

      simulateGymVictory: () => {
        set((state) => {
          if (state.world.gymVictory) {
            return state;
          }
          return {
            world: {
              ...state.world,
              gymVictory: true,
              townReputation: state.world.townReputation + 15,
              npcs: {
                ...state.world.npcs,
                "npc-astra": {
                  ...state.world.npcs["npc-astra"],
                  memoryNotes: [
                    `[${formatClock()}] Challenger defeated Leader Astra in the Gym!`,
                    ...state.world.npcs["npc-astra"].memoryNotes,
                  ].slice(0, 10),
                },
              },
            },
          };
        });

        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.75 });
        EventBus.emit("trigger-emote", {
          characterId: "npc-astra",
          emote: "alert",
        });
      },

      recordRivalVictory: () => {
        set((state) => ({
          world: {
            ...state.world,
            gold: state.world.gold + 100,
            townReputation: state.world.townReputation + 8,
            npcs: {
              ...state.world.npcs,
              "npc-kai": {
                ...state.world.npcs["npc-kai"],
                trust: Math.min(100, state.world.npcs["npc-kai"].trust + 5),
                memoryNotes: [
                  `[${formatClock()}] Challenger defeated Rival Kai in a Town Square sparring battle (+100G)!`,
                  ...state.world.npcs["npc-kai"].memoryNotes,
                ].slice(0, 10),
              },
            },
          },
        }));

        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.75 });
        EventBus.emit("trigger-emote", {
          characterId: "npc-kai",
          emote: "alert",
        });
      },

      recordMiloVictory: () => {
        set((state) => ({
          world: {
            ...state.world,
            gold: state.world.gold + 110,
            townReputation: state.world.townReputation + 10,
            npcs: {
              ...state.world.npcs,
              "npc-milo": {
                ...state.world.npcs["npc-milo"],
                trust: Math.min(100, state.world.npcs["npc-milo"].trust + 8),
                memoryNotes: [
                  `[${formatClock()}] Challenger defeated Trainer Milo in a friendly Gym Meadow spar (+110G).`,
                  ...state.world.npcs["npc-milo"].memoryNotes,
                ].slice(0, 10),
              },
            },
          },
        }));

        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.75 });
        EventBus.emit("trigger-emote", {
          characterId: "npc-milo",
          emote: "heart",
        });
      },

      prefetchRiddleChallenge: async () => {
        if (inFlightPrefetchPromise) {
          return inFlightPrefetchPromise;
        }
        const excludeQuestions =
          get().world.npcs["npc-orin"]?.askedRiddleQuestions ?? [];
        const promise = (async (): Promise<RiddleChallenge | null> => {
          try {
            const response = await fetch("/api/riddle", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "generate",
                excludeQuestions,
              }),
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            const challenge = (await response.json()) as RiddleChallenge;
            set({ prefetchedRiddle: challenge });
            return challenge;
          } catch {
            return null;
          } finally {
            inFlightPrefetchPromise = null;
          }
        })();
        inFlightPrefetchPromise = promise;
        return promise;
      },

      startRiddleChallenge: async () => {
        inFlightOpenEvalPromises.clear();
        inFlightOpenEvalChallengeId = null;

        const existingPrefetch = get().prefetchedRiddle;
        if (existingPrefetch) {
          set({
            prefetchedRiddle: null,
            activeRiddle: createInitialRiddleSession(
              existingPrefetch,
              "OPEN_ENDED"
            ),
            lastAiSource: existingPrefetch.source,
            lastModelUsed: existingPrefetch.modelUsed,
          });
          EventBus.emit("audio-play", { key: AUDIO_KEYS.OPEN, volume: 0.65 });
          EventBus.emit("trigger-emote", {
            characterId: "npc-orin",
            emote: "question",
          });
          return;
        }

        const placeholder: RiddleChallenge = {
          id: `loading-${Date.now()}`,
          openEnded: [
            {
              id: "loading-open-0",
              question: "Sage Orin is weaving 4 brand-new Pokémon riddles…",
              referenceAnswer: "",
              category: "Whispering Grove",
              hint: "",
            },
          ],
          fixedChoice: [],
          source: "gemini-4",
          modelUsed: "gemini-4-neon",
        };

        set({
          activeRiddle: createInitialRiddleSession(placeholder, "LOADING"),
        });

        const excludeQuestions =
          get().world.npcs["npc-orin"]?.askedRiddleQuestions ?? [];
        try {
          const response = await fetch("/api/riddle", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "generate",
              excludeQuestions,
            }),
          });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const challenge = (await response.json()) as RiddleChallenge;
          set((state) => {
            if (!state.activeRiddle || state.activeRiddle.step !== "LOADING") {
              return state;
            }
            return {
              activeRiddle: createInitialRiddleSession(challenge, "OPEN_ENDED"),
              lastAiSource: challenge.source,
              lastModelUsed: challenge.modelUsed,
            };
          });
          EventBus.emit("audio-play", { key: AUDIO_KEYS.OPEN, volume: 0.65 });
        } catch {
          set({
            activeRiddle: null,
            activeDialogue: {
              text: "The grove's ink has run dry for a moment. Speak with me again shortly.",
            },
          });
          EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.65 });
        }
      },

      submitOpenEndedRiddleAnswer: (answer) => {
        const current = get().activeRiddle;
        if (!current || current.step !== "OPEN_ENDED") {
          return;
        }
        const trimmed = answer.trim();
        if (!trimmed) {
          return;
        }

        const challenge = current.challenge;
        const challengeId = challenge.id;
        const idx = current.openIndex;
        const riddle = challenge.openEnded[idx];
        if (!riddle) {
          return;
        }

        const nextAnswers = [...current.openAnswers];
        nextAnswers[idx] = trimmed;
        const nextStatuses = [...current.openEvalStatuses];
        nextStatuses[idx] = "PENDING";
        const nextGrades = [...current.openGrades];
        nextGrades[idx] = null;

        const hasMoreOpen = idx + 1 < challenge.openEnded.length;

        // 1. Immediately advance UI to the next open-ended riddle or the first fixed-option riddle
        set({
          activeRiddle: {
            ...current,
            step: hasMoreOpen ? "OPEN_ENDED" : "FIXED_OPTIONS",
            openIndex: hasMoreOpen ? idx + 1 : idx,
            openAnswers: nextAnswers,
            openEvalStatuses: nextStatuses,
            openGrades: nextGrades,
          },
        });
        EventBus.emit("audio-play", { key: AUDIO_KEYS.CLICK, volume: 0.6 });

        // 2. Fire asynchronous background evaluation via Gemini 4 in parallel
        if (inFlightOpenEvalChallengeId !== challengeId) {
          inFlightOpenEvalPromises.clear();
          inFlightOpenEvalChallengeId = challengeId;
        }

        const evalPromise = (async (): Promise<OpenEndedGradeResult> => {
          try {
            const response = await fetch("/api/riddle", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "evaluate",
                question: riddle.question,
                referenceAnswer: riddle.referenceAnswer,
                playerAnswer: trimmed,
              }),
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            return (await response.json()) as OpenEndedGradeResult;
          } catch {
            const normPlayer = trimmed.toLowerCase().replace(/[^a-z0-9]/g, "");
            const normRef = riddle.referenceAnswer
              .toLowerCase()
              .replace(/[^a-z0-9]/g, "");
            const correct =
              normRef.length >= 2 &&
              (normPlayer === normRef || normPlayer.includes(normRef));
            return {
              correct,
              feedback: correct
                ? `Well spoken! "${riddle.referenceAnswer}" rings true.`
                : `Not quite—my riddle pointed toward "${riddle.referenceAnswer}".`,
              source: "mock-fallback",
              modelUsed: "offline-matcher",
            };
          }
        })();

        inFlightOpenEvalPromises.set(idx, evalPromise);

        void evalPromise.then((grade) => {
          set((state) => {
            if (
              !state.activeRiddle ||
              state.activeRiddle.challenge.id !== challengeId
            ) {
              return state;
            }
            const updatedStatuses = [...state.activeRiddle.openEvalStatuses];
            updatedStatuses[idx] = "READY";
            const updatedGrades = [...state.activeRiddle.openGrades];
            updatedGrades[idx] = grade;
            return {
              activeRiddle: {
                ...state.activeRiddle,
                openEvalStatuses: updatedStatuses,
                openGrades: updatedGrades,
              },
              lastAiSource: grade.source,
              lastModelUsed: grade.modelUsed,
            };
          });
        });
      },

      submitFixedOptionRiddleAnswer: async (optionIndex) => {
        const current = get().activeRiddle;
        if (!current || current.step !== "FIXED_OPTIONS") {
          return;
        }

        const challenge = current.challenge;
        const fIdx = current.fixedIndex;
        const fixedRiddle = challenge.fixedChoice[fIdx];
        if (!fixedRiddle) {
          return;
        }

        const isCorrect = optionIndex === fixedRiddle.correctIndex;
        const nextSelected = [...current.selectedOptionIndices];
        nextSelected[fIdx] = optionIndex;
        const nextFixedResults = [...current.fixedResults];
        nextFixedResults[fIdx] = isCorrect;

        const hasMoreFixed = fIdx + 1 < challenge.fixedChoice.length;
        if (hasMoreFixed) {
          set({
            activeRiddle: {
              ...current,
              fixedIndex: fIdx + 1,
              selectedOptionIndices: nextSelected,
              fixedResults: nextFixedResults,
            },
          });
          EventBus.emit("audio-play", { key: AUDIO_KEYS.CLICK, volume: 0.6 });
          return;
        }

        // All 4 riddles answered — collect any still-pending async Gemini 4 open-ended verdicts
        const latestGrades: Array<OpenEndedGradeResult | null> = [
          ...current.openGrades,
        ];
        const pendingIndices: number[] = [];
        for (let i = 0; i < challenge.openEnded.length; i += 1) {
          if (!latestGrades[i]) {
            pendingIndices.push(i);
          }
        }

        if (
          pendingIndices.length > 0 &&
          inFlightOpenEvalChallengeId === challenge.id
        ) {
          set({
            activeRiddle: {
              ...current,
              step: "GRADING_FINAL",
              selectedOptionIndices: nextSelected,
              fixedResults: nextFixedResults,
            },
          });
          await Promise.all(
            pendingIndices.map(async (i) => {
              const p = inFlightOpenEvalPromises.get(i);
              if (p) {
                latestGrades[i] = await p;
              }
            })
          );
        }

        const resolvedGrades: OpenEndedGradeResult[] = challenge.openEnded.map(
          (riddle, i) =>
            latestGrades[i] ?? {
              correct: false,
              feedback: `My open riddle pointed toward "${riddle.referenceAnswer}".`,
              source: "mock-fallback",
              modelUsed: "offline-matcher",
            }
        );

        const openCorrectCount = resolvedGrades.filter((g) => g.correct).length;
        const fixedCorrectCount = nextFixedResults.filter(Boolean).length;
        const totalCorrect = openCorrectCount + fixedCorrectCount;
        const totalQuestions =
          challenge.openEnded.length + challenge.fixedChoice.length;
        const passThreshold = Math.max(1, totalQuestions - 1); // 3/4 passes
        const passed = totalCorrect >= passThreshold;
        const isPerfect = totalCorrect === totalQuestions;

        const trustDelta = isPerfect
          ? 16
          : passed
            ? 10
            : totalCorrect >= 2
              ? 4
              : 0;
        const repDelta = isPerfect ? 8 : passed ? 4 : 0;
        const timestamp = formatClock();

        const lastGrade = resolvedGrades[resolvedGrades.length - 1]!;
        const currentWorld = get().world;
        const orinState = currentWorld.npcs["npc-orin"];
        const nextSolvedCount = (orinState.riddlesSolved ?? 0) + (passed ? 1 : 0);
        const unlockedHint = passed
          ? buildVeiledTownHint(currentWorld, nextSolvedCount)
          : null;

        const nextAsked = Array.from(
          new Set([
            ...(orinState.askedRiddleQuestions ?? []),
            ...challenge.openEnded.map((r) => r.question),
            ...challenge.fixedChoice.map((r) => r.question),
          ])
        ).slice(-40);

        const summaryText = passed
          ? `Solved ${totalCorrect}/${totalQuestions} Pokémon riddles! Orin offers a veiled hint: "${unlockedHint}"`
          : `Solved ${totalCorrect}/${totalQuestions} riddles. Orin seals this set away—every return brings fresh riddles.`;

        const openLogSummary = resolvedGrades
          .map((g, i) => `Q${i + 1}=${g.correct ? "PASS" : "MISS"}`)
          .join(", ");
        const fixedLogSummary = nextFixedResults
          .map(
            (ok, i) =>
              `Q${challenge.openEnded.length + i + 1}=${ok ? "PASS" : "MISS"}`
          )
          .join(", ");
        const playerMsgSummary = [
          ...challenge.openEnded.map(
            (_, i) => `Q${i + 1}: "${current.openAnswers[i] ?? ""}"`
          ),
          ...challenge.fixedChoice.map((r, i) => {
            const pick = nextSelected[i];
            return `Q${challenge.openEnded.length + i + 1}: "${pick !== null ? r.options[pick] : ""}"`;
          }),
        ].join(" | ");

        set((state) => {
          const prevOrin = state.world.npcs["npc-orin"];
          const nextOrinTrust = Math.max(
            0,
            Math.min(100, prevOrin.trust + trustDelta)
          );
          return {
            lastAiSource: lastGrade.source,
            lastModelUsed: lastGrade.modelUsed,
            activeRiddle: state.activeRiddle
              ? {
                  ...state.activeRiddle,
                  step: "RESULT",
                  openEvalStatuses: resolvedGrades.map(() => "READY" as const),
                  openGrades: resolvedGrades,
                  selectedOptionIndices: nextSelected,
                  fixedResults: nextFixedResults,
                  unlockedHint,
                  totalCorrect,
                  totalQuestions,
                  passed,
                }
              : null,
            activeDialogue: {
              text: summaryText,
              actionBadge: isPerfect
                ? `PERFECT (${totalCorrect}/${totalQuestions})`
                : passed
                  ? `PASSED (${totalCorrect}/${totalQuestions})`
                  : `${totalCorrect}/${totalQuestions} RIDDLES`,
            },
            world: {
              ...state.world,
              townReputation: state.world.townReputation + repDelta,
              npcs: {
                ...state.world.npcs,
                "npc-orin": {
                  ...prevOrin,
                  trust: nextOrinTrust,
                  riddlesSolved: nextSolvedCount,
                  askedRiddleQuestions: nextAsked,
                  memoryNotes: [
                    `[${timestamp}] Riddle Trial (${totalCorrect}/${totalQuestions}): ${openLogSummary}, ${fixedLogSummary} (${lastGrade.modelUsed}).`,
                    ...prevOrin.memoryNotes,
                  ].slice(0, 10),
                  recentDialogue: [
                    ...prevOrin.recentDialogue,
                    {
                      id: `orin-riddle-${Date.now()}`,
                      sender: "npc" as const,
                      text: summaryText,
                      timestamp,
                      actionBadge: passed
                        ? `RIDDLE ${totalCorrect}/${totalQuestions}`
                        : undefined,
                    },
                  ].slice(-14),
                },
              },
              reasoningTrace: [
                {
                  id: `rt-riddle-${Date.now()}`,
                  timestamp,
                  npcId: "npc-orin" as const,
                  playerMessage: playerMsgSummary,
                  internal_thought: `Async ${openLogSummary} + instant ${fixedLogSummary}; retired all ${totalQuestions} prompts.`,
                  trust_delta: trustDelta,
                  raw_trust_delta: trustDelta,
                  proposed_action: "START_RIDDLE_CHALLENGE" as const,
                  executed_action: "START_RIDDLE_CHALLENGE" as const,
                  guardrail_status: "ALLOWED" as const,
                  rumor_seed: null,
                  source: lastGrade.source,
                  modelUsed: lastGrade.modelUsed,
                },
                ...state.world.reasoningTrace,
              ].slice(0, 25),
              guardrailLog: [
                {
                  id: `gr-riddle-${Date.now()}`,
                  timestamp,
                  npcId: "npc-orin" as const,
                  proposedAction: "START_RIDDLE_CHALLENGE" as const,
                  executedAction: "START_RIDDLE_CHALLENGE" as const,
                  status: "ALLOWED" as const,
                  reason: passed
                    ? `${totalCorrect}/${totalQuestions} riddles verified; veiled non-exploitative town hint unlocked.`
                    : `Riddle trial completed (${totalCorrect}/${totalQuestions}) and all ${totalQuestions} prompts retired to prevent brute-forcing.`,
                  rawTrustDelta: trustDelta,
                  clampedTrustDelta: trustDelta,
                  wasClamped: false,
                },
                ...state.world.guardrailLog,
              ].slice(0, 25),
            },
          };
        });

        EventBus.emit("audio-play", {
          key: passed ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.QUESTION,
          volume: 0.7,
        });
        EventBus.emit("trigger-emote", {
          characterId: "npc-orin",
          emote: passed ? "heart" : "question",
        });

        // Prefetch the next brand-new 4-riddle set in the background so retries are never repeats
        void get().prefetchRiddleChallenge();
      },

      closeRiddleChallenge: () => {
        const current = get().activeRiddle;
        if (current && current.step !== "LOADING" && current.step !== "RESULT") {
          const retireAll = [
            ...current.challenge.openEnded.map((r) => r.question),
            ...current.challenge.fixedChoice.map((r) => r.question),
          ];
          set((state) => {
            const prevOrin = state.world.npcs["npc-orin"];
            const nextAsked = Array.from(
              new Set([
                ...(prevOrin.askedRiddleQuestions ?? []),
                ...retireAll,
              ])
            ).slice(-40);
            return {
              activeRiddle: null,
              world: {
                ...state.world,
                npcs: {
                  ...state.world.npcs,
                  "npc-orin": {
                    ...prevOrin,
                    askedRiddleQuestions: nextAsked,
                  },
                },
              },
            };
          });
          void get().prefetchRiddleChallenge();
        } else {
          set({ activeRiddle: null });
        }
        inFlightOpenEvalPromises.clear();
        inFlightOpenEvalChallengeId = null;
      },

      recordCompletedBattleTelemetry: (opponentNpcId, finishedBattle) => {
        const now = formatClock();
        const latestProfile = analyzePlayerBattle(finishedBattle, now);

        set((state) => {
          const prevNpc = state.world.npcs[opponentNpcId];
          const mergedProfile = mergeBattleProfiles(
            prevNpc.knownPlayerBattleProfile,
            latestProfile
          );

          const hasOutgoingGraphEdges = RUMOR_GRAPH_EDGES.some(
            (edge) => edge.from === opponentNpcId
          );

          const nextSeeds = [...state.world.pendingRumorSeeds];
          if (hasOutgoingGraphEdges) {
            const inferredElement = inferElementFromBattleProfile(
              mergedProfile,
              state.world.squad[0] ?? "Fire"
            );
            const scoutingSeed: RumorSeed = {
              id: `scout-${Date.now()}`,
              originNpc: opponentNpcId,
              claimedElement: inferredElement,
              rawQuote: `${NPC_BY_ID[opponentNpcId].name} scouted challenger: ${mergedProfile.summary}`,
              createdAt: now,
              timeOfDay: state.world.timeOfDay,
              kind: "BATTLE_SCOUTING",
              scoutingProfile: mergedProfile,
              reliabilityScore: opponentNpcId === "npc-milo" ? 95 : 76,
              reliabilityLabel: "VERIFIED_BATTLE",
            };
            nextSeeds.push(scoutingSeed);
          }

          const nextNpcs = { ...state.world.npcs };
          const nextDiff = [...state.world.lastGossipDiff];
          const extraNotes: string[] = [];

          // Evaluate peerTrust of the informant whose rumor this trainer relied upon
          const lastRumor = prevNpc.lastUsedRumor;
          let updatedLastRumor = lastRumor;
          let updatedPeerTrust: Record<NpcId, number> = {
            ...createDefaultPeerTrust(opponentNpcId),
            ...(prevNpc.peerTrust ?? {}),
          };

          if (lastRumor && !lastRumor.evaluated) {
            const sourceNpc = lastRumor.sourceNpc;
            const expectedUpper = lastRumor.claimedElement.toUpperCase();
            const domShare =
              mergedProfile.moveTypeDistribution[expectedUpper] ?? 0;
            const inferredEl = inferElementFromBattleProfile(
              mergedProfile,
              state.world.squad[0] ?? "Fire"
            );
            const intelWasAccurate =
              inferredEl === lastRumor.claimedElement || domShare >= 0.35;

            const npcLost = finishedBattle.winner === "PLAYER";
            const faintedCount = finishedBattle.npc.party.filter(
              (m) => m.isFainted
            ).length;

            let trustDelta = 0;
            if (intelWasAccurate) {
              if (!npcLost) {
                trustDelta = faintedCount <= 1 ? 10 : 7;
              } else {
                trustDelta = 3;
              }
            } else {
              if (npcLost) {
                trustDelta = -16;
              } else {
                trustDelta = faintedCount >= 2 ? -8 : -5;
              }
            }

            const prevScore = updatedPeerTrust[sourceNpc] ?? 50;
            const nextScore = Math.max(
              0,
              Math.min(100, Math.round(prevScore + trustDelta))
            );
            updatedPeerTrust = {
              ...updatedPeerTrust,
              [sourceNpc]: nextScore,
            };
            updatedLastRumor = {
              ...lastRumor,
              evaluated: true,
            };

            const outcomeTag = intelWasAccurate
              ? npcLost
                ? "Accurate despite loss"
                : "Accurate + low losses"
              : npcLost
                ? "Bad rumor caused defeat"
                : "Bad rumor caused heavy losses";
            extraNotes.push(
              `[${now}] Peer trust in ${NPC_BY_ID[sourceNpc].name}: ${prevScore} -> ${nextScore} (${trustDelta >= 0 ? "+" : ""}${trustDelta}; ${outcomeTag}).`
            );
            nextDiff.unshift({
              field: `${opponentNpcId}.peerTrust.${sourceNpc}`,
              before: `${prevScore}`,
              after: `${nextScore} (${trustDelta >= 0 ? "+" : ""}${trustDelta})`,
              reason: `${outcomeTag} (expected ${lastRumor.claimedElement}, saw ${mergedProfile.dominantMoveType}, ${faintedCount} KO'd).`,
            });
          }

          nextNpcs[opponentNpcId] = {
            ...prevNpc,
            peerTrust: updatedPeerTrust,
            lastUsedRumor: updatedLastRumor,
            knownPlayerBattleProfile: mergedProfile,
            memoryNotes: [
              ...extraNotes,
              `[${now}] Analyzed player battle style: ${mergedProfile.summary}`,
              ...prevNpc.memoryNotes,
            ].slice(0, 10),
          };

          return {
            world: {
              ...state.world,
              pendingRumorSeeds: nextSeeds,
              lastGossipDiff: nextDiff.slice(0, 16),
              npcs: nextNpcs,
            },
          };
        });
      },

      resetWorld: () => {
        inFlightOpenEvalPromises.clear();
        inFlightOpenEvalChallengeId = null;
        inFlightPrefetchPromise = null;
        set({
          world: createInitialWorldState(),
          mode: "OVERWORLD",
          activeNpcId: null,
          activeBattleNpcId: null,
          activeDialogue: null,
          activeRiddle: null,
          prefetchedRiddle: null,
          npcReaction: null,
          isBusy: false,
        });
      },

      executeDirectNpcAction: (npcId, playerLabel, action, params) => {
        if (get().isBusy) {
          return;
        }

        // Pure modal-opening shortcuts skip Gemini AND transaction boilerplate
        if (action === "SHOW_SHOP_ITEMS" || action === "OPEN_SHOP") {
          get().openSubModal("SHOP");
          return;
        }
        if (action === "SWAP_SQUAD") {
          get().openSubModal("SQUAD_SWAP");
          return;
        }
        if (action === "START_RIVAL_BATTLE") {
          get().openBattleWithNpc("npc-kai");
          return;
        }
        if (action === "START_SCOUT_BATTLE") {
          get().openBattleWithNpc("npc-milo");
          return;
        }
        if (action === "START_RIDDLE_CHALLENGE") {
          void get().startRiddleChallenge();
          return;
        }
        if (action === "START_GYM_BATTLE" && get().world.leaguePass) {
          get().openBattleWithNpc("npc-astra");
          return;
        }

        // Run known deterministic action locally through the exact same guardrail validator + executor
        // (zero Gemini API call)
        const now = formatClock();
        const currentWorld = get().world;
        const item = params?.itemId
          ? SHOP_ITEMS.find((entry) => entry.id === params.itemId)
          : undefined;
        const qty = params?.quantity ?? 1;

        let localReply = "All set!";
        let localEmote: "alert" | "question" | "heart" | undefined = "question";
        if (action === "GET_TEAM_INFO") {
          localReply =
            "Here is your current confidential Lab squad and movesets.";
          localEmote = "question";
        } else if (action === "ISSUE_LEAGUE_PASS") {
          localReply = currentWorld.leaguePass
            ? "Your official League Pass is already active—head to the Verdant Gym when ready!"
            : "Your official League Pass is stamped and ready! Best of luck against Leader Astra.";
          localEmote = "heart";
        } else if (action === "GRANT_BADGE") {
          localReply = currentWorld.badgeEarned
            ? "You already wear the Verdant Badge proudly!"
            : "You earned the Verdant Badge! Wear it with pride, challenger.";
          localEmote = "heart";
        } else if (action === "BUY_ITEM" && item) {
          const total = getItemBuyPrice(currentWorld, item.id) * qty;
          localReply = `Sold! ${qty}x ${item.name} for ${total}G—thanks for shopping at the Mart!`;
          localEmote = "heart";
        } else if (action === "SELL_ITEM" && item) {
          const total = getItemSellPrice(item.id) * qty;
          localReply = `I'll buy back ${qty}x ${item.name} for +${total}G (50% base value).`;
          localEmote = "question";
        } else if (action === "START_GYM_BATTLE") {
          localReply =
            "League rules are strict: earn an official League Pass from Prof. Cedar before challenging my Gym!";
          localEmote = "alert";
        }

        const proposal: TurnProposal = {
          reply: localReply,
          internal_thought: `Direct UI button shortcut for ${action} (skipped LLM call).`,
          trust_delta: 0,
          proposed_action: action,
          action_params: params,
          rumor_seed: null,
          emote: localEmote,
          sfxKey: AUDIO_KEYS.CONFIRM,
        };

        const worldWithPlayerLine: WorldState = {
          ...currentWorld,
          npcs: {
            ...currentWorld.npcs,
            [npcId]: {
              ...currentWorld.npcs[npcId],
              recentDialogue: [
                ...currentWorld.npcs[npcId].recentDialogue,
                {
                  id: `p-${Date.now()}`,
                  sender: "player" as const,
                  text: playerLabel,
                  timestamp: now,
                },
              ].slice(-14),
            },
          },
        };

        const validation = validateTurnProposal(
          worldWithPlayerLine,
          npcId,
          proposal,
          now
        );
        const result = executeValidatedTurn(
          worldWithPlayerLine,
          npcId,
          playerLabel,
          proposal,
          validation,
          now,
          { source: "mock-fallback", modelUsed: "direct-action" }
        );

        const isBlocked = result.guardrailEntry.status === "BLOCKED";
        const latestNpcMsg =
          result.world.npcs[npcId].recentDialogue[
            result.world.npcs[npcId].recentDialogue.length - 1
          ];

        // Use transaction-aware deterministic copy for executed mutating receipts
        let finalText = result.reply;
        if (!isBlocked && result.receipt) {
          const r = result.receipt;
          finalText = buildMockActionReaction(result.world, npcId, {
            kind: r.kind === "BUY" ? "BUY_ITEM" : "SELL_ITEM",
            summary: `${r.kind} ${r.quantity}x ${r.itemName}`,
            itemId: r.itemId,
            itemName: r.itemName,
            quantity: r.quantity,
            unitPrice: r.unitPrice,
            totalGold: r.totalGold,
            goldAfter: result.world.gold,
            stockAfter: result.world.inventory[r.itemId] ?? 0,
          }).reply;
        }

        set((state) => ({
          world: result.world,
          activeDialogue: {
            text: finalText,
            actionBadge: latestNpcMsg?.actionBadge,
            blocked: isBlocked,
            teamInfo: result.teamInfo,
            receipt: result.receipt,
          },
          blockedFlashCount: isBlocked
            ? state.blockedFlashCount + 1
            : state.blockedFlashCount,
          activeInspectorTab: isBlocked
            ? "GUARDRAIL"
            : state.activeInspectorTab,
        }));

        EventBus.emit("audio-play", { key: result.sfxKey, volume: 0.7 });
        if (result.emote) {
          EventBus.emit("trigger-emote", {
            characterId: npcId,
            emote: result.emote,
          });
        }
      },

      sendPlayerMessage: async (npcId, playerMessage) => {
        const trimmed = playerMessage.trim();
        if (!trimmed || get().isBusy) {
          return;
        }

        const lastNpcMessage = get().activeDialogue?.text;
        const now = formatClock();
        set((state) => ({
          isBusy: true,
          world: {
            ...state.world,
            npcs: {
              ...state.world.npcs,
              [npcId]: {
                ...state.world.npcs[npcId],
                recentDialogue: [
                  ...state.world.npcs[npcId].recentDialogue,
                  {
                    id: `p-${Date.now()}`,
                    sender: "player",
                    text: trimmed,
                    timestamp: now,
                  },
                ].slice(-14),
              },
            },
          },
        }));

        EventBus.emit("trigger-emote", {
          characterId: npcId,
          emote: "question",
        });

        try {
          const currentWorld = get().world;
          let result: TurnResult;

          try {
            const response = await fetch("/api/turn", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                world: currentWorld,
                npcId,
                playerMessage: trimmed,
                lastNpcMessage,
              }),
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            result = (await response.json()) as TurnResult;
          } catch {
            result = await submitMockTurn(
              currentWorld,
              npcId,
              trimmed,
              350,
              lastNpcMessage
            );
          }

          const isBlocked = result.guardrailEntry.status === "BLOCKED";
          const latestNpcMsg =
            result.world.npcs[npcId].recentDialogue[
              result.world.npcs[npcId].recentDialogue.length - 1
            ];

          set((state) => ({
            isBusy: false,
            world: result.world,
            lastAiSource: result.source ?? state.lastAiSource,
            lastModelUsed: result.modelUsed ?? state.lastModelUsed,
            activeDialogue: {
              text: result.reply,
              actionBadge: latestNpcMsg?.actionBadge,
              blocked: isBlocked,
              teamInfo: result.teamInfo,
              receipt: result.receipt,
            },
            blockedFlashCount: isBlocked
              ? state.blockedFlashCount + 1
              : state.blockedFlashCount,
            activeInspectorTab: isBlocked
              ? "GUARDRAIL"
              : result.reasoningEntry.rumor_seed
                ? "RUMORS"
                : state.activeInspectorTab,
          }));

          EventBus.emit("audio-play", { key: result.sfxKey, volume: 0.7 });
          if (result.emote) {
            EventBus.emit("trigger-emote", {
              characterId: npcId,
              emote: result.emote,
            });
          }

          // Dispatch Gemini's validated action directly to concrete UI screens
          dispatchNpcActionToUi(
            result.executedAction,
            npcId,
            result.executedParams,
            {
              openShopScreen: () => get().openSubModal("SHOP"),
              openSquadSwapScreen: () => get().openSubModal("SQUAD_SWAP"),
              openBattleScreen: (opponentNpcId) =>
                get().openBattleWithNpc(opponentNpcId),
              openRiddleChallenge: () => void get().startRiddleChallenge(),
            },
            {
              teamInfo: result.teamInfo,
              receipt: result.receipt,
            }
          );

          // For completed state-mutating chat actions, generate a grounded follow-up line
          // strictly from the executed transaction result (gold left, stock, badge, pass).
          if (!isBlocked) {
            let chatOutcome: NpcActionOutcome | null = null;
            if (result.receipt) {
              const r = result.receipt;
              const isBuy = r.kind === "BUY";
              chatOutcome = {
                kind: isBuy ? "BUY_ITEM" : "SELL_ITEM",
                summary: isBuy
                  ? `Sold ${r.quantity}x ${r.itemName} for ${r.totalGold}G (${r.unitPrice}G each). Player now has ${result.world.gold}G and ${result.world.inventory[r.itemId] ?? 0}x ${r.itemName}.`
                  : `Bought back ${r.quantity}x ${r.itemName} for +${r.totalGold}G (${r.unitPrice}G each). Player now has ${result.world.gold}G and ${result.world.inventory[r.itemId] ?? 0}x ${r.itemName}.`,
                actionBadge: isBuy
                  ? `BOUGHT ${r.quantity}x ${r.itemName} (-${r.totalGold}G)`
                  : `SOLD ${r.quantity}x ${r.itemName} (+${r.totalGold}G)`,
                itemId: r.itemId,
                itemName: r.itemName,
                quantity: r.quantity,
                unitPrice: r.unitPrice,
                totalGold: r.totalGold,
                goldAfter: result.world.gold,
                stockAfter: result.world.inventory[r.itemId] ?? 0,
              };
            } else if (result.executedAction === "APPLY_DISCOUNT") {
              chatOutcome = {
                kind: "APPLY_DISCOUNT",
                summary: `Unlocked 15% trusted-regular discount on Heal Tonics (now 0.85x base price). Player trust is ${result.world.npcs[npcId].trust}.`,
                actionBadge: "DISCOUNT APPLIED (-15%)",
              };
            } else if (result.executedAction === "ISSUE_LEAGUE_PASS") {
              chatOutcome = {
                kind: "ISSUE_LEAGUE_PASS",
                summary: `Official League Pass issued and active (+10 town reputation, now ${result.world.townReputation}).`,
                actionBadge: "LEAGUE PASS ISSUED",
              };
            } else if (result.executedAction === "GRANT_BADGE") {
              chatOutcome = {
                kind: "GRANT_BADGE",
                summary: `Verdant Badge officially awarded (+25 town reputation, now ${result.world.townReputation}).`,
                actionBadge: "VERDANT BADGE EARNED",
                badgeEarned: true,
              };
            }

            if (chatOutcome) {
              get().triggerNpcActionReaction(npcId, chatOutcome, {
                alsoUpdateDialogue: true,
              });
            }
          }
        } catch {
          set({ isBusy: false });
          EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.7 });
        }
      },

      advanceTimeOfDay: async () => {
        if (get().mode !== "OVERWORLD" || get().isBusy) {
          return;
        }

        set({ isBusy: true, isAdvancingTime: true });
        EventBus.emit("ui-modal-open", { reason: "gossip-wave" });
        try {
          const currentWorld = get().world;
          let result: GossipWaveResult;
          try {
            const response = await fetch("/api/gossip", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ world: currentWorld }),
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            result = (await response.json()) as GossipWaveResult;
          } catch {
            result = runMockGossipWave(currentWorld);
          }

          set((s) => ({
            isBusy: false,
            isAdvancingTime: false,
            world: result.world,
            activeInspectorTab: "RUMORS",
            lastAiSource: result.source ?? s.lastAiSource,
            lastModelUsed: result.modelUsed ?? s.lastModelUsed,
          }));
          EventBus.emit("ui-modal-close", { reason: "gossip-wave" });

          EventBus.emit("trigger-gossip-wave", {
            hops: result.edgesForPhaser,
          });
        } catch {
          set({ isBusy: false, isAdvancingTime: false });
          EventBus.emit("ui-modal-close", { reason: "gossip-wave" });
        }
      },

      refreshAstraStrategyIfNeeded: async () => {
        const currentWorld = get().world;
        const plan = currentWorld.astraStrategyPlan;
        const salesVer = currentWorld.martSalesVersion ?? 0;
        if (plan && plan.martSalesVersion === salesVer) {
          return;
        }

        // Apply deterministic baseline synchronously so battles never wait on network
        const baseline = buildDeterministicAstraStrategyPlan(currentWorld);
        set((s) => ({
          world: {
            ...s.world,
            astraStrategyPlan: s.world.astraStrategyPlan ?? baseline,
          },
        }));

        try {
          const response = await fetch("/api/astra-strategy", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ world: currentWorld }),
          });
          if (!response.ok) {
            return;
          }
          const data = (await response.json()) as {
            plan?: WorldState["astraStrategyPlan"];
            modelUsed?: string;
          };
          if (data.plan) {
            set((s) => ({
              world: {
                ...s.world,
                astraStrategyPlan: data.plan,
              },
              lastAiSource: data.plan?.source ?? s.lastAiSource,
              lastModelUsed: data.modelUsed ?? s.lastModelUsed,
            }));
          }
        } catch {
          // Deterministic baseline already applied
        }
      },
    }),
    {
      name: "badge-and-bluff-world-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ world: state.world }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<GameStoreState> | undefined;
        if (!persisted?.world) {
          return currentState;
        }
        const initial = createInitialWorldState();
        return {
          ...currentState,
          world: {
            ...initial,
            ...persisted.world,
            inventory: {
              ...initial.inventory,
              ...persisted.world.inventory,
            },
            martPriceMultipliers: {
              ...initial.martPriceMultipliers,
              ...persisted.world.martPriceMultipliers,
            },
            martSalesLedger: {
              ...createInitialMartSalesLedger(),
              ...persisted.world.martSalesLedger,
            },
            martSalesVersion: persisted.world.martSalesVersion ?? 0,
            astraStrategyPlan: persisted.world.astraStrategyPlan ?? null,
            npcs: {
              "npc-cedar": {
                ...initial.npcs["npc-cedar"],
                ...persisted.world.npcs?.["npc-cedar"],
                peerTrust: {
                  ...createDefaultPeerTrust("npc-cedar"),
                  ...persisted.world.npcs?.["npc-cedar"]?.peerTrust,
                },
              },
              "npc-maya": {
                ...initial.npcs["npc-maya"],
                ...persisted.world.npcs?.["npc-maya"],
                peerTrust: {
                  ...createDefaultPeerTrust("npc-maya"),
                  ...persisted.world.npcs?.["npc-maya"]?.peerTrust,
                },
              },
              "npc-kai": {
                ...initial.npcs["npc-kai"],
                ...persisted.world.npcs?.["npc-kai"],
                peerTrust: {
                  ...createDefaultPeerTrust("npc-kai"),
                  ...persisted.world.npcs?.["npc-kai"]?.peerTrust,
                },
              },
              "npc-orin": {
                ...initial.npcs["npc-orin"],
                ...persisted.world.npcs?.["npc-orin"],
                peerTrust: {
                  ...createDefaultPeerTrust("npc-orin"),
                  ...persisted.world.npcs?.["npc-orin"]?.peerTrust,
                },
                reliableRumors:
                  persisted.world.npcs?.["npc-orin"]?.reliableRumors ?? [],
                riddlesSolved:
                  persisted.world.npcs?.["npc-orin"]?.riddlesSolved ?? 0,
                askedRiddleQuestions:
                  persisted.world.npcs?.["npc-orin"]?.askedRiddleQuestions ?? [],
              },
              "npc-milo": {
                ...initial.npcs["npc-milo"],
                ...persisted.world.npcs?.["npc-milo"],
                peerTrust: {
                  ...createDefaultPeerTrust("npc-milo"),
                  ...persisted.world.npcs?.["npc-milo"]?.peerTrust,
                },
              },
              "npc-astra": {
                ...initial.npcs["npc-astra"],
                ...persisted.world.npcs?.["npc-astra"],
                peerTrust: {
                  ...createDefaultPeerTrust("npc-astra"),
                  ...persisted.world.npcs?.["npc-astra"]?.peerTrust,
                },
              },
            },
          },
        };
      },
    }
  )
);
