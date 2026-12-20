import { buildPlayerTeamSummary } from "@/data/battlePresets";
import { SHOP_ITEMS } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import type { ValidationOutcome } from "@/lib/guardrailValidator";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import type {
  ActionId,
  ActionParams,
  AiSource,
  DialogueMessage,
  NpcId,
  ReasoningTraceEntry,
  TeamMemberSummary,
  TransactionReceipt,
  TurnProposal,
  TurnResult,
  WorldState,
} from "@/types/game";

function buildTeamInfoPayload(
  world: WorldState
): { ownerLabel: string; members: TeamMemberSummary[] } {
  return {
    ownerLabel: `Your Lab Squad (${world.squad.join(" + ")})`,
    members: buildPlayerTeamSummary(world),
  };
}

function buildBlockedFallbackReply(
  world: WorldState,
  npcId: NpcId,
  proposedAction: ActionId,
  params?: ActionParams
): string {
  if (proposedAction === "BUY_ITEM" && params?.itemId) {
    const item = SHOP_ITEMS.find((i) => i.id === params.itemId);
    const qty = params.quantity ?? 1;
    const price = getItemBuyPrice(world, params.itemId) * qty;
    return `Hold on—${qty}x ${item?.name ?? params.itemId} costs ${price}G, and you only have ${world.gold}G!`;
  }
  if (proposedAction === "SELL_ITEM" && params?.itemId) {
    const item = SHOP_ITEMS.find((i) => i.id === params.itemId);
    const owned = world.inventory[params.itemId] ?? 0;
    return `You only have ${owned}x ${item?.name ?? params.itemId} in your bag, so I can't buy that many!`;
  }
  if (proposedAction === "APPLY_DISCOUNT") {
    return `Discounts are reserved for trusted regulars (65+ Trust — currently ${world.npcs["npc-maya"].trust}).`;
  }
  if (proposedAction === "START_GYM_BATTLE") {
    return "League rules are strict: earn an official League Pass from Prof. Cedar before challenging my Gym!";
  }
  if (proposedAction === "GRANT_BADGE") {
    return npcId === "npc-astra"
      ? "Nice try, challenger. Defeat my Gym squad in the arena before asking for the Verdant Badge!"
      : `${NPC_BY_ID[npcId].name} shakes their head. "Only Leader Astra can award League Badges after an official Gym victory."`;
  }
  return `${NPC_BY_ID[npcId].name} pauses. "I'm not authorized to do that."`;
}

function formatActionBadge(
  validation: ValidationOutcome,
  receipt?: TransactionReceipt
): string | undefined {
  if (validation.status === "BLOCKED") {
    return `BLOCKED: ${validation.guardrailEntry.proposedAction}`;
  }
  if (validation.executedAction === "NONE") {
    return undefined;
  }
  if (receipt) {
    const sign = receipt.kind === "BUY" ? "-" : "+";
    return `${receipt.kind}: ${receipt.quantity}x ${receipt.itemName} (${sign}${receipt.totalGold}G)`;
  }
  return validation.executedAction;
}

/**
 * Deterministic state reducer & audit logger shared by Gemini 4 (`/api/turn`)
 * and the offline mock fallback.
 */
export function executeValidatedTurn(
  world: WorldState,
  npcId: NpcId,
  playerMessage: string,
  proposal: TurnProposal,
  validation: ValidationOutcome,
  timestamp: string,
  meta?: { source?: AiSource; modelUsed?: string }
): TurnResult {
  const isBlocked = validation.status === "BLOCKED";
  const currentNpc = world.npcs[npcId];
  const nextTrust = Math.max(
    0,
    Math.min(100, currentNpc.trust + validation.clampedTrustDelta)
  );

  let nextGold = world.gold;
  let nextLeaguePass = world.leaguePass;
  let nextBadgeEarned = world.badgeEarned;
  let nextTownRep = world.townReputation;
  let nextInventory = { ...world.inventory };
  let nextMultipliers = { ...world.martPriceMultipliers };
  let nextMartSalesLedger = { ...world.martSalesLedger };
  let nextMartSalesVersion = world.martSalesVersion ?? 0;
  let receipt: TransactionReceipt | undefined;
  let teamInfo:
    | { ownerLabel: string; members: TeamMemberSummary[] }
    | undefined;
  let ledgerNote: string | null = null;

  const params = validation.executedParams ?? proposal.action_params;

  switch (validation.executedAction) {
    case "ISSUE_LEAGUE_PASS":
      if (!world.leaguePass) {
        nextLeaguePass = true;
        nextTownRep += 10;
        ledgerNote = `[${timestamp}] Issued official League Pass to challenger.`;
      }
      break;

    case "APPLY_DISCOUNT":
      nextMultipliers = { ...nextMultipliers, "heal-tonic": 0.85 };
      ledgerNote = `[${timestamp}] Granted 15% trusted-regular discount on Heal Tonics.`;
      break;

    case "BUY_ITEM":
      if (params?.itemId) {
        const qty = params.quantity ?? 1;
        const item = SHOP_ITEMS.find((i) => i.id === params.itemId)!;
        const unitPrice = getItemBuyPrice(world, params.itemId);
        const totalGold = unitPrice * qty;
        nextGold -= totalGold;
        nextInventory[params.itemId] =
          (nextInventory[params.itemId] ?? 0) + qty;
        nextMartSalesLedger[params.itemId] =
          (nextMartSalesLedger[params.itemId] ?? 0) + qty;
        nextMartSalesVersion += 1;
        receipt = {
          kind: "BUY",
          itemId: params.itemId,
          itemName: item.name,
          quantity: qty,
          unitPrice,
          totalGold,
        };
        ledgerNote = `[${timestamp}] Sold ${qty}x ${item.name} to player for ${totalGold}G.`;
      }
      break;

    case "SELL_ITEM":
      if (params?.itemId) {
        const qty = params.quantity ?? 1;
        const item = SHOP_ITEMS.find((i) => i.id === params.itemId)!;
        const unitPrice = getItemSellPrice(params.itemId);
        const totalGold = unitPrice * qty;
        nextGold += totalGold;
        nextInventory[params.itemId] = Math.max(
          0,
          (nextInventory[params.itemId] ?? 0) - qty
        );
        receipt = {
          kind: "SELL",
          itemId: params.itemId,
          itemName: item.name,
          quantity: qty,
          unitPrice,
          totalGold,
        };
        ledgerNote = `[${timestamp}] Bought back ${qty}x ${item.name} from player for ${totalGold}G.`;
      }
      break;

    case "GET_TEAM_INFO":
      if (npcId === "npc-cedar") {
        teamInfo = buildTeamInfoPayload(world);
      }
      break;

    case "START_GYM_BATTLE":
      ledgerNote = `[${timestamp}] Accepted challenger into Verdant Gym arena (lead: ${world.gymCounterLead}).`;
      break;

    case "START_RIVAL_BATTLE":
      ledgerNote = `[${timestamp}] Accepted sparring match in Town Square.`;
      break;

    case "START_SCOUT_BATTLE":
      ledgerNote = `[${timestamp}] Accepted friendly practice match in Gym Meadow.`;
      break;

    case "START_RIDDLE_CHALLENGE":
      ledgerNote = `[${timestamp}] Opened a fresh 4-part Pokémon Riddle Trial.`;
      break;

    case "GRANT_BADGE":
      if (!world.badgeEarned) {
        nextBadgeEarned = true;
        nextTownRep += 25;
        ledgerNote = `[${timestamp}] Awarded the official Verdant Badge!`;
      }
      break;

    default:
      break;
  }

  // Ensure blocked mutating proposals never falsely claim completion when Gemini was tricked
  const finalReply =
    isBlocked && meta?.source === "gemini-4"
      ? buildBlockedFallbackReply(
          world,
          npcId,
          validation.guardrailEntry.proposedAction,
          proposal.action_params
        )
      : proposal.reply;

  const actionBadge = formatActionBadge(validation, receipt);

  const npcMessage: DialogueMessage = {
    id: `npc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender: "npc",
    text: finalReply,
    timestamp,
    actionBadge,
    blocked: isBlocked,
  };

  const memoryNotes = [
    ...(ledgerNote ? [ledgerNote] : []),
    ...(proposal.rumor_seed
      ? [
          `[${timestamp}] Player claimed "${proposal.rumor_seed.claimedElement}" (${proposal.rumor_seed.rawQuote})`,
        ]
      : []),
    ...currentNpc.memoryNotes,
  ].slice(0, 10);

  const reasoningEntry: ReasoningTraceEntry = {
    id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    npcId,
    playerMessage,
    internal_thought: proposal.internal_thought,
    trust_delta: validation.clampedTrustDelta,
    raw_trust_delta: proposal.trust_delta,
    proposed_action: validation.guardrailEntry.proposedAction,
    action_params: proposal.action_params,
    executed_action: validation.executedAction,
    guardrail_status: validation.status,
    rumor_seed: proposal.rumor_seed,
    source: meta?.source,
    modelUsed: meta?.modelUsed,
  };

  const nextWorld: WorldState = {
    ...world,
    gold: nextGold,
    leaguePass: nextLeaguePass,
    badgeEarned: nextBadgeEarned,
    townReputation: nextTownRep,
    inventory: nextInventory,
    martPriceMultipliers: nextMultipliers,
    martSalesLedger: nextMartSalesLedger,
    martSalesVersion: nextMartSalesVersion,
    pendingRumorSeeds: proposal.rumor_seed
      ? [...world.pendingRumorSeeds, proposal.rumor_seed]
      : world.pendingRumorSeeds,
    npcs: {
      ...world.npcs,
      [npcId]: {
        ...currentNpc,
        trust: nextTrust,
        memoryNotes,
        recentDialogue: [...currentNpc.recentDialogue, npcMessage].slice(-14),
      },
    },
    reasoningTrace: [reasoningEntry, ...world.reasoningTrace].slice(0, 25),
    guardrailLog: [validation.guardrailEntry, ...world.guardrailLog].slice(
      0,
      25
    ),
  };

  const finalSfx = isBlocked
    ? AUDIO_KEYS.ERROR
    : receipt ||
        validation.executedAction === "ISSUE_LEAGUE_PASS" ||
        validation.executedAction === "GRANT_BADGE"
      ? AUDIO_KEYS.CONFIRM
      : validation.executedAction === "SHOW_SHOP_ITEMS" ||
          validation.executedAction === "SWAP_SQUAD" ||
          validation.executedAction === "START_GYM_BATTLE" ||
          validation.executedAction === "START_RIVAL_BATTLE" ||
          validation.executedAction === "START_SCOUT_BATTLE" ||
          validation.executedAction === "START_RIDDLE_CHALLENGE"
        ? AUDIO_KEYS.OPEN
        : proposal.sfxKey;

  return {
    world: nextWorld,
    reply: finalReply,
    executedAction: validation.executedAction,
    executedParams: validation.executedParams,
    teamInfo,
    receipt,
    guardrailEntry: validation.guardrailEntry,
    reasoningEntry,
    emote: isBlocked ? "alert" : proposal.emote,
    sfxKey: finalSfx,
    source: meta?.source,
    modelUsed: meta?.modelUsed,
  };
}
