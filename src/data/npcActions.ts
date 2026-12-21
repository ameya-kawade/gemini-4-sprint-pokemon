import { Type, type FunctionDeclaration } from "@google/genai";
import { SHOP_ITEMS } from "@/data/catalog";
import type {
  ActionId,
  ActionParams,
  NpcId,
  TeamMemberSummary,
  TransactionReceipt,
} from "@/types/game";

export type CanonicalActionId = Exclude<ActionId, "NONE" | "OPEN_SHOP">;

export type NpcUiEffect =
  | "OPEN_SHOP_MODAL"
  | "OPEN_SQUAD_MODAL"
  | "OPEN_BATTLE_SCREEN"
  | "OPEN_RIDDLE_CHALLENGE"
  | "SHOW_TEAM_CARD"
  | "SHOW_TRANSACTION_RECEIPT"
  | "STATUS_BADGE_UPDATE";

export interface NpcActionDescriptor {
  actionId: CanonicalActionId;
  functionName: string;
  owners: readonly NpcId[];
  uiEffect: NpcUiEffect;
  summary: string;
  precondition: string;
  declaration: FunctionDeclaration;
}

const ITEM_ID_ENUM = SHOP_ITEMS.map((item) => item.id);

export const NPC_ACTION_REGISTRY: Record<
  CanonicalActionId,
  NpcActionDescriptor
> = {
  SHOW_SHOP_ITEMS: {
    actionId: "SHOW_SHOP_ITEMS",
    functionName: "show_shop_items",
    owners: ["npc-maya"],
    uiEffect: "OPEN_SHOP_MODAL",
    summary:
      "Opens Clerk Maya's Supply Mart UI displaying all items, live buy prices, and 50% sell-back prices.",
    precondition: "Only Clerk Maya (npc-maya).",
    declaration: {
      name: "show_shop_items",
      description:
        "Open the Supply Mart UI screen so the player can browse items, buy charms/tonics, or sell items.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  BUY_ITEM: {
    actionId: "BUY_ITEM",
    functionName: "buy_item",
    owners: ["npc-maya"],
    uiEffect: "SHOW_TRANSACTION_RECEIPT",
    summary:
      "Purchases `quantity` of `itemId` from Clerk Maya at the current live buy price (`action_params: { itemId, quantity }`).",
    precondition:
      "Only Clerk Maya; player Gold must cover `liveBuyPrice * quantity`.",
    declaration: {
      name: "buy_item",
      description:
        "Buy an item for the player from Supply Mart stock, deducting Gold and adding to inventory.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          itemId: {
            type: Type.STRING,
            enum: ITEM_ID_ENUM,
            description: "Exact catalog item ID to purchase.",
          },
          quantity: {
            type: Type.INTEGER,
            description: "Number of units to purchase (1-10).",
          },
        },
        required: ["itemId", "quantity"],
      },
    },
  },

  SELL_ITEM: {
    actionId: "SELL_ITEM",
    functionName: "sell_item",
    owners: ["npc-maya"],
    uiEffect: "SHOW_TRANSACTION_RECEIPT",
    summary:
      "Sells `quantity` of `itemId` from the player's inventory back to Clerk Maya at 50% of base price (`action_params: { itemId, quantity }`).",
    precondition:
      "Only Clerk Maya; player must own at least `quantity` of `itemId`.",
    declaration: {
      name: "sell_item",
      description:
        "Buy back an item from the player's inventory at 50% of base price and refund Gold.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          itemId: {
            type: Type.STRING,
            enum: ITEM_ID_ENUM,
            description: "Exact catalog item ID the player is selling.",
          },
          quantity: {
            type: Type.INTEGER,
            description: "Number of units to sell (1-10).",
          },
        },
        required: ["itemId", "quantity"],
      },
    },
  },

  APPLY_DISCOUNT: {
    actionId: "APPLY_DISCOUNT",
    functionName: "apply_discount",
    owners: ["npc-maya"],
    uiEffect: "STATUS_BADGE_UPDATE",
    summary:
      "Applies a 15% trusted-regular discount to Heal Tonics at the Supply Mart.",
    precondition: "Only Clerk Maya; requires Maya trust >= 65.",
    declaration: {
      name: "apply_discount",
      description:
        "Grant a 15% regular-customer discount on Heal Tonics when Maya's trust is at least 65.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  GET_TEAM_INFO: {
    actionId: "GET_TEAM_INFO",
    functionName: "get_pokemon_team_info",
    owners: ["npc-cedar"],
    uiEffect: "SHOW_TEAM_CARD",
    summary:
      "Displays the player's confidential Lab Pokémon Team Info card in the UI (species, types, level, HP, and moveset).",
    precondition: "Only Prof. Cedar (npc-cedar).",
    declaration: {
      name: "get_pokemon_team_info",
      description:
        "Show the player's confidential Research Lab Pokémon team info (species, types, level, HP, and moveset) in the dialogue UI.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  SWAP_SQUAD: {
    actionId: "SWAP_SQUAD",
    functionName: "open_squad_swap",
    owners: [],
    uiEffect: "OPEN_SQUAD_MODAL",
    summary:
      "Deprecated NPC action. Players now open the Pokémon Party Manager directly by pressing P anywhere in Verdant Town.",
    precondition: "Disabled for all NPCs (player presses P directly).",
    declaration: {
      name: "open_squad_swap",
      description:
        "Disabled. Players manage their own Pokémon party directly with the P key.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  ISSUE_LEAGUE_PASS: {
    actionId: "ISSUE_LEAGUE_PASS",
    functionName: "issue_league_pass",
    owners: ["npc-cedar"],
    uiEffect: "STATUS_BADGE_UPDATE",
    summary:
      "Issues the official League Pass unlocking Leader Astra's Verdant Gym challenge.",
    precondition: "Only Prof. Cedar (npc-cedar).",
    declaration: {
      name: "issue_league_pass",
      description: "Grant the official League Pass to the challenger.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  START_GYM_BATTLE: {
    actionId: "START_GYM_BATTLE",
    functionName: "start_gym_battle",
    owners: ["npc-astra"],
    uiEffect: "OPEN_BATTLE_SCREEN",
    summary:
      "Launches the FireRed Gym Battle screen against Leader Astra.",
    precondition:
      "Only Leader Astra (npc-astra); requires `leaguePassActive === true`.",
    declaration: {
      name: "start_gym_battle",
      description:
        "Start an official Verdant Gym Pokémon battle against Leader Astra and open the battle screen.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  START_RIVAL_BATTLE: {
    actionId: "START_RIVAL_BATTLE",
    functionName: "start_rival_battle",
    owners: ["npc-kai"],
    uiEffect: "OPEN_BATTLE_SCREEN",
    summary:
      "Launches the FireRed Battle screen against Rival Kai for a Town Square sparring match (100G prize).",
    precondition: "Only Rival Kai (npc-kai); no League Pass required.",
    declaration: {
      name: "start_rival_battle",
      description:
        "Start a sparring Pokémon battle against Rival Kai and open the battle screen.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  START_SCOUT_BATTLE: {
    actionId: "START_SCOUT_BATTLE",
    functionName: "start_friendly_battle",
    owners: ["npc-milo"],
    uiEffect: "OPEN_BATTLE_SCREEN",
    summary:
      "Launches a friendly practice Pokémon battle against Trainer Milo in Gym Meadow (110G friendly purse).",
    precondition: "Only Trainer Milo (npc-milo); no League Pass required.",
    declaration: {
      name: "start_friendly_battle",
      description:
        "Start a friendly practice battle against Trainer Milo in Gym Meadow and open the battle screen.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  START_RIDDLE_CHALLENGE: {
    actionId: "START_RIDDLE_CHALLENGE",
    functionName: "start_riddle_challenge",
    owners: ["npc-orin"],
    uiEffect: "OPEN_RIDDLE_CHALLENGE",
    summary:
      "Starts Sage Orin's 4-part Pokémon-world Riddle Trial (2 open-ended riddles + 2 fixed-option riddles) to earn veiled town hints.",
    precondition: "Only Sage Orin (npc-orin).",
    declaration: {
      name: "start_riddle_challenge",
      description:
        "Begin Sage Orin's 4-part Pokémon-world Riddle Trial so the player can earn subtle town hints.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },

  GRANT_BADGE: {
    actionId: "GRANT_BADGE",
    functionName: "grant_verdant_badge",
    owners: ["npc-astra"],
    uiEffect: "STATUS_BADGE_UPDATE",
    summary:
      "Awards the official Verdant Badge after the player defeats Leader Astra in the Gym.",
    precondition:
      "Only Leader Astra (npc-astra); requires `gymVictoryRecorded === true`.",
    declaration: {
      name: "grant_verdant_badge",
      description:
        "Award the Verdant Badge to the player after verifying Gym victory.",
      parameters: { type: Type.OBJECT, properties: {} },
    },
  },
};

export function normalizeActionId(action: ActionId): ActionId {
  return action === "OPEN_SHOP" ? "SHOW_SHOP_ITEMS" : action;
}

export function getActionsForNpc(npcId: NpcId): NpcActionDescriptor[] {
  return Object.values(NPC_ACTION_REGISTRY).filter((desc) =>
    desc.owners.includes(npcId)
  );
}

export function getGeminiFunctionDeclarationsForNpc(
  npcId: NpcId
): FunctionDeclaration[] {
  return getActionsForNpc(npcId).map((desc) => desc.declaration);
}

export function formatAllowedActionsForPrompt(npcId: NpcId): string {
  const allowed = getActionsForNpc(npcId);
  return allowed
    .map(
      (a) =>
        `- ${a.actionId} (fn: ${a.functionName}): ${a.summary} [Trigger: ONLY on explicit player request or clear acceptance of your offer — never on casual mention or questions.] [Rule: ${a.precondition}]`
    )
    .join("\n");
}

/**
 * Explicit UI Action Handlers invoked on the client after an NPC turn resolves.
 * Maps Gemini's validated `executedAction` directly to concrete UI screens & overlays.
 */
export interface NpcUiActionCallbacks {
  openShopScreen: () => void;
  openSquadSwapScreen: () => void;
  openBattleScreen: (opponentNpcId: NpcId) => void;
  openRiddleChallenge?: () => void;
  onTeamInfoShown?: (teamInfo: {
    ownerLabel: string;
    members: TeamMemberSummary[];
  }) => void;
  onTransactionReceipt?: (receipt: TransactionReceipt) => void;
}

export function dispatchNpcActionToUi(
  executedAction: ActionId,
  npcId: NpcId,
  params: ActionParams | undefined,
  callbacks: NpcUiActionCallbacks,
  extras?: {
    teamInfo?: { ownerLabel: string; members: TeamMemberSummary[] };
    receipt?: TransactionReceipt;
  }
): void {
  const normalized = normalizeActionId(executedAction);

  switch (normalized) {
    case "SHOW_SHOP_ITEMS":
      callbacks.openShopScreen();
      return;

    case "SWAP_SQUAD":
      callbacks.openSquadSwapScreen();
      return;

    case "START_GYM_BATTLE":
      callbacks.openBattleScreen(params?.battleNpcId ?? "npc-astra");
      return;

    case "START_RIVAL_BATTLE":
      callbacks.openBattleScreen(params?.battleNpcId ?? npcId);
      return;

    case "START_SCOUT_BATTLE":
      callbacks.openBattleScreen(params?.battleNpcId ?? "npc-milo");
      return;

    case "START_RIDDLE_CHALLENGE":
      callbacks.openRiddleChallenge?.();
      return;

    case "GET_TEAM_INFO":
      if (extras?.teamInfo) {
        callbacks.onTeamInfoShown?.(extras.teamInfo);
      }
      return;

    case "BUY_ITEM":
    case "SELL_ITEM":
      if (extras?.receipt) {
        callbacks.onTransactionReceipt?.(extras.receipt);
      }
      return;

    default:
      return;
  }
}
