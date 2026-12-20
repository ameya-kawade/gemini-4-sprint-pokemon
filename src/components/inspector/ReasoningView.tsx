"use client";

import { NPC_BY_ID } from "@/data/npcs";
import {
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "@/components/inspector/InspectorIcons";
import {
  ELEMENT_STYLES,
  formatActionName,
} from "@/components/inspector/inspectorFormatters";
import type { ReasoningTraceEntry } from "@/types/game";

interface ReasoningViewProps {
  entries: ReasoningTraceEntry[];
}

const CAST_QUICK_GUIDE = [
  { name: "Rival Kai", location: "Town Square", hook: "Bluff your team or spar" },
  { name: "Clerk Maya", location: "Supply Mart", hook: "Prices react to rumors" },
  { name: "Prof. Cedar", location: "Research Lab", hook: "League Pass & secret squad" },
  { name: "Trainer Milo", location: "Gym Meadow", hook: "Quietly scouts for Astra" },
  { name: "Sage Orin", location: "Grove", hook: "Riddles & reliable hints" },
  { name: "Leader Astra", location: "League Gym", hook: "Gym boss & guardrail test" },
] as const;

export default function ReasoningView({ entries }: ReasoningViewProps) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col gap-4 py-1">
        <div className="flex flex-col gap-2.5">
          <p className="text-xs leading-relaxed text-[var(--color-ink)]">
            Inspect how each townsfolk reasons privately before replying.
          </p>
          <ol className="flex flex-col gap-2 text-xs text-[var(--color-ink-muted)]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] font-mono text-[10px] font-semibold text-[var(--color-ink)] tabular-nums">
                1
              </span>
              <span>
                Walk up to any NPC and press{" "}
                <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-1 py-0.5 font-mono text-[10px] text-[var(--color-ink)]">
                  E
                </kbd>{" "}
                to talk, bluff, or trade.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] font-mono text-[10px] font-semibold text-[var(--color-ink)] tabular-nums">
                2
              </span>
              <span>
                Their hidden internal thought, trust shift, and chosen action appear here live.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface)] font-mono text-[10px] font-semibold text-[var(--color-ink)] tabular-nums">
                3
              </span>
              <span>
                Any elemental boast queues a rumor that spreads across town on{" "}
                <strong className="font-semibold text-[var(--color-ink)]">
                  Advance Time
                </strong>
                .
              </span>
            </li>
          </ol>
        </div>

        <section className="flex flex-col gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <h3 className="text-xs font-semibold text-[var(--color-ink)]">
            Who to Talk To in Verdant Town
          </h3>
          <dl className="divide-y divide-[var(--color-border-subtle)]/80 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 text-[11px]">
            {CAST_QUICK_GUIDE.map((item) => (
              <div
                key={item.name}
                className="flex items-baseline justify-between gap-2 py-2"
              >
                <dt className="min-w-0 font-semibold text-[var(--color-ink)]">
                  {item.name}
                  <span className="ml-1.5 font-normal text-[var(--color-ink-dim)]">
                    {item.location}
                  </span>
                </dt>
                <dd className="shrink-0 text-right text-[var(--color-ink-muted)]">
                  {item.hook}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {entries.map((entry, idx) => {
        const npc = NPC_BY_ID[entry.npcId];
        const isLatest = idx === 0;
        const isBlocked = entry.guardrail_status === "BLOCKED";
        const trustTone =
          entry.trust_delta > 0
            ? "border-[var(--color-verdant)]/35 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
            : entry.trust_delta < 0
              ? "border-[var(--color-cinnabar)]/40 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
              : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]";

        const proposedLabel = formatActionName(
          entry.proposed_action,
          entry.action_params
        );
        const executedLabel = formatActionName(
          entry.executed_action,
          entry.action_params
        );

        return (
          <article
            key={entry.id}
            className={`flex flex-col gap-2 rounded-lg border p-3 ${
              isLatest
                ? "border-[var(--color-border-strong)] bg-[var(--color-surface)]"
                : "border-[var(--color-border-subtle)] bg-[var(--color-surface)]/55"
            }`}
          >
            {/* Header: NPC + Trust Shift + Time */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
                  {npc.name}
                </span>
                <span className="text-[11px] text-[var(--color-ink-dim)]">
                  {npc.role}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                <span
                  className={`rounded border px-1.5 py-0.5 font-semibold ${trustTone}`}
                  title={
                    entry.raw_trust_delta !== entry.trust_delta
                      ? `AI proposed ${entry.raw_trust_delta > 0 ? "+" : ""}${entry.raw_trust_delta}, clamped by guardrail`
                      : undefined
                  }
                >
                  {entry.trust_delta > 0 ? "+" : ""}
                  {entry.trust_delta} Trust
                </span>
                <span className="text-[var(--color-ink-dim)]">
                  {entry.timestamp}
                </span>
              </div>
            </div>

            {/* Player Quote */}
            <p className="text-[11px] leading-snug text-[var(--color-ink-dim)]">
              You: “{entry.playerMessage}”
            </p>

            {/* NPC Internal Thought */}
            <div className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2.5 py-2">
              <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                {entry.internal_thought}
              </p>
            </div>

            {/* Decision Outcome Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${
                  isBlocked
                    ? "border-[var(--color-cinnabar)]/45 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
                    : "border-[var(--color-verdant)]/35 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                }`}
              >
                {isBlocked ? (
                  <ShieldAlertIcon className="h-3 w-3 shrink-0" />
                ) : (
                  <ShieldCheckIcon className="h-3 w-3 shrink-0" />
                )}
                <span>
                  {isBlocked
                    ? `Blocked: ${proposedLabel}`
                    : `Allowed: ${executedLabel}`}
                </span>
              </span>

              {entry.rumor_seed ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${
                    ELEMENT_STYLES[entry.rumor_seed.claimedElement].pillClass
                  }`}
                >
                  Rumor Queued: {entry.rumor_seed.claimedElement}
                </span>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}
