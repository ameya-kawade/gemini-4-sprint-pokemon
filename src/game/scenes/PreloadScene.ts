import Phaser from "phaser";
import {
  AUDIO_URLS,
  CHARACTER_FRAME_SIZE,
  EMOTE_FRAME_SIZE,
  EMOTE_URLS,
  MAP_KEYS,
  MAP_URLS,
  SCENE_KEYS,
  SPRITE_URLS,
  TILESET_KEYS,
  TILESET_URLS,
} from "@/game/assetKeys";

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload(): void {
    const { width, height } = this.scale;
    const barWidth = Math.floor(width * 0.5);
    const barHeight = 10;
    const barX = Math.floor((width - barWidth) / 2);
    const barY = Math.floor((height - barHeight) / 2);

    const frame = this.add.graphics();
    frame.lineStyle(1, 0x94a3b8, 1);
    frame.strokeRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

    const bar = this.add.graphics();

    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      bar.clear();
      bar.fillStyle(0x34d399, 1);
      bar.fillRect(barX, barY, Math.floor(barWidth * value), barHeight);
    });

    this.load.on(
      Phaser.Loader.Events.FILE_LOAD_ERROR,
      (file: Phaser.Loader.File) => {
        console.warn(`[PreloadScene] Failed to load asset: ${file.key} (${file.src})`);
      }
    );

    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      bar.destroy();
      frame.destroy();
    });

    // Tileset & Tilemap
    this.load.image(
      TILESET_KEYS.TOWN_EXTRUDED,
      TILESET_URLS[TILESET_KEYS.TOWN_EXTRUDED]
    );
    this.load.tilemapTiledJSON(MAP_KEYS.TOWN, MAP_URLS[MAP_KEYS.TOWN]);

    // Character Spritesheets (128x128 @ 32x32 -> 4x4 grid)
    for (const [key, url] of Object.entries(SPRITE_URLS)) {
      this.load.spritesheet(key, url, CHARACTER_FRAME_SIZE);
    }

    // Emote Pop-In Strips (144x24 @ 24x24 -> 6 frames)
    for (const [key, url] of Object.entries(EMOTE_URLS)) {
      this.load.spritesheet(key, url, EMOTE_FRAME_SIZE);
    }

    // Kenney Interface SFX (.ogg)
    for (const [key, url] of Object.entries(AUDIO_URLS)) {
      this.load.audio(key, url);
    }
  }

  create(): void {
    this.scene.start(SCENE_KEYS.TOWN);
  }
}
