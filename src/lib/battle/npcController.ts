import { AdaptiveSoftmaxNpcController } from "@/lib/battle/softmaxNpcController";
import type { BattleAction, BattleState, NpcDecisionTrace } from "@/types/battle";
import type {
  AstraDualStrategyPlan,
  NpcId,
  PlayerBattleProfile,
} from "@/types/game";

export interface INpcController {
  selectAction(state: BattleState): BattleAction;
  selectForcedSwitchIndex(state: BattleState): number;
  getLastDecisionTrace?: () => NpcDecisionTrace | null;
}

export function createAdaptiveControllerForNpc(
  npcId: NpcId,
  scoutedProfile?: PlayerBattleProfile | null,
  astraStrategyPlan?: AstraDualStrategyPlan | null
): AdaptiveSoftmaxNpcController {
  // Rival Kai is flashier/cockier (tau=0.55)
  // Trainer Milo is humble & sharp, using probingMode=true to draw out player strategy (tau=0.28)
  // Leader Astra uses dual Gemini 4 strategies (Plan A Counter -> Plan B Versatile on clever plays)
  if (npcId === "npc-milo") {
    return new AdaptiveSoftmaxNpcController({
      temperature: 0.28,
      scoutedProfile: scoutedProfile ?? null,
      probingMode: true,
    });
  }
  const baseTemperature = npcId === "npc-kai" ? 0.55 : 0.32;
  return new AdaptiveSoftmaxNpcController({
    temperature: baseTemperature,
    scoutedProfile: scoutedProfile ?? null,
    astraStrategyPlan: npcId === "npc-astra" ? astraStrategyPlan ?? null : null,
  });
}

export const defaultNpcController: INpcController =
  new AdaptiveSoftmaxNpcController({ temperature: 0.38 });
