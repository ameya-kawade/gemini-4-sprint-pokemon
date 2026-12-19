"use client";

import React from "react";
import { BATTLE_ASSETS } from "@/data/battleAssets";
import { getActivePokemon } from "@/lib/battle/battleSelectors";
import BattleHudCard from "@/components/battle/BattleHudCard";
import PokeballRosterBar from "@/components/battle/PokeballRosterBar";
import { PokeballIcon, ThunderBoltSvg } from "@/components/battle/PixelIcons";
import type { BattleState, MoveSlot } from "@/types/battle";

interface BattleArenaProps {
  battle: BattleState;
  enemySentOut: boolean;
  playerSentOut: boolean;
}

function getVfxSpriteForAttack(
  animationType: MoveSlot["animationType"]
): string | null {
  switch (animationType) {
    case "SCRATCH":
      return BATTLE_ASSETS.vfx.scratch;
    case "TACKLE":
      return BATTLE_ASSETS.vfx.impact;
    case "EMBER":
      return BATTLE_ASSETS.vfx.fireBurst;
    case "WATER_GUN":
      return BATTLE_ASSETS.vfx.waterSplash;
    case "VINE_WHIP":
      return BATTLE_ASSETS.vfx.healLeaf;
    case "THUNDER_SHOCK":
      return null; // Rendered with ThunderBoltSvg + impact flash
    default:
      return null;
  }
}

export default function BattleArena({
  battle,
  enemySentOut,
  playerSentOut,
}: BattleArenaProps) {
  const playerActive = getActivePokemon(battle.player);
  const npcActive = getActivePokemon(battle.npc);
  const anim = battle.activeAnimation;

  const isIntro = battle.phase === "INTRO";
  const isActionSelect = battle.phase === "ACTION_SELECT";

  const isShaking =
    anim?.type === "HIT_BLINK" ||
    (anim?.type === "ATTACK" &&
      (anim.animationType === "TACKLE" || anim.animationType === "SCRATCH"));

  // Actor/Target sprite animation classes
  const npcSpriteClasses: string[] = ["pixelated select-none"];
  if (anim?.type === "SEND_OUT" && anim.actor === "NPC") {
    npcSpriteClasses.push("fr-pokemon-spawn");
  } else if (anim?.type === "RECALL" && anim.actor === "NPC") {
    npcSpriteClasses.push("fr-pokemon-recall");
  } else if (anim?.type === "ATTACK" && anim.actor === "NPC") {
    if (
      anim.animationType === "TACKLE" ||
      anim.animationType === "SCRATCH"
    ) {
      npcSpriteClasses.push("fr-lunge-npc");
    }
  } else if (anim?.type === "HIT_BLINK" && anim.target === "NPC") {
    npcSpriteClasses.push("fr-hit-blink");
  } else if (anim?.type === "FAINT" && anim.target === "NPC") {
    npcSpriteClasses.push("fr-faint-drop");
  }

  const playerSpriteClasses: string[] = ["pixelated select-none"];
  if (anim?.type === "SEND_OUT" && anim.actor === "PLAYER") {
    playerSpriteClasses.push("fr-pokemon-spawn");
  } else if (anim?.type === "RECALL" && anim.actor === "PLAYER") {
    playerSpriteClasses.push("fr-pokemon-recall");
  } else if (anim?.type === "ATTACK" && anim.actor === "PLAYER") {
    if (
      anim.animationType === "TACKLE" ||
      anim.animationType === "SCRATCH"
    ) {
      playerSpriteClasses.push("fr-lunge-player");
    }
  } else if (anim?.type === "HIT_BLINK" && anim.target === "PLAYER") {
    playerSpriteClasses.push("fr-hit-blink");
  } else if (anim?.type === "FAINT" && anim.target === "PLAYER") {
    playerSpriteClasses.push("fr-faint-drop");
  }

  const showNpcPokemon = enemySentOut && !npcActive.isFainted;
  const showPlayerPokemon = playerSentOut && !playerActive.isFainted;

  const showNpcTrainer = !enemySentOut;
  const showPlayerTrainer = !playerSentOut;

  return (
    <div
      className={`relative h-[70%] w-full overflow-hidden bg-[#D8F0E8] ${
        isShaking ? "fr-screen-shake" : ""
      }`}
    >
      {/* Local battle background + subtle FireRed horizontal horizon striping */}
      <div
        className="pixelated absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${BATTLE_ASSETS.background})` }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, rgba(255,255,255,0.4) 0px, rgba(255,255,255,0.4) 2px, transparent 2px, transparent 6px)",
        }}
        aria-hidden="true"
      />

      {/* Upper-Right Enemy Ground Pad */}
      <div
        className={`absolute right-[9%] top-[36%] h-[20%] w-[38%] rounded-[50%] border-2 border-[#78A860] bg-[#A8D888]/90 shadow-[inset_0_4px_0_0_#C0E8A0,0_3px_0_0_rgba(48,72,48,0.3)] ${
          isIntro ? "fr-slide-left" : ""
        }`}
        aria-hidden="true"
      />

      {/* Lower-Left Player Ground Pad */}
      <div
        className={`absolute bottom-[-6%] left-[5%] h-[24%] w-[48%] rounded-[50%] border-2 border-[#78A860] bg-[#A8D888]/90 shadow-[inset_0_5px_0_0_#C0E8A0] ${
          isIntro ? "fr-slide-right" : ""
        }`}
        aria-hidden="true"
      />

      {/* Top-Left: Intro Pokéball Roster Bar OR Active Enemy HUD */}
      <div className="absolute left-[3%] top-[5%] z-20">
        {isIntro ? (
          <PokeballRosterBar party={battle.npc.party} align="left" />
        ) : enemySentOut && !npcActive.isFainted ? (
          <BattleHudCard pokemon={npcActive} side="NPC" />
        ) : null}
      </div>

      {/* Bottom-Right: Intro Pokéball Roster Bar OR Active Player HUD */}
      <div className="absolute bottom-[5%] right-[3%] z-20">
        {isIntro ? (
          <PokeballRosterBar party={battle.player.party} align="right" />
        ) : playerSentOut && !playerActive.isFainted ? (
          <BattleHudCard
            pokemon={playerActive}
            side="PLAYER"
            bobActive={isActionSelect}
          />
        ) : null}
      </div>

      {/* Upper-Right Entity Slot (Enemy Trainer or Enemy Pokémon) */}
      <div className="absolute right-[13%] top-[12%] z-10 flex h-[44%] w-[30%] items-end justify-center overflow-hidden">
        {showNpcTrainer ? (
          <img
            src={battle.npc.sprite ?? BATTLE_ASSETS.trainers.astraFront}
            alt={`${battle.npc.title} ${battle.npc.name}`}
            className={`pixelated h-[76%] w-auto object-contain drop-shadow-[0_2px_0_rgba(0,0,0,0.25)] ${
              isIntro ? "fr-slide-left" : ""
            }`}
          />
        ) : null}

        {showNpcPokemon ? (
          <div className="relative flex h-full w-full items-end justify-center">
            <img
              src={npcActive.sprites.front}
              alt={npcActive.name}
              className={`h-[96%] w-auto object-contain ${npcSpriteClasses.join(" ")}`}
            />

            {/* Stat Change Chevrons on NPC */}
            {anim?.type === "STAT_CHANGE" && anim.target === "NPC" ? (
              <div
                className={`pointer-events-none absolute inset-0 ${
                  anim.direction === "UP"
                    ? "fr-stat-up-overlay"
                    : "fr-stat-down-overlay"
                }`}
              />
            ) : null}

            {/* Heal Sparkles on NPC */}
            {anim?.type === "HEAL" && anim.target === "NPC" ? (
              <div
                className="fr-vfx-strip pointer-events-none absolute inset-0"
                style={{ backgroundImage: `url(${BATTLE_ASSETS.vfx.healLeaf})` }}
              />
            ) : null}
          </div>
        ) : null}

        {/* Pokéball Send-Out Burst on NPC Pad */}
        {anim?.type === "SEND_OUT" && anim.actor === "NPC" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="fr-pokeball-arc absolute">
              <PokeballIcon state="healthy" size={18} />
            </div>
            <div className="fr-radial-flash h-16 w-16 rounded-full bg-white/90 blur-[1px]" />
          </div>
        ) : null}

        {/* Attack VFX on NPC Target */}
        {anim?.type === "ATTACK" && anim.target === "NPC" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {anim.animationType === "THUNDER_SHOCK" ? (
              <div className="animate-pulse">
                <ThunderBoltSvg size={56} />
              </div>
            ) : getVfxSpriteForAttack(anim.animationType) ? (
              <div
                className="fr-vfx-strip pixelated h-24 w-24"
                style={{
                  backgroundImage: `url(${getVfxSpriteForAttack(
                    anim.animationType
                  )})`,
                }}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Lower-Left Entity Slot (Player Trainer or Player Pokémon, clipped at bottom edge) */}
      <div className="absolute bottom-0 left-[11%] z-10 flex h-[54%] w-[34%] items-end justify-center overflow-hidden">
        {showPlayerTrainer ? (
          <img
            src={battle.player.sprite ?? BATTLE_ASSETS.trainers.playerBack}
            alt={battle.player.name}
            className={`pixelated mb-[-4px] h-[82%] w-auto object-contain ${
              isIntro ? "fr-slide-right" : ""
            }`}
          />
        ) : null}

        {showPlayerPokemon ? (
          <div className="relative flex h-full w-full items-end justify-center">
            <img
              src={playerActive.sprites.back}
              alt={playerActive.name}
              className={`mb-[-6px] h-[102%] w-auto object-contain ${playerSpriteClasses.join(
                " "
              )}`}
            />

            {/* Stat Change Chevrons on Player */}
            {anim?.type === "STAT_CHANGE" && anim.target === "PLAYER" ? (
              <div
                className={`pointer-events-none absolute inset-0 ${
                  anim.direction === "UP"
                    ? "fr-stat-up-overlay"
                    : "fr-stat-down-overlay"
                }`}
              />
            ) : null}

            {/* Heal Sparkles on Player */}
            {anim?.type === "HEAL" && anim.target === "PLAYER" ? (
              <div
                className="fr-vfx-strip pointer-events-none absolute inset-0"
                style={{ backgroundImage: `url(${BATTLE_ASSETS.vfx.healLeaf})` }}
              />
            ) : null}
          </div>
        ) : null}

        {/* Pokéball Send-Out Burst on Player Pad */}
        {anim?.type === "SEND_OUT" && anim.actor === "PLAYER" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="fr-pokeball-arc absolute">
              <PokeballIcon state="healthy" size={18} />
            </div>
            <div className="fr-radial-flash h-16 w-16 rounded-full bg-white/90 blur-[1px]" />
          </div>
        ) : null}

        {/* Attack VFX on Player Target */}
        {anim?.type === "ATTACK" && anim.target === "PLAYER" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {anim.animationType === "THUNDER_SHOCK" ? (
              <div className="animate-pulse">
                <ThunderBoltSvg size={56} />
              </div>
            ) : getVfxSpriteForAttack(anim.animationType) ? (
              <div
                className="fr-vfx-strip pixelated h-24 w-24"
                style={{
                  backgroundImage: `url(${getVfxSpriteForAttack(
                    anim.animationType
                  )})`,
                }}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
