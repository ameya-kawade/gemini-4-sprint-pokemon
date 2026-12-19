"use client";

import React, { useEffect } from "react";
import FireRedBattleView from "@/components/battle/FireRedBattleView";
import { NPC_BY_ID } from "@/data/npcs";
import { EventBus } from "@/game/EventBus";
import { useGameStore } from "@/store/useGameStore";

export default function GymBattleModal() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const activeNpcId = useGameStore((s) => s.activeNpcId);
  const activeBattleNpcId = useGameStore((s) => s.activeBattleNpcId);
  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);
  const recordRivalVictory = useGameStore((s) => s.recordRivalVictory);
  const recordCompletedBattleTelemetry = useGameStore(
    (s) => s.recordCompletedBattleTelemetry
  );
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const openDialogue = useGameStore((s) => s.openDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  const battleNpcId = activeBattleNpcId ?? activeNpcId ?? "npc-astra";
  const opponentMeta = NPC_BY_ID[battleNpcId];
  const isRivalBattle = battleNpcId === "npc-kai";

  useEffect(() => {
    if (mode === "BATTLE") {
      EventBus.emit("ui-modal-open", {
        mode: "BATTLE",
        reason: `${battleNpcId}-battle-start`,
      });
    }
  }, [mode, battleNpcId]);

  if (mode !== "BATTLE") {
    return null;
  }

  const handleConcludeVictory = () => {
    if (activeNpcId === battleNpcId) {
      returnToDialogue();
    } else {
      openDialogue(battleNpcId);
    }
  };

  const bannerTitle = isRivalBattle
    ? "TOWN SQUARE SPARRING — RIVAL KAI"
    : `${opponentMeta.location.toUpperCase()} — ${opponentMeta.name.toUpperCase()}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#080d0b]/92 p-3 sm:p-6"
    >
      <div className="flex w-full max-w-[740px] flex-col gap-2.5">
        <div className="cartridge-panel flex items-center justify-between rounded-xl px-4 py-2">
          <h2
            id="battle-modal-title"
            className={`font-pixel pixel-24 tracking-wide ${
              isRivalBattle ? "text-[#f1d18a]" : "text-[var(--color-ink)]"
            }`}
          >
            {bannerTitle}
          </h2>
          <button
            type="button"
            onClick={() => closeModal("battle-modal-exit")}
            className="gba-btn min-h-[32px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            Exit Battle
          </button>
        </div>

        <FireRedBattleView
          mode="gym"
          opponentNpcId={battleNpcId}
          world={world}
          badgeEarned={world.badgeEarned}
          onVictory={isRivalBattle ? recordRivalVictory : simulateGymVictory}
          onBattleConcluded={(finished) =>
            recordCompletedBattleTelemetry(battleNpcId, finished)
          }
          onConcludeVictory={handleConcludeVictory}
          onExit={() => closeModal("battle-modal-exit")}
        />
      </div>
    </div>
  );
}
