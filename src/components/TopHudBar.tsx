"use client";

import Link from "next/link";
import { CREATURES } from "@/data/catalog";
import { useGameStore } from "@/store/useGameStore";
import type { TimeOfDay } from "@/types/game";

const TIME_DOT_CLASS: Record<TimeOfDay, string> = {
  Morning: "bg-amber-300",
  Afternoon: "bg-sky-300",
  Evening: "bg-indigo-400",
};

export default function TopHudBar() {
  const mode = useGameStore((s) => s.mode);
  const isBusy = useGameStore((s) => s.isBusy);
  const muted = useGameStore((s) => s.muted);
  const timeOfDay = useGameStore((s) => s.world.timeOfDay);
  const gold = useGameStore((s) => s.world.gold);
  const leaguePass = useGameStore((s) => s.world.leaguePass);
  const badgeEarned = useGameStore((s) => s.world.badgeEarned);
  const townReputation = useGameStore((s) => s.world.townReputation);
  const squad = useGameStore((s) => s.world.squad);
  const pendingCount = useGameStore((s) => s.world.pendingRumorSeeds.length);

  const advanceTimeOfDay = useGameStore((s) => s.advanceTimeOfDay);
  const toggleMuted = useGameStore((s) => s.toggleMuted);

  const isModalOpen = mode !== "OVERWORLD";

  return (
    <header className="flex w-full flex-col gap-2 rounded-lg border-2 border-slate-700 bg-slate-900/95 px-3 py-2.5 shadow-lg">
      {/* Row 1: Title, Time of Day + Advance button, Mute */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-pixel pixel-32 text-emerald-300">
            BADGE &amp; BLUFF
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-200">
            <span
              className={`h-2 w-2 rounded-full ${TIME_DOT_CLASS[timeOfDay]}`}
              aria-hidden="true"
            />
            {timeOfDay}
          </span>
          {pendingCount > 0 ? (
            <span className="rounded border border-sky-500/60 bg-sky-950/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-200">
              {pendingCount} Rumor{pendingCount > 1 ? "s" : ""} Queued
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/battle"
            className="gba-btn inline-flex items-center gap-1.5 rounded border-amber-400 bg-amber-800/85 px-3 py-1 font-pixel pixel-16 text-amber-50 hover:bg-amber-700"
          >
            <span>Battle Arena</span>
          </Link>

          <button
            type="button"
            disabled={isModalOpen || isBusy}
            onClick={advanceTimeOfDay}
            title={
              isModalOpen
                ? "Close active modal before advancing time of day"
                : "Propagate town rumors and advance time of day"
            }
            className="gba-btn inline-flex items-center gap-1.5 rounded border-sky-400 bg-sky-900/80 px-3 py-1 font-pixel pixel-16 text-sky-100 hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Advance Time of Day</span>
            <span aria-hidden="true">&rarr;</span>
          </button>

          <button
            type="button"
            onClick={() => toggleMuted()}
            aria-label={muted ? "Unmute audio" : "Mute audio"}
            className={`gba-btn inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-xs ${
              muted
                ? "border-rose-500/70 bg-rose-950/70 text-rose-200"
                : "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {muted ? (
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
            <span>{muted ? "Muted" : "SFX On"}</span>
          </button>
        </div>
      </div>

      {/* Row 2: Player Status Pills + Active Squad Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="rounded border border-amber-500/50 bg-amber-950/60 px-2.5 py-1 text-amber-200">
            Gold: <strong className="text-amber-100">{gold}G</strong>
          </span>

          <span
            className={`rounded border px-2.5 py-1 ${
              leaguePass
                ? "border-emerald-500/60 bg-emerald-950/70 text-emerald-200"
                : "border-slate-700 bg-slate-950 text-slate-400"
            }`}
          >
            League Pass:{" "}
            <strong>{leaguePass ? "Active" : "Locked"}</strong>
          </span>

          <span
            className={`rounded border px-2.5 py-1 ${
              badgeEarned
                ? "border-emerald-400 bg-emerald-900/70 text-emerald-100"
                : "border-slate-700 bg-slate-950 text-slate-400"
            }`}
          >
            Verdant Badge:{" "}
            <strong>{badgeEarned ? "Earned" : "Locked"}</strong>
          </span>

          <span className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-300">
            Town Rep: <strong className="text-slate-100">{townReputation}</strong>
          </span>
        </div>

        {/* Active Squad Strip */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Squad:
          </span>
          <div className="flex items-center gap-1.5">
            {squad.map((el, index) => {
              const meta = CREATURES[el];
              return (
                <div
                  key={el}
                  className={`flex items-center gap-1.5 rounded border px-2 py-0.5 ${meta.badgeClass}`}
                >
                  <img
                    src={meta.iconPath}
                    alt={meta.name}
                    width={32}
                    height={32}
                    className="pixelated h-8 w-8 shrink-0"
                  />
                  <div className="flex flex-col leading-tight">
                    <span className="font-pixel pixel-16">{meta.name}</span>
                    {index === 0 ? (
                      <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-amber-200">
                        Lead
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
