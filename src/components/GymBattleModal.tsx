"use client";

import React, { useEffect } from "react";
import FireRedBattleView from "@/components/battle/FireRedBattleView";
import { EventBus } from "@/game/EventBus";
import { useGameStore } from "@/store/useGameStore";

export default function GymBattleModal() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const activeNpcId = useGameStore((s) => s.activeNpcId);
  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const openDialogue = useGameStore((s) => s.openDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  useEffect(() => {
    if (mode === "BATTLE") {
      EventBus.emit("ui-modal-open", {
        mode: "BATTLE",
        reason: "gym-battle-start",
      });
    }
  }, [mode]);

  if (mode !== "BATTLE") {
    return null;
  }

  const handleConcludeVictory = () => {
    if (activeNpcId === "npc-astra") {
      returnToDialogue();
    } else {
      openDialogue("npc-astra");
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Verdant Gym — FireRed Battle"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/90 p-3 sm:p-6"
    >
      <div className="flex w-full max-w-[740px] flex-col gap-2">
        <div className="flex items-center justify-between rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5">
          <span className="font-pixel pixel-24 text-emerald-300">
            VERDANT GYM — LEADER ASTRA
          </span>
          <button
            type="button"
            onClick={() => closeModal("gym-battle-exit")}
            className="gba-btn rounded border-slate-500 bg-slate-800 px-2.5 py-0.5 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            Exit Battle
          </button>
        </div>

        <FireRedBattleView
          mode="gym"
          world={world}
          badgeEarned={world.badgeEarned}
          onVictory={simulateGymVictory}
          onConcludeVictory={handleConcludeVictory}
          onExit={() => closeModal("gym-battle-exit")}
        />
      </div>
    </div>
  );
}
