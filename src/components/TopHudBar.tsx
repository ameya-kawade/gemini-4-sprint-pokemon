"use client";

import Link from "next/link";
import {
  PLAYABLE_POKEMON_BY_SLUG,
  resolvePlayerSquadSpecies,
} from "@/data/battlePresets";
import { useGameStore } from "@/store/useGameStore";
import type { TimeOfDay } from "@/types/game";

const TIME_DOT_CLASS: Record<TimeOfDay, string> = {
  Morning: "bg-[#d49222]",
  Afternoon: "bg-[#2b8a99]",
  Evening: "bg-[#6563b8]",
};

interface TopHudBarProps {
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export default function TopHudBar({
  isFullscreen = false,
  onToggleFullscreen,
}: TopHudBarProps) {
  const mode = useGameStore((s) => s.mode);
  const isBusy = useGameStore((s) => s.isBusy);
  const isAdvancingTime = useGameStore((s) => s.isAdvancingTime);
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
  const openSubModal = useGameStore((s) => s.openSubModal);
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
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-brass-ink)] tabular-nums"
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
              isAdvancingTime
                ? "Spreading town rumors and waiting for Gemini…"
                : isModalOpen
                  ? "Close active dialog before advancing time of day"
                  : "Propagate town rumors and advance time of day"
            }
            className="gba-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border-[#16653e] bg-[#1d8050] px-3.5 py-1.5 text-xs font-semibold text-[#faf7f0] hover:border-[#125232] hover:bg-[#176b42] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isAdvancingTime ? (
              <>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <circle cx="12" cy="12" r="9" className="opacity-30" />
                  <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
                </svg>
                <span>Spreading…</span>
              </>
            ) : (
              <>
                <span>Advance Time</span>
                <span aria-hidden="true">&rarr;</span>
              </>
            )}
          </button>

          <Link
            href="/"
            className="gba-btn inline-flex min-h-[36px] items-center rounded-lg border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          >
            Overview
          </Link>

          <Link
            href="/battle"
            className="gba-btn inline-flex min-h-[36px] items-center rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] hover:bg-[var(--color-surface-inset)]"
          >
            Battle Arena
          </Link>

          {onToggleFullscreen ? (
            <button
              type="button"
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                onToggleFullscreen();
              }}
              aria-pressed={isFullscreen}
              aria-label={
                isFullscreen
                  ? "Exit full screen mode"
                  : "Enter full screen mode without sidebars"
              }
              title={
                isFullscreen
                  ? "Exit full screen and show sidebars"
                  : "Play in full screen without sidebars"
              }
              className={`gba-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                isFullscreen
                  ? "border-[var(--color-brass)] bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                  : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
              }`}
            >
              {isFullscreen ? (
                <svg
                  className="h-3.5 w-3.5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                  <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
                </svg>
              ) : (
                <svg
                  className="h-3.5 w-3.5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 3h6v6" />
                  <path d="M9 21H3v-6" />
                  <path d="M21 3l-7 7" />
                  <path d="M3 21l7-7" />
                </svg>
              )}
              <span>{isFullscreen ? "Exit Full Screen" : "Full Screen"}</span>
            </button>
          ) : null}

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
                ? "border-[var(--color-cinnabar)]/55 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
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
            <dd className="font-mono font-semibold text-[var(--color-brass-ink)] tabular-nums">
              {gold}G
            </dd>
          </div>

          <div className="flex items-baseline gap-1.5">
            <dt className="text-[var(--color-ink-dim)]">League Pass</dt>
            <dd
              className={`font-semibold ${
                leaguePass
                  ? "text-[var(--color-verdant-ink)]"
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
                  ? "text-[var(--color-brass-ink)]"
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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isModalOpen || isBusy}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              openSubModal("SQUAD_SWAP");
            }}
            title={
              isModalOpen
                ? "Close active dialog before editing your party"
                : "Change your Pokémon party (shortcut: P)"
            }
            className="gba-btn inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)] hover:border-[var(--color-brass)] hover:bg-[var(--color-brass-soft)] hover:text-[var(--color-brass-ink)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>Party</span>
            <kbd className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-1 py-0 font-mono text-[10px] font-medium text-[var(--color-ink-muted)]">
              P
            </kbd>
          </button>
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
