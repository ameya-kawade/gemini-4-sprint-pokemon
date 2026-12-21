import Phaser from "phaser";
import type { FacingDirection } from "@/data/npcs";

export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 240;

export interface DirectionalFrames {
  leftFoot: number;
  standing: number;
  rightFoot: number;
}

/**
 * Verified 4x4 (128x128 @ 32x32) character spritesheet layout:
 * - Row 0: Down  (0: standing, 1: leftFoot, 2: standing, 3: rightFoot)
 * - Row 1: Left  (4: standing, 5: leftFoot, 6: standing, 7: rightFoot)
 * - Row 2: Right (8: standing, 9: leftFoot, 10: standing, 11: rightFoot)
 * - Row 3: Up    (12: standing, 13: leftFoot, 14: standing, 15: rightFoot)
 */
export const CHARACTER_WALKING_MAPPING: Record<FacingDirection, DirectionalFrames> = {
  down: { leftFoot: 1, standing: 0, rightFoot: 3 },
  left: { leftFoot: 5, standing: 4, rightFoot: 7 },
  right: { leftFoot: 9, standing: 8, rightFoot: 11 },
  up: { leftFoot: 13, standing: 12, rightFoot: 15 },
};

export function createGameConfig(
  parent: HTMLElement,
  scenes: Phaser.Types.Scenes.SceneType[]
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent,
    backgroundColor: "#1a2e1a",
    render: {
      pixelArt: true,
      roundPixels: true,
      antialias: false,
    },
    canvasStyle: "image-rendering: pixelated; image-rendering: crisp-edges;",
    scale: {
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.NO_CENTER,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      zoom: Phaser.Scale.MAX_ZOOM,
    },
    scene: scenes,
  };
}
