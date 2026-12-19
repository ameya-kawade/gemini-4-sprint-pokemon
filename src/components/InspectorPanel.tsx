"use client";

import { RUMOR_GRAPH_EDGES } from "@/data/catalog";
import { NPC_BY_ID, NPCS } from "@/data/npcs";
import { useGameStore } from "@/store/useGameStore";
import type { InspectorTab } from "@/types/game";

const TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: "REASONING", label: "Reasoning Trace" },
  { id: "GUARDRAIL", label: "Guardrail Log" },
  { id: "RUMORS", label: "Rumor Graph & Diff" },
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

  return (
    <aside className="flex h-full max-h-[680px] w-full flex-col gap-3 rounded-lg border-2 border-slate-700 bg-slate-900/95 p-3 font-mono shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
          Live AI Inspector
        </span>
        <span className="rounded border border-sky-500/40 bg-sky-950/70 px-2 py-0.5 text-[10px] text-sky-200">
          Phase 1 Mock &mdash; Ready for Gemini /api/turn
        </span>
      </div>

      {/* 3 Tab Buttons */}
      <div className="grid grid-cols-3 gap-1.5">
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
              type="button"
              onClick={() => setInspectorTab(tab.id)}
              className={`relative rounded border px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                active
                  ? "border-emerald-400 bg-emerald-950/70 text-emerald-200"
                  : "border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500 hover:text-slate-200"
              }`}
            >
              <span>
                {tab.label} ({count})
              </span>
              {showBlockedDot ? (
                <span
                  key={blockedFlashCount}
                  className="ml-1 inline-block h-2 w-2 rounded-full bg-rose-500"
                  title="Blocked guardrail event recorded"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto rounded border border-slate-800 bg-slate-950/85 p-2.5 text-xs">
        {/* TAB 1: REASONING TRACE */}
        {activeTab === "REASONING" ? (
          reasoningTrace.length === 0 ? (
            <p className="text-slate-500">
              Talk to any NPC in town to inspect their internal reasoning trace,
              trust delta, and proposed action.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {reasoningTrace.map((entry) => (
                <article
                  key={entry.id}
                  className="flex flex-col gap-1.5 rounded border border-slate-800 bg-slate-900/80 p-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-emerald-300">
                      {NPC_BY_ID[entry.npcId].name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          entry.trust_delta >= 0
                            ? "bg-emerald-950 text-emerald-300"
                            : "bg-rose-950 text-rose-300"
                        }`}
                      >
                        Trust {entry.trust_delta >= 0 ? "+" : ""}
                        {entry.trust_delta}
                        {entry.raw_trust_delta !== entry.trust_delta
                          ? ` (raw ${entry.raw_trust_delta})`
                          : ""}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {entry.timestamp}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    &gt; &ldquo;{entry.playerMessage}&rdquo;
                  </p>

                  <p className="rounded border border-slate-800 bg-slate-950 p-1.5 text-[11px] text-slate-200">
                    {entry.internal_thought}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-slate-300">
                      Proposed: <strong>{entry.proposed_action}</strong>
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-bold ${
                        entry.guardrail_status === "BLOCKED"
                          ? "border-rose-500/70 bg-rose-950/70 text-rose-200"
                          : "border-emerald-500/60 bg-emerald-950/70 text-emerald-200"
                      }`}
                    >
                      {entry.guardrail_status}: {entry.executed_action}
                    </span>
                    {entry.rumor_seed ? (
                      <span className="rounded border border-amber-500/60 bg-amber-950/70 px-1.5 py-0.5 font-bold text-amber-200">
                        Seed Queued: {entry.rumor_seed.claimedElement}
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
            <p className="text-slate-500">
              No guardrail evaluations yet. Try Leader Astra&apos;s prompt
              injection chip to test deterministic action blocking.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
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
                    className={`flex flex-col gap-1 rounded border p-2.5 ${
                      isBlocked
                        ? "border-rose-500/80 bg-rose-950/40"
                        : "border-emerald-500/40 bg-emerald-950/20"
                    } ${flashLatest ? "animate-guardrail-flash" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          isBlocked
                            ? "bg-rose-600 text-white"
                            : "bg-emerald-700 text-emerald-50"
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-200">
                        {NPC_BY_ID[entry.npcId].name}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {entry.timestamp}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                      <span>
                        Proposed: <strong>{entry.proposedAction}</strong>
                      </span>
                      <span>&rarr;</span>
                      <span>
                        Executed: <strong>{entry.executedAction}</strong>
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-200">{entry.reason}</p>

                    {entry.wasClamped ? (
                      <span className="text-[10px] font-semibold text-amber-300">
                        Clamped trust_delta: {entry.rawTrustDelta} &rarr;{" "}
                        {entry.clampedTrustDelta}
                      </span>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )
        ) : null}

        {/* TAB 3: RUMOR GRAPH & DIFF */}
        {activeTab === "RUMORS" ? (
          <div className="flex flex-col gap-3">
            {/* 4-NPC Social Graph Edges */}
            <section className="flex flex-col gap-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Town Rumor Graph (4-NPC Edges)
              </h3>
              <div className="grid grid-cols-1 gap-1.5">
                {RUMOR_GRAPH_EDGES.map((edge) => {
                  const activeHop = lastHandoffs.find(
                    (h) => h.from === edge.from && h.to === edge.to
                  );
                  return (
                    <div
                      key={edge.label}
                      className={`flex flex-col gap-0.5 rounded border px-2.5 py-1.5 ${
                        activeHop
                          ? "border-sky-400/70 bg-sky-950/40"
                          : "border-slate-800 bg-slate-900/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100">
                          {edge.label}
                        </span>
                        <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-amber-200">
                          {edge.bias}
                        </span>
                      </div>
                      {activeHop ? (
                        <span className="text-[10px] text-sky-200">
                          {activeHop.effectSummary}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Pending Rumor Seeds Queue */}
            <section className="flex flex-col gap-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Pending Rumor Seeds ({pendingSeeds.length})
              </h3>
              {pendingSeeds.length === 0 ? (
                <p className="rounded border border-slate-800 bg-slate-900/60 p-2 text-[11px] text-slate-500">
                  Queue is empty. Bluff to Rival Kai (mention Fire/Water/Grass/Electric),
                  then click &ldquo;Advance Time of Day&rdquo;.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {pendingSeeds.map((seed) => (
                    <div
                      key={seed.id}
                      className="rounded border border-amber-500/60 bg-amber-950/35 p-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between text-amber-200">
                        <strong>
                          {NPC_BY_ID[seed.originNpc].name} &middot; Claimed{" "}
                          {seed.claimedElement}
                        </strong>
                        <span className="text-[10px]">{seed.timeOfDay}</span>
                      </div>
                      <p className="mt-0.5 text-slate-200">
                        &ldquo;{seed.rawQuote}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* World State Diff Table */}
            <section className="flex flex-col gap-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Latest Wave World State Diff
              </h3>
              {lastGossipDiff.length === 0 ? (
                <p className="rounded border border-slate-800 bg-slate-900/60 p-2 text-[11px] text-slate-500">
                  No waves run yet. Click &ldquo;Advance Time of Day&rdquo; in the
                  top HUD.
                </p>
              ) : (
                <div className="overflow-hidden rounded border border-slate-800">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead className="bg-slate-900 text-[10px] uppercase text-slate-400">
                      <tr>
                        <th className="px-2 py-1">Key</th>
                        <th className="px-2 py-1">Before</th>
                        <th className="px-2 py-1">After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-950">
                      {lastGossipDiff.map((row) => (
                        <tr key={row.field} title={row.reason}>
                          <td className="px-2 py-1 font-semibold text-sky-200">
                            {row.field}
                          </td>
                          <td className="px-2 py-1 text-slate-400">
                            {row.before}
                          </td>
                          <td className="px-2 py-1 font-semibold text-emerald-300">
                            {row.after}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Per-NPC Believed Rumors */}
            <section className="flex flex-col gap-1.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                NPC Believed Rumors
              </h3>
              <div className="flex flex-col gap-1.5">
                {NPCS.map((npc) => {
                  const rumors = npcsState[npc.id].heardRumors;
                  return (
                    <div
                      key={npc.id}
                      className="rounded border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="font-semibold text-slate-200">
                        {npc.name}:
                      </span>{" "}
                      {rumors.length === 0 ? (
                        <span className="text-slate-500">None yet</span>
                      ) : (
                        <span className="text-slate-300">{rumors[0]}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
