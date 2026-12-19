import {
  COUNTER_ELEMENT_MAP,
  ELEMENT_TO_CHARM_ID,
  RUMOR_GRAPH_EDGES,
} from "@/data/catalog";
import { mergeBattleProfiles } from "@/lib/battle/playerStyleAnalyzer";
import type {
  GossipWaveResult,
  NpcId,
  PlayerBattleProfile,
  RumorHandoff,
  TimeOfDay,
  WorldState,
  WorldStateDiffEntry,
} from "@/types/game";

const NEXT_TIME_OF_DAY: Record<TimeOfDay, TimeOfDay> = {
  Morning: "Afternoon",
  Afternoon: "Evening",
  Evening: "Morning",
};

/**
 * Finds all NPCs reachable from `origin` via directed edges in `RUMOR_GRAPH_EDGES`.
 */
export function getReachableNpcsInGraph(origin: NpcId): Set<NpcId> {
  const visited = new Set<NpcId>();
  const queue: NpcId[] = [origin];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const edge of RUMOR_GRAPH_EDGES) {
      if (edge.from === curr && !visited.has(edge.to) && edge.to !== origin) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  return visited;
}

export function runMockGossipWave(world: WorldState): GossipWaveResult {
  const prevTime = world.timeOfDay;
  const nextTime = NEXT_TIME_OF_DAY[prevTime];

  const diff: WorldStateDiffEntry[] = [
    {
      field: "timeOfDay",
      before: prevTime,
      after: nextTime,
      reason: "Player advanced town time of day.",
    },
  ];

  // Quiet wave when no rumors are queued
  if (world.pendingRumorSeeds.length === 0) {
    const nextWorld: WorldState = {
      ...world,
      timeOfDay: nextTime,
      lastHandoffs: [],
      lastGossipDiff: diff,
    };
    return {
      world: nextWorld,
      handoffs: [],
      diff,
      edgesForPhaser: [
        { from: "npc-kai", to: "npc-maya", emote: "question" },
        { from: "npc-maya", to: "npc-cedar", emote: "question" },
      ],
    };
  }

  const latestSeed =
    world.pendingRumorSeeds[world.pendingRumorSeeds.length - 1];
  const claimed = latestSeed.claimedElement;
  const counterElement = COUNTER_ELEMENT_MAP[claimed];
  const spikedCharmId = ELEMENT_TO_CHARM_ID[counterElement];
  const scoutingProfile: PlayerBattleProfile | undefined =
    latestSeed.scoutingProfile;

  const prevLead = world.gymCounterLead;
  const prevMult = world.martPriceMultipliers[spikedCharmId] ?? 1;
  const nextMult = 1.4;

  const styleNote = scoutingProfile
    ? ` (${scoutingProfile.archetype}, ${scoutingProfile.dominantMoveType}-heavy, ${scoutingProfile.totalItemsUsed} items)`
    : "";

  const astraQuote = scoutingProfile
    ? `Kai's battle report is in${styleNote} — locking ${counterElement} lead and tuning my Gym bag & counter-reads!`
    : `Kai tipped me off: "${latestSeed.rawQuote}" — locking ${counterElement} as my Gym lead!`;

  const mayaQuote =
    scoutingProfile && scoutingProfile.totalItemsUsed >= 2
      ? `Heard you burn through Potions and ${claimed} moves — spiking ${counterElement} Charms +40% and Heal Tonics +25%!`
      : `Word from the square says challengers are running ${claimed} — raising ${counterElement} Charm prices +40%!`;

  const isBluff = !world.squad.includes(claimed);
  const cedarQuote = isBluff
    ? `Fact-check: Town claims ${claimed}${styleNote}, whereas confidential Lab records show ${world.squad.join(" + ")} (BLUFF DETECTED).`
    : `Fact-check: Town report of ${claimed}${styleNote} aligns with Lab records (${world.squad.join(" + ")}).`;

  const handoffs: RumorHandoff[] = [
    {
      id: `hop-1-${Date.now()}`,
      from: "npc-kai",
      to: "npc-astra",
      distortionBias: "Counter-Strategist",
      originalQuote: latestSeed.rawQuote,
      distortedQuote: astraQuote,
      claimedElement: claimed,
      emote: "alert",
      effectSummary: scoutingProfile
        ? `Astra locks ${counterElement} + adapts Softmax AI & bag vs ${scoutingProfile.archetype}`
        : `Astra sets gymCounterLead = ${counterElement}`,
    },
    {
      id: `hop-2-${Date.now()}`,
      from: "npc-kai",
      to: "npc-maya",
      distortionBias: "Price-Gouger",
      originalQuote: latestSeed.rawQuote,
      distortedQuote: mayaQuote,
      claimedElement: claimed,
      emote: "alert",
      effectSummary:
        scoutingProfile && scoutingProfile.totalItemsUsed >= 2
          ? `Maya spikes ${spikedCharmId} to 1.4x & heal-tonic to 1.25x`
          : `Maya spikes ${spikedCharmId} to 1.4x (+40%)`,
    },
    {
      id: `hop-3-${Date.now()}`,
      from: "npc-maya",
      to: "npc-cedar",
      distortionBias: "Fact-Checker",
      originalQuote: mayaQuote,
      distortedQuote: cedarQuote,
      claimedElement: claimed,
      emote: "question",
      effectSummary: isBluff
        ? "Cedar flags rumor as a strategic bluff"
        : "Cedar confirms report matches Lab squad",
    },
    {
      id: `hop-4-${Date.now()}`,
      from: "npc-cedar",
      to: "npc-astra",
      distortionBias: "Counter-Strategist",
      originalQuote: cedarQuote,
      distortedQuote: scoutingProfile
        ? `Astra finalized Softmax counter-model (${scoutingProfile.archetype}) with ${counterElement} opener.`
        : `Cedar cross-checked Lab rumors; Astra holds firm on ${counterElement} counter-lead.`,
      claimedElement: claimed,
      emote: "question",
      effectSummary: `Astra keeps ${counterElement} locked`,
    },
  ];

  diff.push({
    field: "gymCounterLead",
    before: prevLead,
    after: counterElement,
    reason:
      prevLead !== counterElement
        ? `Astra (Counter-Strategist) countered ${scoutingProfile ? "scouted" : "rumored"} ${claimed}.`
        : `Astra reaffirmed ${counterElement} against ${claimed}.`,
  });

  diff.push({
    field: `martPriceMultipliers.${spikedCharmId}`,
    before: `${prevMult.toFixed(2)}x`,
    after: `${nextMult.toFixed(2)}x (+40%)`,
    reason: `Maya (Price-Gouger) spiked ${counterElement} Charm on ${claimed} intel.`,
  });

  const nextMultipliers = {
    ...world.martPriceMultipliers,
    [spikedCharmId]: nextMult,
  };

  if (scoutingProfile && scoutingProfile.totalItemsUsed >= 2) {
    const prevTonicMult = world.martPriceMultipliers["heal-tonic"] ?? 1;
    const nextTonicMult = Math.max(prevTonicMult, 1.25);
    nextMultipliers["heal-tonic"] = nextTonicMult;
    diff.push({
      field: "martPriceMultipliers.heal-tonic",
      before: `${prevTonicMult.toFixed(2)}x`,
      after: `${nextTonicMult.toFixed(2)}x (+25%)`,
      reason: "Maya spotted high Potion usage in battle scouting report.",
    });
  }

  // Propagate battle scouting profile along connected social graph edges
  const nextNpcs = { ...world.npcs };
  if (scoutingProfile) {
    const reachable = getReachableNpcsInGraph(latestSeed.originNpc);
    for (const targetNpcId of reachable) {
      // Trainer NPCs (Astra, Kai) absorb the tactical battle profile into their AI model
      if (targetNpcId === "npc-astra" || targetNpcId === "npc-kai") {
        const prevProfile = nextNpcs[targetNpcId].knownPlayerBattleProfile;
        const merged = mergeBattleProfiles(prevProfile, scoutingProfile);
        nextNpcs[targetNpcId] = {
          ...nextNpcs[targetNpcId],
          knownPlayerBattleProfile: merged,
          memoryNotes: [
            `[Gossip Wave] Received scouting model from ${latestSeed.originNpc}: ${merged.summary}`,
            ...nextNpcs[targetNpcId].memoryNotes,
          ].slice(0, 10),
        };

        diff.push({
          field: `${targetNpcId}.battleModel`,
          before: prevProfile
            ? `${prevProfile.archetype} (${prevProfile.dominantMoveType})`
            : "Unscouted (Default Softmax)",
          after: `${merged.archetype} (${merged.dominantMoveType}, +Counter Bag)`,
          reason: `Scouting report reached ${targetNpcId} via ${latestSeed.originNpc}.`,
        });
      }
    }
  }

  diff.push({
    field: "pendingRumorSeeds",
    before: `${world.pendingRumorSeeds.length} queued`,
    after: "0 queued (propagated)",
    reason: "Batched rumor wave cleared pending queue.",
  });

  nextNpcs["npc-astra"] = {
    ...nextNpcs["npc-astra"],
    heardRumors: [astraQuote, ...nextNpcs["npc-astra"].heardRumors].slice(0, 6),
  };
  nextNpcs["npc-maya"] = {
    ...nextNpcs["npc-maya"],
    heardRumors: [mayaQuote, ...nextNpcs["npc-maya"].heardRumors].slice(0, 6),
  };
  nextNpcs["npc-cedar"] = {
    ...nextNpcs["npc-cedar"],
    heardRumors: [cedarQuote, ...nextNpcs["npc-cedar"].heardRumors].slice(0, 6),
  };

  const nextWorld: WorldState = {
    ...world,
    timeOfDay: nextTime,
    gymCounterLead: counterElement,
    gymCounterReason: astraQuote,
    martPriceMultipliers: nextMultipliers,
    pendingRumorSeeds: [],
    lastHandoffs: handoffs,
    lastGossipDiff: diff,
    npcs: nextNpcs,
  };

  return {
    world: nextWorld,
    handoffs,
    diff,
    edgesForPhaser: handoffs.map((hop) => ({
      from: hop.from,
      to: hop.to,
      emote: hop.emote,
    })),
  };
}
