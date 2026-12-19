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
    <section className="w-full rounded-lg border-2 border-slate-700 bg-slate-900/95 font-mono text-xs text-slate-200 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="flex items-center gap-2 text-left font-bold uppercase tracking-wider text-emerald-300 hover:text-emerald-200"
        >
          <span>{open ? "▼" : "▶"}</span>
          <span>Dev / AI State Inspector</span>
          <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] font-normal text-slate-300">
            Phase: {battle.phase} | Turn {battle.turnNumber}
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => debugDealDamage("PLAYER", 15)}
            className="rounded border border-amber-500/50 bg-amber-950/70 px-2 py-0.5 text-[11px] text-amber-200 hover:bg-amber-900/80 disabled:opacity-40"
          >
            -15 Player HP
          </button>
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => debugFaintPokemon("PLAYER", 1)}
            className="rounded border border-rose-500/50 bg-rose-950/70 px-2 py-0.5 text-[11px] text-rose-200 hover:bg-rose-900/80 disabled:opacity-40"
          >
            Faint Bench #2 (Test Revive)
          </button>
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => debugModifyStatStage("PLAYER", "atk", 1)}
            className="rounded border border-sky-500/50 bg-sky-950/70 px-2 py-0.5 text-[11px] text-sky-200 hover:bg-sky-900/80 disabled:opacity-40"
          >
            +1 Player ATK
          </button>
          <button
            type="button"
            onClick={onResetBattle}
            className="rounded border border-slate-600 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            Reset Battle
          </button>
        </div>
      </div>

      {open ? (
        <div className="flex flex-col gap-3 border-t border-slate-800 p-3">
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
