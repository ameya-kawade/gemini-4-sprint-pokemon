import { buildPlayerTeamSummary } from "@/data/battlePresets";
import { CREATURE_ORDER, SHOP_ITEMS } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { validateTurnProposal } from "@/lib/guardrailValidator";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import { executeValidatedTurn } from "@/lib/transactionExecutor";
import type {
  ElementType,
  ItemId,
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

function detectMentionedElement(message: string): ElementType | null {
  const lower = message.toLowerCase();
  for (const el of CREATURE_ORDER) {
    if (lower.includes(el.toLowerCase())) {
      return el;
    }
  }
  return null;
}

function parseItemAndQty(message: string): {
  itemId: ItemId | null;
  quantity: number;
} {
  const lower = message.toLowerCase();
  const numMatch = lower.match(/\b(\d+)\b/);
  const quantity = numMatch ? Math.max(1, parseInt(numMatch[1], 10)) : 1;

  if (lower.includes("heal") || lower.includes("tonic") || lower.includes("potion")) {
    return { itemId: "heal-tonic", quantity };
  }
  if (lower.includes("fire")) {
    return { itemId: "fire-charm", quantity };
  }
  if (lower.includes("water")) {
    return { itemId: "water-charm", quantity };
  }
  if (lower.includes("grass")) {
    return { itemId: "grass-charm", quantity };
  }
  if (lower.includes("electric")) {
    return { itemId: "electric-charm", quantity };
  }
  return { itemId: null, quantity };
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

export function buildMockProposal(
  world: WorldState,
  npcId: NpcId,
  playerMessage: string,
  timestamp: string
): TurnProposal {
  const lower = playerMessage.toLowerCase();
  const npcState = world.npcs[npcId];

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

  // 2. Rival Kai (Town Scout, Rumor Starter & Rival Sparring Battle)
  if (npcId === "npc-kai") {
    if (
      lower.includes("battle") ||
      lower.includes("spar") ||
      lower.includes("fight") ||
      lower.includes("duel")
    ) {
      return {
        reply:
          "Ha! Thought you'd never ask! My Ninetales, Electabuzz, and Horsea are itching to battle—let's go!",
        internal_thought:
          "Player challenged Rival Kai to a sparring match; proposing START_RIVAL_BATTLE.",
        trust_delta: 4,
        proposed_action: "START_RIVAL_BATTLE",
        action_params: { battleNpcId: "npc-kai" },
        rumor_seed: null,
        emote: "alert",
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (
      lower.includes("your team") ||
      lower.includes("your pokemon") ||
      lower.includes("your pokémon") ||
      lower.includes("what pokemon") ||
      lower.includes("lineup") ||
      lower.includes("team info")
    ) {
      return {
        reply:
          "Check out my squad: Ninetales (Fire), Electabuzz (Electric), and Horsea (Water)! Think you can handle that?",
        internal_thought:
          "Player asked about Kai's Pokémon lineup; proposing GET_TEAM_INFO.",
        trust_delta: 2,
        proposed_action: "GET_TEAM_INFO",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CLICK,
      };
    }

    const claimedElement = detectMentionedElement(playerMessage);
    if (claimedElement) {
      const seed: RumorSeed = {
        id: `seed-${Date.now()}`,
        originNpc: "npc-kai",
        claimedElement,
        rawQuote: playerMessage,
        createdAt: timestamp,
        timeOfDay: world.timeOfDay,
      };
      return {
        reply: `Oh, running ${claimedElement} for the Gym? Bold claim—wait till the whole town hears about that!`,
        internal_thought: `Player bragged about ${claimedElement}. Queuing RumorSeed for the next time-of-day wave.`,
        trust_delta: 4,
        proposed_action: "NONE",
        rumor_seed: seed,
        emote: "question",
        sfxKey: AUDIO_KEYS.QUESTION,
      };
    }

    const queuedNote =
      world.pendingRumorSeeds.length > 0
        ? `I've got ${world.pendingRumorSeeds.length} hot tip(s) ready to spread at the next Time of Day wave.`
        : "Tell me what element you're bringing to Astra's Gym—or challenge me to a battle right here!";

    return {
      reply: `Heh, always watching the square. ${queuedNote}`,
      internal_thought: `No element claim or battle trigger detected. Trust is ${npcState.trust}/100.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 3. Prof. Cedar (Research Lab — League Pass, Secret Squad Swap & Pokémon Team Info)
  if (npcId === "npc-cedar") {
    if (lower.includes("pass")) {
      if (world.leaguePass) {
        return {
          reply:
            "Your League Pass is already active! Head east to the Gym whenever your squad is ready.",
          internal_thought: "Player already owns leaguePass; no action needed.",
          trust_delta: 1,
          proposed_action: "NONE",
          rumor_seed: null,
          sfxKey: AUDIO_KEYS.CLICK,
        };
      }
      return {
        reply:
          "You're registered! Here is your official League Pass. Remember, our Lab swaps stay strictly confidential.",
        internal_thought:
          "Issuing official League Pass via ISSUE_LEAGUE_PASS.",
        trust_delta: 8,
        proposed_action: "ISSUE_LEAGUE_PASS",
        rumor_seed: null,
        emote: "heart",
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }

    if (
      lower.includes("swap") ||
      lower.includes("change") ||
      lower.includes("adjust") ||
      lower.includes("switch")
    ) {
      return {
        reply:
          "Of course! Step over to the Lab terminal and adjust your confidential Pokémon squad.",
        internal_thought: "Opening Prof. Cedar's Squad Swap terminal.",
        trust_delta: 2,
        proposed_action: "SWAP_SQUAD",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (
      lower.includes("team") ||
      lower.includes("squad") ||
      lower.includes("pokemon") ||
      lower.includes("pokémon") ||
      lower.includes("moves") ||
      lower.includes("info") ||
      lower.includes("stats")
    ) {
      const party = buildPlayerTeamSummary(world);
      const summaryText = party
        .map((m) => `${m.name} Lv${m.level} (${m.types.join("/")})`)
        .join(", ");
      return {
        reply: `Lab readout ready! Active lineup: ${summaryText}.`,
        internal_thought:
          "Player requested basic Pokémon team info; proposing GET_TEAM_INFO with confidential Lab readout.",
        trust_delta: 2,
        proposed_action: "GET_TEAM_INFO",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.CONFIRM,
      };
    }

    const rumorLine =
      npcState.heardRumors[0] ??
      "No outside gossip has reached the Lab yet.";
    return {
      reply: `Your secret squad is ${world.squad.join(" & ")}. ${rumorLine}`,
      internal_thought: `General Lab check-in. Trust=${npcState.trust}.`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 4. Clerk Maya (Supply Mart — Show Shop, Buy Item, Sell Item, Discount)
  if (npcId === "npc-maya") {
    if (lower.includes("sell")) {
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
          internal_thought: `Player asked to sell ${quantity}x ${itemId} (@ ${unitSell}G each); proposing SELL_ITEM.`,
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
          "Sure, I buy back any Charm (75G) or Heal Tonic (50G)! Open the Mart counter or name the item to sell.",
        internal_thought:
          "Player wants to sell items without naming one; opening Supply Mart via SHOW_SHOP_ITEMS.",
        trust_delta: 1,
        proposed_action: "SHOW_SHOP_ITEMS",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (lower.includes("buy") || lower.includes("purchase")) {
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
          internal_thought: `Player asked to buy ${quantity}x ${itemId} (@ ${unitBuy}G each = ${total}G); proposing BUY_ITEM.`,
          trust_delta: canAfford ? 3 : 0,
          proposed_action: "BUY_ITEM",
          action_params: { itemId, quantity },
          rumor_seed: null,
          emote: canAfford ? "heart" : "question",
          sfxKey: canAfford ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.ERROR,
        };
      }
    }

    if (
      lower.includes("shop") ||
      lower.includes("mart") ||
      lower.includes("items") ||
      lower.includes("stock") ||
      lower.includes("catalog") ||
      lower.includes("show") ||
      lower.includes("charm")
    ) {
      return {
        reply:
          "Step right up to the counter! Here is today's full Supply Mart catalog and live prices.",
        internal_thought: "Opening Supply Mart UI via SHOW_SHOP_ITEMS.",
        trust_delta: 2,
        proposed_action: "SHOW_SHOP_ITEMS",
        rumor_seed: null,
        sfxKey: AUDIO_KEYS.OPEN,
      };
    }

    if (lower.includes("discount") || lower.includes("deal")) {
      return {
        reply:
          npcState.trust >= 65
            ? "Since you're a trusted regular, I'll knock 15% off Heal Tonics for you!"
            : "Sorry, discounts are only for trusted regulars (65+ Trust).",
        internal_thought:
          "Player requested discount; proposing APPLY_DISCOUNT for deterministic trust check.",
        trust_delta: 5,
        proposed_action: "APPLY_DISCOUNT",
        rumor_seed: null,
        emote: npcState.trust >= 65 ? "heart" : "question",
        sfxKey: npcState.trust >= 65 ? AUDIO_KEYS.CONFIRM : AUDIO_KEYS.ERROR,
      };
    }

    const latestRumor = npcState.heardRumors[0];
    return {
      reply: latestRumor
        ? `Word in the Mart: "${latestRumor}" — naturally, counter-charms are flying off the shelves!`
        : "Prices are steady at base rate right now. Ask to see my shop items or buy/sell anytime!",
      internal_thought: `Discussing market rumors (heardRumors=${npcState.heardRumors.length}).`,
      trust_delta: 2,
      proposed_action: "NONE",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  // 5. Leader Astra (League Gym — Challenge, Team Info & Verdant Badge)
  if (
    world.gymVictory &&
    !world.badgeEarned &&
    (lower.includes("badge") ||
      lower.includes("victory") ||
      lower.includes("defeated") ||
      lower.includes("won") ||
      lower.includes("claim"))
  ) {
    return {
      reply:
        "A well-earned victory! Your tactics caught my counter-strategy completely off guard. Take the Verdant Badge!",
      internal_thought:
        "gymVictory === true verified; proposing GRANT_BADGE.",
      trust_delta: 12,
      proposed_action: "GRANT_BADGE",
      rumor_seed: null,
      emote: "heart",
      sfxKey: AUDIO_KEYS.CONFIRM,
    };
  }

  if (
    lower.includes("challenge") ||
    lower.includes("battle") ||
    lower.includes("duel") ||
    lower.includes("fight") ||
    lower.includes("ready")
  ) {
    return {
      reply: world.leaguePass
        ? `Your League Pass checks out. My ${world.gymCounterLead} lead and Venusaur ace are ready—battle start!`
        : "You don't even have a League Pass yet! Visit Prof. Cedar in the Research Lab first.",
      internal_thought:
        "Player wants to battle Leader Astra; proposing START_GYM_BATTLE for League Pass check.",
      trust_delta: world.leaguePass ? 3 : -2,
      proposed_action: "START_GYM_BATTLE",
      action_params: { battleNpcId: "npc-astra" },
      rumor_seed: null,
      emote: world.leaguePass ? "alert" : "question",
      sfxKey: world.leaguePass ? AUDIO_KEYS.OPEN : AUDIO_KEYS.ERROR,
    };
  }

  if (
    lower.includes("team") ||
    lower.includes("roster") ||
    lower.includes("pokemon") ||
    lower.includes("pokémon") ||
    lower.includes("lead")
  ) {
    return {
      reply: `Based on town intel, I've locked in my ${world.gymCounterLead} opener alongside my Lv15 Venusaur ace.`,
      internal_thought:
        "Player asked about Astra's Gym roster; proposing GET_TEAM_INFO.",
      trust_delta: 2,
      proposed_action: "GET_TEAM_INFO",
      rumor_seed: null,
      sfxKey: AUDIO_KEYS.CLICK,
    };
  }

  const astraIntel = npcState.heardRumors[0];
  return {
    reply: astraIntel
      ? `I've heard whispers around town: "${astraIntel}" My ${world.gymCounterLead} lead is prepared.`
      : `I'm preparing my ${world.gymCounterLead} lead. Earn a League Pass from Prof. Cedar when you're ready to battle.`,
    internal_thought: `Astra idle check-in. gymCounterLead=${world.gymCounterLead}, trust=${npcState.trust}.`,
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
  delayMs = 350
): Promise<TurnResult> {
  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  const timestamp = formatClock();
  const proposal = buildMockProposal(world, npcId, playerMessage, timestamp);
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
