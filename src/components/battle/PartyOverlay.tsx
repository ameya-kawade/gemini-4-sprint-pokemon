"use client";

import React from "react";
import { validateItemUse } from "@/lib/battle/battleEngine";
import type { PartyVfxState } from "@/store/useBattleStore";
import type { BattleState, PokemonInstance } from "@/types/battle";

interface PartyOverlayProps {
  battle: BattleState;
  cursor: number;
  feedback: string | null;
  partyVfx: PartyVfxState | null;
  onHoverIndex: (idx: number) => void;
  onSelectIndex: (idx: number) => void;
  onCancel: () => void;
}

function getBarColor(ratio: number): string {
  if (ratio > 0.5) return "#58D888";
  if (ratio >= 0.2) return "#F8D038";
  return "#F85838";
}

function PartySlotCard({
  mon,
  index,
  isActiveSlot,
  isSelected,
  isItemMode,
  isEligible,
  vfx,
  onHover,
  onSelect,
}: {
  mon: PokemonInstance;
  index: number;
  isActiveSlot: boolean;
  isSelected: boolean;
  isItemMode: boolean;
  isEligible: boolean;
  vfx: PartyVfxState | null;
  onHover: () => void;
  onSelect: () => void;
}) {
  const hpRatio = mon.maxHp > 0 ? Math.max(0, mon.currentHp / mon.maxHp) : 0;
  const hasReviveVfx = vfx?.partyIndex === index && vfx.type === "REVIVE";
  const hasHealVfx = vfx?.partyIndex === index && vfx.type === "HEAL";

  const baseBg = mon.isFainted
    ? "bg-[#985858] border-[#603038]"
    : isActiveSlot
      ? "bg-[#4898B8] border-[#285870]"
      : "bg-[#388098] border-[#204858]";

  const selectedRing = isSelected
    ? "ring-2 ring-[#F8D038] border-[#F8F8F8]"
    : "";

  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onSelect}
      className={`relative flex w-full items-center justify-between gap-2 rounded border-2 px-2.5 py-1.5 text-left transition-all ${baseBg} ${selectedRing} ${
        hasReviveVfx ? "fr-revive-shimmer" : ""
      }`}
    >
      {/* Heal sparkle overlay */}
      {hasHealVfx ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="fr-heal-sparkle font-pixel text-[16px] font-bold text-[#98F8A8]">
            +HP ✨
          </span>
        </div>
      ) : null}

      <div className="flex min-w-0 items-center gap-2">
        <img
          src={mon.menuIcon ?? mon.sprites.front}
          alt={mon.name}
          className={`pixelated h-8 w-8 shrink-0 object-contain ${
            mon.isFainted ? "opacity-60 grayscale" : ""
          }`}
        />
        <div className="min-w-0">
          <div className="flex items-baseline gap-1">
            <span className="truncate font-pixel text-[16px] font-bold text-white fr-pixel-shadow">
              {mon.name}
            </span>
            {mon.gender === "M" ? (
              <span className="font-pixel text-[13px] text-[#78C8F8]">♂</span>
            ) : mon.gender === "F" ? (
              <span className="font-pixel text-[13px] text-[#F898A8]">♀</span>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-pixel text-[13px] text-[#E0F0F8]">
              Lv{mon.level}
            </span>
            {mon.isFainted ? (
              <span className="rounded bg-[#D83830] px-1 font-pixel text-[11px] font-bold text-white">
                FNT
              </span>
            ) : isActiveSlot ? (
              <span className="rounded bg-[#285068] px-1 font-pixel text-[11px] text-[#F8D038]">
                IN
              </span>
            ) : null}
            {isItemMode ? (
              <span
                className={`rounded px-1 font-pixel text-[11px] font-bold ${
                  isEligible
                    ? "bg-[#38A858] text-white"
                    : "bg-[#304048] text-[#B0B8C0]"
                }`}
              >
                {isEligible ? "ABLE" : "NO EFFECT"}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Right side HP bar + numeric */}
      <div className="flex w-28 shrink-0 flex-col items-end gap-0.5 sm:w-32">
        <div className="flex w-full items-center rounded-full border border-[#203038] bg-[#304048] px-1 py-[2px]">
          <span className="mr-1 font-pixel text-[10px] font-bold text-[#F8A830]">
            HP
          </span>
          <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#485860]">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${hpRatio * 100}%`,
                backgroundColor: getBarColor(hpRatio),
              }}
            />
          </div>
        </div>
        <span className="font-pixel text-[13px] text-white fr-pixel-shadow">
          {mon.currentHp}/ {mon.maxHp}
        </span>
      </div>
    </button>
  );
}

export default function PartyOverlay({
  battle,
  cursor,
  feedback,
  partyVfx,
  onHoverIndex,
  onSelectIndex,
  onCancel,
}: PartyOverlayProps) {
  const isForced = battle.phase === "FORCED_SWITCH";
  const isItemMode = battle.phase === "ITEM_TARGET_SELECT";
  const selectedItem = isItemMode
    ? battle.player.bag.find((i) => i.id === battle.selectedItemId)
    : null;

  const activeIndex = battle.player.activePartyIndex;
  const activeMon = battle.player.party[activeIndex];
  const benchEntries = battle.player.party
    .map((mon, idx) => ({ mon, idx }))
    .filter((entry) => entry.idx !== activeIndex);

  const checkEligible = (idx: number) => {
    if (!isItemMode || !battle.selectedItemId) return false;
    return validateItemUse(battle.player, battle.selectedItemId, idx).valid;
  };

  const promptText = feedback
    ? feedback
    : isItemMode && selectedItem
      ? `Use ${selectedItem.name} on which POKéMON?`
      : isForced
        ? "Choose next POKéMON to send out."
        : "Choose a POKéMON.";

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between bg-[#286068] p-2.5 select-none">
      {/* Main Party Layout: Active Left + Bench Right */}
      <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-12">
        {/* Left: Active Pokémon Card */}
        <div className="flex flex-col justify-center sm:col-span-5">
          {activeMon ? (
            <PartySlotCard
              mon={activeMon}
              index={activeIndex}
              isActiveSlot={true}
              isSelected={cursor === activeIndex}
              isItemMode={isItemMode}
              isEligible={checkEligible(activeIndex)}
              vfx={partyVfx}
              onHover={() => onHoverIndex(activeIndex)}
              onSelect={() => onSelectIndex(activeIndex)}
            />
          ) : null}
        </div>

        {/* Right: Bench Slots */}
        <div className="flex flex-col justify-center gap-2 sm:col-span-7">
          {benchEntries.map(({ mon, idx }) => (
            <PartySlotCard
              key={mon.uid}
              mon={mon}
              index={idx}
              isActiveSlot={false}
              isSelected={cursor === idx}
              isItemMode={isItemMode}
              isEligible={checkEligible(idx)}
              vfx={partyVfx}
              onHover={() => onHoverIndex(idx)}
              onSelect={() => onSelectIndex(idx)}
            />
          ))}
        </div>
      </div>

      {/* Bottom Prompt + Cancel Button */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div
          className={`flex-1 rounded border-2 px-3 py-1.5 font-pixel text-[17px] leading-tight sm:text-[19px] ${
            feedback
              ? "border-[#F8D038] bg-[#483038] text-[#FFF0A8]"
              : "border-[#405850] bg-[#F8F8F8] text-[#303840]"
          }`}
        >
          {promptText}
        </div>

        <button
          type="button"
          disabled={isForced}
          onClick={onCancel}
          className={`rounded border-2 px-3 py-1.5 font-pixel text-[17px] font-bold sm:text-[19px] ${
            isForced
              ? "cursor-not-allowed border-[#485860] bg-[#304048] text-[#788890]"
              : "border-[#304058] bg-[#5878C8] text-white hover:bg-[#6888D8]"
          }`}
        >
          CANCEL
        </button>
      </div>
    </div>
  );
}
