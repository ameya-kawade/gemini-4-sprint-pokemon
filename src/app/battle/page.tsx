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
  const badgeEarned = useGameStore((s) => s.world.badgeEarned);
  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[960px] flex-col items-center gap-3 p-4">
      <header className="flex w-full max-w-[720px] flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-slate-700 bg-slate-900/95 px-3 py-2 shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="gba-btn rounded border-slate-500 bg-slate-800 px-2.5 py-1 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            &larr; Back to Town
          </Link>
          <h1 className="font-pixel pixel-32 text-emerald-300">
            FIRERED BATTLE ARENA
          </h1>
        </div>

        <button
          type="button"
          onClick={toggleMuted}
          className={`gba-btn rounded px-2.5 py-1 font-mono text-xs ${
            muted
              ? "border-rose-500/70 bg-rose-950/70 text-rose-200"
              : "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          {muted ? "SFX Muted" : "SFX On"}
        </button>
      </header>

      <FireRedBattleView
        mode="standalone"
        badgeEarned={badgeEarned}
        onVictory={simulateGymVictory}
        onExit={() => router.push("/")}
      />

      <footer className="flex w-full max-w-[720px] flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/70 px-3 py-1.5 font-mono text-[11px] text-slate-300">
        <span>
          <strong className="text-emerald-300">Navigate:</strong> Arrows / WASD
        </span>
        <span>
          <strong className="text-emerald-300">Confirm:</strong> Enter / Z / Space / Click
        </span>
        <span>
          <strong className="text-emerald-300">Back:</strong> Esc / X / Right-Click
        </span>
      </footer>
    </main>
  );
}
