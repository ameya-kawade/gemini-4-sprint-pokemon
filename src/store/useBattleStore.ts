import { create } from "zustand";
import { createDefaultBattleState } from "@/data/battlePresets";
import { playBattleSfx, setBattleAudioMuted } from "@/lib/battle/battleAudio";
import {
  applyItemEffect,
  applyStatStageChange,
  calculateDamage,
  getTypeEffectiveness,
  resetPokemonStatStages,
  resolveTurnOrder,
  validateItemUse,
} from "@/lib/battle/battleEngine";
import {
  getActivePokemon,
  hasAnyHealthyPokemon,
  hasHealthyBenchPokemon,
} from "@/lib/battle/battleSelectors";
import {
  defaultNpcController,
  type INpcController,
} from "@/lib/battle/npcController";
import type {
  AnimationEvent,
  BattleAction,
  BattleLogEntry,
  BattlePhase,
  BattleSide,
  BattleState,
  NpcDecisionTrace,
  StatKey,
  TrainerState,
} from "@/types/battle";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface PartyVfxState {
  partyIndex: number;
  type: "HEAL" | "REVIVE";
}

interface BattleStoreState {
  battle: BattleState;
  npcController: INpcController;
  lastNpcDecision: NpcDecisionTrace | null;
  isAnimating: boolean;
  dialogueWaiting: boolean;
  dialogueSkipNonce: number;
  typewriterBusy: boolean;
  menuFeedback: string | null;
  partyVfx: PartyVfxState | null;
  muted: boolean;
  runSequenceId: number;

  // Visual presentation flags for intro/send-out
  enemySentOut: boolean;
  playerSentOut: boolean;

  setNpcController: (controller: INpcController) => void;
  setTypewriterBusy: (busy: boolean) => void;
  clearMenuFeedback: () => void;
  toggleMuted: () => void;

  initBattle: (initialState?: BattleState) => void;
  startIntroSequence: () => Promise<void>;
  advanceDialogue: () => void;

  openPhase: (phase: BattlePhase) => void;
  goBack: () => void;
  attemptRun: () => Promise<void>;

  submitMove: (moveIndex: number) => Promise<void>;
  submitSwitch: (partyIndex: number) => Promise<void>;
  selectBagItem: (itemId: string) => Promise<void>;
  useSelectedItemOnTarget: (partyIndex: number) => Promise<void>;

  // Dev / AI Inspector debug actions
  debugDealDamage: (target: BattleSide, amount: number) => void;
  debugFaintPokemon: (target: BattleSide, partyIndex: number) => void;
  debugModifyStatStage: (
    target: BattleSide,
    stat: StatKey,
    delta: number
  ) => void;
}

let dialogueResolver: (() => void) | null = null;

function resolvePendingDialogue(): void {
  if (dialogueResolver) {
    const fn = dialogueResolver;
    dialogueResolver = null;
    fn();
  }
}

export const useBattleStore = create<BattleStoreState>((set, get) => {
  const isStale = (seqId: number) => get().runSequenceId !== seqId;

  const setAnim = (anim: AnimationEvent | null) => {
    set((s) => ({ battle: { ...s.battle, activeAnimation: anim } }));
  };

  const showDialogue = async (
    seqId: number,
    text: string,
    waitForInput = true
  ): Promise<boolean> => {
    if (isStale(seqId)) return false;

    set((s) => ({
      dialogueWaiting: waitForInput,
      typewriterBusy: true,
      battle: { ...s.battle, dialogueQueue: [text] },
    }));

    if (!waitForInput) {
      await delay(650);
      return !isStale(seqId);
    }

    await new Promise<void>((resolve) => {
      dialogueResolver = resolve;
    });

    if (isStale(seqId)) return false;
    set({ dialogueWaiting: false });
    return true;
  };

  const appendLog = (entry: BattleLogEntry) => {
    set((s) => ({
      battle: {
        ...s.battle,
        battleLog: [...s.battle.battleLog, entry],
      },
    }));
  };

  const updateTrainer = (
    side: BattleSide,
    updater: (trainer: TrainerState) => TrainerState
  ) => {
    set((s) => ({
      battle: {
        ...s.battle,
        player: side === "PLAYER" ? updater(s.battle.player) : s.battle.player,
        npc: side === "NPC" ? updater(s.battle.npc) : s.battle.npc,
      },
    }));
  };

  const executeSingleAction = async (
    seqId: number,
    actor: BattleSide,
    action: BattleAction
  ): Promise<
    "CONTINUE" | "FORCED_PLAYER_SWITCH" | "NPC_FAINTED_REPLACED" | "BATTLE_END"
  > => {
    if (isStale(seqId)) return "BATTLE_END";

    const state = get().battle;
    const attackerTrainer = actor === "PLAYER" ? state.player : state.npc;
    const defenderSide: BattleSide = actor === "PLAYER" ? "NPC" : "PLAYER";
    const defenderTrainer = actor === "PLAYER" ? state.npc : state.player;

    const attacker = getActivePokemon(attackerTrainer);
    const defender = getActivePokemon(defenderTrainer);

    if (attacker.isFainted && action.type !== "SWITCH_POKEMON") {
      return "CONTINUE";
    }

    if (action.type === "SWITCH_POKEMON") {
      const targetMon = attackerTrainer.party[action.partyIndex];
      if (!targetMon || targetMon.isFainted) {
        return "CONTINUE";
      }

      const trainerPrefix =
        actor === "PLAYER" ? "" : `${attackerTrainer.title} ${attackerTrainer.name} `;

      if (!attacker.isFainted) {
        if (
          !(await showDialogue(
            seqId,
            actor === "PLAYER"
              ? `${attacker.name}, that's enough! Come back!`
              : `${trainerPrefix}withdrew ${attacker.name}!`,
            false
          ))
        ) {
          return "BATTLE_END";
        }
        setAnim({ type: "RECALL", actor });
        playBattleSfx("close", 0.45);
        await delay(420);
        if (isStale(seqId)) return "BATTLE_END";
      }

      updateTrainer(actor, (tr) => {
        const nextParty = tr.party.map((mon, idx) =>
          idx === tr.activePartyIndex ? resetPokemonStatStages(mon) : mon
        );
        return { ...tr, party: nextParty, activePartyIndex: action.partyIndex };
      });

      if (actor === "PLAYER") {
        set({ playerSentOut: true });
      } else {
        set({ enemySentOut: true });
      }

      setAnim({ type: "SEND_OUT", actor, isSwitch: true });
      playBattleSfx("open", 0.55);
      await showDialogue(
        seqId,
        actor === "PLAYER"
          ? `Go! ${targetMon.name}!`
          : `${trainerPrefix}sent out ${targetMon.name}!`,
        false
      );
      await delay(300);
      setAnim(null);

      appendLog({
        turn: get().battle.turnNumber,
        actor,
        actionType: "SWITCH",
        detail: `Switched to ${targetMon.name}`,
        switchedSpecies: targetMon.name,
        actorHpRatioBefore:
          attacker.maxHp > 0 ? attacker.currentHp / attacker.maxHp : 0,
      });

      return "CONTINUE";
    }

    if (action.type === "USE_ITEM") {
      const targetBefore =
        attackerTrainer.party[action.targetPartyIndex] ?? attacker;
      const hpRatioBefore =
        targetBefore && targetBefore.maxHp > 0
          ? targetBefore.currentHp / targetBefore.maxHp
          : 0;
      const applied = applyItemEffect(
        attackerTrainer,
        action.itemId,
        action.targetPartyIndex
      );
      if (!applied) {
        return "CONTINUE";
      }

      updateTrainer(actor, () => applied.updatedTrainer);

      const waitForItemClick = actor === "PLAYER";
      if (!(await showDialogue(seqId, applied.messages[0], waitForItemClick))) {
        return "BATTLE_END";
      }
      if (isStale(seqId)) return "BATTLE_END";

      if (applied.item.effectType === "HEAL_HP") {
        setAnim({
          type: "HEAL",
          target: actor,
          partyIndex: applied.targetIndex,
        });
        playBattleSfx("chime", 0.6);
        await delay(700);
      } else if (applied.item.effectType === "BOOST_STAT") {
        setAnim({ type: "STAT_CHANGE", target: actor, direction: "UP" });
        playBattleSfx("confirm", 0.55);
        await delay(700);
      } else if (applied.item.effectType === "REVIVE") {
        setAnim({
          type: "REVIVE",
          target: actor,
          partyIndex: applied.targetIndex,
        });
        playBattleSfx("chime", 0.65);
        await delay(700);
      }

      setAnim(null);
      if (!(await showDialogue(seqId, applied.messages[1], waitForItemClick))) {
        return "BATTLE_END";
      }

      appendLog({
        turn: get().battle.turnNumber,
        actor,
        actionType: "ITEM",
        detail: applied.messages.join(" "),
        hpDelta: applied.hpDelta || undefined,
        itemId: applied.item.id,
        itemEffectType: applied.item.effectType,
        actorHpRatioBefore: hpRatioBefore,
        statChange: applied.statChange
          ? {
              target: actor,
              stat: applied.statChange.stat,
              delta: applied.statChange.delta,
            }
          : undefined,
      });

      return "CONTINUE";
    }

    // USE_MOVE
    const move = attacker.moves[action.moveIndex] ?? attacker.moves[0];
    if (!move) {
      return "CONTINUE";
    }

    // Decrement PP
    updateTrainer(actor, (tr) => {
      const nextParty = tr.party.map((mon, pIdx) => {
        if (pIdx !== tr.activePartyIndex) return mon;
        return {
          ...mon,
          moves: mon.moves.map((m, mIdx) =>
            mIdx === action.moveIndex
              ? { ...m, currentPp: Math.max(0, m.currentPp - 1) }
              : m
          ),
        };
      });
      return { ...tr, party: nextParty };
    });

    const prefix = actor === "NPC" ? "Foe " : "";
    if (
      !(await showDialogue(
        seqId,
        `${prefix}${attacker.name} used\n${move.name}!`,
        false
      ))
    ) {
      return "BATTLE_END";
    }

    // Attack animation
    setAnim({
      type: "ATTACK",
      actor,
      target: defenderSide,
      animationType: move.animationType,
    });
    playBattleSfx(move.category === "STATUS" ? "question" : "click", 0.6);
    await delay(550);
    if (isStale(seqId)) return "BATTLE_END";

    if (move.category !== "STATUS" && move.power > 0) {
      const { damage, effectivenessMessage } = calculateDamage(
        attacker,
        defender,
        move
      );

      setAnim({ type: "HIT_BLINK", target: defenderSide });
      playBattleSfx("error", 0.45);
      await delay(320);
      if (isStale(seqId)) return "BATTLE_END";

      const nextHp = Math.max(0, defender.currentHp - damage);
      updateTrainer(defenderSide, (tr) => {
        const nextParty = tr.party.map((mon, idx) =>
          idx === tr.activePartyIndex ? { ...mon, currentHp: nextHp } : mon
        );
        return { ...tr, party: nextParty };
      });

      // Wait for smooth HP bar drain
      await delay(650);
      setAnim(null);
      if (isStale(seqId)) return "BATTLE_END";

      const effMult = getTypeEffectiveness(move.type, defender.types).multiplier;
      appendLog({
        turn: get().battle.turnNumber,
        actor,
        actionType: "MOVE",
        detail: `${attacker.name} used ${move.name} (${damage} dmg)`,
        hpDelta: -damage,
        moveId: move.id,
        moveType: move.type,
        moveCategory: move.category,
        effectivenessMultiplier: effMult,
        actorHpRatioBefore:
          attacker.maxHp > 0 ? attacker.currentHp / attacker.maxHp : 0,
      });

      if (effectivenessMessage) {
        if (!(await showDialogue(seqId, effectivenessMessage, true))) {
          return "BATTLE_END";
        }
      }

      if (nextHp <= 0) {
        setAnim({ type: "FAINT", target: defenderSide });
        playBattleSfx("close", 0.55);
        await delay(620);
        if (isStale(seqId)) return "BATTLE_END";
        setAnim(null);

        updateTrainer(defenderSide, (tr) => {
          const nextParty = tr.party.map((mon, idx) =>
            idx === tr.activePartyIndex
              ? { ...resetPokemonStatStages(mon), isFainted: true, currentHp: 0 }
              : mon
          );
          return { ...tr, party: nextParty };
        });

        const faintPrefix = defenderSide === "NPC" ? "Foe " : "";
        await showDialogue(
          seqId,
          `${faintPrefix}${defender.name}\nfainted!`,
          true
        );
        if (isStale(seqId)) return "BATTLE_END";

        const updatedDefender =
          defenderSide === "PLAYER" ? get().battle.player : get().battle.npc;

        if (!hasAnyHealthyPokemon(updatedDefender)) {
          const winner: BattleSide = defenderSide === "NPC" ? "PLAYER" : "NPC";
          set((s) => ({
            battle: { ...s.battle, winner, phase: "BATTLE_END" },
          }));
          if (winner === "PLAYER") {
            playBattleSfx("chime", 0.7);
            if (
              !(await showDialogue(
                seqId,
                `${get().battle.player.name} defeated ${get().battle.npc.title}\n${get().battle.npc.name}!`,
                true
              ))
            ) {
              return "BATTLE_END";
            }
            await showDialogue(
              seqId,
              `${get().battle.player.name} won the battle!`,
              true
            );
          } else {
            playBattleSfx("error", 0.55);
            if (
              !(await showDialogue(
                seqId,
                `${get().battle.player.name} is out of usable\nPOKéMON!`,
                true
              ))
            ) {
              return "BATTLE_END";
            }
            await showDialogue(
              seqId,
              `${get().battle.npc.title} ${get().battle.npc.name} won the battle!`,
              true
            );
          }
          return "BATTLE_END";
        }

        if (defenderSide === "NPC") {
          const nextIdx = get().npcController.selectForcedSwitchIndex(
            get().battle
          );
          await executeSingleAction(seqId, "NPC", {
            type: "SWITCH_POKEMON",
            partyIndex: nextIdx,
          });
          return "NPC_FAINTED_REPLACED";
        } else {
          return "FORCED_PLAYER_SWITCH";
        }
      }
    }

    // Stat effect (on status moves or secondary effects)
    if (move.statEffect && Math.random() * 100 <= move.statEffect.chance) {
      const targetSide =
        move.statEffect.target === "SELF" ? actor : defenderSide;
      const targetTrainer =
        targetSide === "PLAYER" ? get().battle.player : get().battle.npc;
      const targetMon = getActivePokemon(targetTrainer);
      if (!targetMon.isFainted) {
        const { updatedPokemon, actualDelta, message } = applyStatStageChange(
          targetMon,
          move.statEffect.stat,
          move.statEffect.stages
        );

        if (actualDelta !== 0) {
          setAnim({
            type: "STAT_CHANGE",
            target: targetSide,
            direction: actualDelta > 0 ? "UP" : "DOWN",
          });
          playBattleSfx(actualDelta > 0 ? "confirm" : "back", 0.55);
          updateTrainer(targetSide, (tr) => ({
            ...tr,
            party: tr.party.map((mon, idx) =>
              idx === tr.activePartyIndex ? updatedPokemon : mon
            ),
          }));
          await delay(720);
          setAnim(null);
        } else {
          setAnim(null);
        }

        const msgPrefix = targetSide === "NPC" ? "Foe " : "";
        await showDialogue(seqId, `${msgPrefix}${message}`, true);

        if (move.category === "STATUS") {
          appendLog({
            turn: get().battle.turnNumber,
            actor,
            actionType: "MOVE",
            detail: `${attacker.name} used ${move.name}: ${message}`,
            moveId: move.id,
            moveType: move.type,
            moveCategory: move.category,
            actorHpRatioBefore:
              attacker.maxHp > 0 ? attacker.currentHp / attacker.maxHp : 0,
            statChange:
              actualDelta !== 0
                ? {
                    target: targetSide,
                    stat: move.statEffect.stat,
                    delta: actualDelta,
                  }
                : undefined,
          });
        }
      }
    } else {
      setAnim(null);
    }

    return "CONTINUE";
  };

  const runTurn = async (playerAction: BattleAction) => {
    const seqId = get().runSequenceId;
    const npcAction = get().npcController.selectAction(get().battle);
    const trace = get().npcController.getLastDecisionTrace?.() ?? null;
    const ordered = resolveTurnOrder(get().battle, playerAction, npcAction);

    set((s) => ({
      isAnimating: true,
      menuFeedback: null,
      lastNpcDecision: trace,
      battle: { ...s.battle, phase: "TURN_EXECUTION", selectedItemId: null },
    }));

    for (const step of ordered) {
      if (isStale(seqId)) return;

      // Brief FireRed trainer read callout when NPC executes a scouted Softmax outplay
      if (step.actor === "NPC" && trace?.outplayCallout) {
        const npcMon = getActivePokemon(get().battle.npc);
        if (!npcMon.isFainted) {
          playBattleSfx("question", 0.55);
          if (!(await showDialogue(seqId, trace.outplayCallout, false))) {
            return;
          }
        }
      }

      const outcome = await executeSingleAction(seqId, step.actor, step.action);
      if (outcome === "BATTLE_END") {
        set({ isAnimating: false });
        return;
      }
      if (outcome === "FORCED_PLAYER_SWITCH") {
        set((s) => ({
          isAnimating: false,
          battle: { ...s.battle, phase: "FORCED_SWITCH" },
        }));
        return;
      }
      if (outcome === "NPC_FAINTED_REPLACED") {
        break;
      }
    }

    if (isStale(seqId)) return;
    set((s) => ({
      isAnimating: false,
      battle: {
        ...s.battle,
        phase: "ACTION_SELECT",
        turnNumber: s.battle.turnNumber + 1,
        dialogueQueue: [],
        activeAnimation: null,
      },
    }));
  };

  return {
    battle: createDefaultBattleState(),
    npcController: defaultNpcController,
    lastNpcDecision: null,
    isAnimating: false,
    dialogueWaiting: false,
    dialogueSkipNonce: 0,
    typewriterBusy: false,
    menuFeedback: null,
    partyVfx: null,
    muted: false,
    runSequenceId: 0,
    enemySentOut: false,
    playerSentOut: false,

    setNpcController: (controller) => set({ npcController: controller }),
    setTypewriterBusy: (busy) => set({ typewriterBusy: busy }),
    clearMenuFeedback: () => set({ menuFeedback: null }),

    toggleMuted: () => {
      const next = !get().muted;
      setBattleAudioMuted(next);
      set({ muted: next });
    },

    initBattle: (initialState) => {
      resolvePendingDialogue();
      const nextSeq = get().runSequenceId + 1;
      set({
        battle: initialState ?? createDefaultBattleState(),
        lastNpcDecision: null,
        isAnimating: false,
        dialogueWaiting: false,
        typewriterBusy: false,
        menuFeedback: null,
        partyVfx: null,
        enemySentOut: false,
        playerSentOut: false,
        runSequenceId: nextSeq,
      });
    },

    startIntroSequence: async () => {
      const seqId = get().runSequenceId;
      const { npc, player } = get().battle;

      set({
        isAnimating: true,
        enemySentOut: false,
        playerSentOut: false,
      });

      setAnim({ type: "INTRO_SLIDE" });
      await delay(650);
      if (isStale(seqId)) return;
      setAnim(null);

      if (
        !(await showDialogue(
          seqId,
          `${npc.title} ${npc.name}\nwould like to battle!`,
          true
        ))
      ) {
        return;
      }

      set((s) => ({
        battle: { ...s.battle, phase: "SEND_OUT" },
      }));

      const enemyLead = getActivePokemon(npc);
      set({ enemySentOut: true });
      setAnim({ type: "SEND_OUT", actor: "NPC" });
      playBattleSfx("open", 0.55);
      await showDialogue(
        seqId,
        `${npc.title} ${npc.name} sent\nout ${enemyLead.name}!`,
        false
      );
      await delay(500);
      if (isStale(seqId)) return;
      setAnim(null);

      const playerLead = getActivePokemon(player);
      set({ playerSentOut: true });
      setAnim({ type: "SEND_OUT", actor: "PLAYER" });
      playBattleSfx("confirm", 0.6);
      await showDialogue(seqId, `Go! ${playerLead.name}!`, false);
      await delay(500);
      if (isStale(seqId)) return;
      setAnim(null);

      set((s) => ({
        isAnimating: false,
        battle: {
          ...s.battle,
          phase: "ACTION_SELECT",
          dialogueQueue: [],
        },
      }));
    },

    advanceDialogue: () => {
      if (get().typewriterBusy) {
        set((s) => ({ dialogueSkipNonce: s.dialogueSkipNonce + 1 }));
        return;
      }
      if (get().dialogueWaiting) {
        playBattleSfx("click", 0.4);
        resolvePendingDialogue();
      }
    },

    openPhase: (phase) => {
      if (get().isAnimating) return;
      playBattleSfx("click", 0.45);
      set((s) => ({
        menuFeedback: null,
        battle: { ...s.battle, phase },
      }));
    },

    goBack: () => {
      if (get().isAnimating) return;
      const phase = get().battle.phase;
      if (phase === "FORCED_SWITCH") {
        playBattleSfx("error", 0.5);
        return;
      }

      playBattleSfx("back", 0.45);
      if (phase === "ITEM_TARGET_SELECT") {
        set((s) => ({
          menuFeedback: null,
          battle: {
            ...s.battle,
            phase: "BAG_SELECT",
            selectedItemId: null,
          },
        }));
        return;
      }

      if (
        phase === "MOVE_SELECT" ||
        phase === "PARTY_SELECT" ||
        phase === "BAG_SELECT"
      ) {
        set((s) => ({
          menuFeedback: null,
          battle: {
            ...s.battle,
            phase: "ACTION_SELECT",
            selectedItemId: null,
          },
        }));
      }
    },

    attemptRun: async () => {
      if (get().isAnimating) return;
      const seqId = get().runSequenceId;
      playBattleSfx("error", 0.55);
      set((s) => ({
        isAnimating: true,
        battle: { ...s.battle, phase: "TURN_EXECUTION" },
      }));
      await showDialogue(
        seqId,
        "No! There's no running\nfrom a TRAINER battle!",
        true
      );
      if (isStale(seqId)) return;
      set((s) => ({
        isAnimating: false,
        battle: { ...s.battle, phase: "ACTION_SELECT", dialogueQueue: [] },
      }));
    },

    submitMove: async (moveIndex) => {
      if (get().isAnimating) return;
      const active = getActivePokemon(get().battle.player);
      const move = active.moves[moveIndex];
      if (!move || move.currentPp <= 0) {
        playBattleSfx("error", 0.55);
        return;
      }
      playBattleSfx("confirm", 0.5);
      await runTurn({ type: "USE_MOVE", moveIndex });
    },

    submitSwitch: async (partyIndex) => {
      if (get().isAnimating) return;
      const { battle, runSequenceId: seqId } = get();
      const target = battle.player.party[partyIndex];
      if (
        !target ||
        target.isFainted ||
        partyIndex === battle.player.activePartyIndex
      ) {
        playBattleSfx("error", 0.55);
        return;
      }

      playBattleSfx("confirm", 0.5);
      if (battle.phase === "FORCED_SWITCH") {
        set((s) => ({
          isAnimating: true,
          battle: { ...s.battle, phase: "TURN_EXECUTION" },
        }));
        await executeSingleAction(seqId, "PLAYER", {
          type: "SWITCH_POKEMON",
          partyIndex,
        });
        if (isStale(seqId)) return;
        set((s) => ({
          isAnimating: false,
          battle: {
            ...s.battle,
            phase: "ACTION_SELECT",
            turnNumber: s.battle.turnNumber + 1,
            dialogueQueue: [],
            activeAnimation: null,
          },
        }));
        return;
      }

      await runTurn({ type: "SWITCH_POKEMON", partyIndex });
    },

    selectBagItem: async (itemId) => {
      if (get().isAnimating) return;
      const { battle } = get();
      const item = battle.player.bag.find((i) => i.id === itemId);
      if (!item || item.quantity <= 0) {
        playBattleSfx("error", 0.55);
        return;
      }

      if (item.effectType === "BOOST_STAT") {
        const validation = validateItemUse(
          battle.player,
          itemId,
          battle.player.activePartyIndex
        );
        if (!validation.valid) {
          playBattleSfx("error", 0.6);
          set({ menuFeedback: validation.reason ?? "It won't have any effect." });
          return;
        }
        playBattleSfx("confirm", 0.55);
        await runTurn({
          type: "USE_ITEM",
          itemId,
          targetPartyIndex: battle.player.activePartyIndex,
        });
        return;
      }

      playBattleSfx("click", 0.5);
      set((s) => ({
        menuFeedback: null,
        battle: {
          ...s.battle,
          selectedItemId: itemId,
          phase: "ITEM_TARGET_SELECT",
        },
      }));
    },

    useSelectedItemOnTarget: async (partyIndex) => {
      if (get().isAnimating) return;
      const { battle, runSequenceId: seqId } = get();
      const itemId = battle.selectedItemId;
      if (!itemId) return;

      const validation = validateItemUse(battle.player, itemId, partyIndex);
      if (!validation.valid || !validation.item) {
        playBattleSfx("error", 0.6);
        set({ menuFeedback: validation.reason ?? "It won't have any effect." });
        return;
      }

      const item = validation.item;
      const isBenchTarget =
        item.effectType === "REVIVE" ||
        partyIndex !== battle.player.activePartyIndex;

      if (isBenchTarget) {
        const targetBefore = battle.player.party[partyIndex];
        const hpRatioBefore =
          targetBefore && targetBefore.maxHp > 0
            ? targetBefore.currentHp / targetBefore.maxHp
            : 0;
        // Apply immediately on Party card with shimmer/heal VFX, then return to arena for NPC turn
        const applied = applyItemEffect(battle.player, itemId, partyIndex);
        if (!applied) return;

        set({
          isAnimating: true,
          menuFeedback: applied.messages[1],
          partyVfx: {
            partyIndex,
            type: item.effectType === "REVIVE" ? "REVIVE" : "HEAL",
          },
        });
        playBattleSfx("chime", 0.65);

        updateTrainer("PLAYER", () => applied.updatedTrainer);
        await delay(850);
        if (isStale(seqId)) return;

        set({ partyVfx: null, menuFeedback: null });
        appendLog({
          turn: battle.turnNumber,
          actor: "PLAYER",
          actionType: "ITEM",
          detail: applied.messages.join(" "),
          hpDelta: applied.hpDelta || undefined,
          itemId: applied.item.id,
          itemEffectType: applied.item.effectType,
          actorHpRatioBefore: hpRatioBefore,
        });

        // Switch back to arena and let NPC execute its turn
        set((s) => ({
          battle: {
            ...s.battle,
            phase: "TURN_EXECUTION",
            selectedItemId: null,
          },
        }));

        await showDialogue(seqId, applied.messages[1], true);
        if (isStale(seqId)) return;

        const npcAction = get().npcController.selectAction(get().battle);
        const trace = get().npcController.getLastDecisionTrace?.() ?? null;
        set({ lastNpcDecision: trace });

        if (trace?.outplayCallout) {
          playBattleSfx("question", 0.55);
          if (!(await showDialogue(seqId, trace.outplayCallout, false))) {
            return;
          }
        }

        const outcome = await executeSingleAction(seqId, "NPC", npcAction);
        if (outcome === "BATTLE_END") {
          set({ isAnimating: false });
          return;
        }
        if (outcome === "FORCED_PLAYER_SWITCH") {
          set((s) => ({
            isAnimating: false,
            battle: { ...s.battle, phase: "FORCED_SWITCH" },
          }));
          return;
        }

        if (isStale(seqId)) return;
        set((s) => ({
          isAnimating: false,
          battle: {
            ...s.battle,
            phase: "ACTION_SELECT",
            turnNumber: s.battle.turnNumber + 1,
            dialogueQueue: [],
            activeAnimation: null,
          },
        }));
        return;
      }

      // Active Pokémon HEAL_HP runs through normal turn execution on the arena
      playBattleSfx("confirm", 0.55);
      await runTurn({
        type: "USE_ITEM",
        itemId,
        targetPartyIndex: partyIndex,
      });
    },

    debugDealDamage: (target, amount) => {
      if (get().isAnimating) return;
      updateTrainer(target, (tr) => {
        const nextParty = tr.party.map((mon, idx) => {
          if (idx !== tr.activePartyIndex) return mon;
          const nextHp = Math.max(0, mon.currentHp - amount);
          return {
            ...mon,
            currentHp: nextHp,
            isFainted: nextHp === 0,
            statStages:
              nextHp === 0 ? resetPokemonStatStages(mon).statStages : mon.statStages,
          };
        });
        return { ...tr, party: nextParty };
      });
      // Check if battle ended or forced switch is needed
      const nextState = get().battle;
      if (!hasAnyHealthyPokemon(nextState.npc)) {
        playBattleSfx("chime", 0.7);
        set((s) => ({
          dialogueWaiting: false,
          typewriterBusy: false,
          battle: {
            ...s.battle,
            winner: "PLAYER",
            phase: "BATTLE_END",
            dialogueQueue: [`${s.battle.player.name} won the battle!`],
          },
        }));
      } else if (!hasAnyHealthyPokemon(nextState.player)) {
        playBattleSfx("error", 0.55);
        set((s) => ({
          dialogueWaiting: false,
          typewriterBusy: false,
          battle: {
            ...s.battle,
            winner: "NPC",
            phase: "BATTLE_END",
            dialogueQueue: [
              `${s.battle.npc.title} ${s.battle.npc.name} won the battle!`,
            ],
          },
        }));
      } else if (
        target === "PLAYER" &&
        getActivePokemon(nextState.player).isFainted &&
        hasHealthyBenchPokemon(nextState.player)
      ) {
        set((s) => ({
          battle: { ...s.battle, phase: "FORCED_SWITCH" },
        }));
      }
    },

    debugFaintPokemon: (target, partyIndex) => {
      if (get().isAnimating) return;
      updateTrainer(target, (tr) => {
        const nextParty = tr.party.map((mon, idx) =>
          idx === partyIndex
            ? {
                ...resetPokemonStatStages(mon),
                currentHp: 0,
                isFainted: true,
              }
            : mon
        );
        return { ...tr, party: nextParty };
      });

      const nextState = get().battle;
      if (!hasAnyHealthyPokemon(nextState.npc)) {
        playBattleSfx("chime", 0.7);
        set((s) => ({
          dialogueWaiting: false,
          typewriterBusy: false,
          battle: {
            ...s.battle,
            winner: "PLAYER",
            phase: "BATTLE_END",
            dialogueQueue: [`${s.battle.player.name} won the battle!`],
          },
        }));
      } else if (!hasAnyHealthyPokemon(nextState.player)) {
        playBattleSfx("error", 0.55);
        set((s) => ({
          dialogueWaiting: false,
          typewriterBusy: false,
          battle: {
            ...s.battle,
            winner: "NPC",
            phase: "BATTLE_END",
            dialogueQueue: [
              `${s.battle.npc.title} ${s.battle.npc.name} won the battle!`,
            ],
          },
        }));
      } else if (
        target === "PLAYER" &&
        getActivePokemon(nextState.player).isFainted &&
        hasHealthyBenchPokemon(nextState.player)
      ) {
        set((s) => ({
          battle: { ...s.battle, phase: "FORCED_SWITCH" },
        }));
      }
    },

    debugModifyStatStage: (target, stat, delta) => {
      if (get().isAnimating) return;
      updateTrainer(target, (tr) => {
        const nextParty = tr.party.map((mon, idx) => {
          if (idx !== tr.activePartyIndex) return mon;
          return applyStatStageChange(mon, stat, delta).updatedPokemon;
        });
        return { ...tr, party: nextParty };
      });
    },
  };
});
