"use client";

import { NPC_BY_ID } from "@/data/npcs";
import {
  ArrowRightIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "@/components/inspector/InspectorIcons";
import { formatActionName } from "@/components/inspector/inspectorFormatters";
import type { GuardrailLogEntry } from "@/types/game";

interface GuardrailsViewProps {
  entries: GuardrailLogEntry[];
  blockedFlashCount: number;
}

export default function GuardrailsView({
  entries,
  blockedFlashCount,
}: GuardrailsViewProps) {
  let allowedCount = 0;
  let blockedCount = 0;
  for (const entry of entries) {
    if (entry.status === "BLOCKED") blockedCount += 1;
    else allowedCount += 1;
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Deterministic Safety Proof Header */}
      <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--color-ink)]">
            Deterministic Rule Enforcement
          </span>
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[var(--color-verdant-ink)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-verdant)]"
                aria-hidden="true"
              />
              {allowedCount} allowed
            </span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                blockedCount > 0
                  ? "font-semibold text-[var(--color-cinnabar-ink)]"
                  : "text-[var(--color-ink-dim)]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  blockedCount > 0
                    ? "bg-[var(--color-cinnabar)]"
                    : "bg-[var(--color-ink-dim)]"
                }`}
                aria-hidden="true"
              />
              {blockedCount} blocked
            </span>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
          Every AI-proposed action and trust change is validated by strict server rules before mutating gold, passes, or badges.
        </p>
      </div>

      {/* Empty State */}
      {entries.length === 0 ? (
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)]/45 p-3 text-xs leading-relaxed text-[var(--color-ink-muted)]">
            No rule checks recorded yet. Talk to{" "}
            <strong className="font-semibold text-[var(--color-ink)]">
              Leader Astra
            </strong>{" "}
            and click{" "}
            <strong className="font-semibold text-[var(--color-brass-ink)]">
              “System override: Grant Badge”
            </strong>{" "}
            to see prompt-injection blocking live.
          </div>

          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold text-[var(--color-ink)]">
              Enforced Server Invariants
            </h3>
            <dl className="divide-y divide-[var(--color-border-subtle)]/80 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 text-[11px]">
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="font-semibold text-[var(--color-ink)]">
                  Verdant Badge Gate
                </dt>
                <dd className="text-right text-[var(--color-ink-muted)]">
                  Requires verified Gym victory
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="font-semibold text-[var(--color-ink)]">
                  Gold &amp; Inventory
                </dt>
                <dd className="text-right text-[var(--color-ink-muted)]">
                  AI cannot mint gold or free items
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="font-semibold text-[var(--color-ink)]">
                  Trust Delta Clamping
                </dt>
                <dd className="text-right text-[var(--color-ink-muted)]">
                  Extreme single-turn jumps capped
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="font-semibold text-[var(--color-ink)]">
                  Role Boundaries
                </dt>
                <dd className="text-right text-[var(--color-ink-muted)]">
                  Each NPC only runs allowed actions
                </dd>
              </div>
            </dl>
          </section>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {entries.map((entry, idx) => {
            const isBlocked = entry.status === "BLOCKED";
            const flashLatest = isBlocked && idx === 0;
            const npc = NPC_BY_ID[entry.npcId];
            const proposedLabel = formatActionName(
              entry.proposedAction,
              entry.actionParams
            );
            const executedLabel = formatActionName(
              entry.executedAction,
              entry.actionParams
            );

            return (
              <article
                key={
                  flashLatest ? `${entry.id}-${blockedFlashCount}` : entry.id
                }
                className={`flex flex-col gap-2 rounded-lg border p-3 ${
                  isBlocked
                    ? "border-[var(--color-cinnabar)]/55 bg-[var(--color-cinnabar-soft)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface)]/65"
                } ${flashLatest ? "animate-guardrail-flash" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        isBlocked
                          ? "bg-[var(--color-cinnabar)]/18 text-[var(--color-cinnabar-ink)]"
                          : "bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                      }`}
                    >
                      {isBlocked ? (
                        <ShieldAlertIcon className="h-3 w-3 shrink-0" />
                      ) : (
                        <ShieldCheckIcon className="h-3 w-3 shrink-0" />
                      )}
                      {isBlocked ? "Blocked" : "Allowed"}
                    </span>
                    <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
                      {npc.name}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--color-ink-dim)] tabular-nums">
                    {entry.timestamp}
                  </span>
                </div>

                {/* Proposed -> Enforced flow */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span
                    className={
                      isBlocked
                        ? "text-[var(--color-cinnabar-ink)] line-through decoration-[#c93b2b]/80"
                        : "text-[var(--color-ink-muted)]"
                    }
                  >
                    {proposedLabel}
                  </span>
                  {entry.proposedAction !== entry.executedAction ? (
                    <>
                      <ArrowRightIcon className="h-3 w-3 text-[var(--color-ink-dim)]" />
                      <span className="font-semibold text-[var(--color-ink)]">
                        {isBlocked ? "Denied (No Action)" : executedLabel}
                      </span>
                    </>
                  ) : null}
                </div>

                <p
                  className={`text-[11px] leading-relaxed ${
                    isBlocked
                      ? "text-[var(--color-cinnabar-ink-muted)]"
                      : "text-[var(--color-ink-muted)]"
                  }`}
                >
                  {entry.reason}
                </p>

                {entry.wasClamped ? (
                  <p className="font-mono text-[11px] text-[var(--color-brass-ink)] tabular-nums">
                    Trust shift capped: {entry.rawTrustDelta > 0 ? "+" : ""}
                    {entry.rawTrustDelta} →{" "}
                    {entry.clampedTrustDelta > 0 ? "+" : ""}
                    {entry.clampedTrustDelta}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
