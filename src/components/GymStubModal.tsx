"use client";

import { CREATURES } from "@/data/catalog";
import { useGameStore } from "@/store/useGameStore";

export default function GymStubModal() {
  const mode = useGameStore((s) => s.mode);
  const gymCounterLead = useGameStore((s) => s.world.gymCounterLead);
  const gymCounterReason = useGameStore((s) => s.world.gymCounterReason);
  const squad = useGameStore((s) => s.world.squad);
  const gymVictory = useGameStore((s) => s.world.gymVictory);
  const badgeEarned = useGameStore((s) => s.world.badgeEarned);

  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);
  const openSubModal = useGameStore((s) => s.openSubModal);
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  if (mode !== "GYM_STUB") {
    return null;
  }

  const astraLead = CREATURES[gymCounterLead];

  return (
    <div
      role="dialog"
      aria-label="Verdant Gym — Phase 1 Stub"
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
    >
      <div className="gba-frame flex w-full max-w-xl flex-col gap-3 rounded-lg p-4">
        {/* Header with subtle battle-bg banner */}
        <div
          className="relative flex items-center justify-between overflow-hidden rounded border border-slate-700 bg-slate-950 px-3 py-2"
          style={{
            backgroundImage: "url(/assets/creatures/battle-bg.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 bg-slate-950/75" aria-hidden="true" />
          <div className="relative z-10">
            <h2 className="font-pixel pixel-32 text-emerald-300">
              Verdant Gym — Leader Astra
            </h2>
            <p className="font-mono text-[11px] text-slate-300">
              Phase 1 Battle Stub (Full 3-turn battle engine connects in Phase 2)
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeModal("gym-stub-close")}
            className="gba-btn relative z-10 rounded border-slate-500 bg-slate-800 px-2.5 py-0.5 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            Esc
          </button>
        </div>

        {/* Astra Locked Counter-Lead vs Player Hidden Squad */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded border border-rose-500/40 bg-slate-950/85 p-3">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-rose-300">
              Astra&apos;s Locked Counter-Lead
            </span>
            <div className="flex items-center gap-2.5">
              <img
                src={astraLead.iconPath}
                alt={astraLead.name}
                width={64}
                height={64}
                className="pixelated h-16 w-16 shrink-0 rounded border border-slate-700 bg-slate-900 p-1"
              />
              <div className="flex flex-col">
                <span className={`font-pixel pixel-32 ${astraLead.textClass}`}>
                  {astraLead.name}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {astraLead.species}
                </span>
              </div>
            </div>
            <p className="rounded border border-slate-800 bg-slate-900/80 p-2 font-mono text-[11px] leading-relaxed text-slate-300">
              &ldquo;{gymCounterReason}&rdquo;
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded border border-emerald-500/40 bg-slate-950/85 p-3">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Your Secret Lab Squad
            </span>
            <div className="flex flex-col gap-2">
              {squad.map((el, idx) => {
                const meta = CREATURES[el];
                return (
                  <div
                    key={el}
                    className="flex items-center gap-2.5 rounded border border-slate-800 bg-slate-900/70 p-1.5"
                  >
                    <img
                      src={meta.iconPath}
                      alt={meta.name}
                      width={48}
                      height={48}
                      className="pixelated h-12 w-12 shrink-0"
                    />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-pixel pixel-16 ${meta.textClass}`}>
                          {meta.name}
                        </span>
                        {idx === 0 ? (
                          <span className="rounded bg-amber-500/25 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                            LEAD
                          </span>
                        ) : null}
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">
                        Strong vs {meta.strongAgainst}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Status + Phase 1 Stub Victory Trigger */}
        {gymVictory ? (
          <div className="rounded border border-emerald-500/60 bg-emerald-950/70 px-3 py-2 font-mono text-xs text-emerald-200">
            {badgeEarned
              ? "Victory & Verdant Badge already awarded! You conquered Pewter-style Bluff League."
              : "Gym Victory recorded! Return to Leader Astra and talk to her to claim the Verdant Badge."}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-2">
          <button
            type="button"
            onClick={returnToDialogue}
            className="gba-btn rounded border-slate-500 bg-slate-800 px-3 py-1 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            &larr; Back to Astra
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openSubModal("BATTLE")}
              className="gba-btn rounded border-amber-400 bg-amber-700 px-4 py-1 font-pixel pixel-16 text-amber-50 hover:bg-amber-600"
            >
              Launch FireRed Gym Battle
            </button>

            <button
              type="button"
              disabled={gymVictory}
              onClick={simulateGymVictory}
              className="gba-btn rounded border-emerald-400 bg-emerald-800 px-4 py-1 font-pixel pixel-16 text-emerald-50 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {gymVictory
                ? "Victory Recorded"
                : "Simulate Gym Victory (Phase 1 Stub)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
