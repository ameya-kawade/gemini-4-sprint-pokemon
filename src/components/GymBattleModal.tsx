"use client";

import React, { useEffect, useRef } from "react";
import FireRedBattleView from "@/components/battle/FireRedBattleView";
import { NPC_BY_ID } from "@/data/npcs";
import { EventBus } from "@/game/EventBus";
import { useGameStore } from "@/store/useGameStore";
import type { BattleState } from "@/types/battle";

export default function GymBattleModal() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const activeNpcId = useGameStore((s) => s.activeNpcId);
  const activeBattleNpcId = useGameStore((s) => s.activeBattleNpcId);
  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);
  const recordRivalVictory = useGameStore((s) => s.recordRivalVictory);
  const recordMiloVictory = useGameStore((s) => s.recordMiloVictory);
  const recordCompletedBattleTelemetry = useGameStore(
    (s) => s.recordCompletedBattleTelemetry
  );
  const triggerNpcActionReaction = useGameStore(
    (s) => s.triggerNpcActionReaction
  );
  const closeModal = useGameStore((s) => s.closeModal);

  const concludedBattleRef = useRef<BattleState | null>(null);

  const battleNpcId = activeBattleNpcId ?? activeNpcId ?? "npc-astra";
  const opponentMeta = NPC_BY_ID[battleNpcId];
  const isRivalBattle = battleNpcId === "npc-kai";
  const isMiloBattle = battleNpcId === "npc-milo";

  useEffect(() => {
    if (mode === "BATTLE") {
      concludedBattleRef.current = null;
      EventBus.emit("ui-modal-open", {
        mode: "BATTLE",
        reason: `${battleNpcId}-battle-start`,
      });
    }
  }, [mode, battleNpcId]);

  if (mode !== "BATTLE") {
    return null;
  }

  const handleExitBattle = () => {
    const finished = concludedBattleRef.current;
    concludedBattleRef.current = null;
    closeModal("battle-modal-exit");

    if (finished && finished.phase === "BATTLE_END" && finished.winner) {
      const postWorld = useGameStore.getState().world;
      const playerWon = finished.winner === "PLAYER";
      const turns = finished.turnNumber;
      const scoutedArchetype =
        postWorld.npcs[battleNpcId]?.knownPlayerBattleProfile?.archetype;

      const summary = isMiloBattle
        ? playerWon
          ? `Player defeated Trainer Milo in ${turns} ${turns === 1 ? "turn" : "turns"} (+110G, +10 Rep). Milo quietly analyzed style as ${scoutedArchetype ?? "BALANCED"}.`
          : `Trainer Milo won the friendly spar in ${turns} ${turns === 1 ? "turn" : "turns"} and quietly analyzed style as ${scoutedArchetype ?? "BALANCED"}.`
        : isRivalBattle
          ? playerWon
            ? `Player defeated Rival Kai in ${turns} ${turns === 1 ? "turn" : "turns"} and won +100G & +8 Town Reputation. Kai scouted player style as ${scoutedArchetype ?? "BALANCED"}.`
            : `Rival Kai defeated the player in ${turns} ${turns === 1 ? "turn" : "turns"}. Kai scouted player style as ${scoutedArchetype ?? "BALANCED"}.`
          : playerWon
            ? `Player defeated Leader Astra's Gym in ${turns} ${turns === 1 ? "turn" : "turns"} (${postWorld.badgeEarned ? "already holds Verdant Badge" : "Gym victory recorded, Verdant Badge unlocked"}).`
            : `Leader Astra defeated the player in ${turns} ${turns === 1 ? "turn" : "turns"}.`;

      triggerNpcActionReaction(battleNpcId, {
        kind: "BATTLE_RESULT",
        summary,
        actionBadge: playerWon
          ? isMiloBattle
            ? "PRACTICE WON (+110G)"
            : isRivalBattle
              ? "SPARRING WON (+100G)"
              : "GYM VICTORY"
          : isMiloBattle
            ? "PRACTICE LOST"
            : isRivalBattle
              ? "SPARRING LOST"
              : "GYM DEFEAT",
        winner: finished.winner,
        turns,
        rewardGold: playerWon
          ? isMiloBattle
            ? 110
            : isRivalBattle
              ? 100
              : undefined
          : undefined,
        gymVictory: postWorld.gymVictory,
        badgeEarned: postWorld.badgeEarned,
        scoutedArchetype,
      });
    }
  };

  const bannerTitle = isMiloBattle
    ? "GYM MEADOW PRACTICE — TRAINER MILO"
    : isRivalBattle
      ? "TOWN SQUARE SPARRING — RIVAL KAI"
      : `${opponentMeta.location.toUpperCase()} — ${opponentMeta.name.toUpperCase()}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#1a241f]/55 p-3 backdrop-blur-[2px] sm:p-4 lg:overflow-hidden"
    >
      <div className="flex w-full max-w-[740px] flex-col items-center gap-2 lg:max-w-[1220px]">
        <div className="cartridge-panel flex w-full max-w-[1200px] items-center justify-between rounded-xl px-4 py-1.5">
          <h2
            id="battle-modal-title"
            className={`font-pixel pixel-24 tracking-wide ${
              isRivalBattle ? "text-[var(--color-brass-ink)]" : "text-[var(--color-ink)]"
            }`}
          >
            {bannerTitle}
          </h2>
          <button
            type="button"
            onClick={handleExitBattle}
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
          onVictory={
            isMiloBattle
              ? recordMiloVictory
              : isRivalBattle
                ? recordRivalVictory
                : simulateGymVictory
          }
          onBattleConcluded={(finished) => {
            concludedBattleRef.current = finished;
            recordCompletedBattleTelemetry(battleNpcId, finished);
          }}
          onExit={handleExitBattle}
        />
      </div>
    </div>
  );
}
