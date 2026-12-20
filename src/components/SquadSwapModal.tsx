"use client";

import { useEffect, useRef, useState } from "react";
import {
  PLAYABLE_POKEMON_BY_SLUG,
  PLAYABLE_POKEMON_ROSTER,
  resolvePlayerSquadSpecies,
  type PokemonSlug,
  type RosterCategory,
} from "@/data/battlePresets";
import { EventBus } from "@/game/EventBus";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { useGameStore } from "@/store/useGameStore";
import type { ElementType } from "@/types/game";

const FILTER_TABS: readonly ("All" | RosterCategory)[] = [
  "All",
  "Fire",
  "Water",
  "Grass",
  "Electric",
  "Special",
];

const MAX_TEAM_SIZE = 3;

export default function SquadSwapModal() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const commitSquad = useGameStore((s) => s.commitSquad);
  const closeModal = useGameStore((s) => s.closeModal);

  const worldRef = useRef(world);
  worldRef.current = world;

  const [draft, setDraft] = useState<PokemonSlug[]>(() =>
    resolvePlayerSquadSpecies(world)
  );
  const [filter, setFilter] = useState<"All" | RosterCategory>("All");

  useEffect(() => {
    if (mode === "SQUAD_SWAP") {
      setDraft(resolvePlayerSquadSpecies(worldRef.current));
      setFilter("All");
    }
  }, [mode]);

  if (mode !== "SQUAD_SWAP") {
    return null;
  }

  const visibleRoster =
    filter === "All"
      ? PLAYABLE_POKEMON_ROSTER
      : PLAYABLE_POKEMON_ROSTER.filter((mon) => mon.category === filter);

  const togglePokemon = (slug: PokemonSlug) => {
    setDraft((prev) => {
      if (prev.includes(slug)) {
        if (prev.length === 1) {
          return prev;
        }
        return prev.filter((item) => item !== slug);
      }
      if (prev.length >= MAX_TEAM_SIZE) {
        return [...prev.slice(0, MAX_TEAM_SIZE - 1), slug];
      }
      return [...prev, slug];
    });
  };

  const makeLead = (slug: PokemonSlug) => {
    setDraft((prev) => {
      if (!prev.includes(slug)) {
        return prev;
      }
      return [slug, ...prev.filter((item) => item !== slug)];
    });
  };

  const handleSave = () => {
    const elements: ElementType[] = Array.from(
      new Set(
        draft.map(
          (slug) => PLAYABLE_POKEMON_BY_SLUG[slug]?.elementTag ?? "Fire"
        )
      )
    ).slice(0, 2);

    commitSquad(elements, draft);
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
    closeModal("squad-saved");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-swap-title"
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#1a241f]/50 p-3 backdrop-blur-[2px] sm:p-4 overscroll-contain"
    >
      <div className="gba-frame flex max-h-[94%] w-full max-w-2xl flex-col gap-3 rounded-xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-2.5">
          <div>
            <h2
              id="squad-swap-title"
              className="font-pixel pixel-32 text-[var(--color-ink)]"
            >
              Pokémon Party Manager
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Press P anytime in Verdant Town to build a confidential team of up to 3 Pokémon. Changes are never leaked to town rivals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeModal("squad-modal-close")}
            aria-label="Close Team Builder"
            className="gba-btn min-h-[32px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            Esc
          </button>
        </div>

        {/* Selected Team Preview Strip */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-3 py-2">
          <span className="text-[11px] font-semibold text-[var(--color-ink-dim)]">
            Selected ({draft.length}/{MAX_TEAM_SIZE}):
          </span>
          {draft.map((slug, idx) => {
            const mon = PLAYABLE_POKEMON_BY_SLUG[slug];
            if (!mon) return null;
            return (
              <div
                key={slug}
                className="flex items-center gap-1.5 rounded-md border border-[var(--color-brass)]/50 bg-[var(--color-surface)] px-2 py-0.5"
              >
                <img
                  src={mon.iconSprite}
                  alt={mon.name}
                  width={24}
                  height={24}
                  className="pixelated h-6 w-6 shrink-0"
                />
                <span className="text-xs font-semibold text-[var(--color-ink)]">
                  {mon.name}
                </span>
                <span className="font-mono text-[10px] font-semibold text-[var(--color-brass-ink)]">
                  {idx === 0 ? "LEAD" : `#${idx + 1}`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab)}
                className={`min-h-[30px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--color-brass)] bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Scrollable 16-Pokémon Grid */}
        <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-2">
          {visibleRoster.map((mon) => {
            const slotIdx = draft.indexOf(mon.slug);
            const isSelected = slotIdx !== -1;
            const isLead = slotIdx === 0;

            return (
              <div
                key={mon.slug}
                className={`flex items-center justify-between gap-2 rounded-lg border p-2 transition-colors ${
                  isSelected
                    ? "border-[var(--color-brass)] bg-[var(--color-surface-elevated)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] hover:border-[var(--color-border-strong)]"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => togglePokemon(mon.slug)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <img
                    src={mon.frontSprite}
                    alt={mon.name}
                    width={48}
                    height={48}
                    className="pixelated h-12 w-12 shrink-0 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-0.5"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[var(--color-ink)]">
                        {mon.name}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--color-ink-dim)]">
                        Lv{mon.level}
                      </span>
                      {isLead ? (
                        <span className="rounded bg-[var(--color-brass-soft)] px-1 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-brass-ink)]">
                          LEAD
                        </span>
                      ) : isSelected ? (
                        <span className="rounded bg-[var(--color-surface)] px-1 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-ink-muted)]">
                          #{slotIdx + 1}
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                      {mon.types.join(" / ")}
                    </div>
                    <div className="truncate text-[10px] text-[var(--color-ink-dim)]">
                      Strong vs {mon.strongAgainst}
                    </div>
                  </div>
                </button>

                {isSelected && !isLead ? (
                  <button
                    type="button"
                    onClick={() => makeLead(mon.slug)}
                    className="min-h-[28px] shrink-0 rounded-md border border-[var(--color-brass)]/55 bg-[var(--color-brass-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-brass-ink)] transition-colors hover:bg-[var(--color-brass)]/25"
                  >
                    Lead
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-2.5">
          <button
            type="button"
            onClick={() => closeModal("squad-modal-cancel")}
            className="gba-btn min-h-[36px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="gba-btn min-h-[36px] rounded-lg border-[#16653e] bg-[#1d8050] px-4 py-1.5 text-xs font-semibold text-[#faf7f0] hover:bg-[#176b42]"
          >
            Confirm Team &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
}
