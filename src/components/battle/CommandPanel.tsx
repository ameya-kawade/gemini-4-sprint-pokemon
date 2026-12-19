"use client";

import React, { useEffect, useState } from "react";
import { getActivePokemon } from "@/lib/battle/battleSelectors";
import { useBattleStore } from "@/store/useBattleStore";
import type { BattleState } from "@/types/battle";

interface CommandPanelProps {
  battle: BattleState;
  actionCursor: number;
  moveCursor: number;
  onSelectActionCursor: (idx: number) => void;
  onConfirmAction: (idx: number) => void;
  onSelectMoveCursor: (idx: number) => void;
  onConfirmMove: (idx: number) => void;
  onRematch?: () => void;
  onExit?: () => void;
}

const MAIN_OPTIONS = ["FIGHT", "BAG", "POKéMON", "RUN"] as const;

export default function CommandPanel({
  battle,
  actionCursor,
  moveCursor,
  onSelectActionCursor,
  onConfirmAction,
  onSelectMoveCursor,
  onConfirmMove,
  onRematch,
  onExit,
}: CommandPanelProps) {
  const dialogueWaiting = useBattleStore((s) => s.dialogueWaiting);
  const dialogueSkipNonce = useBattleStore((s) => s.dialogueSkipNonce);
  const setTypewriterBusy = useBattleStore((s) => s.setTypewriterBusy);
  const advanceDialogue = useBattleStore((s) => s.advanceDialogue);

  const playerActive = getActivePokemon(battle.player);
  const currentDialogue = battle.dialogueQueue[0] ?? "";
  const [revealedCount, setRevealedCount] = useState(0);

  // Typewriter reveal for dialogue lines
  useEffect(() => {
    if (!currentDialogue) {
      setRevealedCount(0);
      setTypewriterBusy(false);
      return;
    }

    setRevealedCount(0);
    setTypewriterBusy(true);
    let idx = 0;
    const interval = setInterval(() => {
      idx += 1;
      setRevealedCount(idx);
      if (idx >= currentDialogue.length) {
        clearInterval(interval);
        setTypewriterBusy(false);
      }
    }, 18);

    return () => {
      clearInterval(interval);
    };
  }, [currentDialogue, setTypewriterBusy]);

  // Instant-complete when player presses confirm mid-reveal
  useEffect(() => {
    if (dialogueSkipNonce > 0 && currentDialogue) {
      setRevealedCount(currentDialogue.length);
      setTypewriterBusy(false);
    }
  }, [dialogueSkipNonce, currentDialogue, setTypewriterBusy]);

  const isDialogueMode =
    battle.phase === "INTRO" ||
    battle.phase === "SEND_OUT" ||
    battle.phase === "TURN_EXECUTION" ||
    battle.phase === "BATTLE_END";

  if (isDialogueMode) {
    const visibleText = currentDialogue.slice(0, revealedCount);
    const isComplete = revealedCount >= currentDialogue.length;

    return (
      <div
        onClick={() => advanceDialogue()}
        className="relative flex h-[30%] w-full cursor-pointer select-none items-stretch bg-[#283038] p-[4px]"
      >
        {/* Golden-tan FireRed beveled frame + Dark teal interior */}
        <div className="relative flex w-full items-center justify-between rounded-[3px] border-[3px] border-[#D8B048] bg-[#285068] px-4 py-2.5 shadow-[inset_0_0_0_2px_#487088]">
          <p className="whitespace-pre-line font-pixel text-[20px] leading-[1.2] text-[#F8F8F8] fr-pixel-shadow sm:text-[24px]">
            {visibleText}
            {dialogueWaiting && isComplete ? (
              <span className="firered-caret ml-2 inline-block text-[16px] text-[#F04838]">
                ▼
              </span>
            ) : null}
          </p>

          {battle.phase === "BATTLE_END" && !dialogueWaiting ? (
            <div className="flex shrink-0 flex-col gap-1.5 pl-3">
              {onRematch ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRematch();
                  }}
                  className="rounded border-2 border-[#D8B048] bg-[#F8F8F8] px-3 py-1 font-pixel text-[16px] font-bold text-[#283038] hover:bg-[#FFF8C8]"
                >
                  REMATCH
                </button>
              ) : null}
              {onExit ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onExit();
                  }}
                  className="rounded border-2 border-[#686888] bg-[#E8E8F0] px-3 py-1 font-pixel text-[16px] font-bold text-[#283038] hover:bg-white"
                >
                  EXIT
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (battle.phase === "MOVE_SELECT") {
    const selectedMove = playerActive.moves[moveCursor];
    const ppRatio = selectedMove
      ? selectedMove.currentPp / Math.max(1, selectedMove.maxPp)
      : 1;
    const ppColor =
      selectedMove && selectedMove.currentPp === 0
        ? "text-[#E03828]"
        : ppRatio <= 0.25
          ? "text-[#D08818]"
          : "text-[#303840]";

    return (
      <div className="flex h-[30%] w-full select-none gap-[4px] bg-[#283038] p-[4px]">
        {/* Left 66%: 2x2 Move Grid */}
        <div className="grid w-[66%] grid-cols-2 grid-rows-2 gap-x-2 gap-y-1 rounded-[3px] border-[3px] border-[#686888] bg-[#F8F8F8] px-3 py-2 shadow-[inset_0_0_0_2px_#A8A8C0]">
          {[0, 1, 2, 3].map((idx) => {
            const move = playerActive.moves[idx];
            const isSelected = moveCursor === idx;
            const isEmpty = !move;
            const noPp = move && move.currentPp <= 0;

            return (
              <button
                key={idx}
                type="button"
                disabled={isEmpty}
                onMouseEnter={() => !isEmpty && onSelectMoveCursor(idx)}
                onClick={() => !isEmpty && onConfirmMove(idx)}
                className={`flex items-center gap-1.5 rounded px-1.5 text-left font-pixel text-[17px] leading-none transition-colors sm:text-[20px] ${
                  isEmpty
                    ? "cursor-default text-[#98A0A8]"
                    : noPp
                      ? "text-[#A04848]"
                      : "text-[#303840] hover:bg-[#E8E8F4]"
                }`}
              >
                <span className="w-3 shrink-0 text-[13px] text-[#303840]">
                  {isSelected && !isEmpty ? "▶" : ""}
                </span>
                <span className="truncate fr-light-shadow">
                  {move ? move.name : "-"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right 34%: PP & Type Panel */}
        <div className="flex w-[34%] flex-col justify-between rounded-[3px] border-[3px] border-[#686888] bg-[#F8F8F8] px-3 py-2 shadow-[inset_0_0_0_2px_#A8A8C0]">
          <div className="flex items-baseline justify-between">
            <span className="font-pixel text-[16px] text-[#303840] fr-light-shadow sm:text-[18px]">
              PP
            </span>
            <span
              className={`font-pixel text-[18px] font-bold fr-light-shadow sm:text-[21px] ${ppColor}`}
            >
              {selectedMove
                ? `${selectedMove.currentPp}/${selectedMove.maxPp}`
                : "--/--"}
            </span>
          </div>
          <div className="flex items-baseline justify-between border-t border-[#D8D8E0] pt-1">
            <span className="font-pixel text-[14px] text-[#505860] sm:text-[16px]">
              TYPE/
            </span>
            <span className="font-pixel text-[16px] font-bold text-[#303840] fr-light-shadow sm:text-[19px]">
              {selectedMove ? selectedMove.type : "---"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Default: ACTION_SELECT
  return (
    <div className="flex h-[30%] w-full select-none gap-[4px] bg-[#283038] p-[4px]">
      {/* Left 50%: Dark teal gold-bordered prompt */}
      <div className="flex w-[50%] items-center rounded-[3px] border-[3px] border-[#D8B048] bg-[#285068] px-4 py-2 shadow-[inset_0_0_0_2px_#487088]">
        <p className="whitespace-pre-line font-pixel text-[20px] leading-[1.2] text-[#F8F8F8] fr-pixel-shadow sm:text-[24px]">
          {`What will\n${playerActive.name} do?`}
        </p>
      </div>

      {/* Right 50%: White purple-slate 2x2 Action Menu */}
      <div className="grid w-[50%] grid-cols-2 grid-rows-2 gap-x-2 gap-y-1 rounded-[3px] border-[3px] border-[#686888] bg-[#F8F8F8] px-3 py-2 shadow-[inset_0_0_0_2px_#A8A8C0]">
        {MAIN_OPTIONS.map((label, idx) => {
          const isSelected = actionCursor === idx;
          return (
            <button
              key={label}
              type="button"
              onMouseEnter={() => onSelectActionCursor(idx)}
              onClick={() => onConfirmAction(idx)}
              className="flex items-center gap-1.5 rounded px-1.5 text-left font-pixel text-[18px] font-bold leading-none text-[#303840] hover:bg-[#E8E8F4] sm:text-[22px]"
            >
              <span className="w-3 shrink-0 text-[13px] text-[#303840]">
                {isSelected ? "▶" : ""}
              </span>
              <span className="fr-light-shadow">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
