"use client";

import { useEffect, useState } from "react";
import { NPC_BY_ID } from "@/data/npcs";
import { useGameStore } from "@/store/useGameStore";

const AUTO_DISMISS_MS = 8500;

export default function NpcReactionToast() {
  const mode = useGameStore((s) => s.mode);
  const npcReaction = useGameStore((s) => s.npcReaction);
  const dismissNpcReaction = useGameStore((s) => s.dismissNpcReaction);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (mode !== "OVERWORLD" || !npcReaction || paused) {
      return;
    }
    const timer = setTimeout(() => {
      dismissNpcReaction();
    }, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [mode, npcReaction, paused, dismissNpcReaction]);

  if (mode !== "OVERWORLD" || !npcReaction) {
    return null;
  }

  const npc = NPC_BY_ID[npcReaction.npcId];

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center"
    >
      <div className="pointer-events-auto relative w-full max-w-[560px]">
        {/* Nameplate */}
        <div className="mb-[-6px] ml-2 inline-flex items-center gap-2">
          <span className="firered-nameplate relative z-10 rounded-t-md px-2.5 py-0.5 font-pixel text-[17px] leading-none tracking-wide">
            {npc.name}
          </span>
          {npcReaction.actionBadge ? (
            <span className="relative z-10 rounded border border-[#283440] bg-[#151f1c]/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f1d18a] shadow-sm">
              {npcReaction.actionBadge}
            </span>
          ) : null}
        </div>

        {/* FireRed speech banner */}
        <div className="firered-frame flex items-start justify-between gap-3 rounded-lg px-4 py-2.5">
          <p className="min-w-0 flex-1 font-pixel text-[20px] leading-[1.2] text-[#283038] firered-text-shadow sm:text-[22px]">
            {npcReaction.text}
          </p>

          <button
            type="button"
            aria-label={`Dismiss ${npc.name}'s message`}
            onClick={dismissNpcReaction}
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#4f8f96]/70 bg-[#e8ebe3] text-[#283440] transition-colors hover:bg-[#d8e0d6]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 12 12"
              className="h-3 w-3"
            >
              <path
                d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
