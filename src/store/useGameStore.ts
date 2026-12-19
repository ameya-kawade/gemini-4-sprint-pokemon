import { create } from "zustand";
import { NPC_OPENING_LINES, SHOP_ITEMS } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { EventBus } from "@/game/EventBus";
import { runMockGossipWave } from "@/lib/mockGossipService";
import { submitMockTurn } from "@/lib/mockTurnService";
import type {
  ElementType,
  InspectorTab,
  ItemId,
  NpcId,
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

interface ActiveDialogueView {
  text: string;
  actionBadge?: string;
  blocked?: boolean;
}

interface GameStoreState {
  world: WorldState;
  mode: UiMode;
  activeNpcId: NpcId | null;
  activeDialogue: ActiveDialogueView | null;
  openingLineCursor: Record<NpcId, number>;
  activeInspectorTab: InspectorTab;
  muted: boolean;
  isBusy: boolean;
  blockedFlashCount: number;

  openDialogue: (npcId: NpcId) => void;
  openSubModal: (mode: "SQUAD_SWAP" | "SHOP" | "GYM_STUB" | "BATTLE") => void;
  returnToDialogue: () => void;
  closeModal: (reason?: string) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  toggleMuted: () => boolean;
  commitSquad: (newSquad: ElementType[]) => void;
  buyShopItem: (itemId: ItemId) => { ok: boolean; message: string };
  simulateGymVictory: () => void;
  sendPlayerMessage: (npcId: NpcId, playerMessage: string) => Promise<void>;
  advanceTimeOfDay: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  world: createInitialWorldState(),
  mode: "OVERWORLD",
  activeNpcId: null,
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

  openDialogue: (npcId) =>
    set((state) => {
      const pool = NPC_OPENING_LINES[npcId];
      const prevIdx = state.openingLineCursor[npcId] ?? -1;
      const candidateIndices = pool
        .map((_, idx) => idx)
        .filter((idx) => pool.length <= 1 || idx !== prevIdx);
      const nextIdx =
        candidateIndices[Math.floor(Math.random() * candidateIndices.length)] ??
        0;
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
    set({ mode });
  },

  returnToDialogue: () => {
    EventBus.emit("audio-play", { key: AUDIO_KEYS.BACK, volume: 0.6 });
    set({ mode: "DIALOGUE" });
  },

  closeModal: (reason = "close-modal") => {
    const { activeNpcId } = get();
    set({
      mode: "OVERWORLD",
      activeNpcId: null,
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

  commitSquad: (newSquad) => {
    const unique = Array.from(new Set(newSquad)).slice(0, 2);
    if (unique.length === 0) {
      EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.65 });
      return;
    }

    set((state) => ({
      world: {
        ...state.world,
        squad: unique,
        npcs: {
          ...state.world.npcs,
          "npc-cedar": {
            ...state.world.npcs["npc-cedar"],
            memoryNotes: [
              `[${formatClock()}] Squad secretly updated at Lab: ${unique.join(" + ")}`,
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

    const multiplier = state.world.martPriceMultipliers[itemId] ?? 1;
    const livePrice = Math.round(item.basePrice * multiplier);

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
      },
    }));

    EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
    return {
      ok: true,
      message: `Bought ${item.name} for ${livePrice}G!`,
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
            ],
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
      const result = await submitMockTurn(currentWorld, npcId, trimmed);
      const isBlocked = result.guardrailEntry.status === "BLOCKED";
      const latestNpcMsg =
        result.world.npcs[npcId].recentDialogue[
          result.world.npcs[npcId].recentDialogue.length - 1
        ];

      set((state) => ({
        isBusy: false,
        world: result.world,
        activeDialogue: {
          text: result.reply,
          actionBadge: latestNpcMsg?.actionBadge,
          blocked: isBlocked,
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

      if (result.executedAction === "SWAP_SQUAD") {
        get().openSubModal("SQUAD_SWAP");
      } else if (result.executedAction === "OPEN_SHOP") {
        get().openSubModal("SHOP");
      } else if (result.executedAction === "START_GYM_BATTLE") {
        get().openSubModal("GYM_STUB");
      }
    } catch {
      set({ isBusy: false });
      EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.7 });
    }
  },

  advanceTimeOfDay: () => {
    if (get().mode !== "OVERWORLD" || get().isBusy) {
      return;
    }

    const result = runMockGossipWave(get().world);
    set({
      world: result.world,
      activeInspectorTab: "RUMORS",
    });

    EventBus.emit("trigger-gossip-wave", {
      hops: result.edgesForPhaser,
    });
  },
}));
