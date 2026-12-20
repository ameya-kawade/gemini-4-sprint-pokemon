import type { FacingDirection, NpcId } from "@/data/npcs";
import type { AudioKey, EmoteKind } from "@/game/assetKeys";

export type GameEventMap = {
  "open-dialogue": {
    npcId: NpcId;
    name: string;
    location: string;
    greeting: string;
  };
  "close-dialogue": Record<string, never> | undefined;
  "ui-modal-open": {
    mode?: "DIALOGUE" | "SQUAD_SWAP" | "SHOP" | "GYM_STUB" | "BATTLE";
    reason?: string;
  };
  "ui-modal-close": {
    reason?: string;
  };
  "trigger-emote": {
    characterId: string;
    emote: EmoteKind;
  };
  "trigger-gossip-wave": {
    hops?: Array<{
      from: NpcId;
      to: NpcId;
      emote?: EmoteKind;
      label?: string;
      accepted?: boolean;
    }>;
  };
  "player-moved": {
    x: number;
    y: number;
    facing: FacingDirection;
  };
  "audio-play": {
    key: AudioKey;
    volume?: number;
  };
  "audio-mute-changed": {
    muted: boolean;
  };
  "scene-ready": {
    scene: string;
  };
};

type EventKey = keyof GameEventMap;
type Listener<K extends EventKey> = (payload: GameEventMap[K]) => void;

class TypedEventBus<TMap extends Record<string, unknown>> {
  private listeners = new Map<keyof TMap, Set<(payload: never) => void>>();

  on<K extends keyof TMap>(event: K, fn: (payload: TMap[K]) => void): this {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as (payload: never) => void);
    return this;
  }

  once<K extends keyof TMap>(event: K, fn: (payload: TMap[K]) => void): this {
    const wrapper = (payload: TMap[K]) => {
      this.off(event, wrapper);
      fn(payload);
    };
    return this.on(event, wrapper);
  }

  off<K extends keyof TMap>(event: K, fn?: (payload: TMap[K]) => void): this {
    if (!fn) {
      this.listeners.delete(event);
      return this;
    }
    const set = this.listeners.get(event);
    if (set) {
      set.delete(fn as (payload: never) => void);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }
    return this;
  }

  emit<K extends keyof TMap>(event: K, payload: TMap[K]): boolean {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) {
      return false;
    }
    for (const fn of Array.from(set)) {
      (fn as Listener<EventKey>)(payload as GameEventMap[EventKey]);
    }
    return true;
  }

  removeAllListeners(event?: keyof TMap): this {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
    return this;
  }
}

export const EventBus = new TypedEventBus<GameEventMap>();
