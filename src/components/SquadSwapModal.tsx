"use client";

import { useEffect, useState } from "react";
import { CREATURE_ORDER, CREATURES } from "@/data/catalog";
import { useGameStore } from "@/store/useGameStore";
import type { ElementType } from "@/types/game";

export default function SquadSwapModal() {
  const mode = useGameStore((s) => s.mode);
  const currentSquad = useGameStore((s) => s.world.squad);
  const commitSquad = useGameStore((s) => s.commitSquad);
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  const [draft, setDraft] = useState<ElementType[]>(currentSquad);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (mode === "SQUAD_SWAP") {
      setDraft(currentSquad);
      setSavedNotice(false);
    }
  }, [mode, currentSquad]);

  if (mode !== "SQUAD_SWAP") {
    return null;
  }

  const toggleCreature = (el: ElementType) => {
    setSavedNotice(false);
    setDraft((prev) => {
      if (prev.includes(el)) {
        if (prev.length === 1) {
          return prev;
        }
        return prev.filter((item) => item !== el);
      }
      if (prev.length >= 2) {
        return [prev[0], el];
      }
      return [...prev, el];
    });
  };

  const makeLead = (el: ElementType) => {
    setSavedNotice(false);
    setDraft((prev) => {
      if (!prev.includes(el)) {
        return prev;
      }
      return [el, ...prev.filter((item) => item !== el)];
    });
  };

  const handleSave = () => {
    commitSquad(draft);
    setSavedNotice(true);
  };

  return (
    <div
      role="dialog"
      aria-label="Prof. Cedar's Lab — Squad Swap"
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4"
    >
      <div className="gba-frame flex w-full max-w-xl flex-col gap-3 rounded-lg p-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <div>
            <h2 className="font-pixel pixel-32 text-sky-300">
              Prof. Cedar&apos;s Lab — Squad Swap
            </h2>
            <p className="font-mono text-xs text-slate-400">
              Select up to 2 active creatures. Matchups: Fire &gt; Grass &gt;
              Water &gt; Fire (Electric counters Water).
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeModal("squad-modal-close")}
            className="gba-btn rounded border-slate-500 bg-slate-800 px-2.5 py-0.5 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            Esc
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {CREATURE_ORDER.map((el) => {
            const meta = CREATURES[el];
            const index = draft.indexOf(el);
            const isSelected = index !== -1;
            const isLead = index === 0;

            return (
              <div
                key={el}
                className={`flex items-center justify-between gap-2 rounded border-2 p-2.5 transition ${
                  isSelected
                    ? `${meta.ringClass} bg-slate-900`
                    : "border-slate-700 bg-slate-950/80 hover:border-slate-500"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleCreature(el)}
                  className="flex flex-1 items-center gap-2.5 text-left"
                >
                  <img
                    src={meta.iconPath}
                    alt={meta.name}
                    width={64}
                    height={64}
                    className="pixelated h-16 w-16 shrink-0 rounded border border-slate-700 bg-slate-950 p-1"
                  />
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-pixel pixel-32 ${meta.textClass}`}>
                        {meta.name}
                      </span>
                      {isLead ? (
                        <span className="rounded bg-amber-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                          LEAD
                        </span>
                      ) : isSelected ? (
                        <span className="rounded bg-sky-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                          #2
                        </span>
                      ) : null}
                    </div>
                    <span className="font-mono text-[11px] text-slate-300">
                      {meta.species}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      Strong vs {meta.strongAgainst} &middot; Weak vs{" "}
                      {meta.weakAgainst}
                    </span>
                  </div>
                </button>

                {isSelected && !isLead ? (
                  <button
                    type="button"
                    onClick={() => makeLead(el)}
                    className="rounded border border-amber-400/60 bg-amber-950/70 px-2 py-1 font-mono text-[10px] text-amber-200 hover:bg-amber-900"
                  >
                    Set Lead
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>

        {savedNotice ? (
          <div className="rounded border border-emerald-500/60 bg-emerald-950/70 px-3 py-1.5 font-mono text-xs text-emerald-200">
            Updated secretly at Prof. Cedar&apos;s Lab ({draft.join(" + ")}).
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-2">
          <button
            type="button"
            onClick={returnToDialogue}
            className="gba-btn rounded border-slate-500 bg-slate-800 px-3 py-1 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            &larr; Back to Cedar
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="gba-btn rounded border-emerald-400 bg-emerald-800 px-4 py-1 font-pixel pixel-16 text-emerald-50 hover:bg-emerald-700"
          >
            Confirm Secret Squad
          </button>
        </div>
      </div>
    </div>
  );
}
