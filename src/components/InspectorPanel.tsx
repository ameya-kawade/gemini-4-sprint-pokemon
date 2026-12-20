"use client";

import type { KeyboardEvent } from "react";
import GuardrailsView from "@/components/inspector/GuardrailsView";
import {
  BrainIcon,
  NetworkIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "@/components/inspector/InspectorIcons";
import ReasoningView from "@/components/inspector/ReasoningView";
import RumorWebView from "@/components/inspector/RumorWebView";
import TownSnapshotStrip from "@/components/inspector/TownSnapshotStrip";
import { useGameStore } from "@/store/useGameStore";
import type { InspectorTab } from "@/types/game";

const TABS: readonly { id: InspectorTab; label: string }[] = [
  { id: "RUMORS", label: "Rumor Web" },
  { id: "REASONING", label: "NPC Mind" },
  { id: "GUARDRAIL", label: "Guardrails" },
] as const;

export default function InspectorPanel() {
  const activeTab = useGameStore((s) => s.activeInspectorTab);
  const setInspectorTab = useGameStore((s) => s.setInspectorTab);
  const blockedFlashCount = useGameStore((s) => s.blockedFlashCount);

  const world = useGameStore((s) => s.world);
  const lastAiSource = useGameStore((s) => s.lastAiSource);
  const lastModelUsed = useGameStore((s) => s.lastModelUsed);

  const reasoningTrace = world.reasoningTrace;
  const guardrailLog = world.guardrailLog;
  const pendingSeeds = world.pendingRumorSeeds;

  const blockedCount = guardrailLog.reduce(
    (acc, item) => (item.status === "BLOCKED" ? acc + 1 : acc),
    0
  );

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (index + delta + TABS.length) % TABS.length;
    const nextTab = TABS[nextIndex]!;
    setInspectorTab(nextTab.id);
    const nextButton = document.getElementById(`inspector-tab-${nextTab.id}`);
    nextButton?.focus();
  };

  return (
    <aside className="cartridge-panel flex h-full max-h-[724px] w-full flex-col gap-3 rounded-xl p-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--color-ink)] text-balance">
            Town Intelligence
          </h2>
          <p className="text-[11px] text-[var(--color-ink-dim)]">
            Live NPC thoughts, safety rules, and town rumor web
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] ${
            lastAiSource === "gemini-4"
              ? "border-[var(--color-verdant)]/40 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
              : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              lastAiSource === "gemini-4"
                ? "bg-[var(--color-verdant)]"
                : "bg-[var(--color-brass)]"
            }`}
            aria-hidden="true"
          />
          {lastAiSource === "gemini-4"
            ? (lastModelUsed ?? "gemini-helium")
            : lastAiSource === "mock-fallback"
              ? "Offline Fallback"
              : "Gemini Ready"}
        </span>
      </div>

      {/* Always-Visible Live Town Snapshot */}
      <TownSnapshotStrip
        gymCounterLead={world.gymCounterLead}
        astraIntelSource={world.astraIntelSource}
        martPriceMultipliers={world.martPriceMultipliers}
        pendingRumorCount={pendingSeeds.length}
        onSelectRumors={() => setInspectorTab("RUMORS")}
      />

      {/* Accessible WAI-ARIA Tablist */}
      <div
        role="tablist"
        aria-label="Town intelligence sections"
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-1"
      >
        {TABS.map((tab, index) => {
          const active = activeTab === tab.id;
          const badgeCount =
            tab.id === "REASONING"
              ? reasoningTrace.length
              : tab.id === "GUARDRAIL"
                ? blockedCount > 0
                  ? blockedCount
                  : guardrailLog.length
                : pendingSeeds.length;
          const hasBlockedAlert = tab.id === "GUARDRAIL" && blockedCount > 0;
          const hasPendingRumors = tab.id === "RUMORS" && pendingSeeds.length > 0;

          return (
            <button
              key={tab.id}
              id={`inspector-tab-${tab.id}`}
              type="button"
              role="tab"
              tabIndex={active ? 0 : -1}
              aria-selected={active}
              aria-controls={`inspector-panel-${tab.id}`}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              onClick={(e) => {
                setInspectorTab(tab.id);
                if (e.detail > 0) {
                  e.currentTarget.blur();
                }
              }}
              className={`relative flex min-h-[34px] items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                active
                  ? "bg-[var(--color-surface-elevated)] text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              {tab.id === "REASONING" ? (
                <BrainIcon className="h-3.5 w-3.5 shrink-0" />
              ) : tab.id === "GUARDRAIL" ? (
                hasBlockedAlert ? (
                  <ShieldAlertIcon className="h-3.5 w-3.5 shrink-0 text-[var(--color-cinnabar)]" />
                ) : (
                  <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                )
              ) : (
                <NetworkIcon className="h-3.5 w-3.5 shrink-0" />
              )}

              <span className="truncate">{tab.label}</span>

              {badgeCount > 0 ? (
                <span
                  key={tab.id === "GUARDRAIL" ? blockedFlashCount : badgeCount}
                  className={`rounded px-1 py-0.5 font-mono text-[10px] font-semibold leading-none tabular-nums ${
                    hasBlockedAlert
                      ? "bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
                      : hasPendingRumors
                        ? "bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                        : "bg-[var(--color-surface)] text-[var(--color-ink-muted)]"
                  }`}
                >
                  {badgeCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Tabpanel Content */}
      <div
        id={`inspector-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`inspector-tab-${activeTab}`}
        className="flex-1 overflow-y-auto overscroll-contain rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-3 text-xs"
      >
        {activeTab === "REASONING" ? (
          <ReasoningView entries={reasoningTrace} />
        ) : activeTab === "GUARDRAIL" ? (
          <GuardrailsView
            entries={guardrailLog}
            blockedFlashCount={blockedFlashCount}
          />
        ) : (
          <RumorWebView world={world} />
        )}
      </div>
    </aside>
  );
}
