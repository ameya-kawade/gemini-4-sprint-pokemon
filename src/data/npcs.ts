import type { EmoteKind, NpcSpriteKey } from "@/game/assetKeys";
import { SPRITE_KEYS } from "@/game/assetKeys";

export type NpcId = "npc-cedar" | "npc-maya" | "npc-kai" | "npc-astra";

export type FacingDirection = "up" | "down" | "left" | "right";

export const PLAYER_SPAWN = {
  id: "player",
  x: 12,
  y: 11,
  facing: "down" as FacingDirection,
  speed: 4,
} as const;

export interface NpcDefinition {
  id: NpcId;
  name: string;
  role: string;
  location: string;
  spriteKey: NpcSpriteKey;
  spawn: { x: number; y: number };
  facing: FacingDirection;
  patrolRadius: number;
  wanderDelay: number;
  interactEmote: EmoteKind;
  greeting: string;
}

export const NPCS: readonly NpcDefinition[] = [
  {
    id: "npc-cedar",
    name: "Prof. Cedar",
    role: "Researcher",
    location: "Research Lab",
    spriteKey: SPRITE_KEYS.NPC_CEDAR,
    spawn: { x: 5, y: 7 },
    facing: "down",
    patrolRadius: 1,
    wanderDelay: 1800,
    interactEmote: "question",
    greeting:
      "Hello challenger! I'm Prof. Cedar—ask me for your League Pass, check your team's moves, or swap your Pokémon squad.",
  },
  {
    id: "npc-maya",
    name: "Clerk Maya",
    role: "Merchant",
    location: "Supply Mart",
    spriteKey: SPRITE_KEYS.NPC_MAYA,
    spawn: { x: 5, y: 16 },
    facing: "down",
    patrolRadius: 1,
    wanderDelay: 2000,
    interactEmote: "alert",
    greeting:
      "Hello there! Welcome to the Supply Mart—what are you gonna buy or sell today?",
  },
  {
    id: "npc-kai",
    name: "Rival Kai",
    role: "Scout",
    location: "Town Square",
    spriteKey: SPRITE_KEYS.NPC_KAI,
    spawn: { x: 15, y: 13 },
    facing: "left",
    patrolRadius: 2,
    wanderDelay: 1400,
    interactEmote: "question",
    greeting:
      "Yo, I'm Kai! Wanna battle me right here, check out my Pokémon lineup, or tell me what type you're bringing to the Gym?",
  },
  {
    id: "npc-astra",
    name: "Leader Astra",
    role: "Gym Leader",
    location: "League Gym",
    spriteKey: SPRITE_KEYS.NPC_ASTRA,
    spawn: { x: 20, y: 9 },
    facing: "down",
    patrolRadius: 0,
    wanderDelay: 0,
    interactEmote: "alert",
    greeting:
      "Welcome to the Verdant Gym! Challenge me to a Gym battle with your League Pass, ask about my lineup, or claim your badge.",
  },
] as const;

export const NPC_BY_ID: Record<NpcId, NpcDefinition> = {
  "npc-cedar": NPCS[0],
  "npc-maya": NPCS[1],
  "npc-kai": NPCS[2],
  "npc-astra": NPCS[3],
};
