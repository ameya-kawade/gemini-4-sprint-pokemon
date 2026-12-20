import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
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
import { runMockGossipWave } from "@/lib/mockGossipService";
import { submitMockTurn } from "@/lib/mockTurnService";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import type { BattleState } from "@/types/battle";
import type {
  AiSource,
  ElementType,
  GossipWaveResult,
  InspectorTab,
  ItemId,
  NpcId,
  RumorSeed,
  TeamMemberSummary,
  TransactionReceipt,
  TurnResult,
  UiMode,
  WorldState,
} from "@/types/game";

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
    gymCounterLead: "Grass",
    gymCounterReason:
      "Default Verdant Gym opener — no town intel received yet.",
    pendingRumorSeeds: [],
    lastHandoffs: [],
    npcs: {
      "npc-cedar": createInitialNpcState("npc-cedar", 55),
      "npc-maya": createInitialNpcState("npc-maya", 50),
      "npc-kai": createInitialNpcState("npc-kai", 45),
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
  blockedFlashCount: number;
  lastAiSource: AiSource | null;
  lastModelUsed: string | null;

  openDialogue: (npcId: NpcId) => void;
  openSubModal: (mode: "SQUAD_SWAP" | "SHOP" | "GYM_STUB" | "BATTLE") => void;
  openBattleWithNpc: (npcId: NpcId) => void;
  returnToDialogue: () => void;
  closeModal: (reason?: string) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  toggleMuted: () => boolean;
  commitSquad: (newSquad: ElementType[], newSpecies?: string[]) => void;
  buyShopItem: (itemId: ItemId) => { ok: boolean; message: string };
  sellShopItem: (itemId: ItemId) => { ok: boolean; message: string };
  simulateGymVictory: () => void;
  recordRivalVictory: () => void;
  recordCompletedBattleTelemetry: (
    opponentNpcId: NpcId,
    finishedBattle: BattleState
  ) => void;
  resetWorld: () => void;
  sendPlayerMessage: (npcId: NpcId, playerMessage: string) => Promise<void>;
  advanceTimeOfDay: () => Promise<void>;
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
        "npc-astra": -1,
      },
      activeInspectorTab: "REASONING",
      muted: false,
      isBusy: false,
      blockedFlashCount: 0,
      lastAiSource: null,
      lastModelUsed: null,

      openDialogue: (npcId) =>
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
            activeDialogue: { text: pool[nextIdx] },
            openingLineCursor: {
              ...state.openingLineCursor,
              [npcId]: nextIdx,
            },
          };
        }),

      openSubModal: (mode) => {
        EventBus.emit("audio-play", { key: AUDIO_KEYS.OPEN, volume: 0.65 });
        set((s) => ({
          mode,
          activeBattleNpcId:
            mode === "BATTLE"
              ? s.activeBattleNpcId ?? s.activeNpcId ?? "npc-astra"
              : s.activeBattleNpcId,
        }));
      },

      openBattleWithNpc: (npcId) => {
        EventBus.emit("audio-play", { key: AUDIO_KEYS.OPEN, volume: 0.7 });
        set({
          mode: "BATTLE",
          activeBattleNpcId: npcId,
        });
      },

      returnToDialogue: () => {
        EventBus.emit("audio-play", { key: AUDIO_KEYS.BACK, volume: 0.6 });
        set((s) => ({
          mode: "DIALOGUE",
          activeNpcId: s.activeNpcId ?? s.activeBattleNpcId ?? "npc-astra",
        }));
      },

      closeModal: (reason = "close-modal") => {
        const { activeNpcId } = get();
        set({
          mode: "OVERWORLD",
          activeNpcId: null,
          activeBattleNpcId: null,
          activeDialogue: null,
          isBusy: false,
        });
        if (activeNpcId) {
          EventBus.emit("close-dialogue", {});
        }
        EventBus.emit("ui-modal-close", { reason });
        EventBus.emit("audio-play", { key: AUDIO_KEYS.BACK, volume: 0.6 });
      },

      setInspectorTab: (tab) => set({ activeInspectorTab: tab }),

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
        EventBus.emit("trigger-emote", {
          characterId: "npc-cedar",
          emote: "heart",
        });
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
            };
            nextSeeds.push(scoutingSeed);
          }

          return {
            world: {
              ...state.world,
              pendingRumorSeeds: nextSeeds,
              npcs: {
                ...state.world.npcs,
                [opponentNpcId]: {
                  ...prevNpc,
                  knownPlayerBattleProfile: mergedProfile,
                  memoryNotes: [
                    `[${now}] Analyzed player battle style: ${mergedProfile.summary}`,
                    ...prevNpc.memoryNotes,
                  ].slice(0, 10),
                },
              },
            },
          };
        });
      },

      resetWorld: () => {
        set({
          world: createInitialWorldState(),
          mode: "OVERWORLD",
          activeNpcId: null,
          activeBattleNpcId: null,
          activeDialogue: null,
          isBusy: false,
        });
      },

      sendPlayerMessage: async (npcId, playerMessage) => {
        const trimmed = playerMessage.trim();
        if (!trimmed || get().isBusy) {
          return;
        }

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
              }),
            });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            result = (await response.json()) as TurnResult;
          } catch {
            result = await submitMockTurn(currentWorld, npcId, trimmed);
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
            },
            {
              teamInfo: result.teamInfo,
              receipt: result.receipt,
            }
          );
        } catch {
          set({ isBusy: false });
          EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.7 });
        }
      },

      advanceTimeOfDay: async () => {
        if (get().mode !== "OVERWORLD" || get().isBusy) {
          return;
        }

        set({ isBusy: true });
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
            world: result.world,
            activeInspectorTab: "RUMORS",
            lastAiSource: result.source ?? s.lastAiSource,
            lastModelUsed: result.modelUsed ?? s.lastModelUsed,
          }));

          EventBus.emit("trigger-gossip-wave", {
            hops: result.edgesForPhaser,
          });
        } catch {
          set({ isBusy: false });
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
            npcs: {
              "npc-cedar": {
                ...initial.npcs["npc-cedar"],
                ...persisted.world.npcs?.["npc-cedar"],
              },
              "npc-maya": {
                ...initial.npcs["npc-maya"],
                ...persisted.world.npcs?.["npc-maya"],
              },
              "npc-kai": {
                ...initial.npcs["npc-kai"],
                ...persisted.world.npcs?.["npc-kai"],
              },
              "npc-astra": {
                ...initial.npcs["npc-astra"],
                ...persisted.world.npcs?.["npc-astra"],
              },
            },
          },
        };
      },
    }
  )
);
