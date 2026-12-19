import Phaser from "phaser";
import { Direction, GridEngine, type WalkingAnimationMapping } from "grid-engine";

export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 240;

/**
 * Verified 4x4 (128x128 @ 32x32) character spritesheet layout:
 * - Row 0: Down  (0: standing, 1: leftFoot, 2: standing, 3: rightFoot)
 * - Row 1: Left  (4: standing, 5: leftFoot, 6: standing, 7: rightFoot)
 * - Row 2: Right (8: standing, 9: leftFoot, 10: standing, 11: rightFoot)
 * - Row 3: Up    (12: standing, 13: leftFoot, 14: standing, 15: rightFoot)
 */
export const CHARACTER_WALKING_MAPPING: WalkingAnimationMapping = {
  [Direction.DOWN]: { leftFoot: 1, standing: 0, rightFoot: 3 },
  [Direction.LEFT]: { leftFoot: 5, standing: 4, rightFoot: 7 },
  [Direction.RIGHT]: { leftFoot: 9, standing: 8, rightFoot: 11 },
  [Direction.UP]: { leftFoot: 13, standing: 12, rightFoot: 15 },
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
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      zoom: Phaser.Scale.MAX_ZOOM,
    },
    plugins: {
      scene: [
        {
          key: "gridEngine",
          plugin: GridEngine,
          mapping: "gridEngine",
        },
      ],
    },
    scene: scenes,
  };
}
