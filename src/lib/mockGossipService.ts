import { buildDeterministicAstraStrategyPlan } from "@/data/battlePresets";
import {
  COUNTER_ELEMENT_MAP,
  ELEMENT_TO_CHARM_ID,
  RUMOR_GRAPH_EDGES,
  createDefaultPeerTrust,
  createInitialMartSalesLedger,
  formatMartSalesSummary,
} from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { mergeBattleProfiles } from "@/lib/battle/playerStyleAnalyzer";
import type {
  GossipWaveResult,
  NpcId,
  PlayerBattleProfile,
  ReliableRumorEntry,
  RumorHandoff,
  RumorReliabilityLabel,
  RumorSeed,
  TimeOfDay,
  WorldState,
  WorldStateDiffEntry,
} from "@/types/game";

const NEXT_TIME_OF_DAY: Record<TimeOfDay, TimeOfDay> = {
  Morning: "Afternoon",
  Afternoon: "Evening",
  Evening: "Morning",
};

const MIN_TRUST_FOR_BLUFF = 30;
const MIN_TRUST_FOR_SCOUT = 20;
const ORIN_EFFECTIVE_TRUST_THRESHOLD = 68;

function clampPeerTrust(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function hydratePeerTrust(
  npcId: NpcId,
  existing?: Record<NpcId, number>
): Record<NpcId, number> {
  return {
    ...createDefaultPeerTrust(npcId),
    ...(existing ?? {}),
  };
}

export function scoreRumorSeedReliability(
  seed: RumorSeed,
  hasExistingVerifiedReport: boolean
): { score: number; label: RumorReliabilityLabel } {
  if (typeof seed.reliabilityScore === "number" && seed.reliabilityLabel) {
    return { score: seed.reliabilityScore, label: seed.reliabilityLabel };
  }
  const isBattleScout = seed.kind === "BATTLE_SCOUTING";
  if (seed.originNpc === "npc-milo") {
    return isBattleScout
      ? { score: 95, label: "VERIFIED_BATTLE" }
      : { score: 82, label: "TRUSTED_WITNESS" };
  }
  if (seed.originNpc === "npc-kai") {
    if (isBattleScout) {
      return { score: 76, label: "VERIFIED_BATTLE" };
    }
    return {
      score: hasExistingVerifiedReport ? 20 : 38,
      label: "UNVERIFIED_BOAST",
    };
  }
  return {
    score: isBattleScout ? 72 : 35,
    label: isBattleScout ? "VERIFIED_BATTLE" : "UNVERIFIED_BOAST",
  };
}

function formatGossipEdgeLabel(hop: RumorHandoff): {
  label: string;
  accepted: boolean;
} {
  const summaryLower = hop.effectSummary.toLowerCase();

  if (hop.to === "npc-cedar") {
    return { label: "Sealed Note", accepted: true };
  }
  if (hop.from === "npc-maya" && hop.to === "npc-astra") {
    return { label: "Mart Sales", accepted: true };
  }
  if (hop.to === "npc-orin") {
    if (
      summaryLower.includes("filtered") ||
      summaryLower.includes("not stored")
    ) {
      return { label: "Filtered", accepted: false };
    }
    return { label: `Stored: ${hop.claimedElement}`, accepted: true };
  }
  if (hop.to === "npc-maya") {
    if (summaryLower.includes("ignores")) {
      return { label: "Ignored", accepted: false };
    }
    return { label: `${hop.claimedElement} Price+`, accepted: true };
  }
  if (hop.to === "npc-astra") {
    if (
      summaryLower.includes("distrusts") ||
      summaryLower.includes("weighed") ||
      summaryLower.includes("rejected")
    ) {
      return { label: "Ignored", accepted: false };
    }
    if (hop.from === "npc-milo") {
      return { label: `Trusted: ${hop.claimedElement}`, accepted: true };
    }
    const isScout = summaryLower.includes("scout");
    return {
      label: isScout
        ? `Scout: ${hop.claimedElement}`
        : `Claim: ${hop.claimedElement}`,
      accepted: true,
    };
  }
  return { label: hop.claimedElement, accepted: true };
}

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
  const salesLedger = {
    ...createInitialMartSalesLedger(),
    ...(world.martSalesLedger ?? {}),
  };
  const salesSummary = formatMartSalesSummary(salesLedger);
  const hasAnyMartSales = Object.values(salesLedger).some((v) => v > 0);

  const diff: WorldStateDiffEntry[] = [
    {
      field: "timeOfDay",
      before: prevTime,
      after: nextTime,
      reason: "Player advanced town time of day.",
    },
  ];

  // Hydrate peerTrust for all NPCs
  const nextNpcs = { ...world.npcs };
  for (const id of Object.keys(NPC_BY_ID) as NpcId[]) {
    nextNpcs[id] = {
      ...nextNpcs[id],
      peerTrust: hydratePeerTrust(id, nextNpcs[id]?.peerTrust),
    };
  }

  // Step A: Evaluate Clerk Maya's prior informant rumor against actual Mart shelf sales
  const mayaPrevUsed = nextNpcs["npc-maya"].lastUsedRumor;
  if (
    mayaPrevUsed &&
    !mayaPrevUsed.evaluated &&
    mayaPrevUsed.spikedItemId
  ) {
    const spikedId = mayaPrevUsed.spikedItemId;
    const baseline = mayaPrevUsed.salesBaselineAtUse ?? 0;
    const soldSinceSpike = (salesLedger[spikedId] ?? 0) - baseline;
    const sourceNpc = mayaPrevUsed.sourceNpc;
    const prevTrust = nextNpcs["npc-maya"].peerTrust![sourceNpc];
    const delta = soldSinceSpike > 0 ? 6 : -8;
    const nextTrust = clampPeerTrust(prevTrust + delta);

    nextNpcs["npc-maya"] = {
      ...nextNpcs["npc-maya"],
      peerTrust: {
        ...nextNpcs["npc-maya"].peerTrust!,
        [sourceNpc]: nextTrust,
      },
      lastUsedRumor: {
        ...mayaPrevUsed,
        evaluated: true,
      },
    };

    diff.push({
      field: `npc-maya.peerTrust.${sourceNpc}`,
      before: `${prevTrust}`,
      after: `${nextTrust} (${delta >= 0 ? "+" : ""}${delta})`,
      reason:
        soldSinceSpike > 0
          ? `${soldSinceSpike}x ${spikedId} sold after spiking — ${NPC_BY_ID[sourceNpc].name}'s tip paid off!`
          : `0x ${spikedId} sold after spiking — unsold stock lowered Maya's trust in ${NPC_BY_ID[sourceNpc].name}.`,
    });
  }

  // Quiet wave when no rumors are queued (still sends Maya's anonymized Mart sales trend to Astra if any)
  const handoffs: RumorHandoff[] = [];
  if (world.pendingRumorSeeds.length === 0) {
    if (hasAnyMartSales && nextNpcs["npc-astra"].peerTrust!["npc-maya"] >= MIN_TRUST_FOR_BLUFF) {
      const salesNote = `Maya noted Mart shelf activity: ${salesSummary}.`;
      handoffs.push({
        id: `hop-maya-astra-sales-${Date.now()}-${handoffs.length}`,
        from: "npc-maya",
        to: "npc-astra",
        distortionBias: "Counter-Strategist",
        originalQuote: salesSummary,
        distortedQuote: salesNote,
        claimedElement: world.gymCounterLead,
        emote: "question",
        effectSummary: "Astra folds anonymized Mart sales into dual battle plan (buyer unconfirmed)",
      });
      nextNpcs["npc-astra"] = {
        ...nextNpcs["npc-astra"],
        heardRumors: [salesNote, ...nextNpcs["npc-astra"].heardRumors].slice(0, 6),
      };
      diff.push({
        field: "npc-astra.martSalesIntel",
        before: "Prior snapshot",
        after: salesSummary,
        reason: "Clerk Maya shared aggregate Mart shelf sales without identifying buyers.",
      });
    }

    const quietWorld: WorldState = {
      ...world,
      timeOfDay: nextTime,
      martSalesLedger: salesLedger,
      lastHandoffs: handoffs,
      lastGossipDiff: diff,
      npcs: nextNpcs,
    };
    quietWorld.astraStrategyPlan = buildDeterministicAstraStrategyPlan(quietWorld);

    return {
      world: quietWorld,
      handoffs,
      diff,
      edgesForPhaser:
        handoffs.length > 0
          ? handoffs.map((h) => ({
              from: h.from,
              to: h.to,
              emote: h.emote,
              ...formatGossipEdgeLabel(h),
            }))
          : [
              { from: "npc-kai", to: "npc-maya", emote: "question", label: "Quiet Check", accepted: true },
              { from: "npc-kai", to: "npc-orin", emote: "question", label: "No News", accepted: false },
            ],
    };
  }

  const prevIntelSource = world.astraIntelSource ?? "DEFAULT";
  const hasExistingVerified =
    prevIntelSource === "MILO_TRUSTED" ||
    prevIntelSource === "KAI_SCOUT" ||
    (world.npcs["npc-orin"]?.reliableRumors?.length ?? 0) > 0;

  // Score every pending seed
  const scoredSeeds = world.pendingRumorSeeds.map((seed) => {
    const { score, label } = scoreRumorSeedReliability(seed, hasExistingVerified);
    return { seed, score, label };
  });

  // Step B: Sage Orin cross-checks any incoming BATTLE_SCOUTING report against prior unverified claim
  const scoutSeed = [...scoredSeeds]
    .reverse()
    .find((s) => s.seed.kind === "BATTLE_SCOUTING");
  if (scoutSeed) {
    const orinPrior = nextNpcs["npc-orin"].lastUsedRumor;
    if (
      orinPrior &&
      !orinPrior.evaluated &&
      orinPrior.sourceNpc !== scoutSeed.seed.originNpc
    ) {
      const matched = orinPrior.claimedElement === scoutSeed.seed.claimedElement;
      const src = orinPrior.sourceNpc;
      const prevTrust = nextNpcs["npc-orin"].peerTrust![src];
      const delta = matched ? 6 : -10;
      const nextTrust = clampPeerTrust(prevTrust + delta);
      nextNpcs["npc-orin"] = {
        ...nextNpcs["npc-orin"],
        peerTrust: {
          ...nextNpcs["npc-orin"].peerTrust!,
          [src]: nextTrust,
        },
        lastUsedRumor: {
          ...orinPrior,
          evaluated: true,
        },
      };
      diff.push({
        field: `npc-orin.peerTrust.${src}`,
        before: `${prevTrust}`,
        after: `${nextTrust} (${delta >= 0 ? "+" : ""}${delta})`,
        reason: matched
          ? `${NPC_BY_ID[src].name}'s prior claim matched witnessed battle scouting.`
          : `${NPC_BY_ID[src].name}'s prior claim contradicted witnessed battle scouting.`,
      });
    }
  }

  const nextMultipliers = { ...world.martPriceMultipliers };
  let nextGymCounterLead = world.gymCounterLead;
  let nextGymCounterReason = world.gymCounterReason;
  let nextAstraIntelSource = prevIntelSource;

  // Step C1: Trust-weighted rumor selection for Leader Astra
  const astraTrust = nextNpcs["npc-astra"].peerTrust!;
  const astraCandidates = scoredSeeds
    .map((item) => {
      const rawPeerTrust = astraTrust[item.seed.originNpc] ?? 50;
      const minTrust =
        item.seed.kind === "BATTLE_SCOUTING"
          ? MIN_TRUST_FOR_SCOUT
          : MIN_TRUST_FOR_BLUFF;
      const effectiveTrust =
        rawPeerTrust + (item.seed.kind === "BATTLE_SCOUTING" ? 12 : 0);
      return {
        ...item,
        rawPeerTrust,
        minTrust,
        effectiveTrust,
        allowed: rawPeerTrust >= minTrust,
      };
    })
    .sort((a, b) => b.effectiveTrust - a.effectiveTrust);

  const bestAstraItem = astraCandidates.find((c) => c.allowed) ?? null;
  const activeAstraRumor = nextNpcs["npc-astra"].lastUsedRumor;
  const activeAstraSourceTrust =
    activeAstraRumor && !activeAstraRumor.evaluated
      ? (astraTrust[activeAstraRumor.sourceNpc] ?? 50) +
        (activeAstraRumor.kind === "BATTLE_SCOUTING" ? 12 : 0)
      : -1;

  // Process Astra accepting her highest-trust eligible informant
  if (bestAstraItem) {
    const chosen = bestAstraItem.seed;
    const isSameSource = activeAstraRumor?.sourceNpc === chosen.originNpc;
    const canOverrideActive =
      activeAstraSourceTrust < 0 ||
      isSameSource ||
      bestAstraItem.effectiveTrust >= activeAstraSourceTrust - 8;

    if (canOverrideActive) {
      const claimed = chosen.claimedElement;
      const counter = COUNTER_ELEMENT_MAP[claimed];
      const profile: PlayerBattleProfile | undefined = chosen.scoutingProfile;
      const styleNote = profile
        ? ` (${profile.archetype}, ${profile.dominantMoveType}-heavy, ${profile.totalItemsUsed} items)`
        : "";
      const prevLead = nextGymCounterLead;
      nextGymCounterLead = counter;
      nextAstraIntelSource =
        chosen.originNpc === "npc-milo"
          ? "MILO_TRUSTED"
          : chosen.kind === "BATTLE_SCOUTING"
            ? "KAI_SCOUT"
            : "KAI_BLUFF";

      const informantName = NPC_BY_ID[chosen.originNpc].name;
      nextGymCounterReason =
        chosen.originNpc === "npc-milo"
          ? profile
            ? `Milo (trust ${bestAstraItem.rawPeerTrust}) shared battle reads${styleNote} — locking ${counter} plan.`
            : `Milo (trust ${bestAstraItem.rawPeerTrust}) quietly noted ${claimed} — Astra locks ${counter}.`
          : profile
            ? `${informantName} (trust ${bestAstraItem.rawPeerTrust}) scouted ${claimed}${styleNote} — locking ${counter}.`
            : `${informantName} (trust ${bestAstraItem.rawPeerTrust}) tipped off ${claimed} — locking ${counter}.`;

      nextNpcs["npc-astra"] = {
        ...nextNpcs["npc-astra"],
        lastUsedRumor: {
          sourceNpc: chosen.originNpc,
          claimedElement: claimed,
          kind: chosen.kind ?? "DIALOGUE_BLUFF",
          evaluated: false,
          usedAt: chosen.createdAt,
        },
        heardRumors: [
          nextGymCounterReason,
          ...nextNpcs["npc-astra"].heardRumors,
        ].slice(0, 6),
      };

      if (profile) {
        const prevAstraProf = nextNpcs["npc-astra"].knownPlayerBattleProfile;
        const weight = chosen.originNpc === "npc-milo" ? 0.85 : 0.65;
        const merged = mergeBattleProfiles(prevAstraProf, profile, weight);
        nextNpcs["npc-astra"] = {
          ...nextNpcs["npc-astra"],
          knownPlayerBattleProfile: merged,
          memoryNotes: [
            `[Trusted Report — ${informantName} (trust ${bestAstraItem.rawPeerTrust})] ${merged.summary}`,
            ...nextNpcs["npc-astra"].memoryNotes,
          ].slice(0, 10),
        };
        diff.push({
          field: "npc-astra.battleModel",
          before: prevAstraProf
            ? `${prevAstraProf.archetype} (${prevAstraProf.dominantMoveType})`
            : "Unscouted (Default Softmax)",
          after: `${merged.archetype} (${merged.dominantMoveType}, w=${weight})`,
          reason: `Astra trusted ${informantName}'s battle telemetry (peerTrust=${bestAstraItem.rawPeerTrust}).`,
        });
      }

      handoffs.push({
        id: `hop-${chosen.originNpc}-astra-${Date.now()}-${handoffs.length}`,
        from: chosen.originNpc,
        to: "npc-astra",
        distortionBias:
          chosen.originNpc === "npc-milo"
            ? "Trusted-Advisor"
            : "Counter-Strategist",
        originalQuote: chosen.rawQuote,
        distortedQuote: nextGymCounterReason,
        claimedElement: claimed,
        emote: chosen.originNpc === "npc-milo" ? "heart" : "alert",
        effectSummary: `Astra chooses ${informantName} (trust ${bestAstraItem.rawPeerTrust}, eff ${bestAstraItem.effectiveTrust}) -> ${counter} plan`,
      });

      diff.push({
        field: "gymCounterLead",
        before: prevLead,
        after: counter,
        reason: `Selected ${informantName} by peer trust (${bestAstraItem.rawPeerTrust}/100, eff ${bestAstraItem.effectiveTrust}).`,
      });
      if (prevIntelSource !== nextAstraIntelSource) {
        diff.push({
          field: "astraIntelSource",
          before: prevIntelSource,
          after: nextAstraIntelSource,
          reason: `Primary informant switched to ${informantName}.`,
        });
      }
    }
  }

  // Log rejected / lower-trust rumors targeting Astra so players see peer trust in action
  for (const cand of astraCandidates) {
    if (
      bestAstraItem &&
      cand.seed.id === bestAstraItem.seed.id &&
      handoffs.some(
        (h) => h.from === cand.seed.originNpc && h.to === "npc-astra"
      )
    ) {
      continue;
    }
    const infName = NPC_BY_ID[cand.seed.originNpc].name;
    const rejectQuote = !cand.allowed
      ? `Astra distrusts ${infName} (trust ${cand.rawPeerTrust}/100 < ${cand.minTrust}) — holding ${nextGymCounterLead}.`
      : `Astra weighed ${infName} (eff ${cand.effectiveTrust}) lower than her trusted informant — holding ${nextGymCounterLead}.`;

    handoffs.push({
      id: `hop-reject-${cand.seed.originNpc}-astra-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      from: cand.seed.originNpc,
      to: "npc-astra",
      distortionBias: "Counter-Strategist",
      originalQuote: cand.seed.rawQuote,
      distortedQuote: rejectQuote,
      claimedElement: cand.seed.claimedElement,
      emote: "question",
      effectSummary: rejectQuote,
    });
    diff.push({
      field: `astra.filter.${cand.seed.originNpc}`,
      before: `${cand.seed.claimedElement} rumor`,
      after: `Rejected (hold ${nextGymCounterLead})`,
      reason: rejectQuote,
    });
  }

  // Step C2: Milo -> Orin & Kai -> Orin (trust-weighted reliability ledger; Orin never spreads onward)
  const orinTrust = nextNpcs["npc-orin"].peerTrust!;
  for (const item of scoredSeeds) {
    const src = item.seed.originNpc;
    if (src !== "npc-milo" && src !== "npc-kai") continue;
    const rawTrust = orinTrust[src] ?? 50;
    const effTrust =
      rawTrust + (item.seed.kind === "BATTLE_SCOUTING" ? 12 : 0);
    const styleNote = item.seed.scoutingProfile
      ? ` (${item.seed.scoutingProfile.archetype}, ${item.seed.scoutingProfile.dominantMoveType}-heavy)`
      : "";
    const existingOrin = nextNpcs["npc-orin"].reliableRumors ?? [];

    if (effTrust >= ORIN_EFFECTIVE_TRUST_THRESHOLD) {
      const orinQuote = `Reliable current from ${NPC_BY_ID[src].name} (trust ${rawTrust}%, eff ${effTrust}): ${item.seed.claimedElement}${styleNote}.`;
      const newEntry: ReliableRumorEntry = {
        id: `orin-rel-${Date.now()}-${src}`,
        summary: orinQuote,
        claimedElement: item.seed.claimedElement,
        reliabilityScore: Math.min(100, effTrust),
        reliabilityLabel: item.label,
        originNpc: src,
        recordedAt: item.seed.createdAt,
      };
      nextNpcs["npc-orin"] = {
        ...nextNpcs["npc-orin"],
        reliableRumors: [
          newEntry,
          ...existingOrin.filter((r) => r.reliabilityScore >= ORIN_EFFECTIVE_TRUST_THRESHOLD),
        ].slice(0, 4),
        heardRumors: [orinQuote, ...nextNpcs["npc-orin"].heardRumors].slice(0, 6),
        lastUsedRumor: {
          sourceNpc: src,
          claimedElement: item.seed.claimedElement,
          kind: item.seed.kind ?? "DIALOGUE_BLUFF",
          evaluated: item.seed.kind === "BATTLE_SCOUTING",
          usedAt: item.seed.createdAt,
        },
      };
      handoffs.push({
        id: `hop-${src}-orin-${Date.now()}-${handoffs.length}`,
        from: src,
        to: "npc-orin",
        distortionBias: "Reliability-Filter",
        originalQuote: item.seed.rawQuote,
        distortedQuote: orinQuote,
        claimedElement: item.seed.claimedElement,
        emote: "question",
        effectSummary: `Orin stores ${NPC_BY_ID[src].name}'s report (eff trust ${effTrust}) — never spread onward`,
      });
    } else {
      const skipQuote = `Orin filtered ${NPC_BY_ID[src].name}'s ${item.seed.claimedElement} rumor (eff trust ${effTrust} < ${ORIN_EFFECTIVE_TRUST_THRESHOLD}) — not stored.`;
      nextNpcs["npc-orin"] = {
        ...nextNpcs["npc-orin"],
        heardRumors: [skipQuote, ...nextNpcs["npc-orin"].heardRumors].slice(0, 6),
        lastUsedRumor:
          !nextNpcs["npc-orin"].lastUsedRumor ||
          nextNpcs["npc-orin"].lastUsedRumor.evaluated
            ? {
                sourceNpc: src,
                claimedElement: item.seed.claimedElement,
                kind: item.seed.kind ?? "DIALOGUE_BLUFF",
                evaluated: false,
                usedAt: item.seed.createdAt,
              }
            : nextNpcs["npc-orin"].lastUsedRumor,
      };
      handoffs.push({
        id: `hop-${src}-orin-skip-${Date.now()}-${handoffs.length}`,
        from: src,
        to: "npc-orin",
        distortionBias: "Reliability-Filter",
        originalQuote: item.seed.rawQuote,
        distortedQuote: skipQuote,
        claimedElement: item.seed.claimedElement,
        emote: "question",
        effectSummary: skipQuote,
      });
    }
  }

  // Step C3: Kai -> Maya (Price-Gouger gated by Maya's peerTrust in Kai) + Maya -> Cedar (sealed)
  const kaiSeedItem = [...scoredSeeds]
    .reverse()
    .find((entry) => entry.seed.originNpc === "npc-kai");

  if (kaiSeedItem) {
    const kSeed = kaiSeedItem.seed;
    const kClaimed = kSeed.claimedElement;
    const kCounter = COUNTER_ELEMENT_MAP[kClaimed];
    const spikedCharmId = ELEMENT_TO_CHARM_ID[kCounter];
    const kProfile = kSeed.scoutingProfile;
    const mayaTrustInKai = nextNpcs["npc-maya"].peerTrust!["npc-kai"] ?? 60;

    if (mayaTrustInKai >= MIN_TRUST_FOR_BLUFF) {
      const prevMult = nextMultipliers[spikedCharmId] ?? 1;
      const nextMult = 1.4;
      nextMultipliers[spikedCharmId] = nextMult;
      const mayaQuote =
        kProfile && kProfile.totalItemsUsed >= 2
          ? `Heard from Kai (trust ${mayaTrustInKai}) you burn Potions & ${kClaimed} — spiking ${kCounter} Charms +40% and Heal Tonics +25%!`
          : `Kai (trust ${mayaTrustInKai}) says challengers run ${kClaimed} — raising ${kCounter} Charm prices +40%!`;

      nextNpcs["npc-maya"] = {
        ...nextNpcs["npc-maya"],
        lastUsedRumor: {
          sourceNpc: "npc-kai",
          claimedElement: kClaimed,
          kind: kSeed.kind ?? "DIALOGUE_BLUFF",
          spikedItemId: spikedCharmId,
          salesBaselineAtUse: salesLedger[spikedCharmId] ?? 0,
          evaluated: false,
          usedAt: kSeed.createdAt,
        },
        heardRumors: [mayaQuote, ...nextNpcs["npc-maya"].heardRumors].slice(0, 6),
      };

      handoffs.push({
        id: `hop-kai-maya-${Date.now()}-${handoffs.length}`,
        from: "npc-kai",
        to: "npc-maya",
        distortionBias: "Price-Gouger",
        originalQuote: kSeed.rawQuote,
        distortedQuote: mayaQuote,
        claimedElement: kClaimed,
        emote: "alert",
        effectSummary:
          kProfile && kProfile.totalItemsUsed >= 2
            ? `Maya spikes ${spikedCharmId} to 1.4x & heal-tonic to 1.25x`
            : `Maya spikes ${spikedCharmId} to 1.4x (+40%)`,
      });

      diff.push({
        field: `martPriceMultipliers.${spikedCharmId}`,
        before: `${prevMult.toFixed(2)}x`,
        after: `${nextMult.toFixed(2)}x (+40%)`,
        reason: `Maya trusted Kai (${mayaTrustInKai}/100) and spiked ${kCounter} Charm.`,
      });

      if (kProfile && kProfile.totalItemsUsed >= 2) {
        const prevTonicMult = world.martPriceMultipliers["heal-tonic"] ?? 1;
        const nextTonicMult = Math.max(prevTonicMult, 1.25);
        nextMultipliers["heal-tonic"] = nextTonicMult;
        diff.push({
          field: "martPriceMultipliers.heal-tonic",
          before: `${prevTonicMult.toFixed(2)}x`,
          after: `${nextTonicMult.toFixed(2)}x (+25%)`,
          reason: "Maya spotted high Potion usage in Kai's scouting report.",
        });
      }

      // Maya -> Cedar (strictly sealed private Lab verification; NO outgoing edge!)
      const isBluff = !world.squad.includes(kClaimed);
      const cedarQuote = isBluff
        ? `[Private Lab Note] Town chatter claims ${kClaimed}, inconsistent with Lab records — sealed and never repeated.`
        : `[Private Lab Note] Town chatter of ${kClaimed} filed privately — Lab never relays rumors.`;
      handoffs.push({
        id: `hop-maya-cedar-${Date.now()}-${handoffs.length}`,
        from: "npc-maya",
        to: "npc-cedar",
        distortionBias: "Fact-Checker",
        originalQuote: mayaQuote,
        distortedQuote: cedarQuote,
        claimedElement: kClaimed,
        emote: "question",
        effectSummary: "Cedar seals report privately (NEVER shared with player or Astra)",
      });
      nextNpcs["npc-cedar"] = {
        ...nextNpcs["npc-cedar"],
        heardRumors: [cedarQuote, ...nextNpcs["npc-cedar"].heardRumors].slice(0, 6),
      };
    } else {
      const skipMayaQuote = `Maya ignores Kai's ${kClaimed} tip (trust ${mayaTrustInKai}/100 < ${MIN_TRUST_FOR_BLUFF}) — prices unchanged.`;
      handoffs.push({
        id: `hop-kai-maya-skip-${Date.now()}-${handoffs.length}`,
        from: "npc-kai",
        to: "npc-maya",
        distortionBias: "Price-Gouger",
        originalQuote: kSeed.rawQuote,
        distortedQuote: skipMayaQuote,
        claimedElement: kClaimed,
        emote: "question",
        effectSummary: skipMayaQuote,
      });
      diff.push({
        field: "maya.filter.npc-kai",
        before: `${kClaimed} spike tip`,
        after: `Ignored (trust ${mayaTrustInKai})`,
        reason: "Maya lost trust in Kai after prior unsold stock.",
      });
    }
  }

  // Step C4: Maya -> Astra anonymized Mart shelf sales hop (never reveals who bought them!)
  if (
    hasAnyMartSales &&
    nextNpcs["npc-astra"].peerTrust!["npc-maya"] >= MIN_TRUST_FOR_BLUFF
  ) {
    const salesNote = `Maya shared anonymized Mart sales: ${salesSummary}.`;
    handoffs.push({
      id: `hop-maya-astra-sales-${Date.now()}-${handoffs.length}`,
      from: "npc-maya",
      to: "npc-astra",
      distortionBias: "Counter-Strategist",
      originalQuote: salesSummary,
      distortedQuote: salesNote,
      claimedElement: nextGymCounterLead,
      emote: "question",
      effectSummary: "Astra uses Mart shelf sales in dual Gemini 4 strategy (buyer unconfirmed)",
    });
    nextNpcs["npc-astra"] = {
      ...nextNpcs["npc-astra"],
      heardRumors: [salesNote, ...nextNpcs["npc-astra"].heardRumors].slice(0, 6),
    };
  }

  const primarySeed = bestAstraItem?.seed ?? scoredSeeds[0]!.seed;
  diff.push({
    field: "pendingRumorSeeds",
    before: `${world.pendingRumorSeeds.length} queued`,
    after: "0 queued (propagated)",
    reason: `Peer-trust wave processed (lead informant: ${NPC_BY_ID[primarySeed.originNpc].name}).`,
  });

  const nextWorld: WorldState = {
    ...world,
    timeOfDay: nextTime,
    gymCounterLead: nextGymCounterLead,
    gymCounterReason: nextGymCounterReason,
    astraIntelSource: nextAstraIntelSource,
    martPriceMultipliers: nextMultipliers,
    martSalesLedger: salesLedger,
    pendingRumorSeeds: [],
    lastHandoffs: handoffs,
    lastGossipDiff: diff,
    npcs: nextNpcs,
  };

  nextWorld.astraStrategyPlan = buildDeterministicAstraStrategyPlan(nextWorld);

  return {
    world: nextWorld,
    handoffs,
    diff,
    edgesForPhaser: handoffs.map((hop) => ({
      from: hop.from,
      to: hop.to,
      emote: hop.emote,
      ...formatGossipEdgeLabel(hop),
    })),
  };
}
