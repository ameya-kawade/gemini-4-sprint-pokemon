"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

const MAX_TEAM_SIZE = 3;

const FILTER_TABS: readonly {
  key: "All" | RosterCategory;
  label: string;
  dotColor?: string;
}[] = [
  { key: "All", label: "All" },
  { key: "Fire", label: "Fire", dotColor: "bg-[#c94a2b]" },
  { key: "Water", label: "Water", dotColor: "bg-[#2b6fb3]" },
  { key: "Grass", label: "Grass", dotColor: "bg-[#1d8a56]" },
  { key: "Electric", label: "Electric", dotColor: "bg-[#b87c18]" },
  { key: "Special", label: "Special", dotColor: "bg-[#6b4f9e]" },
];

const TYPE_PILL_CLASSES: Record<string, string> = {
  FIRE: "border-[#c94a2b]/35 bg-[#c94a2b]/12 text-[#8c2d15]",
  WATER: "border-[#2b6fb3]/35 bg-[#2b6fb3]/12 text-[#184878]",
  GRASS: "border-[#1d8a56]/35 bg-[#1d8a56]/12 text-[#0f5634]",
  ELECTRIC: "border-[#b87c18]/40 bg-[#b87c18]/15 text-[#6e4505]",
  FLYING: "border-[#4b6cb7]/35 bg-[#4b6cb7]/12 text-[#2d4682]",
  FIGHTING: "border-[#9e3f28]/35 bg-[#9e3f28]/12 text-[#6e2514]",
  POISON: "border-[#7d3e8f]/35 bg-[#7d3e8f]/12 text-[#542463]",
  ICE: "border-[#277882]/35 bg-[#277882]/12 text-[#164b52]",
  PSYCHIC: "border-[#a63d6d]/35 bg-[#a63d6d]/12 text-[#6e2145]",
  GHOST: "border-[#5d478b]/35 bg-[#5d478b]/12 text-[#3a2a5e]",
  DRAGON: "border-[#433899]/35 bg-[#433899]/12 text-[#2b226b]",
  GROUND: "border-[#8f6a2e]/35 bg-[#8f6a2e]/14 text-[#5c4116]",
  ROCK: "border-[#6f6753]/35 bg-[#6f6753]/14 text-[#453f31]",
};

function TypePill({ type }: { type: string }) {
  const tone =
    TYPE_PILL_CLASSES[type.toUpperCase()] ??
    "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]";
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-px text-[9px] font-bold tracking-wide uppercase ${tone}`}
    >
      {type}
    </span>
  );
}

function sameTeamOrder(a: readonly PokemonSlug[], b: readonly PokemonSlug[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export default function SquadSwapModal() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const commitSquad = useGameStore((s) => s.commitSquad);
  const closeModal = useGameStore((s) => s.closeModal);

  const worldRef = useRef(world);
  worldRef.current = world;

  const [savedSnapshot, setSavedSnapshot] = useState<PokemonSlug[]>(() =>
    resolvePlayerSquadSpecies(world)
  );
  const [draft, setDraft] = useState<PokemonSlug[]>(() =>
    resolvePlayerSquadSpecies(world)
  );
  const [filter, setFilter] = useState<"All" | RosterCategory>("All");
  const [hint, setHint] = useState<{
    kind: "info" | "warn";
    message: string;
  } | null>(null);
  const [pulseSlots, setPulseSlots] = useState(false);

  const rosterCounts = useMemo(() => {
    const counts: Record<"All" | RosterCategory, number> = {
      All: PLAYABLE_POKEMON_ROSTER.length,
      Fire: 0,
      Water: 0,
      Grass: 0,
      Electric: 0,
      Special: 0,
    };
    for (const mon of PLAYABLE_POKEMON_ROSTER) {
      counts[mon.category] += 1;
    }
    return counts;
  }, []);

  useEffect(() => {
    if (mode === "SQUAD_SWAP") {
      const initial = resolvePlayerSquadSpecies(worldRef.current);
      setSavedSnapshot(initial);
      setDraft(initial);
      setFilter("All");
      setHint(null);
      setPulseSlots(false);
    }
  }, [mode]);

  useEffect(() => {
    if (!pulseSlots) return;
    const timer = window.setTimeout(() => setPulseSlots(false), 600);
    return () => window.clearTimeout(timer);
  }, [pulseSlots]);

  if (mode !== "SQUAD_SWAP") {
    return null;
  }

  const visibleRoster =
    filter === "All"
      ? PLAYABLE_POKEMON_ROSTER
      : PLAYABLE_POKEMON_ROSTER.filter((mon) => mon.category === filter);

  const isTeamFull = draft.length >= MAX_TEAM_SIZE;
  const hasUnsavedChanges = !sameTeamOrder(draft, savedSnapshot);
  const openSlots = MAX_TEAM_SIZE - draft.length;

  const addPokemon = (slug: PokemonSlug) => {
    const mon = PLAYABLE_POKEMON_BY_SLUG[slug];
    if (!mon || draft.includes(slug)) {
      return;
    }
    if (draft.length >= MAX_TEAM_SIZE) {
      EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.5 });
      setHint({
        kind: "warn",
        message: `Party is full (3/3). Click × on a slot above to make room for ${mon.name}.`,
      });
      setPulseSlots(true);
      return;
    }
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CLICK, volume: 0.55 });
    setDraft((prev) => [...prev, slug]);
    setHint({
      kind: "info",
      message: `Added ${mon.name} to Slot ${draft.length + 1}.`,
    });
  };

  const removePokemon = (slug: PokemonSlug) => {
    const mon = PLAYABLE_POKEMON_BY_SLUG[slug];
    if (!draft.includes(slug)) {
      return;
    }
    if (draft.length <= 1) {
      EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.5 });
      setHint({
        kind: "warn",
        message: "Keep at least 1 Pokémon on your team.",
      });
      return;
    }
    EventBus.emit("audio-play", { key: AUDIO_KEYS.BACK, volume: 0.5 });
    setDraft((prev) => prev.filter((item) => item !== slug));
    setHint(
      mon
        ? { kind: "info", message: `Removed ${mon.name}. Pick another below.` }
        : null
    );
  };

  const makeLead = (slug: PokemonSlug) => {
    const mon = PLAYABLE_POKEMON_BY_SLUG[slug];
    if (!draft.includes(slug) || draft[0] === slug) {
      return;
    }
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CLICK, volume: 0.55 });
    setDraft((prev) => [slug, ...prev.filter((item) => item !== slug)]);
    setHint(
      mon ? { kind: "info", message: `${mon.name} is now your Lead.` } : null
    );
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
    closeModal("squad-saved");
  };

  const handleClose = () => {
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CLOSE, volume: 0.55 });
    closeModal("squad-modal-cancel");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-swap-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className="absolute inset-0 z-30 flex items-center justify-center overscroll-contain bg-[#1a241f]/55 p-2.5 backdrop-blur-[2px] sm:p-4"
    >
      <div className="gba-frame flex h-full max-h-[96%] w-full max-w-2xl flex-col gap-2.5 overflow-hidden rounded-xl p-3.5 sm:p-4">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-2">
          <div>
            <h2
              id="squad-swap-title"
              className="font-pixel pixel-32 text-[var(--color-ink)]"
            >
              YOUR PARTY
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              Pick 1 to 3 Pokémon below.{" "}
              <strong className="font-semibold text-[var(--color-brass-ink)]">
                Lead
              </strong>{" "}
              enters battle first.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close party manager"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] text-base leading-none text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          >
            &times;
          </button>
        </div>

        {/* Interactive 3-Slot Party Dock */}
        <section
          aria-label={`Your team (${draft.length} of ${MAX_TEAM_SIZE} selected)`}
          className="shrink-0"
        >
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: MAX_TEAM_SIZE }).map((_, idx) => {
              const slug = draft[idx];
              const mon = slug ? PLAYABLE_POKEMON_BY_SLUG[slug] : null;
              const isLead = idx === 0;

              if (!mon) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="flex min-h-[76px] flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-inset)]/70 px-2 py-2 text-center"
                  >
                    <span
                      aria-hidden="true"
                      className="text-base leading-none font-medium text-[var(--color-ink-dim)]"
                    >
                      +
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                      Slot {idx + 1} empty
                    </span>
                    <span className="text-[10px] text-[var(--color-ink-dim)]">
                      Add below
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={mon.slug}
                  className={`relative flex min-h-[76px] flex-col justify-between gap-1 rounded-lg border p-2 transition-colors ${
                    isLead
                      ? "border-[var(--color-brass)] bg-[var(--color-brass-soft)]/55"
                      : "border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)]"
                  } ${
                    pulseSlots
                      ? "ring-2 ring-[var(--color-cinnabar)]/55"
                      : ""
                  }`}
                >
                  {/* Slot badge + Remove button */}
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded px-1.5 py-px font-mono text-[9px] font-bold tracking-wide uppercase ${
                        isLead
                          ? "bg-[var(--color-brass)] text-[#faf7f0]"
                          : "bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]"
                      }`}
                    >
                      {isLead ? "Lead" : `Slot ${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePokemon(mon.slug)}
                      disabled={draft.length <= 1}
                      aria-label={`Remove ${mon.name} from party`}
                      title={
                        draft.length <= 1
                          ? "Keep at least 1 Pokémon"
                          : `Remove ${mon.name}`
                      }
                      className="flex h-5 w-5 items-center justify-center rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-xs leading-none text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-cinnabar)] hover:bg-[var(--color-cinnabar-soft)] hover:text-[var(--color-cinnabar-ink)] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      &times;
                    </button>
                  </div>

                  {/* Sprite + Name */}
                  <div className="flex items-center gap-1.5">
                    <img
                      src={mon.iconSprite}
                      alt=""
                      width={28}
                      height={28}
                      className="pixelated h-7 w-7 shrink-0"
                    />
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-xs font-bold text-[var(--color-ink)]">
                        {mon.name}
                      </div>
                      <div className="text-[10px] text-[var(--color-ink-muted)] tabular-nums">
                        Lv {mon.level}
                      </div>
                    </div>
                  </div>

                  {/* Promote to Lead control */}
                  {!isLead ? (
                    <button
                      type="button"
                      onClick={() => makeLead(mon.slug)}
                      className="mt-0.5 w-full rounded border border-[var(--color-brass)]/45 bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-brass-ink)] transition-colors hover:bg-[var(--color-brass-soft)]"
                    >
                      Set as Lead
                    </button>
                  ) : (
                    <span className="mt-0.5 block text-center text-[10px] font-medium text-[var(--color-brass-ink)]">
                      Goes out first
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inline status/feedback banner */}
          {hint ? (
            <p
              role="status"
              aria-live="polite"
              className={`animate-sim-fade-in mt-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                hint.kind === "warn"
                  ? "border-[var(--color-cinnabar)]/35 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
                  : "border-[var(--color-verdant)]/30 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
              }`}
            >
              {hint.message}
            </p>
          ) : null}
        </section>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter Pokémon by type"
          className="flex shrink-0 flex-wrap items-center gap-1.5"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[var(--color-brass)] bg-[var(--color-brass-soft)] font-semibold text-[var(--color-brass-ink)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
                }`}
              >
                {tab.dotColor ? (
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${tab.dotColor}`}
                  />
                ) : null}
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] opacity-70 tabular-nums">
                  {rosterCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Roster Grid */}
        <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-2">
          {visibleRoster.map((mon) => {
            const slotIdx = draft.indexOf(mon.slug);
            const isSelected = slotIdx !== -1;
            const isLead = slotIdx === 0;
            const onlyOneLeft = isSelected && draft.length <= 1;

            const handleCardAction = () => {
              if (isSelected) {
                removePokemon(mon.slug);
              } else {
                addPokemon(mon.slug);
              }
            };

            return (
              <button
                key={mon.slug}
                type="button"
                onClick={handleCardAction}
                aria-pressed={isSelected}
                aria-label={
                  onlyOneLeft
                    ? `${mon.name}, Lead (only Pokémon on team).`
                    : isSelected
                      ? `${mon.name}, in slot ${slotIdx + 1}${isLead ? " (Lead)" : ""}. Click to remove.`
                      : `Add ${mon.name} to party.`
                }
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border p-2 text-left transition-colors ${
                  isLead
                    ? "border-[var(--color-brass)] bg-[var(--color-brass-soft)]/45"
                    : isSelected
                      ? "border-[var(--color-verdant)]/70 bg-[var(--color-verdant-soft)]/70"
                      : isTeamFull
                        ? "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]/70 opacity-75 hover:opacity-100"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] hover:border-[var(--color-verdant)]"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <img
                    src={mon.frontSprite}
                    alt=""
                    width={44}
                    height={44}
                    className="pixelated h-11 w-11 shrink-0 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-0.5"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-baseline gap-1.5">
                      <span className="truncate text-xs font-bold text-[var(--color-ink)]">
                        {mon.name}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--color-ink-dim)] tabular-nums">
                        Lv {mon.level}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {mon.types.map((t) => (
                        <TypePill key={t} type={t} />
                      ))}
                    </div>
                    <div className="mt-1 truncate text-[10px] text-[var(--color-ink-muted)]">
                      Beats {mon.strongAgainst}
                    </div>
                  </div>
                </div>

                {/* Clear explicit action pill */}
                <span
                  aria-hidden="true"
                  className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-semibold ${
                    onlyOneLeft
                      ? "border-[var(--color-brass)]/50 bg-[var(--color-surface)] text-[var(--color-brass-ink)]"
                      : isLead
                        ? "border-[var(--color-brass)]/60 bg-[var(--color-brass)] text-[#faf7f0]"
                        : isSelected
                          ? "border-[var(--color-cinnabar)]/40 bg-[var(--color-surface)] text-[var(--color-cinnabar-ink)]"
                          : isTeamFull
                            ? "border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-ink-dim)]"
                            : "border-[var(--color-verdant)]/45 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                  }`}
                >
                  {onlyOneLeft
                    ? "Lead"
                    : isLead
                      ? "Lead ×"
                      : isSelected
                        ? "Remove"
                        : isTeamFull
                          ? "Full"
                          : "+ Add"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-2.5">
          <span className="text-[11px] font-medium text-[var(--color-ink-muted)] tabular-nums">
            {hasUnsavedChanges
              ? "Unsaved changes"
              : openSlots > 0
                ? `${draft.length}/${MAX_TEAM_SIZE} picked · ${openSlots} open slot${openSlots > 1 ? "s" : ""}`
                : `${MAX_TEAM_SIZE}/${MAX_TEAM_SIZE} party ready`}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="gba-btn min-h-[34px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="gba-btn min-h-[34px] rounded-lg border-[#16653e] bg-[#1d8050] px-4 py-1 text-xs font-semibold text-[#faf7f0] hover:bg-[#176b42]"
            >
              Save Team
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
