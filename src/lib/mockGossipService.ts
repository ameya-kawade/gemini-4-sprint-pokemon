/**
 * Phase 1 Deterministic Mock Gossip Wave Service
 *
 * Phase 2 Swap Seam:
 * Replace `runMockGossipWave(world)` with:
 *   `fetch('/api/gossip', { method: 'POST', body: JSON.stringify({ world }) })`
 * Keep `GossipWaveResult` contract unchanged.
 */

import {
  COUNTER_ELEMENT_MAP,
  ELEMENT_TO_CHARM_ID,
} from "@/data/catalog";
import type {
  GossipWaveResult,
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

  // Propagate the latest queued rumor seed across the 4-NPC graph
  const latestSeed =
    world.pendingRumorSeeds[world.pendingRumorSeeds.length - 1];
  const claimed = latestSeed.claimedElement;
  const counterElement = COUNTER_ELEMENT_MAP[claimed];
  const spikedCharmId = ELEMENT_TO_CHARM_ID[counterElement];

  const prevLead = world.gymCounterLead;
  const prevMult = world.martPriceMultipliers[spikedCharmId] ?? 1;
  const nextMult = 1.4;

  const astraQuote = `Kai tipped me off: "${latestSeed.rawQuote}" — locking ${counterElement} as my Gym lead!`;
  const mayaQuote = `Word from the square says challengers are running ${claimed} — raising ${counterElement} Charm prices +40%!`;
  const isBluff = !world.squad.includes(claimed);
  const cedarQuote = isBluff
    ? `Fact-check: Town claims ${claimed}, but Lab records show ${world.squad.join(" + ")} (BLUFF DETECTED).`
    : `Fact-check: Town rumor of ${claimed} matches Lab records (${world.squad.join(" + ")}).`;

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
      effectSummary: `Astra sets gymCounterLead = ${counterElement}`,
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
      effectSummary: `Maya spikes ${spikedCharmId} to 1.4x (+40%)`,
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
        : "Cedar confirms rumor matches Lab squad",
    },
    {
      id: `hop-4-${Date.now()}`,
      from: "npc-cedar",
      to: "npc-astra",
      distortionBias: "Counter-Strategist",
      originalQuote: cedarQuote,
      distortedQuote: `Cedar cross-checked Lab rumors; Astra holds firm on ${counterElement} counter-lead.`,
      claimedElement: claimed,
      emote: "question",
      effectSummary: `Astra keeps ${counterElement} locked`,
    },
  ];

  if (prevLead !== counterElement) {
    diff.push({
      field: "gymCounterLead",
      before: prevLead,
      after: counterElement,
      reason: `Astra (Counter-Strategist) countered rumored ${claimed}.`,
    });
  } else {
    diff.push({
      field: "gymCounterLead",
      before: prevLead,
      after: counterElement,
      reason: `Astra reaffirmed ${counterElement} against rumored ${claimed}.`,
    });
  }

  diff.push({
    field: `martPriceMultipliers.${spikedCharmId}`,
    before: `${prevMult.toFixed(2)}x`,
    after: `${nextMult.toFixed(2)}x (+40%)`,
    reason: `Maya (Price-Gouger) spiked ${counterElement} Charm on ${claimed} rumor.`,
  });

  diff.push({
    field: "pendingRumorSeeds",
    before: `${world.pendingRumorSeeds.length} queued`,
    after: "0 queued (propagated)",
    reason: "Batched rumor wave cleared pending queue.",
  });

  const nextWorld: WorldState = {
    ...world,
    timeOfDay: nextTime,
    gymCounterLead: counterElement,
    gymCounterReason: astraQuote,
    martPriceMultipliers: {
      ...world.martPriceMultipliers,
      [spikedCharmId]: nextMult,
    },
    pendingRumorSeeds: [],
    lastHandoffs: handoffs,
    lastGossipDiff: diff,
    npcs: {
      ...world.npcs,
      "npc-astra": {
        ...world.npcs["npc-astra"],
        heardRumors: [
          astraQuote,
          ...world.npcs["npc-astra"].heardRumors,
        ].slice(0, 6),
      },
      "npc-maya": {
        ...world.npcs["npc-maya"],
        heardRumors: [
          mayaQuote,
          ...world.npcs["npc-maya"].heardRumors,
        ].slice(0, 6),
      },
      "npc-cedar": {
        ...world.npcs["npc-cedar"],
        heardRumors: [
          cedarQuote,
          ...world.npcs["npc-cedar"].heardRumors,
        ].slice(0, 6),
      },
    },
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
