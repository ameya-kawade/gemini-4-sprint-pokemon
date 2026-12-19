"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FireRedBattleView from "@/components/battle/FireRedBattleView";
import { useBattleStore } from "@/store/useBattleStore";
import { useGameStore } from "@/store/useGameStore";

export default function BattlePage() {
  const router = useRouter();
  const muted = useBattleStore((s) => s.muted);
  const toggleMuted = useBattleStore((s) => s.toggleMuted);
  const world = useGameStore((s) => s.world);
  const badgeEarned = useGameStore((s) => s.world.badgeEarned);
  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);
  const recordCompletedBattleTelemetry = useGameStore(
    (s) => s.recordCompletedBattleTelemetry
  );

  return (
    <main
      id="main-viewport"
      className="mx-auto flex min-h-screen w-full max-w-[960px] flex-col items-center gap-4 p-4 sm:p-6"
    >
      <header className="cartridge-panel flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="gba-btn inline-flex min-h-[36px] items-center rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] hover:bg-[#23342e]"
          >
            &larr; Town
          </Link>
          <h1 className="font-pixel pixel-32 tracking-wide text-[var(--color-ink)]">
            BATTLE ARENA
          </h1>
        </div>

        <button
          type="button"
          onClick={toggleMuted}
          aria-pressed={muted}
          aria-label={muted ? "Unmute battle sound effects" : "Mute battle sound effects"}
          className={`gba-btn inline-flex min-h-[36px] items-center rounded-lg px-3 py-1.5 text-xs font-medium ${
            muted
              ? "border-[var(--color-cinnabar)]/70 bg-[var(--color-cinnabar-soft)] text-[#f5b4aa]"
              : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          }`}
        >
          {muted ? "SFX Muted" : "SFX On"}
        </button>
      </header>

      <FireRedBattleView
        mode="standalone"
        world={world}
        badgeEarned={badgeEarned}
        onVictory={simulateGymVictory}
        onBattleConcluded={(finished) =>
          recordCompletedBattleTelemetry("npc-astra", finished)
        }
        onExit={() => router.push("/")}
      />

      <footer className="flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-2 text-xs text-[var(--color-ink-muted)]">
        <span className="flex items-center gap-1.5">
          <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
            Arrows
          </kbd>
          <span>/ WASD navigate</span>
        </span>
        <span className="flex items-center gap-1.5">
          <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
            Enter
          </kbd>
          <span>/ Z / Space confirm</span>
        </span>
        <span className="flex items-center gap-1.5">
          <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
            Esc
          </kbd>
          <span>/ X back</span>
        </span>
      </footer>
    </main>
  );
}
