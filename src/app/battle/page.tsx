"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FireRedBattleView from "@/components/battle/FireRedBattleView";
import { useBattleStore } from "@/store/useBattleStore";
import { useGameStore } from "@/store/useGameStore";
import type { BattleState } from "@/types/battle";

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
  const triggerNpcActionReaction = useGameStore(
    (s) => s.triggerNpcActionReaction
  );
  const concludedBattleRef = useRef<BattleState | null>(null);

  const handleExit = () => {
    const finished = concludedBattleRef.current;
    concludedBattleRef.current = null;
    if (finished && finished.phase === "BATTLE_END" && finished.winner) {
      const postWorld = useGameStore.getState().world;
      const playerWon = finished.winner === "PLAYER";
      const turns = finished.turnNumber;
      const scoutedArchetype =
        postWorld.npcs["npc-astra"]?.knownPlayerBattleProfile?.archetype;

      triggerNpcActionReaction("npc-astra", {
        kind: "BATTLE_RESULT",
        summary: playerWon
          ? `Player defeated Leader Astra in the Battle Arena in ${turns} ${turns === 1 ? "turn" : "turns"} (${postWorld.badgeEarned ? "already holds Verdant Badge" : "Gym victory recorded"}).`
          : `Leader Astra defeated the player in the Battle Arena in ${turns} ${turns === 1 ? "turn" : "turns"}.`,
        actionBadge: playerWon ? "ARENA VICTORY" : "ARENA DEFEAT",
        winner: finished.winner,
        turns,
        gymVictory: postWorld.gymVictory,
        badgeEarned: postWorld.badgeEarned,
        scoutedArchetype,
      });
    }
    router.push("/play");
  };

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-dvh w-full max-w-[1260px] flex-col items-center justify-center gap-2.5 px-3 py-3 sm:px-5 lg:h-dvh lg:overflow-hidden"
    >
      <header className="cartridge-panel flex w-full max-w-[720px] flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 lg:max-w-[1200px]">
        <div className="flex items-center gap-3">
          <Link
            href="/play"
            className="gba-btn inline-flex min-h-[36px] items-center rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] hover:bg-[var(--color-surface-inset)]"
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
              ? "border-[var(--color-cinnabar)]/55 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
              : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          }`}
        >
          {muted ? "SFX Muted" : "SFX On"}
        </button>
      </header>

      <FireRedBattleView
        mode="gym"
        opponentNpcId="npc-astra"
        world={world}
        badgeEarned={badgeEarned}
        onVictory={simulateGymVictory}
        onBattleConcluded={(finished) => {
          concludedBattleRef.current = finished;
          recordCompletedBattleTelemetry("npc-astra", finished);
        }}
        onExit={handleExit}
      />

      <footer className="flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs text-[var(--color-ink-muted)] lg:max-w-[1200px]">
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
