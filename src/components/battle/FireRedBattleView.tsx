"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  buildDeterministicAstraStrategyPlan,
  createBattleStateForNpc,
  createDefaultBattleState,
} from "@/data/battlePresets";
import { createAdaptiveControllerForNpc } from "@/lib/battle/npcController";
import { useBattleStore } from "@/store/useBattleStore";
import BagOverlay from "@/components/battle/BagOverlay";
import BattleArena from "@/components/battle/BattleArena";
import CommandPanel from "@/components/battle/CommandPanel";
import DevStateInspector from "@/components/battle/DevStateInspector";
import PartyOverlay from "@/components/battle/PartyOverlay";
import type { BattleState, ItemCategory } from "@/types/battle";
import type { NpcId, WorldState } from "@/types/game";

interface FireRedBattleViewProps {
  mode: "standalone" | "gym";
  opponentNpcId?: NpcId;
  world?: WorldState;
  badgeEarned?: boolean;
  onVictory?: () => void;
  onBattleConcluded?: (finishedBattle: BattleState) => void;
  onExit?: () => void;
}

export default function FireRedBattleView({
  mode,
  opponentNpcId = "npc-astra",
  world,
  badgeEarned = false,
  onVictory,
  onBattleConcluded,
  onExit,
}: FireRedBattleViewProps) {
  const battle = useBattleStore((s) => s.battle);
  const isAnimating = useBattleStore((s) => s.isAnimating);
  const dialogueWaiting = useBattleStore((s) => s.dialogueWaiting);
  const enemySentOut = useBattleStore((s) => s.enemySentOut);
  const playerSentOut = useBattleStore((s) => s.playerSentOut);
  const menuFeedback = useBattleStore((s) => s.menuFeedback);
  const partyVfx = useBattleStore((s) => s.partyVfx);

  const initBattle = useBattleStore((s) => s.initBattle);
  const setNpcController = useBattleStore((s) => s.setNpcController);
  const startIntroSequence = useBattleStore((s) => s.startIntroSequence);
  const advanceDialogue = useBattleStore((s) => s.advanceDialogue);
  const openPhase = useBattleStore((s) => s.openPhase);
  const goBack = useBattleStore((s) => s.goBack);
  const attemptRun = useBattleStore((s) => s.attemptRun);
  const submitMove = useBattleStore((s) => s.submitMove);
  const submitSwitch = useBattleStore((s) => s.submitSwitch);
  const selectBagItem = useBattleStore((s) => s.selectBagItem);
  const useSelectedItemOnTarget = useBattleStore(
    (s) => s.useSelectedItemOnTarget
  );

  const [actionCursor, setActionCursor] = useState(0);
  const [moveCursor, setMoveCursor] = useState(0);
  const [partyCursor, setPartyCursor] = useState(0);
  const [bagCategory, setBagCategory] = useState<ItemCategory>("MEDICINE");
  const [bagCursor, setBagCursor] = useState(0);
  const [victoryReported, setVictoryReported] = useState(false);
  const [telemetryReported, setTelemetryReported] = useState(false);

  // Keep latest world & callbacks in refs so world mutations (e.g. gymVictory / scouting telemetry)
  // never re-trigger battle initialization and cause a restart loop.
  const worldRef = useRef<WorldState | undefined>(world);
  worldRef.current = world;

  const onBattleConcludedRef = useRef(onBattleConcluded);
  onBattleConcludedRef.current = onBattleConcluded;

  const startFreshBattle = useCallback(() => {
    const currentWorld = worldRef.current;
    const scoutedProfile =
      currentWorld?.npcs[opponentNpcId]?.knownPlayerBattleProfile ?? null;
    const astraPlan =
      opponentNpcId === "npc-astra" && currentWorld
        ? currentWorld.astraStrategyPlan ??
          buildDeterministicAstraStrategyPlan(currentWorld)
        : null;
    setNpcController(
      createAdaptiveControllerForNpc(opponentNpcId, scoutedProfile, astraPlan)
    );

    const initial =
      mode === "gym" && currentWorld
        ? createBattleStateForNpc(opponentNpcId, currentWorld)
        : createDefaultBattleState();
    setActionCursor(0);
    setMoveCursor(0);
    setPartyCursor(0);
    setBagCategory("MEDICINE");
    setBagCursor(0);
    setVictoryReported(false);
    setTelemetryReported(false);
    initBattle(initial);
    void startIntroSequence();
  }, [mode, opponentNpcId, setNpcController, initBattle, startIntroSequence]);

  useEffect(() => {
    startFreshBattle();
  }, [startFreshBattle]);

  useEffect(() => {
    if (battle.phase === "BATTLE_END" && !telemetryReported) {
      setTelemetryReported(true);
      onBattleConcludedRef.current?.(battle);
    }
    if (
      battle.phase === "BATTLE_END" &&
      battle.winner === "PLAYER" &&
      !victoryReported
    ) {
      setVictoryReported(true);
      onVictory?.();
    }
  }, [
    battle,
    battle.phase,
    battle.winner,
    telemetryReported,
    victoryReported,
    onVictory,
  ]);

  const handleConfirmAction = useCallback(
    (idx: number) => {
      if (isAnimating) return;
      if (idx === 0) {
        setMoveCursor(0);
        openPhase("MOVE_SELECT");
      } else if (idx === 1) {
        setBagCursor(0);
        openPhase("BAG_SELECT");
      } else if (idx === 2) {
        setPartyCursor(battle.player.activePartyIndex);
        openPhase("PARTY_SELECT");
      } else if (idx === 3) {
        void attemptRun();
      }
    },
    [isAnimating, openPhase, battle.player.activePartyIndex, attemptRun]
  );

  const handlePartySelect = useCallback(
    (idx: number) => {
      if (isAnimating) return;
      if (battle.phase === "ITEM_TARGET_SELECT") {
        void useSelectedItemOnTarget(idx);
      } else {
        void submitSwitch(idx);
      }
    },
    [isAnimating, battle.phase, useSelectedItemOnTarget, submitSwitch]
  );

  // Unified Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const lower = key.toLowerCase();

      const isConfirm = key === "Enter" || key === " " || lower === "z";
      const isCancel =
        key === "Escape" || key === "Backspace" || lower === "x";
      const isUp = key === "ArrowUp" || lower === "w";
      const isDown = key === "ArrowDown" || lower === "s";
      const isLeft = key === "ArrowLeft" || lower === "a";
      const isRight = key === "ArrowRight" || lower === "d";

      if (
        !isConfirm &&
        !isCancel &&
        !isUp &&
        !isDown &&
        !isLeft &&
        !isRight
      ) {
        return;
      }

      e.preventDefault();

      const phase = battle.phase;

      // Dialogue phases always allow confirm to skip/advance
      if (
        phase === "INTRO" ||
        phase === "SEND_OUT" ||
        phase === "TURN_EXECUTION" ||
        phase === "BATTLE_END"
      ) {
        if (isConfirm) {
          if (
            phase === "BATTLE_END" &&
            !dialogueWaiting &&
            !isAnimating &&
            battle.winner === "PLAYER" &&
            onExit
          ) {
            onExit();
          } else {
            advanceDialogue();
          }
        }
        return;
      }

      if (isAnimating) return;

      if (phase === "ACTION_SELECT") {
        if (isLeft) setActionCursor((c) => (c % 2 === 1 ? c - 1 : c));
        else if (isRight) setActionCursor((c) => (c % 2 === 0 ? c + 1 : c));
        else if (isUp) setActionCursor((c) => (c >= 2 ? c - 2 : c));
        else if (isDown) setActionCursor((c) => (c < 2 ? c + 2 : c));
        else if (isConfirm) handleConfirmAction(actionCursor);
        return;
      }

      if (phase === "MOVE_SELECT") {
        const activeMoves =
          battle.player.party[battle.player.activePartyIndex]?.moves ?? [];
        if (isLeft) setMoveCursor((c) => (c % 2 === 1 ? c - 1 : c));
        else if (isRight) {
          setMoveCursor((c) =>
            c % 2 === 0 && c + 1 < activeMoves.length ? c + 1 : c
          );
        } else if (isUp) setMoveCursor((c) => (c >= 2 ? c - 2 : c));
        else if (isDown) {
          setMoveCursor((c) =>
            c < 2 && c + 2 < activeMoves.length ? c + 2 : c
          );
        } else if (isConfirm) void submitMove(moveCursor);
        else if (isCancel) goBack();
        return;
      }

      if (
        phase === "PARTY_SELECT" ||
        phase === "FORCED_SWITCH" ||
        phase === "ITEM_TARGET_SELECT"
      ) {
        const len = battle.player.party.length;
        if (isUp || isLeft) setPartyCursor((c) => (c - 1 + len) % len);
        else if (isDown || isRight) setPartyCursor((c) => (c + 1) % len);
        else if (isConfirm) handlePartySelect(partyCursor);
        else if (isCancel && phase !== "FORCED_SWITCH") goBack();
        return;
      }

      if (phase === "BAG_SELECT") {
        const items = battle.player.bag.filter(
          (i) => i.category === bagCategory && i.quantity > 0
        );
        if (isLeft || isRight) {
          setBagCategory((cat) =>
            cat === "MEDICINE" ? "BATTLE_ITEMS" : "MEDICINE"
          );
          setBagCursor(0);
        } else if (isUp && items.length > 0) {
          setBagCursor((c) => (c - 1 + items.length) % items.length);
        } else if (isDown && items.length > 0) {
          setBagCursor((c) => (c + 1) % items.length);
        } else if (isConfirm && items.length > 0) {
          const picked = items[Math.min(bagCursor, items.length - 1)];
          if (picked) void selectBagItem(picked.id);
        } else if (isCancel) {
          goBack();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    battle.phase,
    battle.winner,
    battle.player.activePartyIndex,
    battle.player.party,
    battle.player.bag,
    dialogueWaiting,
    isAnimating,
    actionCursor,
    moveCursor,
    partyCursor,
    bagCategory,
    bagCursor,
    advanceDialogue,
    handleConfirmAction,
    submitMove,
    handlePartySelect,
    selectBagItem,
    goBack,
    onExit,
  ]);

  const showPartyOverlay =
    battle.phase === "PARTY_SELECT" ||
    battle.phase === "FORCED_SWITCH" ||
    battle.phase === "ITEM_TARGET_SELECT";

  const showBagOverlay = battle.phase === "BAG_SELECT";
  const showConclusionOverlay =
    battle.phase === "BATTLE_END" && !dialogueWaiting && !isAnimating;
  const playerWon = battle.winner === "PLAYER";

  return (
    <div className="flex w-full max-w-[1200px] flex-col items-center gap-3 lg:flex-row lg:items-stretch lg:justify-center lg:gap-3.5">
      {/* 3:2 GBA Viewport Frame */}
      <div
        onContextMenu={(e) => {
          e.preventDefault();
          goBack();
        }}
        className="relative aspect-[3/2] w-full max-w-[min(720px,calc((100dvh-148px)*1.5))] min-w-0 shrink-0 overflow-hidden rounded-lg border-4 border-[#202830] bg-[#182028] shadow-[0_16px_40px_rgba(0,0,0,0.65)] lg:flex-1"
      >
        <BattleArena
          battle={battle}
          enemySentOut={enemySentOut}
          playerSentOut={playerSentOut}
        />

        <CommandPanel
          battle={battle}
          actionCursor={actionCursor}
          moveCursor={moveCursor}
          onSelectActionCursor={setActionCursor}
          onConfirmAction={handleConfirmAction}
          onSelectMoveCursor={setMoveCursor}
          onConfirmMove={(idx) => void submitMove(idx)}
          onRematch={playerWon ? undefined : startFreshBattle}
          onExit={onExit}
        />

        {showConclusionOverlay ? (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-x-0 top-0 z-30 flex h-[70%] items-center justify-center bg-slate-950/75 p-4 backdrop-blur-[1px]"
          >
            <div
              className={`flex w-full max-w-[440px] flex-col items-center gap-3 rounded-md border-[3px] px-5 py-4 text-center shadow-[0_12px_30px_rgba(0,0,0,0.65)] ${
                playerWon
                  ? "border-[#D8B048] bg-[#183848] text-[#F8F8F8]"
                  : "border-rose-400 bg-[#2A1C28] text-[#F8F8F8]"
              }`}
            >
              <span
                className={`rounded px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest ${
                  playerWon
                    ? "bg-emerald-500/25 text-emerald-200"
                    : "bg-rose-500/25 text-rose-200"
                }`}
              >
                Battle Concluded
              </span>

              <h3 className="font-pixel text-[28px] leading-none fr-pixel-shadow sm:text-[32px]">
                {playerWon
                  ? "VICTORY — YOU WON!"
                  : `${battle.npc.title} ${battle.npc.name} WON!`}
              </h3>

              <p className="font-mono text-xs leading-relaxed text-slate-200">
                {playerWon
                  ? `You defeated ${battle.npc.title} ${battle.npc.name} in ${battle.turnNumber} ${battle.turnNumber === 1 ? "turn" : "turns"}.`
                  : `${battle.npc.title} ${battle.npc.name} defeated ${battle.player.name}. Regroup and try again!`}
              </p>

              {playerWon ? (
                <div className="w-full rounded border border-emerald-400/50 bg-emerald-950/70 px-3 py-1.5 font-mono text-[11px] text-emerald-200">
                  {opponentNpcId === "npc-milo"
                    ? "Friendly Practice Victory! Won +110G purse & +10 Town Reputation from Trainer Milo!"
                    : opponentNpcId === "npc-kai"
                      ? "Sparring Victory! Won +100G purse & +8 Town Reputation from Rival Kai!"
                      : badgeEarned
                        ? "Verdant Badge already earned — Gym victory confirmed!"
                        : "Gym Victory recorded! Return to Leader Astra to claim your Verdant Badge."}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {playerWon ? (
                  onExit ? (
                    <button
                      type="button"
                      onClick={onExit}
                      className="rounded border-2 border-[#D8B048] bg-emerald-600 px-4 py-1.5 font-pixel text-[17px] font-bold text-white hover:bg-emerald-500"
                    >
                      RETURN TO TOWN
                    </button>
                  ) : null
                ) : (
                  <>
                    {onExit ? (
                      <button
                        type="button"
                        onClick={onExit}
                        className="rounded border-2 border-slate-300 bg-[#F8F8F8] px-3.5 py-1.5 font-pixel text-[17px] font-bold text-[#283038] hover:bg-[#FFF8C8]"
                      >
                        END BATTLE
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={startFreshBattle}
                      className="rounded border-2 border-slate-500 bg-slate-800 px-3.5 py-1.5 font-pixel text-[17px] font-bold text-slate-100 hover:bg-slate-700"
                    >
                      REMATCH
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {showPartyOverlay ? (
          <PartyOverlay
            battle={battle}
            cursor={partyCursor}
            feedback={menuFeedback}
            partyVfx={partyVfx}
            onHoverIndex={setPartyCursor}
            onSelectIndex={handlePartySelect}
            onCancel={goBack}
          />
        ) : null}

        {showBagOverlay ? (
          <BagOverlay
            battle={battle}
            activeCategory={bagCategory}
            cursor={bagCursor}
            feedback={menuFeedback}
            onSelectCategory={(cat) => {
              setBagCategory(cat);
              setBagCursor(0);
            }}
            onHoverItem={setBagCursor}
            onConfirmItem={(id) => void selectBagItem(id)}
            onCancel={goBack}
          />
        ) : null}
      </div>

      {/* Right-side Bento AI & State Inspector (matches battle frame height on lg+) */}
      <div className="relative w-full max-w-[720px] min-w-0 lg:w-[376px] lg:max-w-[440px] lg:shrink-0 xl:w-[440px]">
        <div className="lg:absolute lg:inset-0">
          <DevStateInspector onResetBattle={startFreshBattle} />
        </div>
      </div>
    </div>
  );
}
