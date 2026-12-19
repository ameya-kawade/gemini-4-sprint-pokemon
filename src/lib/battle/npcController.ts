import { getActivePokemon } from "@/lib/battle/battleSelectors";
import type { BattleAction, BattleState } from "@/types/battle";

export interface INpcController {
  selectAction(state: BattleState): BattleAction;
  selectForcedSwitchIndex(state: BattleState): number;
}

/**
 * Placeholder NPC controller.
 * Reads the full unified BattleState (both `state.npc` and `state.player`)
 * and selects a valid move with remaining PP.
 */
export class PlaceholderNpcController implements INpcController {
  selectAction(state: BattleState): BattleAction {
    // TODO: Replace with AI or deterministic heuristic engine:
    // - Inspect `state.npc.bag` for POTION / REVIVE / X-Items when HP is low or teammates are fainted
    // - Score type matchups against `getActivePokemon(state.player)`
    // - Switch out when facing an unfavorable matchup and healthy bench options exist
    const npcActive = getActivePokemon(state.npc);
    const validIndices = npcActive.moves
      .map((move, idx) => ({ move, idx }))
      .filter((entry) => entry.move.currentPp > 0);

    if (validIndices.length === 0) {
      return { type: "USE_MOVE", moveIndex: 0 };
    }

    const picked =
      validIndices[(state.turnNumber + validIndices.length - 1) % validIndices.length];
    return { type: "USE_MOVE", moveIndex: picked.idx };
  }

  selectForcedSwitchIndex(state: BattleState): number {
    // TODO: Replace with AI or deterministic heuristic engine to pick best counter against player's active Pokémon
    const nextIdx = state.npc.party.findIndex(
      (mon, idx) =>
        idx !== state.npc.activePartyIndex && !mon.isFainted && mon.currentHp > 0
    );
    return nextIdx >= 0 ? nextIdx : 0;
  }
}

export const defaultNpcController: INpcController =
  new PlaceholderNpcController();
