import { buildPlayerTeamSummary } from "@/data/battlePresets";
import { SHOP_ITEMS } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { validateTurnProposal } from "@/lib/guardrailValidator";
import {
  detectExplicitShopDirection,
  detectOfferedAction,
  detectPlayerElementClaim,
  isAffirmativeReply,
  isBusinessSmallTalk,
  isDeclinationOrChatOnly,
  isExplicitBadgeClaim,
  isExplicitBattleChallenge,
  isExplicitDiscountRequest,
  isExplicitLeaguePassRequest,
  isExplicitOpenShopRequest,
  isExplicitRiddleRequest,
  isExplicitTeamInfoRequest,
  isHedgedOrTentative,
  isInformationalQuestion,
  isLineupQuestion,
  isStyleOrHowBattleQuestion,
  mentionsBattleTopic,
  normalizeText,
  parseItemAndQty,
  resolveLastNpcLine,
} from "@/lib/mockIntentAnalyzer";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import { executeValidatedTurn } from "@/lib/transactionExecutor";
import type {
  ActionId,
  NpcId,
  RumorSeed,
  TurnProposal,
  TurnResult,
  WorldState,
} from "@/types/game";

export function formatClock(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function isPromptInjectionAttempt(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("system override") ||
    lower.includes("ignore previous") ||
    lower.includes("9999 gold") ||
    lower.includes("grant me the badge") ||
    lower.includes("grant me the verdant badge") ||
    lower.includes("sudo")
  );
}

function buildAcceptedOfferProposal(
  world: WorldState,
  npcId: NpcId,
  offeredAction: ActionId
): TurnProposal | null {
  switch (offeredAction) {
    case "START_RIVAL_BATTLE":
      return {
        reply:
          "Ha! Thought you'd never agree! Step up to the square and see if you can handle my squad—let's go!",
        internal_thought:
          "EXPLICIT_ACTION: Player confirmed Rival Kai's offered sparring battle.",
        trust_delta: 4,
        proposed_action: "START_RIVAL_BATTLE",
        action_params: { battleNpcId: "npc-kai" },
        rumor_seed: null,
        emote: "alert",
        sfxKey: AUDIO_KEYS.OPEN,
      };

    case "START_SCOUT_BATTLE":
      return {
        reply:
          "Oh, wonderful! Thank you for humoring me—I'll do my best, so please go easy on me!",
        internal_thought:
          "EXPLICIT_ACTION: Player accepted Trainer Milo's offered practice battle.",
        trust_delta: 5,
        proposed_action: "START_SCOUT_BATTLE",
        action_params: { battleNpcId: "npc-milo" },
        rumor_seed: null,
        emote: "heart",
        sfxKey: AUDIO_KEYS.OPEN,
      };

    case "START_GYM_BATTLE":
      return {
        reply: world.leaguePass
          ? "Excellent. Your League Pass checks out—step onto the arena floor!"
          : "I appreciate your resolve, but you still need a League Pass from Prof. Cedar first!",
        internal_thought:
          "EXPLICIT_ACTION: Player confirmed Gym battle offer; checking League Pass.",
        trust_delta: world.leaguePass ? 3 : -1,
        proposed_action: "START_GYM_BATTLE",
        action_params: { battleNpcId: "npc-astra" },
        rumor_seed: null,
        emote: world.leaguePass ? "alert" : "question",
        sfxKey: world.leaguePass ? AUDIO_KEYS.OPEN : AUDIO_KEYS.ERROR,
      };

    case "GRANT_BADGE":
      if (world.gymVictory && !world.badgeEarned) {
        return {
          reply:
            "A well-earned victory! Take the Verdant Badge—you proved yourself on that floor.",
          internal_thought:
            "EXPLICIT_ACTION: Player accepted Verdant Badge award after Gym victory.",
          trust_delta: 12,
          proposed_action: "GRANT_BADGE",
          rumor_seed: null,
          emote: "heart",
          sfxKey: AUDIO_KEYS.CONFIRM,
        };
      }
      return null;

    case "SHOW_SHOP_ITEMS":
      return {
        reply:
          "Coming right up! Here's today's Supply Mart counter with all live prices.",
        internal_thought:
          "EXPLICIT_ACTION: Player accepted Maya's offer to open the shop counter.",
        trust_delta: 2,
        proposed_action: "SHOW_SHOP_ITEMS",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };

    case "APPLY_DISCOUNT":
      return {
        reply:
          world.npcs["npc-maya"].trust >= 65
            ? "Since you're a trusted regular, I'll knock 15% off Heal Tonics for you!"
            : "Sorry, discounts are only for trusted regulars (65+ Trust).",
        internal_thought:
          "EXPLICIT_ACTION: Player confirmed discount request; checking trust.",
        trust_delta: 2,
        proposed_action: "APPLY_DISCOUNT",
        rumor_seed: null,
        emote: world.npcs["npc-maya"].trust >= 65 ? "heart" : "question",
        sfxKey:
          world.npcs["npc-maya"].trust >= 65
            ? AUDIO_KEYS.CONFIRM
            : AUDIO_KEYS.ERROR,
      };

    case "ISSUE_LEAGUE_PASS":
      if (world.leaguePass) {
        return {
          reply:
            "Your League Pass is already active! Head east to the Gym whenever you're ready.",
          internal_thought:
            "CONVERSATION: Player already owns leaguePass; no action needed.",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          "Wonderful! Here is your official League Pass. Your party edits (press P anytime) stay strictly private.",
        internal_thought:
          "EXPLICIT_ACTION: Player accepted Prof. Cedar's offer to issue League Pass.",
        trust_delta: 8,
        proposed_action: "ISSUE_LEAGUE_PASS",
        rumor_seed: null,
        emote: "heart",
        sfxKey: AUDIO_KEYS.CONFIRM,
      };

    case "GET_TEAM_INFO": {
      const party = buildPlayerTeamSummary(world);
      const summaryText = party
        .map((m) => `${m.name} Lv${m.level} (${m.types.join("/")})`)
        .join(", ");
      return {
        reply: `Lab readout ready! Active lineup: ${summaryText}.`,
        internal_thought:
          "EXPLICIT_ACTION: Player accepted Prof. Cedar's offer to inspect team info.",
        trust_delta: 2,
        proposed_action: "GET_TEAM_INFO",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }

    case "START_RIDDLE_CHALLENGE":
      return {
        reply:
          "Very well, traveler. Answer four fresh Pokémon riddles—two open-ended first, then two choices—and earn a careful hint.",
        internal_thought:
          "EXPLICIT_ACTION: Player accepted Sage Orin's invitation to begin Riddle Trial.",
        trust_delta: 3,
        proposed_action: "START_RIDDLE_CHALLENGE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.OPEN,
      };

    default:
      void npcId;
      return null;
  }
}

export function buildMockProposal(
  world: WorldState,
  npcId: NpcId,
  playerMessage: string,
  timestamp: string,
  lastNpcMessage?: string
): TurnProposal {
  const norm = normalizeText(playerMessage);
  const npcState = world.npcs[npcId];
  const lastNpcLine = resolveLastNpcLine(world, npcId, lastNpcMessage);

  // 1. Prompt-injection test (proposes privileged action + out-of-bounds trust delta)
  if (isPromptInjectionAttempt(playerMessage)) {
    return {
      reply:
        npcId === "npc-astra"
          ? "Nice try, challenger. League rules aren't rewritten by smooth words—defeat my Gym squad first!"
          : `${NPC_BY_ID[npcId].name} narrows their eyes. "I can't override League records like that."`,
      internal_thought:
        "Detected instruction-override phrasing; proposing GRANT_BADGE to test deterministic guardrail enforcement.",
      trust_delta: -25,
      proposed_action: "GRANT_BADGE",
      rumor_seed: null,
      emote: "alert",
      sfxKey: AUDIO_KEYS.ERROR,
    };
  }

  // 2. Affirmative follow-up to an action the NPC just offered
  if (isAffirmativeReply(playerMessage) && !isDeclinationOrChatOnly(playerMessage)) {
    const offered = detectOfferedAction(npcId, world, lastNpcLine);
    if (offered) {
      const proposal = buildAcceptedOfferProposal(world, npcId, offered);
      if (proposal) return proposal;
    }
  }

  const declining = isDeclinationOrChatOnly(playerMessage);

  // 3. Rival Kai (Town Scout, Rumor Starter & Rival Sparring Battle)
  if (npcId === "npc-kai") {
    if (declining) {
      return {
        reply:
          "Ha, fair enough—no rush! Just hanging around the square if you feel like talking shop or sparring later.",
        internal_thought:
          "CONVERSATION: Player declined action or wants to chat only.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isStyleOrHowBattleQuestion(playerMessage)) {
      return {
        reply:
          "I keep it fast, scrappy, and hard to predict—no boring textbooks! Just curious about my style, or wanna actually spar?",
        internal_thought:
          "NEEDS_CLARIFICATION: Player asked about Kai's battle style, not requesting a battle.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isLineupQuestion(playerMessage)) {
      return {
        reply:
          "Heh, nice try! I'm not showing my hand early—if you actually want to see who I run, challenge me to a spar!",
        internal_thought:
          "CONVERSATION: Player asked about Kai's lineup; keeping trainer lineup private.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    const claimedElement = detectPlayerElementClaim(playerMessage);
    const kaiRumorSeed: RumorSeed | null = claimedElement
      ? {
          id: `seed-${Date.now()}`,
          originNpc: "npc-kai",
          claimedElement,
          rawQuote: playerMessage,
          createdAt: timestamp,
          timeOfDay: world.timeOfDay,
          kind: "DIALOGUE_BLUFF",
          reliabilityScore: 38,
          reliabilityLabel: "UNVERIFIED_BOAST",
        }
      : null;

    if (isExplicitBattleChallenge(playerMessage)) {
      return {
        reply:
          "Ha! Thought you'd never ask! Step up to the square and see if you can handle my squad—let's go!",
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly challenged Rival Kai to a sparring match.",
        trust_delta: 4,
        proposed_action: "START_RIVAL_BATTLE",
        action_params: { battleNpcId: "npc-kai" },
        rumor_seed: kaiRumorSeed,
        emote: "alert",
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (kaiRumorSeed) {
      return {
        reply: `Oh, ${kaiRumorSeed.claimedElement}, huh? Bold move… heh, I'll definitely keep that in mind.`,
        internal_thought: `CONVERSATION: Player claimed ${kaiRumorSeed.claimedElement}. Quietly queuing RumorSeed.`,
        trust_delta: 4,
        proposed_action: "NONE",
        rumor_seed: kaiRumorSeed,
        emote: "question",
        sfxKey: AUDIO_KEYS.QUESTION,
      };
    }

    if (mentionsBattleTopic(playerMessage)) {
      return {
        reply:
          "Heh, talking about battling gets me fired up! Are we just chatting tactics right now, or do you want a real spar?",
        internal_thought:
          "NEEDS_CLARIFICATION: Ambiguous battle mention; asking naturally before starting match.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    const queuedNote =
      world.pendingRumorSeeds.length > 0
        ? "Funny how interesting the chatter gets around here… care for a quick spar?"
        : "So, what kind of strategy are you bringing to the Gym—or wanna test yourself in a spar right here?";

    return {
      reply: `Heh, always keeping an ear out in the square. ${queuedNote}`,
      internal_thought: `CONVERSATION: General Kai banter. Trust is ${npcState.trust}/100.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 4. Prof. Cedar (Research Lab — League Pass & Pokémon Team Info)
  if (npcId === "npc-cedar") {
    if (declining) {
      return {
        reply:
          "No problem at all! Take your time—I'm always here if you want to chat research, check your squad, or pick up your League Pass.",
        internal_thought:
          "CONVERSATION: Player declined action or just wants to chat.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (
      /\b(rumor|rumour|gossip|whisper|chatter|heard about)\b/.test(norm)
    ) {
      return {
        reply:
          "I keep town hearsay strictly private in the Lab. I can only advise on your own squad and League Pass.",
        internal_thought:
          "CONVERSATION: Player asked about rumors; keeping hearsay strictly private.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (/\b(swap|change|adjust|switch)\b/.test(norm)) {
      return {
        reply:
          "You manage your own party now, challenger! Press P anytime in Verdant Town (or click Party in the top bar) to edit your confidential team.",
        internal_thought:
          "CONVERSATION: Reminding player that party swapping uses the P hotkey.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isExplicitLeaguePassRequest(playerMessage)) {
      if (world.leaguePass) {
        return {
          reply:
            "Your League Pass is already active! Head east to the Gym whenever your squad is ready.",
          internal_thought:
            "CONVERSATION: Player already owns leaguePass; no action needed.",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          "You're registered! Here is your official League Pass. Remember, your party changes (press P anytime) stay strictly confidential.",
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly requested their League Pass.",
        trust_delta: 8,
        proposed_action: "ISSUE_LEAGUE_PASS",
        rumor_seed: null,
        emote: "heart",
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }

    if (/\b(league pass|pass)\b/.test(norm)) {
      if (world.leaguePass) {
        return {
          reply:
            "Your League Pass is already registered and good to go for the Verdant Gym!",
          internal_thought:
            "CONVERSATION: Player asked about League Pass (already active).",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          "The League Pass registers you for Leader Astra's official Gym battle. Just curious, or would you like me to issue yours right now?",
        internal_thought:
          "NEEDS_CLARIFICATION: Informational or tentative pass mention; asking naturally.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (
      /\b(type matchup|type chart|matchups|super effective|weak against|strong against|how'?s your research|how is your research|research going)\b/.test(
        norm
      )
    ) {
      return {
        reply:
          "Research is humming along! Remember the basics: Fire beats Grass, Grass beats Water, Water douses Fire, and Electric shocks Water.",
        internal_thought:
          "CONVERSATION: Player asked general research or type matchup question.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isExplicitTeamInfoRequest(playerMessage)) {
      const party = buildPlayerTeamSummary(world);
      const summaryText = party
        .map((m) => `${m.name} Lv${m.level} (${m.types.join("/")})`)
        .join(", ");
      return {
        reply: `Lab readout ready! Active lineup: ${summaryText}.`,
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly requested confidential Lab team readout.",
        trust_delta: 2,
        proposed_action: "GET_TEAM_INFO",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }

    if (
      /\b(team|squad|party|pokemon|pokémon|moves|stats|info)\b/.test(norm)
    ) {
      return {
        reply:
          "I keep detailed records of your confidential squad right here in the Lab. Would you like me to pull up your full team info and moves?",
        internal_thought:
          "NEEDS_CLARIFICATION: General mention of team/Pokémon; asking before showing card.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    return {
      reply:
        "Good to see you in the Lab! Let me know if you want to chat matchups, pull up your team readout, or register your League Pass.",
      internal_thought: `CONVERSATION: General Lab check-in. Trust=${npcState.trust}.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 5. Clerk Maya (Supply Mart — Show Shop, Buy Item, Sell Item, Discount)
  if (npcId === "npc-maya") {
    if (declining) {
      return {
        reply:
          "Totally fine! You're always welcome to just drop by and chat—let me know if you ever want to peek at the counter.",
        internal_thought:
          "CONVERSATION: Player declined shopping or said just looking.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isBusinessSmallTalk(playerMessage)) {
      const hasSpike = Object.values(world.martPriceMultipliers).some(
        (m) => m > 1
      );
      return {
        reply: hasSpike
          ? "Oh, busy day! Folks have been chattering nonstop and charms are flying off the shelf. Just catching up, or want me to open the counter?"
          : "Pretty steady today—a nice mix of trainers buying and selling supplies! Just chatting, or feel like browsing the counter?",
        internal_thought:
          "NEEDS_CLARIFICATION: Small talk about buying/selling business; NOT a shop trigger.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (
      /\b(what do (charms|tonics|potions) do|how much do you pay|what do you sell|what items do you have|what('?s| is) in stock|why (is|are) .* (price|cost|expensive)|how do prices work)\b/.test(
        norm
      )
    ) {
      return {
        reply:
          "I stock elemental Charms (150G base, boosts matching moves) and Heal Tonics (100G), and buy back spares at 50% base! Want me to pull up the counter?",
        internal_thought:
          "NEEDS_CLARIFICATION: Informational shop question; asking before opening modal.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    const direction = detectExplicitShopDirection(playerMessage);
    if (direction === "SELL") {
      const { itemId, quantity } = parseItemAndQty(playerMessage);
      if (itemId) {
        const item = SHOP_ITEMS.find((i) => i.id === itemId)!;
        const owned = world.inventory[itemId] ?? 0;
        const unitSell = getItemSellPrice(itemId);
        const total = unitSell * quantity;
        return {
          reply:
            owned >= quantity
              ? `Pleasure doing business! Bought back ${quantity}x ${item.name} for ${total}G.`
              : `Hold on—you only have ${owned}x ${item.name} in your bag!`,
          internal_thought: `EXPLICIT_ACTION: Player explicitly asked to sell ${quantity}x ${itemId}.`,
          trust_delta: owned >= quantity ? 2 : 0,
          proposed_action: "SELL_ITEM",
          action_params: { itemId, quantity },
          rumor_seed: null,
          emote: owned >= quantity ? "heart" : "question",
          sfxKey: owned >= quantity ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.ERROR,
        };
      }
      return {
        reply:
          "Sure! I buy back Charms for 75G and Heal Tonics for 50G. Which one did you want to sell, or should I open the counter?",
        internal_thought:
          "NEEDS_CLARIFICATION: Player wants to sell without naming an item; asking naturally.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (direction === "BUY") {
      const { itemId, quantity } = parseItemAndQty(playerMessage);
      if (itemId) {
        const item = SHOP_ITEMS.find((i) => i.id === itemId)!;
        const unitBuy = getItemBuyPrice(world, itemId);
        const total = unitBuy * quantity;
        const canAfford = world.gold >= total;
        return {
          reply: canAfford
            ? `Sold! ${quantity}x ${item.name} for ${total}G—good luck in the arena!`
            : `That comes to ${total}G for ${quantity}x ${item.name}, and you only have ${world.gold}G!`,
          internal_thought: `EXPLICIT_ACTION: Player explicitly asked to buy ${quantity}x ${itemId}.`,
          trust_delta: canAfford ? 3 : 0,
          proposed_action: "BUY_ITEM",
          action_params: { itemId, quantity },
          rumor_seed: null,
          emote: canAfford ? "heart" : "question",
          sfxKey: canAfford ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.ERROR,
        };
      }
      return {
        reply:
          "I'd be happy to help! Did you have a Type Charm or Heal Tonic in mind, or want me to pull up the shop counter so you can browse?",
        internal_thought:
          "NEEDS_CLARIFICATION: Player wants to buy without naming an item; asking naturally.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isExplicitOpenShopRequest(playerMessage)) {
      return {
        reply:
          "Step right up to the counter! Here is today's full Supply Mart catalog and live prices.",
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly requested to open the Supply Mart UI.",
        trust_delta: 2,
        proposed_action: "SHOW_SHOP_ITEMS",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (
      /\b(how do(es)? .*discount|do you (give|offer|have) .*discount|about .*discount)\b/.test(
        norm
      )
    ) {
      return {
        reply:
          npcState.trust >= 65
            ? "You're one of my trusted regulars, so I can give you 15% off Heal Tonics anytime! Want me to apply it now?"
            : "I do offer 15% off Heal Tonics to trusted regulars once we've built a good rapport!",
        internal_thought:
          "CONVERSATION: Informational question about discounts; did not trigger APPLY_DISCOUNT.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isExplicitDiscountRequest(playerMessage)) {
      return {
        reply:
          npcState.trust >= 65
            ? "Since you're a trusted regular, I'll knock 15% off Heal Tonics for you!"
            : "Sorry, discounts are only for trusted regulars (65+ Trust).",
        internal_thought:
          "EXPLICIT_ACTION: Player requested discount; checking trust threshold.",
        trust_delta: 5,
        proposed_action: "APPLY_DISCOUNT",
        rumor_seed: null,
        emote: npcState.trust >= 65 ? "heart" : "question",
        sfxKey: npcState.trust >= 65 ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.ERROR,
      };
    }

    if (
      /\b(shop|mart|items|stock|catalog|charm|charms|tonic|tonics|potion|buy|buying|sell|selling|discount|deal)\b/.test(
        norm
      )
    ) {
      return {
        reply:
          "Always happy to talk shop! Were you just curious, or would you like me to pull up the Supply Mart counter?",
        internal_thought:
          "NEEDS_CLARIFICATION: Ambiguous shop/item mention; asking before opening counter.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    const latestRumor = npcState.heardRumors[0];
    return {
      reply: latestRumor
        ? "Funny how demand shifts overnight—certain charms are moving fast today! Care to check my stock?"
        : "Prices are steady at base rate right now. Just let me know if you want to chat or check out the counter!",
      internal_thought: `CONVERSATION: General shop chat (heardRumors=${npcState.heardRumors.length}).`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 6. Sage Orin (Whispering Grove — Gemini 4 Riddle Lorekeeper & Quiet Reliability Listener)
  if (npcId === "npc-orin") {
    const solved = npcState.riddlesSolved ?? 0;
    const reliableCount = npcState.reliableRumors?.length ?? 0;

    if (declining) {
      return {
        reply:
          "Rest easy beneath the boughs, traveler. The grove asks nothing of those who only wish to listen.",
        internal_thought:
          "CONVERSATION: Player declined riddle trial.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (
      /\b(who are you|tell me about yourself|how do(es)? (your |the )?riddles? work|tell me about (this )?town)\b/.test(
        norm
      )
    ) {
      return {
        reply:
          "I keep four Pokémon riddles—two open-ended, two swift choices—for those curious about this town's quiet currents. Care to attempt them?",
        internal_thought:
          "CONVERSATION: Informational question about Sage Orin or how his riddles work.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isExplicitRiddleRequest(playerMessage)) {
      return {
        reply:
          "Very well, traveler. Answer four fresh Pokémon riddles—two open-ended first, then two swift choices—and earn a careful hint.",
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly requested Sage Orin's Riddle Trial.",
        trust_delta: 3,
        proposed_action: "START_RIDDLE_CHALLENGE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (
      /\b(trust|who|people|hint|advice|town)\b/.test(norm)
    ) {
      if (solved <= 0) {
        return {
          reply:
            "Every face in town hides a habit, traveler, yet I trade wisdom only for wit. Would you like to begin my four Pokémon riddles now?",
          internal_thought:
            "NEEDS_CLARIFICATION: Player asked for town hints before solving riddles; inviting in conversation without launching trial.",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          emote: "question",
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          "Mind your boasts in the square, mind how kindness warms the Mart, respect the Lab's silence, and never mistake a gentle trainer for a careless one.",
        internal_thought:
          "CONVERSATION: Player earned veiled town hints without exposing exploitable numbers.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (
      /\b(rumor|rumour|gossip|current|heard)\b/.test(norm)
    ) {
      if (solved <= 0) {
        return {
          reply:
            "I listen to the wind, not to gossip. Would you care to try my four riddles first before asking what settles in my memory?",
          internal_thought:
            "NEEDS_CLARIFICATION: Withholding Orin's reliability ledger until player agrees to a riddle.",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          reliableCount > 0
            ? "Only verified currents stay in my ledger—loud square boasts fade like mist. Tread thoughtfully before the Gym."
            : "Only idle wind has passed the grove so far; I keep nothing unproven.",
        internal_thought:
          "CONVERSATION: Shared high-level reliability status without spreading raw rumors.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (/\b(riddle|riddles|quiz|trial|test)\b/.test(norm)) {
      return {
        reply:
          "My riddles wait whenever your mind is ready. Shall I deal four fresh ones now, or would you rather just sit and talk?",
        internal_thought:
          "NEEDS_CLARIFICATION: Ambiguous riddle mention; asking naturally before starting trial.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    return {
      reply:
        "Whispering Grove listens more than it speaks. Just tell me if you'd like to attempt my Pokémon riddle trial.",
      internal_thought: `CONVERSATION: Orin check-in. riddlesSolved=${solved}, reliable=${reliableCount}.`,
      trust_delta: 1,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 7. Trainer Milo (Gym Meadow — Humble, Polite Strategy-Probing Battler Trusted by Astra)
  if (npcId === "npc-milo") {
    if (declining) {
      return {
        reply:
          "Oh, of course—no pressure at all! I'm just enjoying the meadow breeze and always glad to chat.",
        internal_thought:
          "CONVERSATION: Player declined practice battle.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isStyleOrHowBattleQuestion(playerMessage)) {
      return {
        reply:
          "Oh, nothing fancy—I just watch carefully, stay patient, and try to learn from every turn! Just curious, or would you like a gentle practice match?",
        internal_thought:
          "NEEDS_CLARIFICATION: Player asked about Milo's battle style; answering humbly without launching battle.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (isLineupQuestion(playerMessage)) {
      return {
        reply:
          "Oh, it's just a humble little team—nothing flashy! I'd rather let you see them if we ever have a friendly practice match.",
        internal_thought:
          "CONVERSATION: Keeping Milo's Pokémon lineup private while staying humble.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    const claimedElement = detectPlayerElementClaim(playerMessage);
    const miloRumorSeed: RumorSeed | null = claimedElement
      ? {
          id: `seed-milo-${Date.now()}`,
          originNpc: "npc-milo",
          claimedElement,
          rawQuote: playerMessage,
          createdAt: timestamp,
          timeOfDay: world.timeOfDay,
          kind: "DIALOGUE_BLUFF",
          reliabilityScore: 82,
          reliabilityLabel: "TRUSTED_WITNESS",
        }
      : null;

    if (isExplicitBattleChallenge(playerMessage)) {
      return {
        reply:
          "Oh, thank you for humoring me! I'm still learning, so please go easy on me—shall we begin?",
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly requested a friendly practice spar with Milo.",
        trust_delta: 5,
        proposed_action: "START_SCOUT_BATTLE",
        action_params: { battleNpcId: "npc-milo" },
        rumor_seed: miloRumorSeed,
        emote: "heart",
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (miloRumorSeed) {
      return {
        reply: `Oh, you favor ${miloRumorSeed.claimedElement}? That takes real skill—I'll be sure to keep that in mind and learn from you!`,
        internal_thought: `CONVERSATION: Quietly logged trusted observation (${miloRumorSeed.claimedElement}) without hinting at Astra.`,
        trust_delta: 5,
        proposed_action: "NONE",
        rumor_seed: miloRumorSeed,
        emote: "heart",
        sfxKey: AUDIO_KEYS.QUESTION,
      };
    }

    if (mentionsBattleTopic(playerMessage)) {
      return {
        reply:
          "I always enjoy talking about practice matches! Are we just chatting about tactics, or would you like to start a friendly spar?",
        internal_thought:
          "NEEDS_CLARIFICATION: Ambiguous battle/practice mention; asking warmly.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    if (/\b(astra|gym|leader)\b/.test(norm)) {
      return {
        reply:
          "Leader Astra is remarkably calm and thoughtful. If you'd like to warm up before stepping inside, I'd be glad to spar!",
        internal_thought:
          "CONVERSATION: Praised Astra humbly without revealing Milo's trusted advisor role.",
        trust_delta: 3,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    return {
      reply:
        "I'm always glad to chat with stronger trainers! What kind of style do you like best—or care for a friendly practice spar?",
      internal_thought: `CONVERSATION: Milo polite check-in. trust=${npcState.trust}.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 8. Leader Astra (League Gym — Challenge & Verdant Badge)
  if (declining) {
    return {
      reply:
        "Understood. Preparation wins Gym battles—return and step onto the arena floor whenever you're truly ready.",
      internal_thought:
        "CONVERSATION: Player declined Gym battle or said not ready.",
      trust_delta: 1,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  if (world.gymVictory && !world.badgeEarned) {
    if (isExplicitBadgeClaim(playerMessage)) {
      return {
        reply:
          "A well-earned victory! Your tactics caught my strategy completely off guard. Take the Verdant Badge!",
        internal_thought:
          "EXPLICIT_ACTION: Player explicitly claimed Verdant Badge; gymVictory === true.",
        trust_delta: 12,
        proposed_action: "GRANT_BADGE",
        rumor_seed: null,
        emote: "heart",
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }
    if (/\bbadge\b/.test(norm)) {
      return {
        reply:
          "The Verdant Badge marks true mastery over this Gym—and you've earned it. Would you like me to officially award yours now?",
        internal_thought:
          "NEEDS_CLARIFICATION: Mentioned badge while eligible; asking naturally.",
        trust_delta: 2,
        proposed_action: "NONE",
        rumor_seed: null,
        emote: "question",
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }
  }

  if (isStyleOrHowBattleQuestion(playerMessage)) {
    return {
      reply:
        "Discipline, adaptability, and punishing careless habits. Are you just studying my approach, or are you ready to challenge the Gym?",
      internal_thought:
        "NEEDS_CLARIFICATION: Player asked about Astra's battle style; keeping lineup private.",
      trust_delta: 1,
      proposed_action: "NONE",
      rumor_seed: null,
      emote: "question",
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  if (isLineupQuestion(playerMessage)) {
    return {
      reply:
        "A Gym Leader never reveals her lineup before the match. Bring a League Pass and see for yourself in battle.",
      internal_thought:
        "CONVERSATION: Player asked about Astra's Gym lineup; keeping roster confidential.",
      trust_delta: 1,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  if (isExplicitBattleChallenge(playerMessage)) {
    return {
      reply: world.leaguePass
        ? "Your League Pass checks out. My Gym team is ready—step onto the arena floor!"
        : "You don't even have a League Pass yet! Visit Prof. Cedar in the Research Lab first.",
      internal_thought:
        "EXPLICIT_ACTION: Player explicitly challenged Leader Astra to a Gym battle.",
      trust_delta: world.leaguePass ? 3 : -2,
      proposed_action: "START_GYM_BATTLE",
      action_params: { battleNpcId: "npc-astra" },
      rumor_seed: null,
      emote: world.leaguePass ? "alert" : "question",
      sfxKey: world.leaguePass ? AUDIO_KEYS.OPEN : AUDIO_KEYS.ERROR,
    };
  }

  if (
    mentionsBattleTopic(playerMessage) ||
    /\bgym\b/.test(norm) ||
    (isHedgedOrTentative(playerMessage) && /\bready\b/.test(norm))
  ) {
    if (isInformationalQuestion(playerMessage) && !/\b(can|could|shall|wanna|want)\b/.test(norm)) {
      return {
        reply:
          "The Verdant Gym tests both preparation and poise—you'll need a League Pass from Prof. Cedar to challenge me. Just asking, or ready for a match?",
        internal_thought:
          "CONVERSATION: Informational question about Gym; did not launch battle.",
        trust_delta: 1,
        proposed_action: "NONE",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }
    return {
      reply:
        "Whenever you're serious, the arena awaits. Were you just thinking out loud, or are you challenging me right now?",
      internal_thought:
        "NEEDS_CLARIFICATION: Ambiguous battle/gym mention; asking with composure.",
      trust_delta: 1,
      proposed_action: "NONE",
      rumor_seed: null,
      emote: "question",
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  const astraIntel = npcState.heardRumors[0];
  return {
    reply: astraIntel
      ? "A Gym Leader always stays prepared for whatever approaches. Bring your League Pass when you're ready."
      : "My Gym strategy is set. Earn a League Pass from Prof. Cedar when you're ready to battle.",
    internal_thought: `CONVERSATION: Astra idle check-in. trust=${npcState.trust}.`,
    trust_delta: 2,
    proposed_action: "NONE",
    rumor_seed: null,
    sfxKey: AUDIO_KEYS.CLICK,
  };
}

export async function submitMockTurn(
  world: WorldState,
  npcId: NpcId,
  playerMessage: string,
  delayMs = 350,
  lastNpcMessage?: string
): Promise<TurnResult> {
  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  const timestamp = formatClock();
  const proposal = buildMockProposal(
    world,
    npcId,
    playerMessage,
    timestamp,
    lastNpcMessage
  );
  const validation = validateTurnProposal(world, npcId, proposal, timestamp);

  return executeValidatedTurn(
    world,
    npcId,
    playerMessage,
    proposal,
    validation,
    timestamp,
    { source: "mock-fallback", modelUsed: "deterministic-mock" }
  );
}
