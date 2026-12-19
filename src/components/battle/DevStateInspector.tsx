"use client";

import React, { useMemo, useState } from "react";
import {
  getActivePokemon,
  getSerializableBattleSnapshot,
} from "@/lib/battle/battleSelectors";
import { useBattleStore } from "@/store/useBattleStore";

interface DevStateInspectorProps {
  onResetBattle: () => void;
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

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"SUMMARY" | "JSON">("SUMMARY");
  const [copied, setCopied] = useState(false);

  const snapshot = useMemo(
    () => getSerializableBattleSnapshot(battle),
    [battle]
  );

  const playerActive = getActivePokemon(battle.player);
  const npcActive = getActivePokemon(battle.npc);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-label="Battle AI and State Inspector"
      className="cartridge-panel w-full rounded-xl text-xs text-[var(--color-ink)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="dev-battle-inspector-body"
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-h-[32px] flex-wrap items-center gap-2 text-left text-xs font-semibold text-[var(--color-ink)] transition-colors hover:text-[#f1d18a]"
        >
          <span aria-hidden="true" className="text-[var(--color-ink-dim)]">
            {open ? "▼" : "▶"}
          </span>
          <span>Battle AI Inspector</span>
          <span className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-0.5 font-mono text-[11px] font-normal text-[var(--color-ink-muted)] tabular-nums">
            {battle.phase} &middot; Turn {battle.turnNumber}
          </span>
          {lastNpcDecision ? (
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                lastNpcDecision.outplayTag
                  ? "border-[var(--color-brass)]/50 bg-[var(--color-brass-soft)] text-[#f1d18a]"
                  : lastNpcDecision.usedScoutingProfile
                    ? "border-[var(--color-verdant)]/45 bg-[var(--color-verdant-soft)] text-[#a9e8c8]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]"
              }`}
            >
              Softmax τ={lastNpcDecision.temperature}{" "}
              {lastNpcDecision.outplayTag
                ? `· ${lastNpcDecision.outplayTag}`
                : lastNpcDecision.usedScoutingProfile
                  ? `· Scouted (${lastNpcDecision.archetypeCountered})`
                  : "· Unscouted"}
            </span>
          ) : null}
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => debugDealDamage("PLAYER", 15)}
            className="min-h-[30px] rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-1 font-mono text-[11px] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:opacity-40"
          >
            -15 HP
          </button>
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => debugFaintPokemon("PLAYER", 1)}
            className="min-h-[30px] rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-1 font-mono text-[11px] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:opacity-40"
          >
            Faint Bench #2
          </button>
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => debugModifyStatStage("PLAYER", "atk", 1)}
            className="min-h-[30px] rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-1 font-mono text-[11px] text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:opacity-40"
          >
            +1 ATK
          </button>
          <button
            type="button"
            onClick={onResetBattle}
            className="min-h-[30px] rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-ink)] transition-colors hover:bg-[#23342e]"
          >
            Reset
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="dev-battle-inspector-body"
          className="flex flex-col gap-3 border-t border-[var(--color-border-subtle)] p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode("SUMMARY")}
                className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
                  viewMode === "SUMMARY"
                    ? "border-emerald-400 bg-emerald-950/70 text-emerald-200"
                    : "border-slate-700 bg-slate-950 text-slate-400"
                }`}
              >
                Live Summary
              </button>
              <button
                type="button"
                onClick={() => setViewMode("JSON")}
                className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
                  viewMode === "JSON"
                    ? "border-emerald-400 bg-emerald-950/70 text-emerald-200"
                    : "border-slate-700 bg-slate-950 text-slate-400"
                }`}
              >
                Serializable Snapshot JSON
              </button>
            </div>

            {viewMode === "JSON" ? (
              <button
                type="button"
                onClick={handleCopyJson}
                className="rounded border border-slate-600 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
              >
                {copied ? "Copied!" : "Copy JSON"}
              </button>
            ) : null}
          </div>

          {viewMode === "SUMMARY" ? (
            <div className="flex flex-col gap-3">
              {/* Softmax NPC Decision Probability Breakdown */}
              <div className="rounded border border-sky-500/35 bg-slate-950/85 p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1">
                  <span className="font-bold text-sky-300">
                    ADAPTIVE SOFTMAX AI ({battle.npc.aiProfile ?? "softmax"})
                  </span>
                  {lastNpcDecision ? (
                    <span className="text-[11px] text-slate-300">
                      Turn {lastNpcDecision.turn} &middot; τ=
                      {lastNpcDecision.temperature} &middot; Picked{" "}
                      <strong className="text-emerald-300">
                        {lastNpcDecision.chosenLabel} (
                        {Math.round(lastNpcDecision.chosenProbability * 100)}%)
                      </strong>
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Execute Turn 1 to inspect Softmax action probabilities
                    </span>
                  )}
                </div>

                {lastNpcDecision ? (
                  <div className="flex flex-col gap-1.5">
                    {lastNpcDecision.candidates.map((cand) => {
                      const pct = Math.round(cand.probability * 1000) / 10;
                      const isChosen =
                        cand.label === lastNpcDecision.chosenLabel;
                      const isOutplay = cand.reasonTag.startsWith("Outplay:");
                      return (
                        <div key={cand.label} className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={
                                isChosen
                                  ? "font-bold text-emerald-300"
                                  : "text-slate-300"
                              }
                            >
                              {isChosen ? "▶ " : ""}
                              {cand.label}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded px-1 py-0.2 text-[10px] ${
                                  isOutplay
                                    ? "bg-amber-500/25 font-bold text-amber-200"
                                    : "bg-slate-800 text-slate-400"
                                }`}
                              >
                                {cand.reasonTag}
                              </span>
                              <span className="w-24 text-right text-[10px] text-slate-300">
                                U={cand.utility.toFixed(2)} | {pct.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                            <div
                              className={`h-full transition-all ${
                                isOutplay
                                  ? "bg-amber-400"
                                  : isChosen
                                    ? "bg-emerald-400"
                                    : "bg-sky-500/70"
                              }`}
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Player State Card */}
              <div className="rounded border border-emerald-500/30 bg-slate-950/80 p-2.5">
                <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-bold text-emerald-300">
                    PLAYER ({battle.player.name})
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Active: {playerActive.name} ({playerActive.currentHp}/
                    {playerActive.maxHp})
                  </span>
                </div>
                <div className="mb-2 text-[11px] text-slate-300">
                  Stages:{" "}
                  {JSON.stringify(playerActive.statStages)}
                </div>
                <div className="mb-2 flex flex-col gap-1">
                  {battle.player.party.map((mon, idx) => (
                    <div
                      key={mon.uid}
                      className="flex items-center justify-between rounded bg-slate-900 px-2 py-0.5 text-[11px]"
                    >
                      <span>
                        {idx === battle.player.activePartyIndex ? "★ " : ""}
                        {mon.name} Lv{mon.level}
                      </span>
                      <span
                        className={
                          mon.isFainted ? "text-rose-400" : "text-emerald-300"
                        }
                      >
                        {mon.isFainted
                          ? "FAINTED"
                          : `${mon.currentHp}/${mon.maxHp} HP`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] text-slate-400">
                  Bag:{" "}
                  {battle.player.bag
                    .map((i) => `${i.name} x${i.quantity}`)
                    .join(", ")}
                </div>
              </div>

              {/* NPC State Card */}
              <div className="rounded border border-rose-500/30 bg-slate-950/80 p-2.5">
                <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-bold text-rose-300">
                    NPC ({battle.npc.title} {battle.npc.name})
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Active: {npcActive.name} ({npcActive.currentHp}/
                    {npcActive.maxHp})
                  </span>
                </div>
                <div className="mb-2 text-[11px] text-slate-300">
                  Stages:{" "}
                  {JSON.stringify(npcActive.statStages)}
                </div>
                <div className="mb-2 flex flex-col gap-1">
                  {battle.npc.party.map((mon, idx) => (
                    <div
                      key={mon.uid}
                      className="flex items-center justify-between rounded bg-slate-900 px-2 py-0.5 text-[11px]"
                    >
                      <span>
                        {idx === battle.npc.activePartyIndex ? "★ " : ""}
                        {mon.name} Lv{mon.level}
                      </span>
                      <span
                        className={
                          mon.isFainted ? "text-rose-400" : "text-emerald-300"
                        }
                      >
                        {mon.isFainted
                          ? "FAINTED"
                          : `${mon.currentHp}/${mon.maxHp} HP`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] text-slate-400">
                  Bag:{" "}
                  {battle.npc.bag
                    .map((i) => `${i.name} x${i.quantity}`)
                    .join(", ")}
                </div>
              </div>
              </div>
            </div>
          ) : (
            <pre className="max-h-72 overflow-auto rounded border border-slate-800 bg-slate-950 p-2.5 text-[11px] leading-relaxed text-emerald-200">
              {JSON.stringify(snapshot, null, 2)}
            </pre>
          )}
        </div>
      ) : null}
    </section>
  );
}
