import { BATTLE_ASSETS } from "@/data/battleAssets";

export type BattleSfxKey = keyof typeof BATTLE_ASSETS.audio;

let audioMuted = false;

export function setBattleAudioMuted(muted: boolean): void {
  audioMuted = muted;
}

export function isBattleAudioMuted(): boolean {
  return audioMuted;
}

export function playBattleSfx(key: BattleSfxKey, volume = 0.55): void {
  if (
    audioMuted ||
    typeof window === "undefined" ||
    document.hidden ||
    !document.hasFocus()
  ) {
    return;
  }
  const src = BATTLE_ASSETS.audio[key];
  if (!src) {
    return;
  }
  try {
    const audio = new Audio(src);
    audio.volume = volume;
    void audio.play().catch(() => {
      // Ignore autoplay restrictions before first user gesture
    });
  } catch {
    // Ignore audio errors in headless environments
  }
}
