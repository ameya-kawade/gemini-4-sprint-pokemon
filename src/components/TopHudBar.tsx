"use client";

import Link from "next/link";
import {
  PLAYABLE_POKEMON_BY_SLUG,
  resolvePlayerSquadSpecies,
} from "@/data/battlePresets";
import { useGameStore } from "@/store/useGameStore";
import type { TimeOfDay } from "@/types/game";

const TIME_DOT_CLASS: Record<TimeOfDay, string> = {
  Morning: "bg-[#e5b85b]",
  Afternoon: "bg-[#6db8c4]",
  Evening: "bg-[#8d8cd6]",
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
  const world = useGameStore((s) => s.world);
  const squadSlugs = resolvePlayerSquadSpecies(world);
  const pendingCount = useGameStore((s) => s.world.pendingRumorSeeds.length);

  const advanceTimeOfDay = useGameStore((s) => s.advanceTimeOfDay);
  const toggleMuted = useGameStore((s) => s.toggleMuted);

  const isModalOpen = mode !== "OVERWORLD";

  return (
    <header className="cartridge-panel flex w-full flex-col gap-3 rounded-xl px-4 py-3">
      {/* Row 1: Brand Title, Time Status, and Primary Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-pixel pixel-32 tracking-wide text-[var(--color-ink)]">
            BADGE &amp; BLUFF
          </h1>

          <span
            className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)]"
            aria-label={`Time of day: ${timeOfDay}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${TIME_DOT_CLASS[timeOfDay]}`}
              aria-hidden="true"
            />
            {timeOfDay}
          </span>

          {pendingCount > 0 ? (
            <span
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)] px-2.5 py-1 text-xs font-semibold text-[#f1d18a] tabular-nums"
            >
              {pendingCount} rumor{pendingCount > 1 ? "s" : ""} queued
            </span>
          ) : null}
        </div>

        <nav aria-label="Game controls" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isModalOpen || isBusy}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              void advanceTimeOfDay();
            }}
            title={
              isModalOpen
                ? "Close active dialog before advancing time of day"
                : "Propagate town rumors and advance time of day"
            }
            className="gba-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border-[var(--color-brass)]/75 bg-[#2a3f38] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-brass)] hover:bg-[#334d44] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Advance Time</span>
            <span aria-hidden="true">&rarr;</span>
          </button>

          <Link
            href="/battle"
            className="gba-btn inline-flex min-h-[36px] items-center rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] hover:bg-[#23342e]"
          >
            Battle Arena
          </Link>

          <button
            type="button"
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              toggleMuted();
            }}
            aria-pressed={muted}
            aria-label={muted ? "Unmute game audio" : "Mute game audio"}
            className={`gba-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              muted
                ? "border-[var(--color-cinnabar)]/70 bg-[var(--color-cinnabar-soft)] text-[#f5b4aa]"
                : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
            }`}
          >
            {muted ? (
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
            <span>{muted ? "Muted" : "Sound On"}</span>
          </button>
        </nav>
      </div>

      {/* Row 2: Player Progress Readout + Secret Squad Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] pt-2.5">
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <div className="flex items-baseline gap-1.5">
            <dt className="text-[var(--color-ink-dim)]">Gold</dt>
            <dd className="font-mono font-semibold text-[#ecd08a] tabular-nums">
              {gold}G
            </dd>
          </div>

          <div className="flex items-baseline gap-1.5">
            <dt className="text-[var(--color-ink-dim)]">League Pass</dt>
            <dd
              className={`font-semibold ${
                leaguePass
                  ? "text-[var(--color-verdant)]"
                  : "text-[var(--color-ink-muted)]"
              }`}
            >
              {leaguePass ? "Active" : "Locked"}
            </dd>
          </div>

          <div className="flex items-baseline gap-1.5">
            <dt className="text-[var(--color-ink-dim)]">Verdant Badge</dt>
            <dd
              className={`font-semibold ${
                badgeEarned
                  ? "text-[#ecd08a]"
                  : "text-[var(--color-ink-muted)]"
              }`}
            >
              {badgeEarned ? "Earned" : "Locked"}
            </dd>
          </div>

          <div className="flex items-baseline gap-1.5">
            <dt className="text-[var(--color-ink-dim)]">Reputation</dt>
            <dd className="font-mono font-semibold text-[var(--color-ink)] tabular-nums">
              {townReputation}
            </dd>
          </div>
        </dl>

        {/* Active Secret Squad Strip */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--color-ink-dim)]">
            Squad
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {squadSlugs.map((slug, index) => {
              const meta = PLAYABLE_POKEMON_BY_SLUG[slug];
              if (!meta) return null;
              return (
                <div
                  key={slug}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-1"
                >
                  <img
                    src={meta.iconSprite}
                    alt={`${meta.name} (${meta.types.join("/")})`}
                    width={26}
                    height={26}
                    className="pixelated h-6 w-6 shrink-0"
                  />
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-semibold text-[var(--color-ink)]">
                      {meta.name}
                    </span>
                    <span className="text-[10px] text-[var(--color-ink-muted)]">
                      {index === 0 ? `${meta.elementTag} · Lead` : meta.elementTag}
                    </span>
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
