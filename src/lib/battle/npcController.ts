import { AdaptiveSoftmaxNpcController } from "@/lib/battle/softmaxNpcController";
import type { BattleAction, BattleState, NpcDecisionTrace } from "@/types/battle";
import type { NpcId, PlayerBattleProfile } from "@/types/game";

export interface INpcController {
  selectAction(state: BattleState): BattleAction;
  selectForcedSwitchIndex(state: BattleState): number;
  getLastDecisionTrace?: () => NpcDecisionTrace | null;
}

export function createAdaptiveControllerForNpc(
  npcId: NpcId,
  scoutedProfile?: PlayerBattleProfile | null
): AdaptiveSoftmaxNpcController {
  // Rival Kai is flashier/cockier (tau=0.55); Leader Astra is razor-sharp (tau=0.35 -> ~0.27 when scouted)
  const baseTemperature = npcId === "npc-kai" ? 0.55 : 0.35;
  return new AdaptiveSoftmaxNpcController({
    temperature: baseTemperature,
    scoutedProfile: scoutedProfile ?? null,
  });
}

export const defaultNpcController: INpcController =
  new AdaptiveSoftmaxNpcController({ temperature: 0.38 });
