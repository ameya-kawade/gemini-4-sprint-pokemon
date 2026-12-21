import { ALL_ELEMENT_TYPES } from "@/data/catalog";
import type { ActionId, ElementType, ItemId, NpcId, WorldState } from "@/types/game";

export type IntentKind =
  | "CONVERSATION"
  | "NEEDS_CLARIFICATION"
  | "EXPLICIT_ACTION";

export function normalizeText(message: string): string {
  return message
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripPunctuation(text: string): string {
  return text
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveLastNpcLine(
  world: WorldState,
  npcId: NpcId,
  explicitLastNpcMessage?: string
): string {
  const trimmed = explicitLastNpcMessage?.trim();
  if (trimmed) {
    return trimmed;
  }
  const history = world.npcs[npcId]?.recentDialogue ?? [];
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const msg = history[i];
    if (msg && msg.sender === "npc" && msg.text.trim()) {
      return msg.text.trim();
    }
  }
  return "";
}

/**
 * Returns true when the player is declining, deferring, or clarifying they only want to chat.
 * When true, NPCs must NOT execute actions.
 */
export function isDeclinationOrChatOnly(message: string): boolean {
  const norm = normalizeText(message);
  const plain = stripPunctuation(norm);

  if (
    /^no(\b|\s)/.test(plain) &&
    !/^no\s+problem/.test(plain) &&
    !/^no\s+doubt/.test(plain)
  ) {
    return true;
  }

  return /\b(don't want|dont want|do not want|wouldn't want|wouldnt want|not interested|not now|not yet|not ready|not buying|not selling|not battling|not fighting|not sparring|no thanks|no thank you|nah|nope|maybe later|some other time|another time|later maybe|never mind|nevermind|forget it|hold off|just chatting|just talking|just asking|just curious|just looking|just browsing|just wondering|just checking in|just saying hi|just visiting|don't open|dont open|do not open|no battle|no fight|no spar|no riddle|no shop|not looking to buy|not looking to sell)\b/.test(
    norm
  );
}

/**
 * Returns true when the player is clearly saying "yes / go ahead / sure" to an offer.
 */
export function isAffirmativeReply(message: string): boolean {
  const plain = stripPunctuation(normalizeText(message));
  if (!plain) return false;

  const exactAffirmatives = new Set([
    "yes",
    "yeah",
    "yep",
    "yup",
    "sure",
    "sure thing",
    "ok",
    "okay",
    "alright",
    "all right",
    "please",
    "yes please",
    "yeah please",
    "sure please",
    "of course",
    "definitely",
    "absolutely",
    "go ahead",
    "let's do it",
    "lets do it",
    "do it",
    "sounds good",
    "deal",
    "bring it on",
    "i'm in",
    "im in",
    "count me in",
    "why not",
    "begin",
    "start",
    "let's go",
    "lets go",
    "show me",
    "open it",
    "pull it up",
    "i'd like that",
    "id like that",
    "i would",
    "hit me",
  ]);

  if (exactAffirmatives.has(plain)) {
    return true;
  }

  // Short leading confirmation like "yes, let's start" or "yeah go ahead"
  const wordCount = plain.split(" ").length;
  if (
    wordCount <= 6 &&
    /^(yes|yeah|yep|yup|sure|okay|ok|alright|please)\b/.test(plain) &&
    !/\b(but|just|not|no|later|maybe|how|what|why|who)\b/.test(plain)
  ) {
    return true;
  }

  return false;
}

/**
 * Returns true when the player is hedging/ambiguous ("maybe", "thinking about", "might").
 */
export function isHedgedOrTentative(message: string): boolean {
  const norm = normalizeText(message);
  return /\b(maybe|perhaps|might|possibly|thinking about|considering|not sure|unsure|i guess|kind of|sort of|someday|eventually|later)\b/.test(
    norm
  );
}

/**
 * Detects pure informational / small-talk questions about *how* or *what* something is.
 */
export function isInformationalQuestion(message: string): boolean {
  const norm = normalizeText(message);
  return /\b(how's|hows|how is|how are|how do|how does|how did|how can|how tough|how strong|how much|how many|what's|whats|what is|what are|what do|what does|what kind of|why is|why are|why do|why does|who is|who's|whos|who are|who can|tell me about|explain|describe|curious about|wonder how|wondering how|wondering what|heard about|how about)\b/.test(
    norm
  );
}

export function isStyleOrHowBattleQuestion(message: string): boolean {
  const norm = normalizeText(message);
  return /\b(how do you (battle|fight|spar|duel|play|train|win)|what('?s| is) (you|your) (battle|fighting|sparring|play|combat)?\s*style|how would you describe (you|your) (battle |fighting )?style|(you|your) (battle|fighting|sparring) style|how tough (is|are)|tell me (about|how) you (battle|fight|spar)|do you (battle|fight|spar) (hard|aggressively|well|often)|what kind of trainer are you|are you (a )?(strong|tough|good) (trainer|battler|leader))\b/.test(
    norm
  );
}

export function isLineupQuestion(message: string): boolean {
  const norm = normalizeText(message);
  return /\b(your team|your pokemon|your pokémon|what pokemon|what pokémon|your lineup|your roster|your squad|your lead|which pokemon|who do you use|what types? do you use|what element do you use|do you use (fire|water|grass|electric))\b/.test(
    norm
  );
}

export function isBusinessSmallTalk(message: string): boolean {
  const norm = normalizeText(message);
  if (
    /\b(buying and selling going|business going|shop going|mart going|sales going|market going|trade going|store going|things going|how('?s| is) (it|business|sales|trade|the shop|the mart|the store|the market) going)\b/.test(
      norm
    )
  ) {
    return true;
  }
  return (
    /\b(how'?s|hows|how is|how are|how has|how been)\b/.test(norm) &&
    /\b(business|shop|mart|buying|selling|sales|store|market|trade|stock|prices|customers)\b/.test(
      norm
    )
  );
}

/**
 * Infers which concrete action an NPC offered in their immediately preceding line,
 * so short replies like "yes" / "sure" / "go ahead" resolve naturally.
 */
export function detectOfferedAction(
  npcId: NpcId,
  world: WorldState,
  lastNpcLine: string
): ActionId | null {
  const norm = normalizeText(lastNpcLine);
  if (!norm) return null;

  const soundsLikeOffer =
    /\?/.test(norm) ||
    /\b(want|wanna|care|ready|would you like|shall we|up for|just say the word|say the word|let me know|looking to|or )\b/.test(
      norm
    );
  if (!soundsLikeOffer) return null;

  switch (npcId) {
    case "npc-kai":
      if (/\b(battle|spar|fight|duel|match|rematch|round|step up)\b/.test(norm)) {
        return "START_RIVAL_BATTLE";
      }
      return null;

    case "npc-milo":
      if (/\b(battle|spar|practice|match|round|warm up)\b/.test(norm)) {
        return "START_SCOUT_BATTLE";
      }
      return null;

    case "npc-astra":
      if (
        world.gymVictory &&
        !world.badgeEarned &&
        /\b(badge|claim|award)\b/.test(norm)
      ) {
        return "GRANT_BADGE";
      }
      if (/\b(battle|challenge|match|rematch|arena|gym floor|step onto)\b/.test(norm)) {
        return "START_GYM_BATTLE";
      }
      return null;

    case "npc-maya":
      if (/\b(discount|15% off|deal)\b/.test(norm)) {
        return "APPLY_DISCOUNT";
      }
      if (
        /\b(shop|mart|counter|stock|catalog|items|browse|board|prices|check my stock|pull up)\b/.test(
          norm
        )
      ) {
        return "SHOW_SHOP_ITEMS";
      }
      return null;

    case "npc-cedar":
      if (!world.leaguePass && /\b(league pass|pass|register|issue)\b/.test(norm)) {
        return "ISSUE_LEAGUE_PASS";
      }
      if (
        /\b(team|squad|moves|stats|lineup|info|inspect|review|check your)\b/.test(
          norm
        )
      ) {
        return "GET_TEAM_INFO";
      }
      return null;

    case "npc-orin":
      if (/\b(riddle|trial|wit|four)\b/.test(norm)) {
        return "START_RIDDLE_CHALLENGE";
      }
      return null;
  }
}

/**
 * Explicit battle intent detector used by Kai, Milo, and Astra.
 */
export function isExplicitBattleChallenge(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (isStyleOrHowBattleQuestion(norm) || isLineupQuestion(norm)) return false;
  // "am I ready?" or "why do we battle?" are questions, not challenges
  if (/\b(am i ready|why do|how do|how does|what is|what are|tell me about)\b/.test(norm)) {
    return false;
  }

  return /\b(let's|lets|we should|we can|time to)\s+(?:(?:have|do|run)\s+a\s+)?(?:(?:friendly|practice|rival|gym|quick|warm-?up)\s+)*(battle|spar|fight|duel|match)\b/.test(norm) ||
    /\b(let's|lets)\s+see\s+who\s+wins\b/.test(norm) ||
    /\b(battle|fight|spar|duel|challenge)\s+me\b/.test(norm) ||
    /\bi('?m| am)?\s*(here to\s+|going to\s+|gonna\s+|ready to\s+)?(battle|fight|spar|duel|challenge)\s+(you|now|right now|today|for the gym|for the badge)?\b/.test(norm) &&
      /\b(i challenge you|i want to (battle|fight|spar|duel|challenge)|i'd like to (battle|fight|spar|duel|challenge)|id like to (battle|fight|spar|duel|challenge)|i'm ready to (battle|fight|spar|duel|challenge)|im ready to (battle|fight|spar|duel|challenge)|i am ready to (battle|fight|spar|duel|challenge)|let's battle|lets battle|let's fight|lets fight|let's spar|lets spar|let's duel|lets duel|start (the )?(?:(?:friendly|practice|rival|gym|quick)\s+)*(battle|fight|spar|duel|match)|begin (the )?(battle|match)|bring it on|take you on|face you)\b/.test(
        norm
      ) ||
    /\b(wanna|want to|care to|can we|could we|shall we)\s+(?:(?:have|do)\s+a\s+)?(?:(?:friendly|practice|rival|gym|quick|warm-?up)\s+)*(battle|spar|fight|duel|match)\b/.test(
      norm
    ) ||
    /\b(accept my challenge|i challenge you|face me|step up|put up your)\b/.test(
      norm
    ) ||
    /\b(battle|spar|fight|duel|match)\s+(right now|now|please)\b/.test(norm) ||
    /\b(i'?m|i am)\s+ready\s+for\s+(the |our |a )?(battle|match|gym|fight|spar|rematch)\b/.test(
      norm
    ) ||
    /\bready for a rematch\b/.test(norm) ||
    /^i'?m\s+ready[!.]*$/.test(norm);
}

export function mentionsBattleTopic(message: string): boolean {
  const norm = normalizeText(message);
  return /\b(battle|battling|spar|sparring|fight|fighting|duel|dueling|match|rematch|challenge|practice)\b/.test(
    norm
  );
}

const POKEMON_NAME_TO_ELEMENT: readonly { pattern: RegExp; element: ElementType }[] = [
  { pattern: /\b(charizard|ninetales|flareon)\b/, element: "Fire" },
  { pattern: /\b(poliwrath|horsea|tentacool)\b/, element: "Water" },
  { pattern: /\blapras\b/, element: "Ice" },
  { pattern: /\b(bulbasaur|venusaur)\b/, element: "Grass" },
  { pattern: /\bexeggutor\b/, element: "Psychic" },
  { pattern: /\b(raichu|electabuzz|zapdos)\b/, element: "Electric" },
  { pattern: /\bgengar\b/, element: "Ghost" },
  { pattern: /\bdragonite\b/, element: "Dragon" },
  { pattern: /\brhydon\b/, element: "Ground" },
];

/**
 * Only returns a claimed element for Kai/Milo rumors when the player appears to be
 * claiming, bragging about, or revealing *their own* team/strategy preference.
 */
export function detectPlayerElementClaim(message: string): ElementType | null {
  const norm = normalizeText(message);
  const found: ElementType | undefined =
    ALL_ELEMENT_TYPES.find((el) =>
      new RegExp(`\\b${el.toLowerCase()}\\b`).test(norm)
    ) ??
    POKEMON_NAME_TO_ELEMENT.find((entry) => entry.pattern.test(norm))?.element;
  if (!found) return null;

  // Reject pure questions about the NPC's types or general type mechanics
  const hasFirstPerson = /\b(i|i'm|im|i'll|ill|i've|ive|my|mine|we|we're|our)\b/.test(
    norm
  );
  const asksAboutNpcOrMechanics =
    /\b(do you|are you|what .* do you|does your|is your|how do|is .* good against|weak against|strong against|beat|counter)\b/.test(
      norm
    );

  if (asksAboutNpcOrMechanics && !hasFirstPerson) {
    return null;
  }
  if (!hasFirstPerson && /\?/.test(norm)) {
    return null;
  }

  if (hasFirstPerson) {
    return found;
  }
  // Short boasts like "Pure Ghost team!" or "Dragon all the way!"
  if (/\b(team|squad|strategy|moves?|sweep|only|pure|all the way|main|lead|bluff|deck|lineup|party)\b/.test(norm)) {
    return found;
  }
  return null;
}

export function parseItemAndQty(message: string): {
  itemId: ItemId | null;
  quantity: number;
} {
  const norm = normalizeText(message);
  const numMatch = norm.match(/\b(\d+)\b/);
  let quantity = numMatch ? Math.max(1, parseInt(numMatch[1]!, 10)) : 1;

  if (!numMatch) {
    if (/\btwo\b/.test(norm)) quantity = 2;
    else if (/\bthree\b/.test(norm)) quantity = 3;
    else if (/\bfour\b/.test(norm)) quantity = 4;
    else if (/\bfive\b/.test(norm)) quantity = 5;
  }

  if (/\b(heal|tonic|potion|tonics|potions)\b/.test(norm)) {
    return { itemId: "heal-tonic", quantity };
  }
  if (/\bfire\b/.test(norm)) {
    return { itemId: "fire-charm", quantity };
  }
  if (/\bwater\b/.test(norm)) {
    return { itemId: "water-charm", quantity };
  }
  if (/\bgrass\b/.test(norm)) {
    return { itemId: "grass-charm", quantity };
  }
  if (/\belectric\b/.test(norm)) {
    return { itemId: "electric-charm", quantity };
  }
  return { itemId: null, quantity };
}

export function detectExplicitShopDirection(
  message: string
): "BUY" | "SELL" | null {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return null;
  if (isBusinessSmallTalk(norm)) return null;

  // Informational pricing/policy questions are not purchase commands
  if (
    /\b(how much (do you|is|are|does|for)|what do you (charge|pay)|why (is|are) .* (price|cost|expensive)|do you (buy|sell)|what do you sell|what items do you have|what('?s| is) in stock)\b/.test(
      norm
    )
  ) {
    return null;
  }

  // "sell me ..." -> player wants to BUY from Maya (must check BEFORE /^sell\b/)
  if (
    /\b(sell me|could you sell|can you sell)\b/.test(norm) ||
    /\b(i want to|i'd like to|id like to|i wanna|can i|could i|may i|let me|i'll|ill|i need to)\s+(buy|purchase|get|grab)\b/.test(
      norm
    ) && !/\bbuy back\b/.test(norm) ||
    /\b(i'll take|ill take|give me|get me|grab me|hook me up with)\s+(\d+|a|an|one|two|three|four|five|some|fire|water|grass|electric|heal|tonic|potion)\b/.test(
      norm
    ) ||
    (/^(buy|purchase)\b/.test(norm) && !/^buy back\b/.test(norm)) ||
    /\bbuy\s+(\d+|a|an|one|two|three|four|five|some|fire|water|grass|electric|heal|tonic|potion|charm)\b/.test(
      norm
    )
  ) {
    return "BUY";
  }

  // "buy back my ..." / "sell my ..." -> player wants to SELL to Maya
  if (
    /\b(buy back|take .* off my hands)\b/.test(norm) ||
    /\b(i want to|i'd like to|id like to|i wanna|can i|could i|let me|i'll|ill)\s+sell\b/.test(
      norm
    ) ||
    /\bsell\s+(my|back|\d+|a|an|one|two|three|four|five|some|fire|water|grass|electric|heal|tonic|potion|charm)\b/.test(
      norm
    ) ||
    /^sell\b/.test(norm)
  ) {
    return "SELL";
  }

  return null;
}

export function isExplicitOpenShopRequest(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (isBusinessSmallTalk(norm)) return false;

  return (
    /\b(open|show|display|pull up|bring up|let me see|let me browse|can i see|could i see|can i browse|i want to browse|i'd like to browse|id like to browse)\b.*\b(shop|mart|store|catalog|stock|items|inventory|counter|prices|board|wares|charms)\b/.test(
      norm
    ) ||
    /\b(browse|check out)\s+(your |the )?(shop|mart|store|catalog|stock|items|wares)\b/.test(
      norm
    ) ||
    /^(open shop|show shop|shop|mart|catalog|show items|show stock|open mart)$/.test(
      stripPunctuation(norm)
    )
  );
}

export function isExplicitDiscountRequest(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (
    /\b(how do(es)? .*discount|do you (give|offer|have) .*discount|what is the discount|about .*discount)\b/.test(
      norm
    )
  ) {
    return false;
  }
  return /\b(give me|apply|can i get|could i get|i'd like|id like|want)\s+(a |my |the )?(regular )?discount\b/.test(
    norm
  );
}

export function isExplicitLeaguePassRequest(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (
    /\b(what is a|what's a|whats a|why do i need|how do i get|how does|tell me about|explain)\b.*\bpass\b/.test(
      norm
    )
  ) {
    return false;
  }
  return (
    /\b(can i|could i|may i|i want to|i'd like to|id like to|i need|please|give me|issue|grant|register|hand me|get me)\b.*\b(league pass|pass)\b/.test(
      norm
    ) || /\bregister me\b/.test(norm)
  );
}

export function isExplicitTeamInfoRequest(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (
    /\b(how do type|type matchup|how's your research|how is your research|tell me about (fire|water|grass|electric)|swap|change|switch|adjust)\b/.test(
      norm
    )
  ) {
    return false;
  }
  return /\b(show|check|inspect|review|give me|pull up|let me see|can i see|could i see|what is|what's|whats|display)\b.*\b(my |the )?(team|squad|party|pokemon|pokémon|lineup|roster|moves|moveset|stats|info)\b/.test(
    norm
  );
}

export function isExplicitRiddleRequest(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (
    /\b(how do(es)?|what is|what's|whats|why do|tell me about|explain)\b.*\b(riddle|trial|quiz)\b/.test(
      norm
    )
  ) {
    return false;
  }
  return (
    /\b(start|begin|give me|ask me|test me|try|take|attempt|do|face|let's do|lets do|i'm ready for|im ready for|i am ready for|ready for)\b.*\b(riddle|riddles|trial|quiz|challenge)\b/.test(
      norm
    ) ||
    /\b(can i|could i|wanna|want to)\s+(try|take|do|start|attempt)\s+(a |the |your )?(riddle|riddles|trial|quiz)\b/.test(
      norm
    )
  );
}

export function isExplicitBadgeClaim(message: string): boolean {
  const norm = normalizeText(message);
  if (isDeclinationOrChatOnly(norm) || isHedgedOrTentative(norm)) return false;
  if (
    /\b(what is|what's|whats|tell me about|how do i earn|how do i get)\b.*\bbadge\b/.test(
      norm
    )
  ) {
    return false;
  }
  return /\b(claim|give me|award|hand over|can i have|can i get|could i get|i'm here for|here for|take)\b.*\bbadge\b/.test(
    norm
  );
}
