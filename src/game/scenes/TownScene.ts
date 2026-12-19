import Phaser from "phaser";
import {
  Direction,
  type GridEngine,
} from "grid-engine";
import type { Subscription } from "rxjs";
import {
  NPC_BY_ID,
  NPCS,
  PLAYER_SPAWN,
  type FacingDirection,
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

const FACING_TO_DIRECTION: Record<FacingDirection, Direction> = {
  up: Direction.UP,
  down: Direction.DOWN,
  left: Direction.LEFT,
  right: Direction.RIGHT,
};

function getOppositeDirection(dir: Direction): Direction {
  switch (dir) {
    case Direction.UP:
      return Direction.DOWN;
    case Direction.DOWN:
      return Direction.UP;
    case Direction.LEFT:
      return Direction.RIGHT;
    case Direction.RIGHT:
      return Direction.LEFT;
    default:
      return Direction.DOWN;
  }
}

function directionToFacing(dir: Direction): FacingDirection {
  switch (dir) {
    case Direction.UP:
      return "up";
    case Direction.LEFT:
      return "left";
    case Direction.RIGHT:
      return "right";
    case Direction.DOWN:
    default:
      return "down";
  }
}

interface ActiveEmoteEntry {
  sprite: Phaser.GameObjects.Sprite;
  timer?: Phaser.Time.TimerEvent;
}

export class TownScene extends Phaser.Scene {
  public gridEngine!: GridEngine;

  private isModalOpen = false;
  private isMuted = false;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private interactKeys: Phaser.Input.Keyboard.Key[] = [];

  private characterSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private activeEmotes = new Map<string, ActiveEmoteEntry>();
  private gridSubscriptions: Subscription[] = [];
  private gossipTimers: Phaser.Time.TimerEvent[] = [];
  private townMusic: TownChiptunePlayer | null = null;

  constructor() {
    super(SCENE_KEYS.TOWN);
  }

  init(): void {
    this.isModalOpen = false;
    this.isMuted = false;
    this.interactKeys = [];
    this.characterSprites = new Map();
    this.activeEmotes = new Map();
    this.gridSubscriptions = [];
    this.gossipTimers = [];
    this.townMusic = null;
  }

  create(): void {
    // 1. Tilemap & Layers
    const map = this.make.tilemap({ key: MAP_KEYS.TOWN });
    const tileset = map.addTilesetImage(
      TILED_TILESET_NAME,
      TILESET_KEYS.TOWN_EXTRUDED,
      16,
      16,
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
    const abovePlayerLayer = map.createLayer(
      TILE_LAYERS.ABOVE_PLAYER,
      tileset,
      0,
      0
    );

    groundLayer?.setDepth(0);
    buildingsLayer?.setDepth(1);
    abovePlayerLayer?.setDepth(10);

    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main.roundPixels = true;

    // 2. Character Sprites & GridEngine Registration
    const playerSprite = this.add
      .sprite(0, 0, SPRITE_KEYS.PLAYER, 0)
      .setDepth(5);
    this.characterSprites.set(PLAYER_SPAWN.id, playerSprite);

    const npcCharacters = NPCS.map((npc) => {
      const sprite = this.add.sprite(0, 0, npc.spriteKey, 0).setDepth(5);
      this.characterSprites.set(npc.id, sprite);
      return {
        id: npc.id,
        sprite,
        walkingAnimationMapping: CHARACTER_WALKING_MAPPING,
        startPosition: { x: npc.spawn.x, y: npc.spawn.y },
        facingDirection: FACING_TO_DIRECTION[npc.facing],
        speed: 2.5,
        offsetX: -8,
        offsetY: -16,
      };
    });

    this.gridEngine.create(map, {
      collisionTilePropertyName: "collides",
      characters: [
        {
          id: PLAYER_SPAWN.id,
          sprite: playerSprite,
          walkingAnimationMapping: CHARACTER_WALKING_MAPPING,
          startPosition: { x: PLAYER_SPAWN.x, y: PLAYER_SPAWN.y },
          facingDirection: FACING_TO_DIRECTION[PLAYER_SPAWN.facing],
          speed: PLAYER_SPAWN.speed,
          offsetX: -8,
          offsetY: -16,
        },
        ...npcCharacters,
      ],
    });

    // Keep characters below above_player (depth 10)
    for (const sprite of this.characterSprites.values()) {
      if (sprite.depth >= 10) {
        sprite.setDepth(5);
      }
    }

    // Smooth pixel-rounded camera follow across the expanded 28x20 town map
    this.cameras.main.startFollow(playerSprite, true, 0.15, 0.15);

    // Start bounded autonomous wandering for mobile NPCs
    this.startNpcWandering();

    // Track player tile moves
    const posSub = this.gridEngine
      .positionChangeFinished()
      .subscribe(({ charId, exitTile }) => {
        if (charId === PLAYER_SPAWN.id) {
          const facing = directionToFacing(
            this.gridEngine.getFacingDirection(PLAYER_SPAWN.id)
          );
          EventBus.emit("player-moved", {
            x: exitTile.x,
            y: exitTile.y,
            facing,
          });
        }
      });
    this.gridSubscriptions.push(posSub);

    // 3. Global Emote Animations (guarded against Scene restarts)
    this.ensureEmoteAnimations();

    // 4. Keyboard Input (Arrows + WASD + E/Space/Enter)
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
    }

    // 5. EventBus Listeners
    const onModalOpen = () => this.setModalLock(true);
    const onModalClose = () => this.setModalLock(false);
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

    // 5b. Built-in Web Audio Town Chiptune (starts immediately or on first user gesture)
    this.townMusic = new TownChiptunePlayer(this);
    const onSoundUnlocked = () => {
      this.townMusic?.start();
    };
    if (this.sound.locked) {
      this.sound.once(Phaser.Sound.Events.UNLOCKED, onSoundUnlocked);
    } else {
      this.townMusic.start();
    }

    // 6. Clean up all external listeners & subscriptions on SHUTDOWN and DESTROY
    // (game.destroy(true) emits DESTROY without emitting SHUTDOWN first in Phaser 4)
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) {
        return;
      }
      cleanedUp = true;

      this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      this.events.off(Phaser.Scenes.Events.DESTROY, cleanup);

      this.sound?.off(Phaser.Sound.Events.UNLOCKED, onSoundUnlocked);
      this.townMusic?.stop();
      this.townMusic = null;

      EventBus.off("ui-modal-open", onModalOpen);
      EventBus.off("ui-modal-close", onModalClose);
      EventBus.off("trigger-emote", onTriggerEmote);
      EventBus.off("trigger-gossip-wave", onGossipWave);
      EventBus.off("audio-play", onAudioPlay);
      EventBus.off("audio-mute-changed", onMuteChanged);

      for (const sub of this.gridSubscriptions) {
        sub.unsubscribe();
      }
      this.gridSubscriptions = [];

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

  update(): void {
    // Keep any active overhead emotes anchored above their host sprites
    for (const [charId, entry] of this.activeEmotes.entries()) {
      const host = this.characterSprites.get(charId);
      if (host && !entry.sprite.isDestroyed) {
        const pos = this.getEmoteAnchor(host);
        entry.sprite.setPosition(pos.x, pos.y);
      }
    }

    if (this.isModalOpen || !this.cursors || !this.wasd) {
      return;
    }

    // Check interact keys (E / Space / Enter)
    for (const key of this.interactKeys) {
      if (Phaser.Input.Keyboard.JustDown(key)) {
        this.tryInteract();
        return;
      }
    }

    // Tile-by-tile directional movement
    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.gridEngine.move(PLAYER_SPAWN.id, Direction.LEFT);
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.gridEngine.move(PLAYER_SPAWN.id, Direction.RIGHT);
    } else if (this.cursors.up.isDown || this.wasd.up.isDown) {
      this.gridEngine.move(PLAYER_SPAWN.id, Direction.UP);
    } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
      this.gridEngine.move(PLAYER_SPAWN.id, Direction.DOWN);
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

  private startNpcWandering(): void {
    for (const npc of NPCS) {
      if (npc.patrolRadius > 0) {
        this.gridEngine.moveRandomly(npc.id, npc.wanderDelay, npc.patrolRadius);
      }
    }
  }

  private stopNpcWandering(): void {
    for (const npc of NPCS) {
      this.gridEngine.stopMovement(npc.id);
    }
  }

  private tryInteract(): void {
    const facingPos = this.gridEngine.getFacingPosition(PLAYER_SPAWN.id);
    const charsAtTile = this.gridEngine.getCharactersAt(facingPos);
    const npcId = charsAtTile.find(
      (id): id is NpcId => id in NPC_BY_ID
    );

    if (!npcId) {
      return;
    }

    const npc = NPC_BY_ID[npcId];
    this.gridEngine.stopMovement(npc.id);
    this.faceNpcTowardPlayer(npc.id);

    this.showEmote(npc.id, npc.interactEmote);
    this.playSfx(AUDIO_KEYS.CLICK, 0.7);

    EventBus.emit("open-dialogue", {
      npcId: npc.id,
      name: npc.name,
      location: npc.location,
      greeting: npc.greeting,
    });
  }

  private faceNpcTowardPlayer(npcId: NpcId): void {
    const getTargetDirection = (): Direction => {
      const playerPos = this.gridEngine.getPosition(PLAYER_SPAWN.id);
      const npcPos = this.gridEngine.getPosition(npcId);
      const dx = playerPos.x - npcPos.x;
      const dy = playerPos.y - npcPos.y;

      if (Math.abs(dx) > Math.abs(dy)) {
        return dx > 0 ? Direction.RIGHT : Direction.LEFT;
      }
      if (dy !== 0) {
        return dy > 0 ? Direction.DOWN : Direction.UP;
      }
      return getOppositeDirection(
        this.gridEngine.getFacingDirection(PLAYER_SPAWN.id)
      );
    };

    if (!this.gridEngine.isMoving(npcId)) {
      this.gridEngine.turnTowards(npcId, getTargetDirection());
      return;
    }

    const sub = this.gridEngine.movementStopped().subscribe(({ charId }) => {
      if (charId !== npcId) {
        return;
      }
      sub.unsubscribe();
      this.gridEngine.turnTowards(npcId, getTargetDirection());
    });
    this.gridSubscriptions.push(sub);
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
    // GridEngine forces sprite origin to (0, 0), so compute center-X and top-Y from origin/displaySize.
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
      .setDepth(20);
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

  private playGossipWave(
    hops?: Array<{ from: NpcId; to: NpcId; emote?: EmoteKind }>
  ): void {
    const sequence: Array<{ from: NpcId; to: NpcId; emote: EmoteKind }> =
      hops && hops.length > 0
        ? hops.map((h) => ({
            from: h.from,
            to: h.to,
            emote: h.emote ?? "alert",
          }))
        : [
            { from: "npc-kai", to: "npc-astra", emote: "alert" },
            { from: "npc-kai", to: "npc-maya", emote: "question" },
            { from: "npc-maya", to: "npc-cedar", emote: "alert" },
          ];

    this.playSfx(AUDIO_KEYS.CHIME, 0.75);

    sequence.forEach((hop, index) => {
      const delayTimer = this.time.delayedCall(index * 250, () => {
        const fromSprite = this.characterSprites.get(hop.from);
        const toSprite = this.characterSprites.get(hop.to);
        if (!fromSprite || !toSprite) {
          return;
        }

        const fromCenter = this.getSpriteCenter(fromSprite);
        const toCenter = this.getSpriteCenter(toSprite);
        const p0 = new Phaser.Math.Vector2(fromCenter.x, fromCenter.y - 6);
        const p2 = new Phaser.Math.Vector2(toCenter.x, toCenter.y - 6);
        const p1 = new Phaser.Math.Vector2(
          (p0.x + p2.x) / 2,
          Math.max(12, Math.min(p0.y, p2.y) - 34)
        );
        const curve = new Phaser.Curves.QuadraticBezier(p0, p1, p2);

        const arcGraphics = this.add.graphics().setDepth(25);
        const orb = this.add
          .circle(p0.x, p0.y, 3, 0xfef08a)
          .setStrokeStyle(1, 0x38bdf8)
          .setDepth(26);

        this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 650,
          ease: "Sine.easeInOut",
          onUpdate: (tween) => {
            const t = tween.getValue() ?? 0;
            arcGraphics.clear();
            arcGraphics.lineStyle(2, 0x38bdf8, 0.85);
            const steps = 20;
            const maxStep = Math.max(1, Math.floor(steps * t));
            arcGraphics.beginPath();
            const startPt = curve.getPoint(0);
            arcGraphics.moveTo(startPt.x, startPt.y);
            for (let i = 1; i <= maxStep; i++) {
              const pt = curve.getPoint((i / steps) * t / Math.max(t, 0.0001));
              arcGraphics.lineTo(pt.x, pt.y);
            }
            const headPt = curve.getPoint(t);
            arcGraphics.lineTo(headPt.x, headPt.y);
            arcGraphics.strokePath();

            orb.setPosition(headPt.x, headPt.y);
          },
          onComplete: () => {
            this.showEmote(hop.to, hop.emote);
            this.tweens.add({
              targets: [arcGraphics, orb],
              alpha: 0,
              duration: 300,
              onComplete: () => {
                if (!arcGraphics.isDestroyed) arcGraphics.destroy();
                if (!orb.isDestroyed) orb.destroy();
              },
            });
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
      this.stopNpcWandering();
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
      this.startNpcWandering();
    }
  }

  private playSfx(key: AudioKey, volume = 0.65): void {
    if (
      this.isMuted ||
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
