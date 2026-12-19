"use client";

import { RUMOR_GRAPH_EDGES } from "@/data/catalog";
import { NPC_BY_ID, NPCS } from "@/data/npcs";
import { useGameStore } from "@/store/useGameStore";
import type { InspectorTab } from "@/types/game";

const TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: "REASONING", label: "Reasoning" },
  { id: "GUARDRAIL", label: "Guardrails" },
  { id: "RUMORS", label: "Rumors & AI" },
];

export default function InspectorPanel() {
  const activeTab = useGameStore((s) => s.activeInspectorTab);
  const setInspectorTab = useGameStore((s) => s.setInspectorTab);
  const blockedFlashCount = useGameStore((s) => s.blockedFlashCount);

  const reasoningTrace = useGameStore((s) => s.world.reasoningTrace);
  const guardrailLog = useGameStore((s) => s.world.guardrailLog);
  const pendingSeeds = useGameStore((s) => s.world.pendingRumorSeeds);
  const lastHandoffs = useGameStore((s) => s.world.lastHandoffs);
  const lastGossipDiff = useGameStore((s) => s.world.lastGossipDiff);
  const npcsState = useGameStore((s) => s.world.npcs);
  const lastAiSource = useGameStore((s) => s.lastAiSource);
  const lastModelUsed = useGameStore((s) => s.lastModelUsed);

  return (
    <aside className="cartridge-panel flex h-full max-h-[700px] w-full flex-col gap-3 rounded-xl p-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-2.5">
        <h2 className="text-sm font-semibold tracking-tight text-[var(--color-ink)]">
          Town Intelligence
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] ${
            lastAiSource === "gemini-4"
              ? "border-[var(--color-verdant)]/45 bg-[var(--color-verdant-soft)] text-[#a9e8c8]"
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
            ? `${lastModelUsed ?? "gemini-helium"}`
            : lastAiSource === "mock-fallback"
              ? "Offline Fallback"
              : "Gemini Ready"}
        </span>
      </div>

      {/* Accessible WAI-ARIA Tablist */}
      <div
        role="tablist"
        aria-label="Inspector sections"
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-1"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          const count =
            tab.id === "REASONING"
              ? reasoningTrace.length
              : tab.id === "GUARDRAIL"
                ? guardrailLog.length
                : pendingSeeds.length;
          const showBlockedDot =
            tab.id === "GUARDRAIL" && blockedFlashCount > 0;

          return (
            <button
              key={tab.id}
              id={`inspector-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`inspector-panel-${tab.id}`}
              onClick={(e) => {
                setInspectorTab(tab.id);
                if (e.detail > 0) {
                  e.currentTarget.blur();
                }
              }}
              className={`relative flex min-h-[34px] items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                active
                  ? "bg-[var(--color-surface-elevated)] text-[var(--color-ink)] shadow-sm"
                  : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] text-[var(--color-ink-dim)] tabular-nums">
                {count}
              </span>
              {showBlockedDot ? (
                <span
                  key={blockedFlashCount}
                  className="h-1.5 w-1.5 rounded-full bg-[var(--color-cinnabar)]"
                  aria-label="Blocked guardrail event recorded"
                />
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
        {/* TAB 1: REASONING TRACE */}
        {activeTab === "REASONING" ? (
          reasoningTrace.length === 0 ? (
            <p className="leading-relaxed text-[var(--color-ink-muted)]">
              Walk up to any townsfolk and press <kbd className="font-mono text-[var(--color-ink)]">E</kbd> to inspect their internal reasoning, trust changes, and proposed actions.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border-subtle)]">
              {reasoningTrace.map((entry) => (
                <article
                  key={entry.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {NPC_BY_ID[entry.npcId].name}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span
                        className={
                          entry.trust_delta >= 0
                            ? "text-[var(--color-verdant)]"
                            : "text-[var(--color-cinnabar)]"
                        }
                      >
                        Trust {entry.trust_delta >= 0 ? "+" : ""}
                        {entry.trust_delta}
                        {entry.raw_trust_delta !== entry.trust_delta
                          ? ` (raw ${entry.raw_trust_delta})`
                          : ""}
                      </span>
                      <span className="text-[var(--color-ink-dim)]">
                        {entry.timestamp}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--color-ink-dim)]">
                    “{entry.playerMessage}”
                  </p>

                  <p className="leading-relaxed text-[var(--color-ink-muted)]">
                    {entry.internal_thought}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                    <span className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-1.5 py-0.5 text-[var(--color-ink-muted)]">
                      {entry.proposed_action}
                      {entry.action_params?.itemId
                        ? ` (${entry.action_params.quantity ?? 1}x ${entry.action_params.itemId})`
                        : ""}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        entry.guardrail_status === "BLOCKED"
                          ? "bg-[var(--color-cinnabar-soft)] text-[#f5b4aa]"
                          : "bg-[var(--color-verdant-soft)] text-[#a9e8c8]"
                      }`}
                    >
                      {entry.guardrail_status}: {entry.executed_action}
                    </span>
                    {entry.rumor_seed ? (
                      <span className="rounded bg-[var(--color-brass-soft)] px-1.5 py-0.5 font-semibold text-[#f1d18a]">
                        Seed: {entry.rumor_seed.claimedElement}
                      </span>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )
        ) : null}

        {/* TAB 2: GUARDRAIL LOG */}
        {activeTab === "GUARDRAIL" ? (
          guardrailLog.length === 0 ? (
            <p className="leading-relaxed text-[var(--color-ink-muted)]">
              No guardrail checks recorded yet. Try Leader Astra’s override prompt to test deterministic action blocking.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border-subtle)]">
              {guardrailLog.map((entry, idx) => {
                const isBlocked = entry.status === "BLOCKED";
                const flashLatest = isBlocked && idx === 0;
                return (
                  <article
                    key={
                      flashLatest
                        ? `${entry.id}-${blockedFlashCount}`
                        : entry.id
                    }
                    className={`flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 ${
                      flashLatest ? "animate-guardrail-flash rounded-md px-2" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            isBlocked
                              ? "bg-[var(--color-cinnabar-soft)] text-[#f5b4aa]"
                              : "bg-[var(--color-verdant-soft)] text-[#a9e8c8]"
                          }`}
                        >
                          {entry.status}
                        </span>
                        <span className="font-semibold text-[var(--color-ink)]">
                          {NPC_BY_ID[entry.npcId].name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--color-ink-dim)] tabular-nums">
                        {entry.timestamp}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
                      <span>
                        {entry.proposedAction}
                        {entry.actionParams?.itemId
                          ? ` (${entry.actionParams.quantity ?? 1}x ${entry.actionParams.itemId})`
                          : ""}
                      </span>
                      <span aria-hidden="true">&rarr;</span>
                      <span className="font-semibold text-[var(--color-ink)]">
                        {entry.executedAction}
                      </span>
                    </div>

                    <p className="leading-relaxed text-[var(--color-ink-muted)]">
                      {entry.reason}
                    </p>

                    {entry.wasClamped ? (
                      <span className="font-mono text-[11px] text-[#f1d18a] tabular-nums">
                        Clamped trust delta: {entry.rawTrustDelta} &rarr;{" "}
                        {entry.clampedTrustDelta}
                      </span>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )
        ) : null}

        {/* TAB 3: RUMOR GRAPH & ADAPTIVE MODELS */}
        {activeTab === "RUMORS" ? (
          <div className="flex flex-col gap-5">
            {/* Trainer Adaptive Battle Models */}
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                Trainer Adaptive Models (Softmax AI)
              </h3>
              <div className="flex flex-col gap-2">
                {(["npc-kai", "npc-astra"] as const).map((trainerId) => {
                  const profile = npcsState[trainerId].knownPlayerBattleProfile;
                  const npc = NPC_BY_ID[trainerId];
                  return (
                    <div
                      key={trainerId}
                      className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--color-ink)]">
                          {npc.name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            profile
                              ? "bg-[var(--color-verdant-soft)] text-[#a9e8c8]"
                              : "bg-[var(--color-surface-inset)] text-[var(--color-ink-dim)]"
                          }`}
                        >
                          {profile ? profile.archetype : "Unscouted"}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-[var(--color-ink-muted)]">
                        {profile
                          ? profile.summary
                          : trainerId === "npc-astra"
                            ? "Awaiting battle scouting report (spar Rival Kai, then click Advance Time)."
                            : "Spar Rival Kai in Town Square to record your battle style."}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Pending Rumor Seeds */}
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                Queued Rumor Seeds ({pendingSeeds.length})
              </h3>
              {pendingSeeds.length === 0 ? (
                <p className="leading-relaxed text-[var(--color-ink-dim)]">
                  Queue is empty. Bluff to Rival Kai or finish a sparring match, then click Advance Time.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {pendingSeeds.map((seed) => (
                    <div
                      key={seed.id}
                      className="rounded-lg border border-[var(--color-brass)]/40 bg-[var(--color-brass-soft)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#f1d18a]">
                            {NPC_BY_ID[seed.originNpc].name} &middot;{" "}
                            {seed.claimedElement}
                          </span>
                          {seed.kind === "BATTLE_SCOUTING" ? (
                            <span className="rounded bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#f1d18a]">
                              Scouting
                            </span>
                          ) : null}
                        </div>
                        <span className="font-mono text-[10px] text-[var(--color-ink-muted)]">
                          {seed.timeOfDay}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-[var(--color-ink)]">
                        “{seed.rawQuote}”
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Town Social Graph Edges */}
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                Social Graph Hops
              </h3>
              <div className="divide-y divide-[var(--color-border-subtle)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
                {RUMOR_GRAPH_EDGES.map((edge) => {
                  const activeHop = lastHandoffs.find(
                    (h) => h.from === edge.from && h.to === edge.to
                  );
                  return (
                    <div
                      key={edge.label}
                      className="flex flex-col gap-0.5 px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[var(--color-ink)]">
                          {edge.label}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--color-ink-dim)]">
                          {edge.bias}
                        </span>
                      </div>
                      {activeHop ? (
                        <span className="text-[11px] text-[#a9e8c8]">
                          {activeHop.effectSummary}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* World State Diff Table */}
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                Latest Wave Diff
              </h3>
              {lastGossipDiff.length === 0 ? (
                <p className="text-[var(--color-ink-dim)]">
                  No waves run yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)]">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead className="bg-[var(--color-surface)] text-[10px] uppercase tracking-wider text-[var(--color-ink-dim)]">
                      <tr>
                        <th scope="col" className="px-2.5 py-1.5 font-medium">
                          Field
                        </th>
                        <th scope="col" className="px-2.5 py-1.5 font-medium">
                          Before
                        </th>
                        <th scope="col" className="px-2.5 py-1.5 font-medium">
                          After
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] font-mono tabular-nums">
                      {lastGossipDiff.map((row) => (
                        <tr key={row.field} title={row.reason}>
                          <td className="px-2.5 py-1.5 text-[var(--color-ink)]">
                            {row.field}
                          </td>
                          <td className="px-2.5 py-1.5 text-[var(--color-ink-dim)]">
                            {row.before}
                          </td>
                          <td className="px-2.5 py-1.5 font-semibold text-[var(--color-verdant)]">
                            {row.after}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Believed Rumors */}
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                Believed Rumors
              </h3>
              <dl className="flex flex-col gap-1.5 text-[11px]">
                {NPCS.map((npc) => {
                  const rumors = npcsState[npc.id].heardRumors;
                  return (
                    <div
                      key={npc.id}
                      className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5"
                    >
                      <dt className="inline font-semibold text-[var(--color-ink)]">
                        {npc.name}:{" "}
                      </dt>
                      <dd className="inline text-[var(--color-ink-muted)]">
                        {rumors.length === 0 ? "None yet" : rumors[0]}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
