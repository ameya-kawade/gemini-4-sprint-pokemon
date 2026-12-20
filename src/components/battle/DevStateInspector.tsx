"use client";

import React, { useMemo, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  BrainIcon,
  ChevronDownIcon,
} from "@/components/inspector/InspectorIcons";
import { formatArchetype } from "@/components/inspector/inspectorFormatters";
import { getSerializableBattleSnapshot } from "@/lib/battle/battleSelectors";
import { useBattleStore } from "@/store/useBattleStore";
import type { PokemonInstance, StatKey, StatStages } from "@/types/battle";
import type { PlayerBattleArchetype } from "@/types/game";

interface DevStateInspectorProps {
  onResetBattle: () => void;
}

type InspectorTab = "SOFTMAX" | "STATE" | "JSON";

const TABS: readonly { id: InspectorTab; label: string }[] = [
  { id: "SOFTMAX", label: "AI Decision" },
  { id: "STATE", label: "Matchup" },
  { id: "JSON", label: "Debug JSON" },
] as const;

const STAT_LABELS: ReadonlyArray<{ key: StatKey; short: string }> = [
  { key: "atk", short: "ATK" },
  { key: "def", short: "DEF" },
  { key: "spAtk", short: "SPA" },
  { key: "spDef", short: "SPD" },
  { key: "spd", short: "SPE" },
  { key: "accuracy", short: "ACC" },
  { key: "evasion", short: "EVA" },
];

function getHpRatio(mon: PokemonInstance): number {
  if (mon.isFainted || mon.maxHp <= 0) return 0;
  return Math.max(0, Math.min(1, mon.currentHp / mon.maxHp));
}

function getHpBarClass(ratio: number): string {
  if (ratio > 0.5) return "bg-[var(--color-verdant)]";
  if (ratio > 0.2) return "bg-[var(--color-brass)]";
  return "bg-[var(--color-cinnabar)]";
}

function getActiveStageChips(stages: StatStages): Array<{
  key: StatKey;
  short: string;
  value: number;
}> {
  return STAT_LABELS.filter(({ key }) => stages[key] !== 0).map(
    ({ key, short }) => ({
      key,
      short,
      value: stages[key],
    })
  );
}

function formatTemperatureLabel(temp: number): string {
  if (temp <= 0.25) return "Sharp";
  if (temp <= 0.4) return "Focused";
  return "Exploratory";
}

function toTitleCase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, ch: string) => ch.toUpperCase())
    .replace(/\bHp\b/g, "HP")
    .replace(/\bKo\b/g, "KO")
    .replace(/\bStab\b/g, "STAB")
    .replace(/\bAi\b/g, "AI");
}

function formatBattleActionLabel(label: string): string {
  if (/^MOVE:\s*/i.test(label)) {
    return toTitleCase(label.replace(/^MOVE:\s*/i, ""));
  }
  if (/^SWITCH:\s*/i.test(label)) {
    return `Switch → ${toTitleCase(label.replace(/^SWITCH:\s*/i, ""))}`;
  }
  if (/^ITEM:\s*/i.test(label)) {
    return `Use ${toTitleCase(label.replace(/^ITEM:\s*/i, ""))}`;
  }
  return toTitleCase(label);
}

function formatReasonTag(tag: string): {
  text: string;
  kind: "outplay" | "probe" | "versatile" | "standard";
} {
  const cleanAllCaps = (s: string) =>
    s.replace(/\(([A-Z0-9\s-]+)\)/g, (_, inner: string) => `(${toTitleCase(inner)})`);

  if (/^Outplay:/i.test(tag)) {
    return {
      text: cleanAllCaps(tag.replace(/^Outplay:\s*/i, "")),
      kind: "outplay",
    };
  }
  if (/^Probe:/i.test(tag)) {
    return {
      text: cleanAllCaps(tag.replace(/^Probe:\s*/i, "")),
      kind: "probe",
    };
  }
  if (/^Versatile:/i.test(tag)) {
    return {
      text: cleanAllCaps(tag.replace(/^Versatile:\s*/i, "")),
      kind: "versatile",
    };
  }
  return { text: cleanAllCaps(tag), kind: "standard" };
}

function SwordsIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
      <path d="m13 19 6-6" />
      <path d="m16 16 4 4" />
      <path d="m19 21 2-2" />
    </svg>
  );
}

function CodeIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m8 7-5 5 5 5" />
      <path d="m16 7 5 5-5 5" />
      <path d="m14 4-4 16" />
    </svg>
  );
}

function MatchupPulseStrip({
  playerName,
  playerParty,
  playerActiveIndex,
  npcName,
  npcParty,
  npcActiveIndex,
}: {
  playerName: string;
  playerParty: PokemonInstance[];
  playerActiveIndex: number;
  npcName: string;
  npcParty: PokemonInstance[];
  npcActiveIndex: number;
}) {
  const sides = [
    {
      role: "You",
      trainer: toTitleCase(playerName),
      party: playerParty,
      active: playerParty[playerActiveIndex] ?? playerParty[0],
      toneClass: "text-[var(--color-verdant-ink)]",
      pipClass: "bg-[var(--color-verdant)]",
    },
    {
      role: "Foe",
      trainer: toTitleCase(npcName),
      party: npcParty,
      active: npcParty[npcActiveIndex] ?? npcParty[0],
      toneClass: "text-[var(--color-cinnabar-ink)]",
      pipClass: "bg-[var(--color-cinnabar)]",
    },
  ] as const;

  return (
    <div
      aria-label="Live battle matchup status"
      className="grid shrink-0 grid-cols-2 divide-x divide-[var(--color-border-subtle)] overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]"
    >
      {sides.map((side) => {
        const ratio = side.active ? getHpRatio(side.active) : 0;
        const aliveCount = side.party.filter(
          (m) => !m.isFainted && m.currentHp > 0
        ).length;

        return (
          <div
            key={side.role}
            className="flex min-w-0 flex-col gap-1 px-2.5 py-2"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`truncate text-[11px] font-semibold ${side.toneClass}`}
              >
                {side.role} · {side.trainer}
              </span>
              <div
                className="flex shrink-0 items-center gap-1"
                aria-label={`${aliveCount} of ${side.party.length} Pokémon able to battle`}
              >
                {side.party.map((mon) => (
                  <span
                    key={mon.uid}
                    title={`${mon.name}: ${mon.isFainted ? "KO" : `${mon.currentHp}/${mon.maxHp} HP`}`}
                    className={`h-2 w-2 rounded-full ${
                      mon.isFainted || mon.currentHp <= 0
                        ? "bg-[var(--color-track)]"
                        : side.pipClass
                    }`}
                  />
                ))}
              </div>
            </div>

            {side.active ? (
              <>
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
                    {toTitleCase(side.active.name)}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--color-ink-muted)] tabular-nums">
                    {side.active.currentHp}/{side.active.maxHp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-track)]">
                  <div
                    className={`h-full transition-[width] duration-200 ease-out motion-reduce:transition-none ${getHpBarClass(ratio)}`}
                    style={{ width: `${Math.round(ratio * 100)}%` }}
                  />
                </div>
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function TrainerMatchupColumn({
  roleLabel,
  name,
  party,
  activeIndex,
  bag,
  accentClass,
}: {
  roleLabel: string;
  name: string;
  party: PokemonInstance[];
  activeIndex: number;
  bag: Array<{ id: string; name: string; quantity: number }>;
  accentClass: string;
}) {
  const active = party[activeIndex] ?? party[0];
  const stageChips = active ? getActiveStageChips(active.statStages) : [];

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
      <div className="flex items-baseline justify-between gap-1 border-b border-[var(--color-border-subtle)] pb-1">
        <span className={`truncate text-xs font-semibold ${accentClass}`}>
          {roleLabel}
        </span>
        <span className="truncate text-[11px] text-[var(--color-ink-dim)]">
          {toTitleCase(name)}
        </span>
      </div>

      {/* Active Stat Stages */}
      <div className="flex min-h-[18px] flex-wrap items-center gap-1">
        {stageChips.length > 0 ? (
          stageChips.map((chip) => (
            <span
              key={chip.key}
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                chip.value > 0
                  ? "border-[var(--color-verdant)]/35 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                  : "border-[var(--color-cinnabar)]/40 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
              }`}
            >
              {chip.short} {chip.value > 0 ? `+${chip.value}` : chip.value}
            </span>
          ))
        ) : (
          <span className="text-[10px] text-[var(--color-ink-dim)]">
            Stat stages neutral
          </span>
        )}
      </div>

      {/* Party Roster (flat hairline rows) */}
      <ul className="divide-y divide-[var(--color-border-subtle)]/70">
        {party.map((mon, idx) => {
          const isCurrent = idx === activeIndex;
          const ratio = getHpRatio(mon);
          return (
            <li
              key={mon.uid}
              className={`flex flex-col gap-0.5 py-1 first:pt-0 last:pb-0 ${
                mon.isFainted ? "opacity-55" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 text-[11px]">
                <span className="flex min-w-0 items-center gap-1.5">
                  {isCurrent ? (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-brass)]"
                    />
                  ) : null}
                  <span
                    className={`truncate ${
                      isCurrent
                        ? "font-semibold text-[var(--color-ink)]"
                        : "font-medium text-[var(--color-ink-muted)]"
                    }`}
                  >
                    {toTitleCase(mon.name)}
                  </span>
                </span>
                <span
                  className={`shrink-0 font-mono text-[10px] tabular-nums ${
                    mon.isFainted
                      ? "font-semibold text-[var(--color-cinnabar-ink)]"
                      : "text-[var(--color-ink-muted)]"
                  }`}
                >
                  {mon.isFainted ? "KO" : `${mon.currentHp}/${mon.maxHp}`}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-track)]">
                <div
                  className={`h-full transition-[width] duration-200 ease-out motion-reduce:transition-none ${getHpBarClass(ratio)}`}
                  style={{ width: `${Math.round(ratio * 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Bag Items */}
      <div className="mt-auto border-t border-[var(--color-border-subtle)] pt-1.5">
        {bag.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {bag.map((item) => (
              <span
                key={item.id}
                className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--color-ink-muted)] tabular-nums"
              >
                {toTitleCase(item.name)} ×{item.quantity}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[10px] text-[var(--color-ink-dim)]">
            No items left
          </span>
        )}
      </div>
    </div>
  );
}

export default function DevStateInspector({
  onResetBattle,
}: DevStateInspectorProps) {
  const battle = useBattleStore((s) => s.battle);
  const lastNpcDecision = useBattleStore((s) => s.lastNpcDecision);
  const isAnimating = useBattleStore((s) => s.isAnimating);
  const debugDealDamage = useBattleStore((s) => s.debugDealDamage);
  const debugFaintPokemon = useBattleStore((s) => s.debugFaintPokemon);
  const debugModifyStatStage = useBattleStore((s) => s.debugModifyStatStage);

  const [mobileOpen, setMobileOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<InspectorTab>("SOFTMAX");
  const [copied, setCopied] = useState(false);

  const snapshot = useMemo(
    () => getSerializableBattleSnapshot(battle),
    [battle]
  );

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + delta + TABS.length) % TABS.length;
    const nextTab = TABS[nextIndex]!;
    setActiveTab(nextTab.id);
    document
      .getElementById(`battle-inspector-tab-${nextTab.id.toLowerCase()}`)
      ?.focus();
  };

  const isOutplayDecision = Boolean(
    lastNpcDecision?.outplayTag || lastNpcDecision?.outplayCallout
  );
  const isScouted = Boolean(lastNpcDecision?.usedScoutingProfile);
  const isVersatilePivot = lastNpcDecision?.strategyMode === "VERSATILE";

  const archetypeMeta = formatArchetype(
    lastNpcDecision?.archetypeCountered as PlayerBattleArchetype | undefined
  );

  const npcDisplayName = toTitleCase(`${battle.npc.title} ${battle.npc.name}`);

  const policySubtitle = lastNpcDecision?.strategyMode
    ? `${lastNpcDecision.strategyMode === "COUNTER" ? "Plan A · Counter" : "Plan B · Fallback"} (${lastNpcDecision.strategyName})`
    : isScouted
      ? `Adapting to ${archetypeMeta.label}`
      : `${npcDisplayName} · Softmax Policy`;

  const cleanCallout = lastNpcDecision?.outplayCallout
    ? lastNpcDecision.outplayCallout.replace(/\s*\n\s*/g, " ")
    : null;

  return (
    <aside
      aria-label="Battle Intelligence Sidebar"
      className="cartridge-panel flex w-full flex-col overflow-hidden rounded-xl text-xs text-[var(--color-ink)] lg:h-full"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="truncate text-sm font-semibold tracking-tight text-[var(--color-ink)]">
              Battle Intelligence
            </h2>
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="dev-battle-inspector-body"
              aria-label={
                mobileOpen
                  ? "Collapse battle intelligence"
                  : "Expand battle intelligence"
              }
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex rounded p-0.5 text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)] lg:hidden"
            >
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  mobileOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
          <p
            className={`truncate text-[11px] ${
              isVersatilePivot
                ? "font-medium text-[var(--color-brass-ink)]"
                : isScouted
                  ? "text-[var(--color-verdant-ink)]"
                  : "text-[var(--color-ink-dim)]"
            }`}
          >
            {policySubtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-0.5 font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums">
            Turn {battle.turnNumber}
          </span>
          {lastNpcDecision ? (
            <span
              title={`Softmax temperature τ=${lastNpcDecision.temperature} (${formatTemperatureLabel(lastNpcDecision.temperature)})`}
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                isOutplayDecision || isVersatilePivot
                  ? "border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                  : isScouted
                    ? "border-[var(--color-verdant)]/40 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]"
              }`}
            >
              {isVersatilePivot
                ? "Plan B"
                : isOutplayDecision
                  ? "Outplay"
                  : isScouted
                    ? "Scouted"
                    : "Live AI"}
            </span>
          ) : null}
        </div>
      </div>

      {/* Body (always visible on desktop lg+, collapsible on small screens) */}
      <div
        id="dev-battle-inspector-body"
        className={`${
          mobileOpen ? "flex" : "hidden lg:flex"
        } min-h-0 flex-1 flex-col gap-2.5 p-3`}
      >
        {/* Always-Visible Matchup Pulse Strip */}
        <MatchupPulseStrip
          playerName={battle.player.name}
          playerParty={battle.player.party}
          playerActiveIndex={battle.player.activePartyIndex}
          npcName={battle.npc.name}
          npcParty={battle.npc.party}
          npcActiveIndex={battle.npc.activePartyIndex}
        />

        {/* Accessible WAI-ARIA Tablist */}
        <div
          role="tablist"
          aria-label="Battle intelligence views"
          className="grid shrink-0 grid-cols-3 gap-1 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-1"
        >
          {TABS.map((tab, index) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                tabIndex={selected ? 0 : -1}
                id={`battle-inspector-tab-${tab.id.toLowerCase()}`}
                aria-selected={selected}
                aria-controls={`battle-inspector-panel-${tab.id.toLowerCase()}`}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                onClick={(e) => {
                  setActiveTab(tab.id);
                  if (e.detail > 0) e.currentTarget.blur();
                }}
                className={`flex min-h-[30px] items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  selected
                    ? "bg-[var(--color-surface-elevated)] text-[var(--color-ink)] shadow-sm"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                {tab.id === "SOFTMAX" ? (
                  <BrainIcon className="h-3.5 w-3.5 shrink-0" />
                ) : tab.id === "STATE" ? (
                  <SwordsIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <CodeIcon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: AI DECISION (Ranked Softmax Probability Distribution) */}
        {activeTab === "SOFTMAX" ? (
          <div
            role="tabpanel"
            id="battle-inspector-panel-softmax"
            aria-labelledby="battle-inspector-tab-softmax"
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-2.5"
          >
            {lastNpcDecision ? (
              <>
                {/* Chosen Move Hero Readout */}
                <div
                  className={`flex shrink-0 flex-col gap-1 rounded-lg border px-2.5 py-2 ${
                    isOutplayDecision || isVersatilePivot
                      ? "border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)]"
                      : "border-[var(--color-verdant)]/35 bg-[var(--color-verdant-soft)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`block text-[10px] font-semibold ${
                          isOutplayDecision || isVersatilePivot
                            ? "text-[var(--color-brass-ink)]"
                            : "text-[var(--color-verdant-ink)]"
                        }`}
                      >
                        Chosen on Turn {lastNpcDecision.turn}
                      </span>
                      <p className="truncate text-xs font-semibold text-[var(--color-ink)]">
                        {formatBattleActionLabel(lastNpcDecision.chosenLabel)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <span
                        className={`text-sm leading-none font-bold ${
                          isOutplayDecision || isVersatilePivot
                            ? "text-[var(--color-brass-ink)]"
                            : "text-[var(--color-verdant-ink)]"
                        }`}
                      >
                        {Math.round(lastNpcDecision.chosenProbability * 100)}%
                      </span>
                      <span className="mt-0.5 block text-[10px] text-[var(--color-ink-muted)]">
                        {formatTemperatureLabel(lastNpcDecision.temperature)} (τ=
                        {lastNpcDecision.temperature})
                      </span>
                    </div>
                  </div>

                  {cleanCallout ? (
                    <p className="text-[11px] leading-snug text-[var(--color-brass-ink-muted)]">
                      “{cleanCallout}”
                    </p>
                  ) : isScouted ? (
                    <p className="text-[11px] leading-snug text-[var(--color-verdant-ink-muted)]">
                      Countering your scouted style: {archetypeMeta.label} ({archetypeMeta.hint.toLowerCase()}).
                    </p>
                  ) : null}
                </div>

                {/* Ranked Candidate Probability Bars */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 px-0.5">
                    <h3 className="text-[11px] font-semibold text-[var(--color-ink)]">
                      Ranked Action Probabilities
                    </h3>
                    <span className="font-mono text-[10px] text-[var(--color-ink-dim)]">
                      Chance · Utility
                    </span>
                  </div>

                  <ul className="divide-y divide-[var(--color-border-subtle)]/75 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
                    {lastNpcDecision.candidates.map((cand) => {
                      const pct = Math.round(cand.probability * 1000) / 10;
                      const isChosen =
                        cand.label === lastNpcDecision.chosenLabel;
                      const reason = formatReasonTag(cand.reasonTag);
                      const isSpecial = reason.kind !== "standard";

                      return (
                        <li
                          key={cand.label}
                          title={`${formatBattleActionLabel(cand.label)} — ${reason.text} (Utility ${cand.utility.toFixed(2)}, ${pct.toFixed(1)}%)`}
                          className={`flex flex-col gap-1 px-2.5 py-1.5 ${
                            isChosen
                              ? isSpecial
                                ? "bg-[var(--color-brass-soft)]"
                                : "bg-[var(--color-verdant-soft)]"
                              : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-baseline gap-1.5">
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 shrink-0 self-center rounded-full ${
                                  isChosen
                                    ? isSpecial
                                      ? "bg-[var(--color-brass)]"
                                      : "bg-[var(--color-verdant)]"
                                    : "bg-[var(--color-border-strong)]"
                                }`}
                              />
                              <span
                                className={`shrink-0 text-[11px] ${
                                  isChosen
                                    ? "font-semibold text-[var(--color-ink)]"
                                    : "font-medium text-[var(--color-ink-muted)]"
                                }`}
                              >
                                {formatBattleActionLabel(cand.label)}
                              </span>
                              <span
                                className={`truncate text-[10px] ${
                                  isSpecial
                                    ? "font-medium text-[var(--color-brass-ink)]"
                                    : "text-[var(--color-ink-dim)]"
                                }`}
                              >
                                · {reason.text}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
                              <span
                                className={`text-[11px] font-semibold ${
                                  isChosen
                                    ? isSpecial
                                      ? "text-[var(--color-brass-ink)]"
                                      : "text-[var(--color-verdant-ink)]"
                                    : "text-[var(--color-ink)]"
                                }`}
                              >
                                {pct.toFixed(1)}%
                              </span>
                              <span className="w-9 text-right text-[10px] text-[var(--color-ink-dim)]">
                                U {cand.utility.toFixed(1)}
                              </span>
                            </div>
                          </div>

                          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-track)]">
                            <div
                              className={`h-full transition-[width] duration-200 ease-out motion-reduce:transition-none ${
                                isSpecial
                                  ? "bg-[var(--color-brass)]"
                                  : isChosen
                                    ? "bg-[var(--color-verdant)]"
                                    : "bg-[var(--color-teal-accent)]/75"
                              }`}
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </>
            ) : (
              /* Clear Turn-0 Explanation State */
              <div className="flex flex-col gap-3 py-1">
                <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                  Pick your opening move to watch{" "}
                  <strong className="font-semibold">{npcDisplayName}</strong>{" "}
                  score every attack, switch, and heal in real time.
                </p>

                <dl className="divide-y divide-[var(--color-border-subtle)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 text-[11px]">
                  <div className="flex items-baseline justify-between gap-2 py-2">
                    <dt className="font-semibold text-[var(--color-ink)]">
                      Attack Scoring
                    </dt>
                    <dd className="text-right text-[var(--color-ink-muted)]">
                      Type matchup, STAB &amp; KO odds
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 py-2">
                    <dt className="font-semibold text-[var(--color-ink)]">
                      Smart Pivots
                    </dt>
                    <dd className="text-right text-[var(--color-ink-muted)]">
                      Switches into resistances
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 py-2">
                    <dt className="font-semibold text-[var(--color-ink)]">
                      Town Scouting
                    </dt>
                    <dd className="text-right text-[var(--color-ink-muted)]">
                      Adapts to rumors &amp; past spars
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 py-2">
                    <dt className="font-semibold text-[var(--color-ink)]">
                      Dual-Plan Fallback
                    </dt>
                    <dd className="text-right text-[var(--color-ink-muted)]">
                      Astra pivots to Plan B if losing
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        ) : null}

        {/* TAB 2: MATCHUP (Full Teams, Stat Stages, Bags & Pinned Test Controls) */}
        {activeTab === "STATE" ? (
          <div
            role="tabpanel"
            id="battle-inspector-panel-state"
            aria-labelledby="battle-inspector-tab-state"
            className="flex min-h-0 flex-1 flex-col gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-2.5"
          >
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto overscroll-contain">
              <TrainerMatchupColumn
                roleLabel="You"
                name={battle.player.name}
                party={battle.player.party}
                activeIndex={battle.player.activePartyIndex}
                bag={battle.player.bag}
                accentClass="text-[var(--color-verdant-ink)]"
              />
              <TrainerMatchupColumn
                roleLabel="Opponent"
                name={battle.npc.name}
                party={battle.npc.party}
                activeIndex={battle.npc.activePartyIndex}
                bag={battle.npc.bag}
                accentClass="text-[var(--color-cinnabar-ink)]"
              />
            </div>

            {/* Pinned Sandbox Test Controls */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-t border-[var(--color-border-subtle)] pt-2">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  disabled={isAnimating}
                  onClick={() => debugDealDamage("PLAYER", 15)}
                  className="min-h-[26px] rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:opacity-40"
                >
                  −15 HP
                </button>
                <button
                  type="button"
                  disabled={isAnimating}
                  onClick={() => debugFaintPokemon("PLAYER", 1)}
                  className="min-h-[26px] rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:opacity-40"
                >
                  Faint #2
                </button>
                <button
                  type="button"
                  disabled={isAnimating}
                  onClick={() => debugModifyStatStage("PLAYER", "atk", 1)}
                  className="min-h-[26px] rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:opacity-40"
                >
                  +1 ATK
                </button>
              </div>
              <button
                type="button"
                onClick={onResetBattle}
                className="min-h-[26px] rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface)]"
              >
                Reset
              </button>
            </div>
          </div>
        ) : null}

        {/* TAB 3: DEBUG JSON */}
        {activeTab === "JSON" ? (
          <div
            role="tabpanel"
            id="battle-inspector-panel-json"
            aria-labelledby="battle-inspector-tab-json"
            className="flex min-h-0 flex-1 flex-col gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-2.5"
          >
            <div className="flex shrink-0 items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--color-ink-dim)] tabular-nums">
                {battle.phase} · Turn {battle.turnNumber}
              </span>
              <button
                type="button"
                aria-live="polite"
                onClick={handleCopyJson}
                className="min-h-[28px] rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface)]"
              >
                {copied ? "Copied" : "Copy JSON"}
              </button>
            </div>
            <pre className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5 font-mono text-[10px] leading-relaxed text-[var(--color-verdant-ink)]">
              {JSON.stringify(snapshot, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
