"use client";

import {
  ELEMENT_STYLES,
  formatIntelSource,
  formatMartStatus,
} from "@/components/inspector/inspectorFormatters";
import type { ElementType, ItemId, WorldState } from "@/types/game";

interface TownSnapshotStripProps {
  gymCounterLead: ElementType;
  astraIntelSource?: WorldState["astraIntelSource"];
  martPriceMultipliers: Record<ItemId, number>;
  pendingRumorCount: number;
  onSelectRumors: () => void;
}

export default function TownSnapshotStrip({
  gymCounterLead,
  astraIntelSource,
  martPriceMultipliers,
  pendingRumorCount,
  onSelectRumors,
}: TownSnapshotStripProps) {
  const leadStyle = ELEMENT_STYLES[gymCounterLead];
  const intelMeta = formatIntelSource(astraIntelSource);
  const martMeta = formatMartStatus(martPriceMultipliers);

  return (
    <div
      aria-label="Live town intelligence summary"
      className="grid grid-cols-3 divide-x divide-[var(--color-border-subtle)] overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]"
    >
      {/* Cell 1: Astra's Current Counter */}
      <div className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
        <span className="text-[11px] font-medium text-[var(--color-ink-dim)]">
          Astra Lead
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${leadStyle.dotClass}`}
            aria-hidden="true"
          />
          <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
            {gymCounterLead}
          </span>
        </div>
        <span
          className={`truncate text-[10px] ${
            intelMeta.tone === "good"
              ? "text-[var(--color-verdant-ink)]"
              : intelMeta.tone === "warn"
                ? "text-[var(--color-brass-ink)]"
                : "text-[var(--color-ink-dim)]"
          }`}
        >
          {intelMeta.label}
        </span>
      </div>

      {/* Cell 2: Mart Price State */}
      <div className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
        <span className="text-[11px] font-medium text-[var(--color-ink-dim)]">
          Mart Prices
        </span>
        <span
          className={`truncate text-xs font-semibold tabular-nums ${
            martMeta.tone === "spike"
              ? "text-[var(--color-brass-ink)]"
              : martMeta.tone === "discount"
                ? "text-[var(--color-verdant-ink)]"
                : "text-[var(--color-ink)]"
          }`}
        >
          {martMeta.label}
        </span>
        <span className="truncate text-[10px] text-[var(--color-ink-dim)]">
          {martMeta.detail}
        </span>
      </div>

      {/* Cell 3: Rumor Queue (clickable shortcut to Rumor Web) */}
      <button
        type="button"
        onClick={(e) => {
          onSelectRumors();
          if (e.detail > 0) e.currentTarget.blur();
        }}
        className={`flex min-w-0 flex-col gap-0.5 px-2.5 py-2 text-left transition-colors ${
          pendingRumorCount > 0
            ? "bg-[var(--color-brass-soft)] hover:bg-[#b87c18]/20"
            : "hover:bg-[var(--color-surface)]/80"
        }`}
      >
        <span className="text-[11px] font-medium text-[var(--color-ink-dim)]">
          Rumor Queue
        </span>
        <span
          className={`truncate font-mono text-xs font-semibold tabular-nums ${
            pendingRumorCount > 0
              ? "text-[var(--color-brass-ink)]"
              : "text-[var(--color-ink)]"
          }`}
        >
          {pendingRumorCount > 0
            ? `${pendingRumorCount} ready`
            : "0 queued"}
        </span>
        <span
          className={`truncate text-[10px] ${
            pendingRumorCount > 0
              ? "text-[var(--color-brass-ink-muted)]"
              : "text-[var(--color-ink-dim)]"
          }`}
        >
          {pendingRumorCount > 0 ? "Advance Time →" : "Town quiet"}
        </span>
      </button>
    </div>
  );
}
