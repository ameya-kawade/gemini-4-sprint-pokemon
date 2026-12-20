export const SCENE_KEYS = {
  PRELOAD: "PreloadScene",
  TOWN: "TownScene",
} as const;

export const MAP_KEYS = {
  TOWN: "town-map",
} as const;

export const MAP_URLS = {
  [MAP_KEYS.TOWN]: "/assets/maps/town.json",
} as const;

export const TILESET_KEYS = {
  TOWN_EXTRUDED: "town-extruded",
} as const;

export const TILESET_URLS = {
  [TILESET_KEYS.TOWN_EXTRUDED]: "/assets/tilesets/town-extruded.png",
} as const;

export const TILED_TILESET_NAME = "town_tiles";

export const TILE_LAYERS = {
  GROUND: "ground",
  BUILDINGS: "buildings",
  ABOVE_PLAYER: "above_player",
} as const;

export const SPRITE_KEYS = {
  PLAYER: "player",
  NPC_CEDAR: "npc-cedar",
  NPC_MAYA: "npc-maya",
  NPC_KAI: "npc-kai",
  NPC_ORIN: "npc-orin",
  NPC_MILO: "npc-milo",
  NPC_ASTRA: "npc-astra",
} as const;

export type NpcSpriteKey =
  | typeof SPRITE_KEYS.NPC_CEDAR
  | typeof SPRITE_KEYS.NPC_MAYA
  | typeof SPRITE_KEYS.NPC_KAI
  | typeof SPRITE_KEYS.NPC_ORIN
  | typeof SPRITE_KEYS.NPC_MILO
  | typeof SPRITE_KEYS.NPC_ASTRA;

export const SPRITE_URLS = {
  [SPRITE_KEYS.PLAYER]: "/assets/sprites/player.png",
  [SPRITE_KEYS.NPC_CEDAR]: "/assets/sprites/npc-cedar.png",
  [SPRITE_KEYS.NPC_MAYA]: "/assets/sprites/npc-maya.png",
  [SPRITE_KEYS.NPC_KAI]: "/assets/sprites/npc-kai.png",
  [SPRITE_KEYS.NPC_ORIN]: "/assets/sprites/npc-orin.png",
  [SPRITE_KEYS.NPC_MILO]: "/assets/sprites/npc-milo.png",
  [SPRITE_KEYS.NPC_ASTRA]: "/assets/sprites/npc-astra.png",
} as const;

export const CHARACTER_FRAME_SIZE = {
  frameWidth: 32,
  frameHeight: 32,
} as const;

export const EMOTE_KEYS = {
  ALERT: "emote-alert",
  QUESTION: "emote-question",
  HEART: "emote-heart",
} as const;

export type EmoteKind = "alert" | "question" | "heart";

export const EMOTE_URLS = {
  [EMOTE_KEYS.ALERT]: "/assets/emotes/emote-alert.png",
  [EMOTE_KEYS.QUESTION]: "/assets/emotes/emote-question.png",
  [EMOTE_KEYS.HEART]: "/assets/emotes/emote-heart.png",
} as const;

export const EMOTE_ANIM_KEYS = {
  ALERT: "emote-alert-popin",
  QUESTION: "emote-question-popin",
  HEART: "emote-heart-popin",
} as const;

export const EMOTE_FRAME_SIZE = {
  frameWidth: 24,
  frameHeight: 24,
} as const;

export const AUDIO_KEYS = {
  CLICK: "ui-click",
  CONFIRM: "ui-confirm",
  BACK: "ui-back",
  ERROR: "ui-error",
  CHIME: "ui-chime",
  OPEN: "ui-open",
  CLOSE: "ui-close",
  QUESTION: "ui-question",
} as const;

export type AudioKey = (typeof AUDIO_KEYS)[keyof typeof AUDIO_KEYS];

export const AUDIO_URLS: Record<AudioKey, string> = {
  [AUDIO_KEYS.CLICK]: "/assets/audio/ui-click.ogg",
  [AUDIO_KEYS.CONFIRM]: "/assets/audio/ui-confirm.ogg",
  [AUDIO_KEYS.BACK]: "/assets/audio/ui-back.ogg",
  [AUDIO_KEYS.ERROR]: "/assets/audio/ui-error.ogg",
  [AUDIO_KEYS.CHIME]: "/assets/audio/ui-chime.ogg",
  [AUDIO_KEYS.OPEN]: "/assets/audio/ui-open.ogg",
  [AUDIO_KEYS.CLOSE]: "/assets/audio/ui-close.ogg",
  [AUDIO_KEYS.QUESTION]: "/assets/audio/ui-question.ogg",
};
