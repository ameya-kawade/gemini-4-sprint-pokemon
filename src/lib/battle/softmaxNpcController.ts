import {
  calculateDamage,
  getTypeEffectiveness,
  validateItemUse,
} from "@/lib/battle/battleEngine";
import type { INpcController } from "@/lib/battle/npcController";
import {
  getActivePokemon,
  getEffectiveStat,
} from "@/lib/battle/battleSelectors";
import type {
  BattleAction,
  BattleState,
  NpcDecisionTrace,
  PokemonInstance,
  SoftmaxCandidateDebug,
} from "@/types/battle";
import type {
  AstraDualStrategyPlan,
  PlayerBattleProfile,
} from "@/types/game";

export interface SoftmaxControllerConfig {
  temperature?: number;
  scoutedProfile?: PlayerBattleProfile | null;
  probingMode?: boolean;
  astraStrategyPlan?: AstraDualStrategyPlan | null;
  rng?: () => number;
}

interface ScoredCandidate {
  label: string;
  action: BattleAction;
  utility: number;
  reasonTag: string;
  outplayCallout?: string;
}

/**
 * Numerically stable temperature-scaled Softmax:
 * P(a_i) = exp((U_i - max_j U_j) / tau) / sum_k exp((U_k - max_j U_j) / tau)
 */
export function computeSoftmaxProbabilities(
  utilities: readonly number[],
  temperature: number
): number[] {
  if (utilities.length === 0) return [];
  if (utilities.length === 1) return [1];

  const tau = Math.max(0.08, temperature);
  const maxU = Math.max(...utilities);
  const exps = utilities.map((u) => Math.exp((u - maxU) / tau));
  const sumExp = exps.reduce((acc, v) => acc + v, 0);
  if (sumExp <= 0 || !Number.isFinite(sumExp)) {
    const uniform = 1 / utilities.length;
    return utilities.map(() => uniform);
  }
  return exps.map((v) => v / sumExp);
}

export function sampleIndexFromProbabilities(
  probabilities: readonly number[],
  rng: () => number = Math.random
): number {
  if (probabilities.length <= 1) return 0;
  const r = rng();
  let cumulative = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    cumulative += probabilities[i];
    if (r <= cumulative) {
      return i;
    }
  }
  return probabilities.length - 1;
}

function estimateMaxDamageAgainst(
  attacker: PokemonInstance,
  defender: PokemonInstance
): { maxDamage: number; maxEffectiveness: number } {
  let maxDamage = 0;
  let maxEffectiveness = 1;

  for (const move of attacker.moves) {
    if (move.category === "STATUS" || move.power <= 0 || move.currentPp <= 0) {
      continue;
    }
    const { damage } = calculateDamage(attacker, defender, move, 0.97);
    const { multiplier } = getTypeEffectiveness(move.type, defender.types);
    if (damage > maxDamage) {
      maxDamage = damage;
    }
    if (multiplier > maxEffectiveness) {
      maxEffectiveness = multiplier;
    }
  }

  return { maxDamage, maxEffectiveness };
}

function didNpcVoluntarilySwitchLastTurn(state: BattleState): boolean {
  const prevTurn = state.turnNumber - 1;
  if (prevTurn < 1) return false;
  return state.battleLog.some(
    (entry) =>
      entry.turn === prevTurn &&
      entry.actor === "NPC" &&
      entry.actionType === "SWITCH"
  );
}

export class AdaptiveSoftmaxNpcController implements INpcController {
  private baseTemperature: number;
  private profile: PlayerBattleProfile | null;
  private probingMode: boolean;
  private astraPlan: AstraDualStrategyPlan | null;
  private activeStrategyMode: "COUNTER" | "VERSATILE" = "COUNTER";
  private rng: () => number;
  private lastTrace: NpcDecisionTrace | null = null;

  constructor(config: SoftmaxControllerConfig = {}) {
    this.baseTemperature = config.temperature ?? 0.38;
    this.profile = config.scoutedProfile ?? null;
    this.probingMode = Boolean(config.probingMode);
    this.astraPlan = config.astraStrategyPlan ?? null;
    this.activeStrategyMode = "COUNTER";
    this.rng = config.rng ?? Math.random;
  }

  getActiveStrategyMode(): "COUNTER" | "VERSATILE" {
    return this.activeStrategyMode;
  }

  setAstraStrategyPlan(plan: AstraDualStrategyPlan | null | undefined): void {
    this.astraPlan = plan ?? null;
    this.activeStrategyMode = "COUNTER";
  }

  setScoutedProfile(profile: PlayerBattleProfile | null | undefined): void {
    this.profile = profile ?? null;
  }

  setTemperature(temp: number): void {
    this.baseTemperature = temp;
  }

  getLastDecisionTrace(): NpcDecisionTrace | null {
    return this.lastTrace;
  }

  selectAction(state: BattleState): BattleAction {
    const npcTrainer = state.npc;
    const playerTrainer = state.player;
    const npcActive = getActivePokemon(npcTrainer);
    const playerActive = getActivePokemon(playerTrainer);
    const profile = this.profile;

    const trainerLabel = `${npcTrainer.title} ${npcTrainer.name}`;
    const npcHpRatio =
      npcActive.maxHp > 0 ? npcActive.currentHp / npcActive.maxHp : 0;
    const playerHpRatio =
      playerActive.maxHp > 0 ? playerActive.currentHp / playerActive.maxHp : 0;

    const npcSpeed = getEffectiveStat(npcActive, "spd");
    const playerSpeed = getEffectiveStat(playerActive, "spd");
    const npcFaster = npcSpeed >= playerSpeed;

    const {
      maxDamage: expectedIncomingMax,
      maxEffectiveness: incomingWeaknessMult,
    } = estimateMaxDamageAgainst(playerActive, npcActive);
    const incomingMaxRatio =
      npcActive.maxHp > 0 ? expectedIncomingMax / npcActive.maxHp : 0;

    const switchedLastTurn = didNpcVoluntarilySwitchLastTurn(state);

    // Strategy-probing telemetry signals (used when probingMode === true, e.g., Trainer Milo)
    const playerLogEntries = state.battleLog.filter((e) => e.actor === "PLAYER");
    const observedPlayerTurns = playerLogEntries.length;
    const playerItemsUsedSoFar = playerLogEntries.filter(
      (e) => e.actionType === "ITEM"
    ).length;
    const revealedSpeciesSet = new Set<string>();
    if (playerTrainer.party[0]) {
      revealedSpeciesSet.add(playerTrainer.party[0].name);
    }
    revealedSpeciesSet.add(playerActive.name);
    for (const entry of playerLogEntries) {
      if (entry.actionType === "SWITCH" && entry.switchedSpecies) {
        revealedSpeciesSet.add(entry.switchedSpecies);
      }
    }
    const revealedPlayerSpeciesCount = revealedSpeciesSet.size;

    // Evaluate Astra's mid-battle threshold switch (Plan A: COUNTER -> Plan B: VERSATILE)
    let justFlippedToVersatile = false;
    if (
      this.astraPlan &&
      this.activeStrategyMode === "COUNTER" &&
      state.turnNumber >= 2
    ) {
      const sumHp = (party: typeof npcTrainer.party) =>
        party.reduce(
          (acc, m) => ({
            cur: acc.cur + Math.max(0, m.currentHp),
            max: acc.max + Math.max(0, m.maxHp),
          }),
          { cur: 0, max: 0 }
        );
      const npcTotals = sumHp(npcTrainer.party);
      const playerTotals = sumHp(playerTrainer.party);
      const npcTeamHpRatio =
        npcTotals.max > 0 ? npcTotals.cur / npcTotals.max : 0;
      const playerTeamHpRatio =
        playerTotals.max > 0 ? playerTotals.cur / playerTotals.max : 0;

      const leadFaintedEarly =
        state.turnNumber <= 4 && Boolean(npcTrainer.party[0]?.isFainted);
      const heavyHpDeficit =
        npcTeamHpRatio <= 0.62 && playerTeamHpRatio - npcTeamHpRatio >= 0.14;

      let cleverSignals = 0;
      for (const entry of playerLogEntries) {
        if (
          entry.actionType === "MOVE" &&
          (entry.effectivenessMultiplier ?? 1) >= 2
        ) {
          cleverSignals += 1;
        } else if (entry.actionType === "SWITCH") {
          cleverSignals += 1;
        } else if (
          (entry.actionType === "MOVE" && entry.moveCategory === "STATUS") ||
          (entry.actionType === "ITEM" && entry.itemEffectType === "BOOST_STAT")
        ) {
          cleverSignals += 1;
        }
      }

      const activePrimaryType = npcActive.types[0]?.toUpperCase() ?? "NORMAL";
      const playerResistsActive =
        getTypeEffectiveness(activePrimaryType, playerActive.types).multiplier <=
        0.5;
      if (incomingWeaknessMult >= 2 && playerResistsActive) {
        cleverSignals += 2;
      }

      if (leadFaintedEarly || heavyHpDeficit || cleverSignals >= 2) {
        this.activeStrategyMode = "VERSATILE";
        justFlippedToVersatile = true;
      }
    }

    const activePlan = this.astraPlan;
    const isVersatileMode = Boolean(
      activePlan && this.activeStrategyMode === "VERSATILE"
    );
    const isCounterMode = Boolean(
      activePlan && this.activeStrategyMode === "COUNTER"
    );

    const candidates: ScoredCandidate[] = [];

    // Pre-check whether NPC already has a guaranteed safe KO on the board
    let hasGuaranteedKo = false;
    npcActive.moves.forEach((move) => {
      if (move.category !== "STATUS" && move.power > 0 && move.currentPp > 0) {
        const { damage } = calculateDamage(npcActive, playerActive, move, 0.94);
        if (
          damage >= playerActive.currentHp &&
          (npcFaster || expectedIncomingMax < npcActive.currentHp)
        ) {
          hasGuaranteedKo = true;
        }
      }
    });

    // 1. Score all legal Moves (Offensive + Stat-Based Setup/Debuff)
    npcActive.moves.forEach((move, moveIndex) => {
      if (move.currentPp <= 0) return;

      if (move.category !== "STATUS" && move.power > 0) {
        const { damage } = calculateDamage(npcActive, playerActive, move, 0.96);
        const { multiplier } = getTypeEffectiveness(
          move.type,
          playerActive.types
        );

        if (multiplier === 0) {
          candidates.push({
            label: `MOVE: ${move.name}`,
            action: { type: "USE_MOVE", moveIndex },
            utility: -6.0,
            reasonTag: "Immune (0x)",
          });
          return;
        }

        const dmgFraction =
          damage / Math.max(1, playerActive.maxHp);
        let utility = dmgFraction * 3.4;
        let reasonTag =
          multiplier > 1
            ? `Super Effective (${multiplier}x)`
            : multiplier < 1
              ? `Resisted (${multiplier}x)`
              : "Neutral Attack";
        let outplayCallout: string | undefined;

        if (multiplier > 1) {
          utility += 0.75;
          if (isCounterMode && activePlan) {
            utility += activePlan.counterStrategy.aggressionBoost;
          }
        } else if (multiplier < 1) {
          utility -= 0.9;
        }

        // VERSATILE mode rewards reliable neutral/super-effective coverage over baitable reads
        if (isVersatileMode && activePlan && multiplier >= 1 && move.accuracy >= 95) {
          utility += activePlan.versatileStrategy.neutralCoverageBoost;
          if (multiplier === 1) {
            reasonTag = "Versatile: Safe Coverage";
          }
        }

        // Accuracy consideration
        utility -= ((100 - move.accuracy) / 100) * 0.6;

        // Secondary stat proc value
        if (move.statEffect && move.statEffect.chance >= 10) {
          utility += 0.25;
        }

        // KO Finisher priority (tempered slightly in Milo's probing opening turns)
        if (damage >= playerActive.currentHp) {
          if (this.probingMode && observedPlayerTurns < 2 && state.turnNumber <= 2) {
            utility += 0.9;
            reasonTag = "Hold Back KO (Probing)";
          } else {
            utility += npcFaster ? 4.2 : 2.8;
            reasonTag = npcFaster ? "Fast KO Finisher" : "KO Finisher";
          }
        }

        // PROBE 2: Controlled chip into 18%-48% HP to observe player's heal threshold
        if (
          this.probingMode &&
          state.turnNumber <= 4 &&
          damage < playerActive.currentHp &&
          playerActive.maxHp > 0
        ) {
          const postHitRatio =
            (playerActive.currentHp - damage) / playerActive.maxHp;
          if (postHitRatio >= 0.18 && postHitRatio <= 0.48) {
            utility += 1.35;
            reasonTag = "Probe: Test Heal Threshold";
            outplayCallout = `${trainerLabel} chips carefully\nto gauge your heal timing!`;
          }
        }

        // OUTPLAY: Switch-Read Coverage Hit against frequent switchers
        const primaryType = npcActive.types[0]?.toUpperCase();
        const playerWeakToNpcStab =
          primaryType &&
          getTypeEffectiveness(primaryType, playerActive.types).multiplier > 1;
        if (
          profile &&
          profile.switchRate >= 0.2 &&
          playerWeakToNpcStab &&
          move.type.toUpperCase() !== primaryType &&
          multiplier >= 1 &&
          move.power >= 50 &&
          !hasGuaranteedKo
        ) {
          utility += 1.65;
          reasonTag = "Outplay: Switch-Read Coverage";
          outplayCallout = `${trainerLabel} predicted\nyour switch!`;
        }

        candidates.push({
          label: `MOVE: ${move.name}`,
          action: { type: "USE_MOVE", moveIndex },
          utility,
          reasonTag,
          outplayCallout,
        });
        return;
      }

      // Stat-Based Status Moves (GROWTH, BULK UP, AGILITY, SMOKESCREEN, TAIL WHIP, GROWL)
      if (move.statEffect) {
        const isSelfBuff = move.statEffect.target === "SELF";
        const stageOwner = isSelfBuff ? npcActive : playerActive;
        const currentStage = stageOwner.statStages[move.statEffect.stat];

        const capped =
          (isSelfBuff && currentStage >= 3) ||
          (!isSelfBuff && currentStage <= -3);

        if (capped || hasGuaranteedKo) {
          candidates.push({
            label: `SETUP: ${move.name}`,
            action: { type: "USE_MOVE", moveIndex },
            utility: -4.0,
            reasonTag: hasGuaranteedKo ? "Skip Setup (KO Ready)" : "Stat Capped",
          });
          return;
        }

        let utility = 0.4;
        let reasonTag = isSelfBuff ? "Stat Boost Setup" : "Tactical Debuff";
        let outplayCallout: string | undefined;

        if (
          npcHpRatio > 0.62 &&
          incomingMaxRatio < 0.45 &&
          Math.abs(currentStage) < 2
        ) {
          utility = 2.25;
          reasonTag = "Safe Setup Window";
        } else if (npcHpRatio < 0.38 || incomingMaxRatio >= 0.65) {
          utility = -3.2;
          reasonTag = "Too Dangerous to Setup";
        }

        // OUTPLAY: Punish Potion-Staller on their habitual heal threshold
        if (
          profile &&
          isSelfBuff &&
          (profile.archetype === "POTION_STALLER" ||
            profile.itemUseRate >= 0.22) &&
          playerHpRatio > 0 &&
          playerHpRatio <= Math.min(0.48, profile.avgHealHpThreshold + 0.12) &&
          npcHpRatio > 0.45
        ) {
          utility += 2.55;
          reasonTag = "Outplay: Heal-Read Setup";
          outplayCallout = `${trainerLabel} read your\nPotion habit and set up!`;
        }

        // PROBE 1: Test opening tempo with debuffs/setup on early turns
        if (
          this.probingMode &&
          state.turnNumber <= 2 &&
          npcHpRatio > 0.65 &&
          incomingMaxRatio < 0.55
        ) {
          utility += 1.45;
          reasonTag = "Probe: Test Opening Tempo";
          outplayCallout = `${trainerLabel} hangs back politely\nto read your opening style!`;
        }

        // PROBE 2b: Bait potion response when player sits low with 0 items used
        if (
          this.probingMode &&
          state.turnNumber <= 4 &&
          playerHpRatio >= 0.15 &&
          playerHpRatio <= 0.45 &&
          playerItemsUsedSoFar === 0 &&
          npcHpRatio > 0.55 &&
          incomingMaxRatio < 0.45
        ) {
          utility += 1.5;
          reasonTag = "Probe: Bait Potion Response";
          outplayCallout = `${trainerLabel} left an opening\nto test your recovery habit!`;
        }

        // VERSATILE mode values attack/accuracy debuffs to minimize incoming damage
        if (
          isVersatileMode &&
          !isSelfBuff &&
          npcHpRatio > 0.5 &&
          currentStage > -2
        ) {
          utility += 1.25;
          reasonTag = "Versatile: Damage Control";
        }

        // OUTPLAY: Accuracy / Attack denial vs HYPER_AGGRO
        if (
          profile &&
          !isSelfBuff &&
          profile.archetype === "HYPER_AGGRO" &&
          npcHpRatio > 0.55 &&
          currentStage > -2
        ) {
          utility += 1.25;
          reasonTag = "Outplay: Anti-Aggro Denial";
          outplayCallout = `${trainerLabel} disrupted\nyour all-out rush!`;
        }

        candidates.push({
          label: `SETUP: ${move.name}`,
          action: { type: "USE_MOVE", moveIndex },
          utility,
          reasonTag,
          outplayCallout,
        });
      }
    });

    // 2. Score all legal Bag Items (POTION, SUPER POTION, REVIVE, X-Items)
    for (const item of npcTrainer.bag) {
      if (item.quantity <= 0) continue;

      if (item.effectType === "HEAL_HP") {
        const activeIdx = npcTrainer.activePartyIndex;
        if (!validateItemUse(npcTrainer, item.id, activeIdx).valid) continue;

        const healAmt = item.healAmount ?? 20;
        const postHealHp = Math.min(
          npcActive.maxHp,
          npcActive.currentHp + healAmt
        );
        const survivesNextHit = postHealHp > expectedIncomingMax * 1.05;

        let utility = -3.8;
        let reasonTag = "Unneeded Heal";

        const healThreshold =
          isVersatileMode && activePlan
            ? activePlan.versatileStrategy.earlyHealThreshold
            : 0.45;
        if (
          npcHpRatio <= healThreshold &&
          npcHpRatio >= 0.1 &&
          survivesNextHit &&
          !hasGuaranteedKo
        ) {
          const deficit = npcActive.maxHp - npcActive.currentHp;
          const efficiencyBonus =
            healAmt >= 50 && deficit >= 28
              ? 0.45
              : healAmt <= 25 && deficit <= 24
                ? 0.25
                : 0;
          utility = 3.2 + efficiencyBonus;
          reasonTag = isVersatileMode
            ? "Versatile: Early Survival Heal"
            : "Clutch Potion Recovery";
        } else if (npcHpRatio <= healThreshold && !survivesNextHit) {
          utility = -2.8;
          reasonTag = "Skip Heal (Outdamaged)";
        }

        candidates.push({
          label: `ITEM: ${item.name} (${npcActive.name})`,
          action: {
            type: "USE_ITEM",
            itemId: item.id,
            targetPartyIndex: activeIdx,
          },
          utility,
          reasonTag,
        });
      } else if (item.effectType === "REVIVE") {
        npcTrainer.party.forEach((mon, partyIdx) => {
          if (!mon.isFainted) return;
          if (!validateItemUse(npcTrainer, item.id, partyIdx).valid) return;

          const canTankTurn = expectedIncomingMax < npcActive.currentHp * 0.72;
          const { maxEffectiveness: revivedOffense } = estimateMaxDamageAgainst(
            mon,
            playerActive
          );
          const aceBonus = mon.level >= 15 ? 0.45 : 0;
          const matchupBonus = revivedOffense > 1 ? 0.55 : 0;

          const utility =
            canTankTurn && !hasGuaranteedKo
              ? 2.85 + aceBonus + matchupBonus
              : -2.6;

          candidates.push({
            label: `ITEM: ${item.name} (${mon.name})`,
            action: {
              type: "USE_ITEM",
              itemId: item.id,
              targetPartyIndex: partyIdx,
            },
            utility,
            reasonTag: canTankTurn
              ? "Clutch Teammate Revive"
              : "Too Risky to Revive",
          });
        });
      } else if (item.effectType === "BOOST_STAT" && item.statEffect) {
        const activeIdx = npcTrainer.activePartyIndex;
        if (!validateItemUse(npcTrainer, item.id, activeIdx).valid) continue;

        const currentStage = npcActive.statStages[item.statEffect.stat];
        let utility =
          npcHpRatio > 0.68 && currentStage === 0 && !hasGuaranteedKo
            ? 1.75
            : -2.6;
        let reasonTag = `X-Item Boost (${item.name})`;
        let outplayCallout: string | undefined;

        if (
          this.probingMode &&
          item.id === "x-defense" &&
          state.turnNumber <= 2 &&
          npcHpRatio > 0.65 &&
          incomingMaxRatio < 0.55
        ) {
          utility += 1.45;
          reasonTag = "Probe: Test Opening Tempo";
          outplayCallout = `${trainerLabel} hangs back politely\nto read your opening style!`;
        } else if (
          this.probingMode &&
          item.id === "x-defense" &&
          state.turnNumber <= 4 &&
          playerHpRatio >= 0.15 &&
          playerHpRatio <= 0.45 &&
          playerItemsUsedSoFar === 0 &&
          npcHpRatio > 0.55 &&
          incomingMaxRatio < 0.45
        ) {
          utility += 1.5;
          reasonTag = "Probe: Bait Potion Response";
          outplayCallout = `${trainerLabel} left an opening\nto test your recovery habit!`;
        }

        if (
          isVersatileMode &&
          item.id === "x-defense" &&
          npcHpRatio > 0.5 &&
          currentStage < 2 &&
          !hasGuaranteedKo
        ) {
          utility += 1.25;
          reasonTag = "Versatile: Damage Control";
        }

        if (
          profile &&
          item.id === "x-defense" &&
          profile.physicalRatio >= 0.58 &&
          npcHpRatio > 0.58 &&
          currentStage < 2 &&
          !hasGuaranteedKo
        ) {
          utility += 1.65;
          reasonTag = "Outplay: Wall Physical Style";
          outplayCallout = `${trainerLabel} braced against\nyour physical attacks!`;
        } else if (
          profile &&
          (item.id === "x-attack" || item.id === "x-sp-atk") &&
          profile.archetype === "POTION_STALLER" &&
          npcHpRatio > 0.58 &&
          currentStage < 2 &&
          !hasGuaranteedKo
        ) {
          utility += 1.6;
          reasonTag = "Outplay: Break Potion Stall";
          outplayCallout = `${trainerLabel} boosted power\nto break your stall!`;
        }

        candidates.push({
          label: `ITEM: ${item.name}`,
          action: {
            type: "USE_ITEM",
            itemId: item.id,
            targetPartyIndex: activeIdx,
          },
          utility,
          reasonTag,
          outplayCallout,
        });
      }
    }

    // 3. Score all legal Tactical Switches (Defensive & Predictive Read Pivots)
    npcTrainer.party.forEach((benchMon, partyIndex) => {
      if (
        partyIndex === npcTrainer.activePartyIndex ||
        benchMon.isFainted ||
        benchMon.currentHp <= 0
      ) {
        return;
      }

      const benchHpRatio =
        benchMon.maxHp > 0 ? benchMon.currentHp / benchMon.maxHp : 0;
      const { maxEffectiveness: benchIncomingMult } = estimateMaxDamageAgainst(
        playerActive,
        benchMon
      );
      const { maxEffectiveness: benchOffenseMult } = estimateMaxDamageAgainst(
        benchMon,
        playerActive
      );

      let utility = -1.9;
      let reasonTag = "Neutral Switch";
      let outplayCallout: string | undefined;

      if (
        incomingWeaknessMult >= 2 &&
        benchIncomingMult <= 0.5 &&
        benchHpRatio >= 0.45 &&
        !hasGuaranteedKo
      ) {
        utility = 3.05;
        reasonTag = "Defensive Resist Pivot";
      } else if (
        incomingWeaknessMult >= 2 &&
        benchOffenseMult >= 2 &&
        benchIncomingMult <= 1 &&
        benchHpRatio >= 0.55 &&
        !hasGuaranteedKo
      ) {
        utility = 2.25;
        reasonTag = "Counter-Matchup Pivot";
      }

      // OUTPLAY: Proactive resist pivot reading player's scouted dominant move type
      if (profile && !switchedLastTurn && !hasGuaranteedKo && benchHpRatio >= 0.45) {
        const domType = profile.dominantMoveType.toUpperCase();
        const domShare = profile.moveTypeDistribution[domType] ?? 0;
        const activeMultVsDom = getTypeEffectiveness(
          domType,
          npcActive.types
        ).multiplier;
        const benchMultVsDom = getTypeEffectiveness(
          domType,
          benchMon.types
        ).multiplier;

        if (domShare >= 0.5 && activeMultVsDom >= 2 && benchMultVsDom <= 0.5) {
          utility = Math.max(utility, 1.4) + 1.85;
          reasonTag = `Outplay: Read ${domType} Pivot`;
          outplayCallout = `${trainerLabel} anticipated your\n${domType} attack and pivoted!`;
        }
      }

      // VERSATILE mode: proactive damage-minimizing pivot when threatened
      if (
        isVersatileMode &&
        activePlan &&
        !switchedLastTurn &&
        !hasGuaranteedKo &&
        benchHpRatio >= 0.4 &&
        (incomingMaxRatio >= 0.4 || incomingWeaknessMult >= 2) &&
        benchIncomingMult <= 1
      ) {
        const isSafePivotMon = benchMon.name
          .toLowerCase()
          .includes(activePlan.versatileStrategy.safePivotSlug.toLowerCase());
        utility =
          Math.max(utility, 2.0) +
          activePlan.versatileStrategy.damageMinimizationBoost +
          (isSafePivotMon ? 0.55 : 0);
        reasonTag = "Versatile: Minimize Damage Pivot";
      }

      // PROBE 3: Force bench/move reveal by pivoting into a resist/immunity when < 2 species revealed
      if (
        this.probingMode &&
        state.turnNumber >= 2 &&
        state.turnNumber <= 5 &&
        !switchedLastTurn &&
        revealedPlayerSpeciesCount < 2 &&
        benchHpRatio >= 0.6
      ) {
        const playerPrimaryType = playerActive.types[0]?.toUpperCase() ?? "NORMAL";
        const benchMultVsPrimary = getTypeEffectiveness(
          playerPrimaryType,
          benchMon.types
        ).multiplier;
        if (benchMultVsPrimary <= 0.5) {
          utility = Math.max(utility, 2.75);
          reasonTag = "Probe: Force Bench/Move Reveal";
          outplayCallout = `${trainerLabel} pivoted to see how\nyou answer a tough matchup!`;
        }
      }

      if (switchedLastTurn) {
        utility -= 4.5;
        reasonTag = "Cooldown (Switched Last Turn)";
        outplayCallout = undefined;
      }

      candidates.push({
        label: `SWITCH: ${benchMon.name}`,
        action: { type: "SWITCH_POKEMON", partyIndex },
        utility,
        reasonTag,
        outplayCallout,
      });
    });

    // Fallback safety if all moves are out of PP and no bench/items exist
    if (candidates.length === 0) {
      return { type: "USE_MOVE", moveIndex: 0 };
    }

    // Sharpen temperature slightly when trainer has scouted the player's profile or holds an Astra plan
    const effectiveTemp = activePlan
      ? isVersatileMode
        ? activePlan.versatileStrategy.temperature
        : activePlan.counterStrategy.temperature
      : profile
        ? Math.max(0.18, this.baseTemperature * 0.78)
        : this.baseTemperature;

    const probabilities = computeSoftmaxProbabilities(
      candidates.map((c) => c.utility),
      effectiveTemp
    );
    const pickedIdx = sampleIndexFromProbabilities(probabilities, this.rng);
    const chosen = candidates[pickedIdx];

    const switchCallout =
      justFlippedToVersatile && activePlan
        ? `Leader Astra adapted!\nSwitching to ${activePlan.versatileStrategy.name}!`
        : undefined;

    const debugCandidates: SoftmaxCandidateDebug[] = candidates
      .map((c, idx) => ({
        label: c.label,
        action: c.action,
        utility: Math.round(c.utility * 100) / 100,
        probability: Math.round(probabilities[idx] * 1000) / 1000,
        reasonTag: c.reasonTag,
        outplayCallout: switchCallout ?? c.outplayCallout,
      }))
      .sort((a, b) => b.probability - a.probability);

    this.lastTrace = {
      turn: state.turnNumber,
      temperature: Math.round(effectiveTemp * 100) / 100,
      usedScoutingProfile: Boolean(profile),
      archetypeCountered: profile?.archetype,
      strategyMode: activePlan ? this.activeStrategyMode : undefined,
      strategyName: activePlan
        ? isVersatileMode
          ? activePlan.versatileStrategy.name
          : activePlan.counterStrategy.name
        : undefined,
      chosenLabel: chosen.label,
      chosenProbability:
        Math.round(probabilities[pickedIdx] * 1000) / 1000,
      outplayTag:
        justFlippedToVersatile && activePlan
          ? `Switch -> ${activePlan.versatileStrategy.name}`
          : chosen.reasonTag.startsWith("Outplay:") ||
              chosen.reasonTag.startsWith("Probe:") ||
              chosen.reasonTag.startsWith("Versatile:")
            ? chosen.reasonTag
            : undefined,
      outplayCallout: switchCallout ?? chosen.outplayCallout,
      candidates: debugCandidates.slice(0, 6),
    };

    return chosen.action;
  }

  selectForcedSwitchIndex(state: BattleState): number {
    const npcTrainer = state.npc;
    const playerActive = getActivePokemon(state.player);
    const profile = this.profile;

    const validBench: Array<{ idx: number; utility: number }> = [];

    npcTrainer.party.forEach((mon, idx) => {
      if (idx === npcTrainer.activePartyIndex || mon.isFainted || mon.currentHp <= 0) {
        return;
      }

      const { maxEffectiveness: offenseMult } = estimateMaxDamageAgainst(
        mon,
        playerActive
      );
      const { maxEffectiveness: defenseMult } = estimateMaxDamageAgainst(
        playerActive,
        mon
      );

      let score = 0;
      if (offenseMult >= 2) score += 2.2;
      else if (offenseMult < 1) score -= 1.0;

      if (defenseMult <= 0.5) score += 1.8;
      else if (defenseMult >= 2) score -= 1.8;

      if (profile) {
        const domMult = getTypeEffectiveness(
          profile.dominantMoveType,
          mon.types
        ).multiplier;
        if (domMult <= 0.5) score += 1.2;
        else if (domMult >= 2) score -= 1.0;
      }

      score += (mon.currentHp / Math.max(1, mon.maxHp)) * 0.6;
      validBench.push({ idx, utility: score });
    });

    if (validBench.length === 0) return 0;
    if (validBench.length === 1) return validBench[0].idx;

    const probs = computeSoftmaxProbabilities(
      validBench.map((b) => b.utility),
      0.25
    );
    const chosen = sampleIndexFromProbabilities(probs, this.rng);
    return validBench[chosen].idx;
  }
}
