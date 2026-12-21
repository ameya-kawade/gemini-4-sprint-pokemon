import type { BattleState } from "@/types/battle";
import type {
  ElementType,
  PlayerBattleArchetype,
  PlayerBattleProfile,
} from "@/types/game";

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function classifyArchetype(params: {
  totalItemsUsed: number;
  itemUseRate: number;
  statusSetupRatio: number;
  switchRate: number;
  dominantShare: number;
  physicalRatio: number;
  specialRatio: number;
  totalTurns: number;
}): PlayerBattleArchetype {
  const {
    totalItemsUsed,
    itemUseRate,
    statusSetupRatio,
    switchRate,
    dominantShare,
    physicalRatio,
    specialRatio,
    totalTurns,
  } = params;

  if (totalItemsUsed >= 2 || itemUseRate >= 0.25) {
    return "POTION_STALLER";
  }
  if (statusSetupRatio >= 0.28) {
    return "SETUP_SWEEPER";
  }
  if (switchRate >= 0.22) {
    return "TACTICAL_PIVOT";
  }
  if (dominantShare >= 0.65 && totalTurns >= 3) {
    return "TYPE_SPECIALIST";
  }
  if (physicalRatio + specialRatio >= 0.85 && totalItemsUsed === 0 && totalTurns >= 2) {
    return "HYPER_AGGRO";
  }
  return "BALANCED";
}

function buildProfileSummary(profile: {
  archetype: PlayerBattleArchetype;
  dominantMoveType: string;
  dominantShare: number;
  totalItemsUsed: number;
  avgHealHpThreshold: number;
  switchRate: number;
  revealedSpecies: string[];
}): string {
  const pct = Math.round(profile.dominantShare * 100);
  const healPct = Math.round(profile.avgHealHpThreshold * 100);
  const itemPart =
    profile.totalItemsUsed > 0
      ? `${profile.totalItemsUsed} item(s) used (heals ~${healPct}% HP)`
      : "0 items used";
  const switchPart =
    profile.switchRate > 0
      ? `, switch rate ${Math.round(profile.switchRate * 100)}%`
      : "";
  return `${profile.archetype} — favors ${profile.dominantMoveType} moves (${pct}%), ${itemPart}${switchPart}. Revealed: ${profile.revealedSpecies.join(", ")}.`;
}

/**
 * Analyzes a finished BattleState to extract the player's combat habits.
 * Epistemically respects hidden information: only Pokémon that actually
 * appeared on the field (lead + switched-in species) are recorded.
 */
export function analyzePlayerBattle(
  battle: BattleState,
  timestamp: string
): PlayerBattleProfile {
  const playerEntries = battle.battleLog.filter((e) => e.actor === "PLAYER");
  const totalTurns = Math.max(1, playerEntries.length);

  const revealedSet = new Set<string>();
  if (battle.player.party[0]) {
    revealedSet.add(battle.player.party[0].name);
  }
  const activeAtEnd = battle.player.party[battle.player.activePartyIndex];
  if (activeAtEnd) {
    revealedSet.add(activeAtEnd.name);
  }

  const moveCounts: Record<string, number> = {};
  let moveTotal = 0;
  let physicalCount = 0;
  let specialCount = 0;
  let statusCount = 0;

  let itemCount = 0;
  const healThresholds: number[] = [];
  let switchCount = 0;

  for (const entry of playerEntries) {
    if (entry.actionType === "MOVE") {
      moveTotal += 1;
      const mType = (entry.moveType ?? "NORMAL").toUpperCase();
      moveCounts[mType] = (moveCounts[mType] ?? 0) + 1;

      if (entry.moveCategory === "PHYSICAL") physicalCount += 1;
      else if (entry.moveCategory === "SPECIAL") specialCount += 1;
      else if (entry.moveCategory === "STATUS") statusCount += 1;
    } else if (entry.actionType === "ITEM") {
      itemCount += 1;
      if (
        entry.itemEffectType === "HEAL_HP" &&
        typeof entry.actorHpRatioBefore === "number"
      ) {
        healThresholds.push(entry.actorHpRatioBefore);
      }
    } else if (entry.actionType === "SWITCH") {
      switchCount += 1;
      if (entry.switchedSpecies) {
        revealedSet.add(entry.switchedSpecies);
      }
    }
  }

  const fallbackLeadType =
    battle.player.party[0]?.types[0]?.toUpperCase() ?? "FIRE";

  const moveTypeDistribution: Record<string, number> = {};
  if (moveTotal > 0) {
    for (const [mType, count] of Object.entries(moveCounts)) {
      moveTypeDistribution[mType] = round3(count / moveTotal);
    }
  } else {
    moveTypeDistribution[fallbackLeadType] = 1;
  }

  let dominantMoveType = fallbackLeadType;
  let dominantShare = 0;
  for (const [mType, prob] of Object.entries(moveTypeDistribution)) {
    if (prob > dominantShare) {
      dominantShare = prob;
      dominantMoveType = mType;
    }
  }

  const denomMoves = Math.max(1, moveTotal);
  const physicalRatio = round3(physicalCount / denomMoves);
  const specialRatio = round3(specialCount / denomMoves);
  const statusSetupRatio = round3(statusCount / denomMoves);
  const itemUseRate = round3(itemCount / totalTurns);
  const switchRate = round3(switchCount / totalTurns);

  const avgHealHpThreshold =
    healThresholds.length > 0
      ? round3(
          healThresholds.reduce((sum, v) => sum + v, 0) / healThresholds.length
        )
      : 0.35;

  const revealedSpecies = Array.from(revealedSet);
  const archetype = classifyArchetype({
    totalItemsUsed: itemCount,
    itemUseRate,
    statusSetupRatio,
    switchRate,
    dominantShare,
    physicalRatio,
    specialRatio,
    totalTurns,
  });

  const summary = buildProfileSummary({
    archetype,
    dominantMoveType,
    dominantShare,
    totalItemsUsed: itemCount,
    avgHealHpThreshold,
    switchRate,
    revealedSpecies,
  });

  return {
    sampleBattles: 1,
    totalTurnsObserved: playerEntries.length,
    archetype,
    dominantMoveType,
    moveTypeDistribution,
    physicalRatio,
    specialRatio,
    statusSetupRatio,
    itemUseRate,
    totalItemsUsed: itemCount,
    avgHealHpThreshold,
    switchRate,
    revealedSpecies,
    summary,
    lastUpdatedAt: timestamp,
  };
}

/**
 * Exponential Moving Average (EMA) merge (`newWeight * latest + (1 - newWeight) * prev`)
 * so NPCs adapt rapidly when the player changes tactics across battles.
 * Defaults to 0.65; Leader Astra passes 0.85 for Trainer Milo's trusted scouting reports.
 */
export function mergeBattleProfiles(
  prev: PlayerBattleProfile | null | undefined,
  latest: PlayerBattleProfile,
  newWeight = 0.65
): PlayerBattleProfile {
  if (!prev) {
    return latest;
  }

  const wNew = Math.max(0.1, Math.min(0.95, newWeight));
  const wOld = 1 - wNew;

  const allTypes = new Set([
    ...Object.keys(prev.moveTypeDistribution),
    ...Object.keys(latest.moveTypeDistribution),
  ]);

  const rawDist: Record<string, number> = {};
  let sumDist = 0;
  for (const t of allTypes) {
    const val =
      wNew * (latest.moveTypeDistribution[t] ?? 0) +
      wOld * (prev.moveTypeDistribution[t] ?? 0);
    if (val > 0.01) {
      rawDist[t] = val;
      sumDist += val;
    }
  }

  const moveTypeDistribution: Record<string, number> = {};
  let dominantMoveType = latest.dominantMoveType;
  let dominantShare = 0;

  for (const [t, val] of Object.entries(rawDist)) {
    const norm = round3(val / Math.max(1e-6, sumDist));
    moveTypeDistribution[t] = norm;
    if (norm > dominantShare) {
      dominantShare = norm;
      dominantMoveType = t;
    }
  }

  const physicalRatio = round3(
    wNew * latest.physicalRatio + wOld * prev.physicalRatio
  );
  const specialRatio = round3(
    wNew * latest.specialRatio + wOld * prev.specialRatio
  );
  const statusSetupRatio = round3(
    wNew * latest.statusSetupRatio + wOld * prev.statusSetupRatio
  );
  const itemUseRate = round3(
    wNew * latest.itemUseRate + wOld * prev.itemUseRate
  );
  const switchRate = round3(wNew * latest.switchRate + wOld * prev.switchRate);
  const avgHealHpThreshold = round3(
    wNew * latest.avgHealHpThreshold + wOld * prev.avgHealHpThreshold
  );
  const totalItemsUsed = prev.totalItemsUsed + latest.totalItemsUsed;
  const totalTurnsObserved =
    prev.totalTurnsObserved + latest.totalTurnsObserved;
  const sampleBattles = prev.sampleBattles + 1;

  const revealedSpecies = Array.from(
    new Set([...latest.revealedSpecies, ...prev.revealedSpecies])
  ).slice(0, 6);

  const archetype = classifyArchetype({
    totalItemsUsed: latest.totalItemsUsed,
    itemUseRate,
    statusSetupRatio,
    switchRate,
    dominantShare,
    physicalRatio,
    specialRatio,
    totalTurns: totalTurnsObserved,
  });

  const summary = buildProfileSummary({
    archetype,
    dominantMoveType,
    dominantShare,
    totalItemsUsed,
    avgHealHpThreshold,
    switchRate,
    revealedSpecies,
  });

  return {
    sampleBattles,
    totalTurnsObserved,
    archetype,
    dominantMoveType,
    moveTypeDistribution,
    physicalRatio,
    specialRatio,
    statusSetupRatio,
    itemUseRate,
    totalItemsUsed,
    avgHealHpThreshold,
    switchRate,
    revealedSpecies,
    summary,
    lastUpdatedAt: latest.lastUpdatedAt,
  };
}

export function inferElementFromBattleProfile(
  profile: PlayerBattleProfile,
  fallback: ElementType = "Fire"
): ElementType {
  switch (profile.dominantMoveType.toUpperCase()) {
    case "FIRE":
      return "Fire";
    case "WATER":
      return "Water";
    case "GRASS":
      return "Grass";
    case "ELECTRIC":
      return "Electric";
    case "FLYING":
      return "Flying";
    case "FIGHTING":
      return "Fighting";
    case "ICE":
      return "Ice";
    case "POISON":
      return "Poison";
    case "PSYCHIC":
      return "Psychic";
    case "GHOST":
      return "Ghost";
    case "DRAGON":
      return "Dragon";
    case "GROUND":
      return "Ground";
    case "ROCK":
      return "Rock";
    default:
      return fallback;
  }
}
