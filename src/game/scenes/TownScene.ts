import Phaser from "phaser";
import {
  NPC_BY_ID,
  NPCS,
  PLAYER_SPAWN,
  type FacingDirection,
  type NpcDefinition,
  type NpcId,
} from "@/data/npcs";
import {
  AUDIO_KEYS,
  EMOTE_ANIM_KEYS,
  EMOTE_KEYS,
  MAP_KEYS,
  SCENE_KEYS,
  SPRITE_KEYS,
  TILE_LAYERS,
  TILED_TILESET_NAME,
  TILESET_KEYS,
  type AudioKey,
  type EmoteKind,
} from "@/game/assetKeys";
import { CHARACTER_WALKING_MAPPING } from "@/game/config";
import { EventBus, type GameEventMap } from "@/game/EventBus";
import { TownChiptunePlayer } from "@/game/townMusic";
import {
  BUILDINGS,
  footToTilePosition,
  getBuildingColliders,
  getFootBox,
  getWorldBorderColliders,
  rectDistance,
  rectsOverlap,
  resolveEntityMove,
  TILE_SIZE,
  tileToFootPosition,
  type BuildingDefinition,
  type Rect,
} from "@/game/worldCollision";

const ALL_DIRECTIONS: readonly FacingDirection[] = ["down", "left", "right", "up"];

const DIRECTION_VECTORS: Record<FacingDirection, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const SPRITE_FOOT_Y_OFFSET = 1; // Frame pixel row 30 sits 1px above bottom edge (row 31)
const DEPTH_GROUND = 0;
const DEPTH_BUILDINGS_BASE = 1;
const DEPTH_DEBUG_OVERLAY = 900;
const DEPTH_EMOTE = 1000;
const DEPTH_GOSSIP_ARC = 1050;

function getOppositeFacing(facing: FacingDirection): FacingDirection {
  switch (facing) {
    case "up":
      return "down";
    case "down":
      return "up";
    case "left":
      return "right";
    case "right":
      return "left";
  }
}

function getWalkAnimKey(textureKey: string, facing: FacingDirection): string {
  return `walk-${textureKey}-${facing}`;
}

interface CharacterEntity {
  id: string;
  textureKey: string;
  sprite: Phaser.GameObjects.Sprite;
  footX: number;
  footY: number;
  facing: FacingDirection;
  speedPx: number;
  isMoving: boolean;
}

interface NpcRuntime extends CharacterEntity {
  def: NpcDefinition;
  spawnFootX: number;
  spawnFootY: number;
  targetX: number | null;
  targetY: number | null;
  waitTimerMs: number;
  wanderingPaused: boolean;
}

interface ActiveEmoteEntry {
  sprite: Phaser.GameObjects.Sprite;
  timer?: Phaser.Time.TimerEvent;
}

export class TownScene extends Phaser.Scene {
  private isModalOpen = false;
  private isControlsGuideOpen = false;
  private isGameFocused = true;
  private isMuted = false;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private interactKeys: Phaser.Input.Keyboard.Key[] = [];
  private debugToggleKeys: Phaser.Input.Keyboard.Key[] = [];

  private player!: CharacterEntity;
  private lastPlayerTile = { x: -1, y: -1, facing: "down" as FacingDirection };
  private npcEntities: NpcRuntime[] = [];
  private npcEntityById = new Map<NpcId, NpcRuntime>();
  private characterSprites = new Map<string, Phaser.GameObjects.Sprite>();

  private buildingColliders: Rect[] = [];
  private borderColliders: Rect[] = [];
  private staticColliders: Rect[] = [];

  private isDebugHitboxesVisible = false;
  private debugGraphics: Phaser.GameObjects.Graphics | null = null;
  private debugBadge: Phaser.GameObjects.Text | null = null;

  private activeEmotes = new Map<string, ActiveEmoteEntry>();
  private gossipTimers: Phaser.Time.TimerEvent[] = [];
  private townMusic: TownChiptunePlayer | null = null;

  constructor() {
    super(SCENE_KEYS.TOWN);
  }

  init(): void {
    this.isModalOpen = false;
    this.isControlsGuideOpen = false;
    this.isGameFocused =
      typeof document === "undefined"
        ? true
        : !document.hidden && document.hasFocus();
    this.isMuted = false;
    this.interactKeys = [];
    this.debugToggleKeys = [];
    this.npcEntities = [];
    this.npcEntityById = new Map();
    this.characterSprites = new Map();
    this.buildingColliders = [];
    this.borderColliders = [];
    this.staticColliders = [];
    this.isDebugHitboxesVisible = false;
    this.debugGraphics = null;
    this.debugBadge = null;
    this.activeEmotes = new Map();
    this.gossipTimers = [];
    this.townMusic = null;
    this.lastPlayerTile = { x: -1, y: -1, facing: PLAYER_SPAWN.facing };
  }

  create(): void {
    // 1. Tilemap & Layers
    const map = this.make.tilemap({ key: MAP_KEYS.TOWN });
    const tileset = map.addTilesetImage(
      TILED_TILESET_NAME,
      TILESET_KEYS.TOWN_EXTRUDED,
      TILE_SIZE,
      TILE_SIZE,
      1,
      2
    );

    if (!tileset) {
      throw new Error(
        `[TownScene] Could not bind tileset "${TILED_TILESET_NAME}" to "${TILESET_KEYS.TOWN_EXTRUDED}".`
      );
    }

    const groundLayer = map.createLayer(TILE_LAYERS.GROUND, tileset, 0, 0);
    const buildingsLayer = map.createLayer(TILE_LAYERS.BUILDINGS, tileset, 0, 0);
    // Keep above_player hidden and draw per-building Y-sorted roof textures instead
    const abovePlayerLayer = map.createLayer(
      TILE_LAYERS.ABOVE_PLAYER,
      tileset,
      0,
      0
    );

    groundLayer?.setDepth(DEPTH_GROUND);
    buildingsLayer?.setDepth(DEPTH_BUILDINGS_BASE);
    abovePlayerLayer?.setVisible(false);

    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.roundPixels = true;

    // 2. Build Y-Sorted Roof Overhang Images (split cleanly from lower walls)
    if (abovePlayerLayer) {
      this.createBuildingRoofSprites(abovePlayerLayer, tileset);
    }

    // 3. Build Accurate 2.5D Footprint Colliders (buildings + world borders)
    this.buildingColliders = getBuildingColliders();
    this.borderColliders = getWorldBorderColliders(map.width, map.height);
    this.staticColliders = [
      ...this.borderColliders,
      ...this.buildingColliders,
    ];

    // 4. Register Walking & Emote Animations
    this.ensureCharacterAnimations(SPRITE_KEYS.PLAYER);
    for (const npc of NPCS) {
      this.ensureCharacterAnimations(npc.spriteKey);
    }
    this.ensureEmoteAnimations();

    // 5. Create Player & NPC Entities (anchored bottom-center on their foot-box)
    const playerSpawn = tileToFootPosition(PLAYER_SPAWN.x, PLAYER_SPAWN.y);
    const playerSprite = this.add
      .sprite(
        Math.round(playerSpawn.x),
        Math.round(playerSpawn.y + SPRITE_FOOT_Y_OFFSET),
        SPRITE_KEYS.PLAYER,
        CHARACTER_WALKING_MAPPING[PLAYER_SPAWN.facing].standing
      )
      .setOrigin(0.5, 1)
      .setDepth(playerSpawn.y);

    this.player = {
      id: PLAYER_SPAWN.id,
      textureKey: SPRITE_KEYS.PLAYER,
      sprite: playerSprite,
      footX: playerSpawn.x,
      footY: playerSpawn.y,
      facing: PLAYER_SPAWN.facing,
      speedPx: PLAYER_SPAWN.speed * TILE_SIZE,
      isMoving: false,
    };
    this.lastPlayerTile = {
      x: PLAYER_SPAWN.x,
      y: PLAYER_SPAWN.y,
      facing: PLAYER_SPAWN.facing,
    };
    this.characterSprites.set(PLAYER_SPAWN.id, playerSprite);

    for (const npc of NPCS) {
      const spawn = tileToFootPosition(npc.spawn.x, npc.spawn.y);
      const sprite = this.add
        .sprite(
          Math.round(spawn.x),
          Math.round(spawn.y + SPRITE_FOOT_Y_OFFSET),
          npc.spriteKey,
          CHARACTER_WALKING_MAPPING[npc.facing].standing
        )
        .setOrigin(0.5, 1)
        .setDepth(spawn.y);

      const runtime: NpcRuntime = {
        id: npc.id,
        def: npc,
        textureKey: npc.spriteKey,
        sprite,
        footX: spawn.x,
        footY: spawn.y,
        spawnFootX: spawn.x,
        spawnFootY: spawn.y,
        facing: npc.facing,
        speedPx: 2.5 * TILE_SIZE,
        isMoving: false,
        targetX: null,
        targetY: null,
        waitTimerMs: npc.wanderDelay * (0.4 + Math.random() * 0.6),
        wanderingPaused: npc.patrolRadius <= 0,
      };

      this.npcEntities.push(runtime);
      this.npcEntityById.set(npc.id, runtime);
      this.characterSprites.set(npc.id, sprite);
    }

    // Smooth pixel-rounded camera follow across the 28x20 town map
    this.cameras.main.startFollow(playerSprite, true, 0.15, 0.15);

    // 6. Toggleable Hitbox Debug Overlay (off by default, zero cost when hidden)
    this.debugGraphics = this.add
      .graphics()
      .setDepth(DEPTH_DEBUG_OVERLAY)
      .setVisible(false);
    this.debugBadge = this.add
      .text(4, 4, "HITBOXES [F2]", {
        fontFamily: '"m5x7", monospace',
        fontSize: "10px",
        color: "#e2e8f0",
        backgroundColor: "#0f172acc",
        padding: { x: 4, y: 2 },
        resolution: 2,
      })
      .setScrollFactor(0)
      .setDepth(DEPTH_DEBUG_OVERLAY + 1)
      .setVisible(false);

    // 7. Keyboard Input (Arrows + WASD + E/Space/Enter + F2 / dev H)
    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.cursors = keyboard.createCursorKeys();
      this.wasd = keyboard.addKeys({
        up: Phaser.Input.Keyboard.KeyCodes.W,
        down: Phaser.Input.Keyboard.KeyCodes.S,
        left: Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.D,
      }) as {
        up: Phaser.Input.Keyboard.Key;
        down: Phaser.Input.Keyboard.Key;
        left: Phaser.Input.Keyboard.Key;
        right: Phaser.Input.Keyboard.Key;
      };

      const keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      const keyEnter = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.interactKeys = [keyE, this.cursors.space, keyEnter];

      const keyF2 = keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.F2,
        false
      );
      this.debugToggleKeys = [keyF2];
      if (process.env.NODE_ENV !== "production") {
        const keyH = keyboard.addKey(
          Phaser.Input.Keyboard.KeyCodes.H,
          false
        );
        this.debugToggleKeys.push(keyH);
      }
    }

    // 8. EventBus Listeners
    const syncAudioFocus = () => {
      const focused =
        typeof document === "undefined"
          ? true
          : !document.hidden && document.hasFocus();
      this.isGameFocused = focused;
      this.townMusic?.setFocusPaused(!focused || this.isControlsGuideOpen);
    };

    const onModalOpen = (payload?: GameEventMap["ui-modal-open"]) => {
      if (payload?.reason === "controls-guide") {
        this.isControlsGuideOpen = true;
        syncAudioFocus();
      }
      this.setModalLock(true);
    };
    const onModalClose = (payload?: GameEventMap["ui-modal-close"]) => {
      if (payload?.reason === "controls-guide") {
        this.isControlsGuideOpen = false;
        syncAudioFocus();
      }
      this.setModalLock(false);
    };
    const onTriggerEmote = ({
      characterId,
      emote,
    }: GameEventMap["trigger-emote"]) => {
      this.showEmote(characterId, emote);
    };
    const onGossipWave = ({ hops }: GameEventMap["trigger-gossip-wave"]) => {
      this.playGossipWave(hops);
    };
    const onAudioPlay = ({ key, volume }: GameEventMap["audio-play"]) => {
      this.playSfx(key, volume);
    };
    const isSoundManagerReady = (): boolean => {
      if (!this.sound) {
        return false;
      }
      if (this.sound instanceof Phaser.Sound.WebAudioSoundManager) {
        return Boolean(this.sound.masterMuteNode && this.sound.context);
      }
      return true;
    };

    const onMuteChanged = ({ muted }: GameEventMap["audio-mute-changed"]) => {
      this.isMuted = muted;
      if (isSoundManagerReady()) {
        this.sound.setMute(muted);
      }
      this.townMusic?.setMuted(muted);
    };

    EventBus.on("ui-modal-open", onModalOpen);
    EventBus.on("ui-modal-close", onModalClose);
    EventBus.on("trigger-emote", onTriggerEmote);
    EventBus.on("trigger-gossip-wave", onGossipWave);
    EventBus.on("audio-play", onAudioPlay);
    EventBus.on("audio-mute-changed", onMuteChanged);

    // 8b. Built-in Web Audio Town Chiptune
    if (this.sound) {
      this.sound.pauseOnBlur = true;
    }
    this.townMusic = new TownChiptunePlayer(this);
    syncAudioFocus();

    const onSoundUnlocked = () => {
      syncAudioFocus();
      this.townMusic?.start();
    };
    if (this.sound.locked) {
      this.sound.once(Phaser.Sound.Events.UNLOCKED, onSoundUnlocked);
    } else {
      this.townMusic.start();
    }

    const onWindowBlur = () => {
      this.isGameFocused = false;
      this.townMusic?.setFocusPaused(true);
    };
    const onWindowFocus = () => {
      syncAudioFocus();
    };
    const onVisibilityChange = () => {
      syncAudioFocus();
    };
    const onPageHide = () => {
      this.isGameFocused = false;
      this.townMusic?.stop();
      this.sound?.stopAll();
    };

    this.game.events.on(Phaser.Core.Events.BLUR, onWindowBlur);
    this.game.events.on(Phaser.Core.Events.FOCUS, onWindowFocus);
    this.game.events.on(Phaser.Core.Events.HIDDEN, onWindowBlur);
    this.game.events.on(Phaser.Core.Events.VISIBLE, onWindowFocus);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);

    // 9. Clean up external listeners & subscriptions on SHUTDOWN and DESTROY
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) {
        return;
      }
      cleanedUp = true;

      this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      this.events.off(Phaser.Scenes.Events.DESTROY, cleanup);

      this.game.events.off(Phaser.Core.Events.BLUR, onWindowBlur);
      this.game.events.off(Phaser.Core.Events.FOCUS, onWindowFocus);
      this.game.events.off(Phaser.Core.Events.HIDDEN, onWindowBlur);
      this.game.events.off(Phaser.Core.Events.VISIBLE, onWindowFocus);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);

      this.sound?.off(Phaser.Sound.Events.UNLOCKED, onSoundUnlocked);
      this.townMusic?.stop();
      this.townMusic = null;
      this.sound?.stopAll();

      EventBus.off("ui-modal-open", onModalOpen);
      EventBus.off("ui-modal-close", onModalClose);
      EventBus.off("trigger-emote", onTriggerEmote);
      EventBus.off("trigger-gossip-wave", onGossipWave);
      EventBus.off("audio-play", onAudioPlay);
      EventBus.off("audio-mute-changed", onMuteChanged);

      for (const timer of this.gossipTimers) {
        timer.remove(false);
      }
      this.gossipTimers = [];

      for (const entry of this.activeEmotes.values()) {
        entry.timer?.remove(false);
        if (!entry.sprite.isDestroyed) {
          entry.sprite.destroy();
        }
      }
      this.activeEmotes.clear();

      if (this.input?.keyboard?.manager) {
        this.input.keyboard.clearCaptures();
      }
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);

    EventBus.emit("scene-ready", { scene: SCENE_KEYS.TOWN });
  }

  update(_time: number, delta: number): void {
    // Clamp delta to avoid large collision jumps after tab switches
    const dtMs = Math.min(delta, 50);
    const dtSec = dtMs / 1000;

    // Keep any active overhead emotes anchored above their host sprites
    for (const [charId, entry] of this.activeEmotes.entries()) {
      const host = this.characterSprites.get(charId);
      if (host && !entry.sprite.isDestroyed) {
        const pos = this.getEmoteAnchor(host);
        entry.sprite.setPosition(pos.x, pos.y);
      }
    }

    if (!this.isModalOpen && this.cursors && this.wasd) {
      // Toggle hitbox wireframe debug overlay (F2 always, H in dev)
      for (const key of this.debugToggleKeys) {
        if (Phaser.Input.Keyboard.JustDown(key)) {
          this.toggleDebugHitboxes();
          break;
        }
      }

      // Check interact keys (E / Space / Enter)
      let interacted = false;
      for (const key of this.interactKeys) {
        if (Phaser.Input.Keyboard.JustDown(key)) {
          this.tryInteract();
          interacted = true;
          break;
        }
      }

      if (!interacted) {
        this.updatePlayerMovement(dtSec);
      } else {
        this.setCharacterMoving(this.player, false);
      }

      this.updateNpcWandering(dtMs, dtSec);
    }

    if (this.isDebugHitboxesVisible) {
      this.renderDebugHitboxes();
    }
  }

  /**
   * Bakes each building's roof overhang tiles from `above_player` into its own
   * crisp CanvasTexture Image sorted at `building.roofSortY` so characters render
   * naturally behind roofs when north and in front when south.
   */
  private createBuildingRoofSprites(
    abovePlayerLayer: Phaser.Tilemaps.TilemapLayerBase,
    tileset: Phaser.Tilemaps.Tileset
  ): void {
    const tilesetTexture = this.textures.get(TILESET_KEYS.TOWN_EXTRUDED);
    const sourceImage = tilesetTexture.getSourceImage() as
      | HTMLImageElement
      | HTMLCanvasElement;
    const layout = {
      cols: tileset.columns,
      margin: tileset.tileMargin,
      spacing: tileset.tileSpacing,
      firstgid: tileset.firstgid,
    };

    for (const building of BUILDINGS) {
      this.createSingleRoofSprite(building, abovePlayerLayer, sourceImage, layout);
    }
  }

  private createSingleRoofSprite(
    building: BuildingDefinition,
    abovePlayerLayer: Phaser.Tilemaps.TilemapLayerBase,
    sourceImage: HTMLImageElement | HTMLCanvasElement,
    tilesetLayout: {
      cols: number;
      margin: number;
      spacing: number;
      firstgid: number;
    }
  ): void {
    const texKey = `building-roof-${building.id}`;
    const startX = building.tileBounds.x;
    const startY = building.tileBounds.y;
    const roofBottomTileY = Math.round(building.roofSortY / TILE_SIZE);
    const widthPx = building.tileBounds.width * TILE_SIZE;
    const heightPx = (roofBottomTileY - startY) * TILE_SIZE;

    if (heightPx <= 0) {
      return;
    }

    if (!this.textures.exists(texKey)) {
      const canvasTex = this.textures.createCanvas(texKey, widthPx, heightPx);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, widthPx, heightPx);

        for (let ty = startY; ty < roofBottomTileY; ty++) {
          for (let tx = startX; tx < startX + building.tileBounds.width; tx++) {
            const tile = abovePlayerLayer.getTileAt(tx, ty);
            if (!tile || tile.index <= 0) {
              continue;
            }
            const idx = tile.index - tilesetLayout.firstgid;
            const tc = idx % tilesetLayout.cols;
            const tr = Math.floor(idx / tilesetLayout.cols);
            const sx = tilesetLayout.margin + tc * (TILE_SIZE + tilesetLayout.spacing);
            const sy = tilesetLayout.margin + tr * (TILE_SIZE + tilesetLayout.spacing);
            const dx = (tx - startX) * TILE_SIZE;
            const dy = (ty - startY) * TILE_SIZE;
            ctx.drawImage(
              sourceImage,
              sx,
              sy,
              TILE_SIZE,
              TILE_SIZE,
              dx,
              dy,
              TILE_SIZE,
              TILE_SIZE
            );
          }
        }
        canvasTex.refresh();
      }
    }

    this.add
      .image(startX * TILE_SIZE, startY * TILE_SIZE, texKey)
      .setOrigin(0, 0)
      .setDepth(building.roofSortY);
  }

  private ensureCharacterAnimations(textureKey: string): void {
    for (const facing of ALL_DIRECTIONS) {
      const animKey = getWalkAnimKey(textureKey, facing);
      if (!this.anims.exists(animKey)) {
        const frames = CHARACTER_WALKING_MAPPING[facing];
        this.anims.create({
          key: animKey,
          frames: [
            { key: textureKey, frame: frames.leftFoot },
            { key: textureKey, frame: frames.standing },
            { key: textureKey, frame: frames.rightFoot },
            { key: textureKey, frame: frames.standing },
          ],
          frameRate: 8,
          repeat: -1,
        });
      }
    }
  }

  private ensureEmoteAnimations(): void {
    const defs: Array<{ animKey: string; textureKey: string }> = [
      { animKey: EMOTE_ANIM_KEYS.ALERT, textureKey: EMOTE_KEYS.ALERT },
      { animKey: EMOTE_ANIM_KEYS.QUESTION, textureKey: EMOTE_KEYS.QUESTION },
      { animKey: EMOTE_ANIM_KEYS.HEART, textureKey: EMOTE_KEYS.HEART },
    ];

    for (const { animKey, textureKey } of defs) {
      if (!this.anims.exists(animKey)) {
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(textureKey, {
            start: 0,
            end: 5,
          }),
          frameRate: 15,
          repeat: 0,
        });
      }
    }
  }

  private setCharacterMoving(entity: CharacterEntity, moving: boolean): void {
    if (moving) {
      const animKey = getWalkAnimKey(entity.textureKey, entity.facing);
      if (
        !entity.isMoving ||
        entity.sprite.anims.currentAnim?.key !== animKey
      ) {
        entity.sprite.play(animKey, true);
      }
      entity.isMoving = true;
      return;
    }

    if (entity.isMoving) {
      entity.sprite.stop();
      entity.isMoving = false;
    }
    entity.sprite.setFrame(CHARACTER_WALKING_MAPPING[entity.facing].standing);
  }

  private syncCharacterSprite(entity: CharacterEntity): void {
    entity.sprite.setPosition(
      Math.round(entity.footX),
      Math.round(entity.footY + SPRITE_FOOT_Y_OFFSET)
    );
    entity.sprite.setDepth(entity.footY);
  }

  private updatePlayerMovement(dtSec: number): void {
    let dirX = 0;
    let dirY = 0;
    if (this.cursors.left.isDown || this.wasd.left.isDown) dirX -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) dirX += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) dirY -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) dirY += 1;

    if (dirX === 0 && dirY === 0) {
      this.setCharacterMoving(this.player, false);
      return;
    }

    // Update facing direction (prefer horizontal when moving diagonally or last input)
    if (Math.abs(dirX) >= Math.abs(dirY) && dirX !== 0) {
      this.player.facing = dirX < 0 ? "left" : "right";
    } else if (dirY !== 0) {
      this.player.facing = dirY < 0 ? "up" : "down";
    }

    // Normalize diagonal movement vector
    const len = Math.hypot(dirX, dirY);
    const dx = (dirX / len) * this.player.speedPx * dtSec;
    const dy = (dirY / len) * this.player.speedPx * dtSec;

    const npcBoxes = this.npcEntities.map((npc) =>
      getFootBox(npc.footX, npc.footY)
    );
    const resolved = resolveEntityMove(
      this.player.footX,
      this.player.footY,
      dx,
      dy,
      [...this.staticColliders, ...npcBoxes]
    );

    const actuallyMoved =
      Math.abs(resolved.x - this.player.footX) > 0.01 ||
      Math.abs(resolved.y - this.player.footY) > 0.01;

    this.player.footX = resolved.x;
    this.player.footY = resolved.y;
    this.syncCharacterSprite(this.player);
    this.setCharacterMoving(this.player, actuallyMoved);

    // Emit player-moved when tile coordinates or facing change
    const tile = footToTilePosition(this.player.footX, this.player.footY);
    if (
      tile.x !== this.lastPlayerTile.x ||
      tile.y !== this.lastPlayerTile.y ||
      this.player.facing !== this.lastPlayerTile.facing
    ) {
      this.lastPlayerTile = { x: tile.x, y: tile.y, facing: this.player.facing };
      EventBus.emit("player-moved", {
        x: tile.x,
        y: tile.y,
        facing: this.player.facing,
      });
    }
  }

  private updateNpcWandering(dtMs: number, dtSec: number): void {
    const playerBox = getFootBox(this.player.footX, this.player.footY);

    for (const npc of this.npcEntities) {
      if (npc.wanderingPaused || npc.def.patrolRadius <= 0) {
        this.setCharacterMoving(npc, false);
        continue;
      }

      if (npc.targetX === null || npc.targetY === null) {
        this.setCharacterMoving(npc, false);
        npc.waitTimerMs -= dtMs;
        if (npc.waitTimerMs <= 0) {
          this.pickNpcWanderTarget(npc);
        }
        continue;
      }

      const toX = npc.targetX - npc.footX;
      const toY = npc.targetY - npc.footY;
      const dist = Math.hypot(toX, toY);

      if (dist <= 1.2) {
        npc.targetX = null;
        npc.targetY = null;
        npc.waitTimerMs = npc.def.wanderDelay * (0.7 + Math.random() * 0.6);
        this.setCharacterMoving(npc, false);
        continue;
      }

      const step = Math.min(dist, npc.speedPx * dtSec);
      const dx = (toX / dist) * step;
      const dy = (toY / dist) * step;

      npc.facing =
        Math.abs(toX) > Math.abs(toY)
          ? toX > 0
            ? "right"
            : "left"
          : toY > 0
            ? "down"
            : "up";

      const otherNpcBoxes = this.npcEntities
        .filter((other) => other.id !== npc.id)
        .map((other) => getFootBox(other.footX, other.footY));

      const resolved = resolveEntityMove(
        npc.footX,
        npc.footY,
        dx,
        dy,
        [...this.staticColliders, playerBox, ...otherNpcBoxes]
      );

      const moved =
        Math.hypot(resolved.x - npc.footX, resolved.y - npc.footY) > 0.05;

      npc.footX = resolved.x;
      npc.footY = resolved.y;
      this.syncCharacterSprite(npc);
      this.setCharacterMoving(npc, moved);

      if (!moved || (resolved.blockedX && resolved.blockedY)) {
        npc.targetX = null;
        npc.targetY = null;
        npc.waitTimerMs = npc.def.wanderDelay * (0.6 + Math.random() * 0.5);
      }
    }
  }

  private pickNpcWanderTarget(npc: NpcRuntime): void {
    const radiusPx = npc.def.patrolRadius * TILE_SIZE;
    const dirs = ALL_DIRECTIONS;
    const chosen = dirs[Math.floor(Math.random() * dirs.length)];
    const vec = DIRECTION_VECTORS[chosen];
    const dist = TILE_SIZE * (0.75 + Math.random() * 0.75);
    const candidateX = Phaser.Math.Clamp(
      npc.spawnFootX + vec.x * dist,
      npc.spawnFootX - radiusPx,
      npc.spawnFootX + radiusPx
    );
    const candidateY = Phaser.Math.Clamp(
      npc.spawnFootY + vec.y * dist,
      npc.spawnFootY - radiusPx,
      npc.spawnFootY + radiusPx
    );

    const candidateBox = getFootBox(candidateX, candidateY);
    const blocked = this.staticColliders.some((rect) =>
      rectsOverlap(candidateBox, rect)
    );
    if (blocked) {
      npc.waitTimerMs = npc.def.wanderDelay * 0.5;
      return;
    }

    npc.targetX = candidateX;
    npc.targetY = candidateY;
  }

  private setNpcWanderingPaused(paused: boolean): void {
    for (const npc of this.npcEntities) {
      npc.wanderingPaused = paused || npc.def.patrolRadius <= 0;
      if (paused) {
        npc.targetX = null;
        npc.targetY = null;
        this.setCharacterMoving(npc, false);
      }
    }
  }

  private tryInteract(): void {
    const playerBox = getFootBox(this.player.footX, this.player.footY);
    const vec = DIRECTION_VECTORS[this.player.facing];

    // Probe box extending 16px ahead of the player's foot-box
    const probeBox: Rect = {
      x: playerBox.x + vec.x * 12 - (vec.y !== 0 ? 4 : 0),
      y: playerBox.y + vec.y * 12 - (vec.x !== 0 ? 4 : 0),
      width: playerBox.width + (vec.y !== 0 ? 8 : 4),
      height: playerBox.height + (vec.x !== 0 ? 8 : 4),
    };

    let targetNpc: NpcRuntime | null = null;
    let bestDist = Infinity;

    // 1. Prefer NPC overlapping the forward facing probe box
    for (const npc of this.npcEntities) {
      const npcBox = getFootBox(npc.footX, npc.footY);
      if (rectsOverlap(probeBox, npcBox)) {
        const d = rectDistance(playerBox, npcBox);
        if (d < bestDist) {
          bestDist = d;
          targetNpc = npc;
        }
      }
    }

    // 2. Fallback: nearest NPC within 18px of the player's foot-box
    if (!targetNpc) {
      for (const npc of this.npcEntities) {
        const npcBox = getFootBox(npc.footX, npc.footY);
        const d = rectDistance(playerBox, npcBox);
        if (d <= 18 && d < bestDist) {
          bestDist = d;
          targetNpc = npc;
        }
      }
    }

    if (!targetNpc) {
      return;
    }

    const npcDef = NPC_BY_ID[targetNpc.id as NpcId];
    if (!npcDef) {
      return;
    }

    targetNpc.targetX = null;
    targetNpc.targetY = null;
    targetNpc.wanderingPaused = true;
    this.faceNpcTowardPlayer(targetNpc);

    this.showEmote(npcDef.id, npcDef.interactEmote);
    this.playSfx(AUDIO_KEYS.CLICK, 0.7);

    EventBus.emit("open-dialogue", {
      npcId: npcDef.id,
      name: npcDef.name,
      location: npcDef.location,
      greeting: npcDef.greeting,
    });
  }

  private faceNpcTowardPlayer(npc: NpcRuntime): void {
    const dx = this.player.footX - npc.footX;
    const dy = this.player.footY - npc.footY;

    if (Math.abs(dx) > Math.abs(dy)) {
      npc.facing = dx > 0 ? "right" : "left";
    } else if (Math.abs(dy) > 0.1) {
      npc.facing = dy > 0 ? "down" : "up";
    } else {
      npc.facing = getOppositeFacing(this.player.facing);
    }

    this.setCharacterMoving(npc, false);
  }

  private toggleDebugHitboxes(): void {
    this.isDebugHitboxesVisible = !this.isDebugHitboxesVisible;
    if (!this.debugGraphics || !this.debugBadge) {
      return;
    }

    this.debugGraphics.setVisible(this.isDebugHitboxesVisible);
    this.debugBadge.setVisible(this.isDebugHitboxesVisible);

    if (!this.isDebugHitboxesVisible) {
      this.debugGraphics.clear();
    } else {
      this.renderDebugHitboxes();
    }
  }

  private renderDebugHitboxes(): void {
    const g = this.debugGraphics;
    if (!g) {
      return;
    }

    g.clear();

    // Door / interaction trigger zones (green)
    g.lineStyle(1, 0x34c759, 0.95);
    g.fillStyle(0x34c759, 0.16);
    for (const building of BUILDINGS) {
      const d = building.doorTrigger;
      g.fillRect(d.x, d.y, d.width, d.height);
      g.strokeRect(d.x + 0.5, d.y + 0.5, d.width - 1, d.height - 1);
    }

    // Building collision footprints and perimeter borders (red)
    g.lineStyle(1, 0xff3b30, 0.95);
    g.fillStyle(0xff3b30, 0.14);
    for (const rect of this.buildingColliders) {
      g.fillRect(rect.x, rect.y, rect.width, rect.height);
      g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
    }
    g.lineStyle(1, 0xff3b30, 0.45);
    for (const rect of this.borderColliders) {
      g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
    }

    // NPC foot-boxes (yellow)
    g.lineStyle(1, 0xffd60a, 0.95);
    g.fillStyle(0xffd60a, 0.18);
    for (const npc of this.npcEntities) {
      const box = getFootBox(npc.footX, npc.footY);
      g.fillRect(box.x, box.y, box.width, box.height);
      g.strokeRect(box.x + 0.5, box.y + 0.5, box.width - 1, box.height - 1);
    }

    // Player foot-box (cyan)
    const pBox = getFootBox(this.player.footX, this.player.footY);
    g.lineStyle(1, 0x00e5ff, 1);
    g.fillStyle(0x00e5ff, 0.22);
    g.fillRect(pBox.x, pBox.y, pBox.width, pBox.height);
    g.strokeRect(pBox.x + 0.5, pBox.y + 0.5, pBox.width - 1, pBox.height - 1);
  }

  private getSpriteCenter(sprite: Phaser.GameObjects.Sprite): {
    x: number;
    y: number;
  } {
    return {
      x: Math.round(sprite.x + sprite.displayWidth * (0.5 - sprite.originX)),
      y: Math.round(sprite.y + sprite.displayHeight * (0.5 - sprite.originY)),
    };
  }

  private getEmoteAnchor(host: Phaser.GameObjects.Sprite): {
    x: number;
    y: number;
  } {
    const centerX = host.x + host.displayWidth * (0.5 - host.originX);
    const topY = host.y - host.displayHeight * host.originY;
    return {
      x: Math.round(centerX),
      y: Math.round(topY + 2),
    };
  }

  private showEmote(characterId: string, emote: EmoteKind): void {
    const host = this.characterSprites.get(characterId);
    if (!host) {
      return;
    }

    const existing = this.activeEmotes.get(characterId);
    if (existing) {
      existing.timer?.remove(false);
      if (!existing.sprite.isDestroyed) {
        existing.sprite.destroy();
      }
      this.activeEmotes.delete(characterId);
    }

    const textureKey =
      emote === "alert"
        ? EMOTE_KEYS.ALERT
        : emote === "question"
          ? EMOTE_KEYS.QUESTION
          : EMOTE_KEYS.HEART;
    const animKey =
      emote === "alert"
        ? EMOTE_ANIM_KEYS.ALERT
        : emote === "question"
          ? EMOTE_ANIM_KEYS.QUESTION
          : EMOTE_ANIM_KEYS.HEART;

    const anchor = this.getEmoteAnchor(host);
    const sprite = this.add
      .sprite(anchor.x, anchor.y, textureKey, 0)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH_EMOTE);
    sprite.play(animKey);

    const holdTimer = this.time.delayedCall(900, () => {
      if (sprite.isDestroyed) {
        return;
      }
      this.tweens.add({
        targets: sprite,
        alpha: 0,
        y: sprite.y - 4,
        duration: 200,
        ease: "Sine.easeOut",
        onComplete: () => {
          this.activeEmotes.delete(characterId);
          if (!sprite.isDestroyed) {
            sprite.destroy();
          }
        },
      });
    });

    this.activeEmotes.set(characterId, { sprite, timer: holdTimer });
  }

  private getGossipHopStyle(hop: {
    from: NpcId;
    to: NpcId;
    label?: string;
    accepted: boolean;
  }): { stroke: number; orbFill: number; textColor: string; dashed: boolean } {
    if (!hop.accepted) {
      return {
        stroke: 0x94a3b8,
        orbFill: 0xcbd5e1,
        textColor: "#cbd5e1",
        dashed: true,
      };
    }

    const label = hop.label ?? "";
    if (
      (hop.from === "npc-milo" && hop.to === "npc-astra") ||
      label.startsWith("Trusted:") ||
      label.startsWith("Stored:")
    ) {
      return {
        stroke: 0x34d399,
        orbFill: 0xa7f3d0,
        textColor: "#a7f3d0",
        dashed: false,
      };
    }

    if (label === "Mart Sales" || label.includes("Price")) {
      return {
        stroke: 0xf59e0b,
        orbFill: 0xfde68a,
        textColor: "#fde68a",
        dashed: false,
      };
    }

    if (label === "Sealed Note") {
      return {
        stroke: 0x5fa8b0,
        orbFill: 0xb6e3e8,
        textColor: "#b6e3e8",
        dashed: true,
      };
    }

    return {
      stroke: 0x38bdf8,
      orbFill: 0xfef08a,
      textColor: "#e0f2fe",
      dashed: false,
    };
  }

  private playGossipWave(
    hops?: Array<{
      from: NpcId;
      to: NpcId;
      emote?: EmoteKind;
      label?: string;
      accepted?: boolean;
    }>
  ): void {
    const sequence: Array<{
      from: NpcId;
      to: NpcId;
      emote: EmoteKind;
      label?: string;
      accepted: boolean;
    }> =
      hops && hops.length > 0
        ? hops.map((h) => ({
            from: h.from,
            to: h.to,
            emote: h.emote ?? "alert",
            label: h.label,
            accepted: h.accepted ?? true,
          }))
        : [
            {
              from: "npc-kai",
              to: "npc-astra",
              emote: "alert",
              label: "Claim",
              accepted: true,
            },
            {
              from: "npc-kai",
              to: "npc-maya",
              emote: "question",
              label: "Price+",
              accepted: true,
            },
            {
              from: "npc-maya",
              to: "npc-cedar",
              emote: "alert",
              label: "Sealed Note",
              accepted: true,
            },
          ];

    this.playSfx(AUDIO_KEYS.CHIME, 0.75);
    const bounds = this.cameras.main.getBounds();
    const mapMaxX = bounds.width > 0 ? bounds.width : 448;
    const mapMaxY = bounds.height > 0 ? bounds.height : 320;

    sequence.forEach((hop, index) => {
      const delayTimer = this.time.delayedCall(index * 520, () => {
        const fromSprite = this.characterSprites.get(hop.from);
        const toSprite = this.characterSprites.get(hop.to);
        if (!fromSprite || !toSprite) {
          return;
        }

        const style = this.getGossipHopStyle(hop);
        const fromCenter = this.getSpriteCenter(fromSprite);
        const toCenter = this.getSpriteCenter(toSprite);
        const p0 = new Phaser.Math.Vector2(fromCenter.x, fromCenter.y - 6);
        const p2 = new Phaser.Math.Vector2(toCenter.x, toCenter.y - 6);
        const p1 = new Phaser.Math.Vector2(
          (p0.x + p2.x) / 2,
          Math.max(14, Math.min(p0.y, p2.y) - 34)
        );
        const curve = new Phaser.Curves.QuadraticBezier(p0, p1, p2);

        const arcGraphics = this.add.graphics().setDepth(DEPTH_GOSSIP_ARC);
        const orb = this.add
          .circle(p0.x, p0.y, 3, style.orbFill)
          .setStrokeStyle(1, style.stroke)
          .setDepth(DEPTH_GOSSIP_ARC + 1);

        let pillBg: Phaser.GameObjects.Graphics | null = null;
        let pillText: Phaser.GameObjects.Text | null = null;

        if (hop.label && hop.label.trim().length > 0) {
          const textX = Phaser.Math.Clamp(p1.x, 38, mapMaxX - 38);
          const textY = Phaser.Math.Clamp(p1.y - 6, 12, mapMaxY - 12);

          pillText = this.add
            .text(textX, textY, hop.label, {
              fontFamily: '"m5x7", monospace',
              fontSize: "11px",
              color: style.textColor,
              align: "center",
              resolution: 2,
            })
            .setOrigin(0.5, 0.5)
            .setDepth(DEPTH_GOSSIP_ARC + 3)
            .setAlpha(0);

          const padX = 5;
          const padY = 2;
          const w = pillText.width + padX * 2;
          const h = pillText.height + padY * 2;
          const clampedX = Phaser.Math.Clamp(
            textX,
            w / 2 + 4,
            mapMaxX - w / 2 - 4
          );
          const clampedY = Phaser.Math.Clamp(
            textY,
            h / 2 + 4,
            mapMaxY - h / 2 - 4
          );
          pillText.setPosition(clampedX, clampedY);

          pillBg = this.add
            .graphics()
            .setDepth(DEPTH_GOSSIP_ARC + 2)
            .setAlpha(0);
          pillBg.fillStyle(0x0e1513, 0.92);
          pillBg.lineStyle(1, style.stroke, hop.accepted ? 0.9 : 0.7);
          pillBg.fillRoundedRect(clampedX - w / 2, clampedY - h / 2, w, h, 3);
          pillBg.strokeRoundedRect(clampedX - w / 2, clampedY - h / 2, w, h, 3);
        }

        let pillShown = false;

        this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 650,
          ease: "Sine.easeInOut",
          onUpdate: (tween) => {
            const t = tween.getValue() ?? 0;
            if (!arcGraphics.isDestroyed) {
              arcGraphics.clear();
              arcGraphics.lineStyle(
                style.dashed ? 1.5 : 2,
                style.stroke,
                style.dashed ? 0.75 : 0.88
              );
              const steps = 20;
              const maxStep = Math.max(1, Math.floor(steps * t));
              if (style.dashed) {
                for (let i = 0; i < maxStep; i += 2) {
                  const a = curve.getPoint(i / steps);
                  const b = curve.getPoint(Math.min(i + 1, maxStep) / steps);
                  arcGraphics.beginPath();
                  arcGraphics.moveTo(a.x, a.y);
                  arcGraphics.lineTo(b.x, b.y);
                  arcGraphics.strokePath();
                }
              } else {
                arcGraphics.beginPath();
                const startPt = curve.getPoint(0);
                arcGraphics.moveTo(startPt.x, startPt.y);
                for (let i = 1; i <= maxStep; i++) {
                  const pt = curve.getPoint(i / steps);
                  arcGraphics.lineTo(pt.x, pt.y);
                }
                const headPt = curve.getPoint(t);
                arcGraphics.lineTo(headPt.x, headPt.y);
                arcGraphics.strokePath();
              }
            }

            if (!orb.isDestroyed) {
              const headPt = curve.getPoint(t);
              orb.setPosition(headPt.x, headPt.y);
            }

            if (!pillShown && t >= 0.3 && pillBg && pillText) {
              pillShown = true;
              this.tweens.add({
                targets: [pillBg, pillText],
                alpha: 1,
                duration: 160,
                ease: "Quad.easeOut",
              });
            }
          },
          onComplete: () => {
            this.showEmote(hop.to, hop.emote);
            this.tweens.add({
              targets: [arcGraphics, orb],
              alpha: 0,
              duration: 320,
              onComplete: () => {
                if (!arcGraphics.isDestroyed) arcGraphics.destroy();
                if (!orb.isDestroyed) orb.destroy();
              },
            });

            if (pillBg && pillText) {
              const bgRef = pillBg;
              const textRef = pillText;
              const holdTimer = this.time.delayedCall(1100, () => {
                if (bgRef.isDestroyed && textRef.isDestroyed) {
                  return;
                }
                const targets = [bgRef, textRef].filter((o) => !o.isDestroyed);
                this.tweens.add({
                  targets,
                  alpha: 0,
                  duration: 300,
                  onComplete: () => {
                    if (!bgRef.isDestroyed) bgRef.destroy();
                    if (!textRef.isDestroyed) textRef.destroy();
                  },
                });
              });
              this.gossipTimers.push(holdTimer);
            }
          },
        });
      });

      this.gossipTimers.push(delayTimer);
    });
  }

  private setModalLock(locked: boolean): void {
    this.isModalOpen = locked;
    const keyboard = this.input.keyboard;

    if (locked) {
      this.setNpcWanderingPaused(true);
      if (keyboard) {
        keyboard.resetKeys();
        keyboard.disableGlobalCapture();
        keyboard.enabled = false;
      }
    } else {
      if (keyboard) {
        keyboard.resetKeys();
        keyboard.enabled = true;
        keyboard.enableGlobalCapture();
      }
      this.setNpcWanderingPaused(false);
    }
  }

  private playSfx(key: AudioKey, volume = 0.65): void {
    if (
      this.isMuted ||
      !this.isGameFocused ||
      (typeof document !== "undefined" &&
        (document.hidden || !document.hasFocus())) ||
      !this.sound ||
      (this.sound instanceof Phaser.Sound.WebAudioSoundManager &&
        (!this.sound.masterMuteNode || !this.sound.context)) ||
      this.sound.mute
    ) {
      return;
    }
    if (!this.cache.audio.exists(key)) {
      console.warn(`[TownScene] Audio key missing from cache: ${key}`);
      return;
    }
    if (this.sound.locked) {
      return;
    }
    this.sound.play(key, { volume });
  }
}
