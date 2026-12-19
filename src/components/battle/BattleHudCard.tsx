"use client";

import React, { useEffect, useRef, useState } from "react";
import type { PokemonInstance, StatKey } from "@/types/battle";

interface BattleHudCardProps {
  pokemon: PokemonInstance;
  side: "PLAYER" | "NPC";
  bobActive?: boolean;
}

const STAT_PIP_LABELS: Record<StatKey, string> = {
  atk: "ATK",
  def: "DEF",
  spAtk: "SPA",
  spDef: "SPD",
  spd: "SPE",
  accuracy: "ACC",
  evasion: "EVA",
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  PSN: "bg-[#A040A0] text-white",
  BRN: "bg-[#F08030] text-white",
  PAR: "bg-[#F8D030] text-[#283038]",
  SLP: "bg-[#8890A0] text-white",
  FRZ: "bg-[#70D8F8] text-[#203040]",
};

function getHpColor(ratio: number): { main: string; highlight: string } {
  if (ratio > 0.5) {
    return { main: "#58D888", highlight: "#88F0A8" };
  }
  if (ratio >= 0.2) {
    return { main: "#F8D038", highlight: "#F8E878" };
  }
  return { main: "#F85838", highlight: "#F88870" };
}

export default function BattleHudCard({
  pokemon,
  side,
  bobActive = false,
}: BattleHudCardProps) {
  const [displayHp, setDisplayHp] = useState(pokemon.currentHp);
  const prevHpRef = useRef(pokemon.currentHp);

  useEffect(() => {
    const startHp = prevHpRef.current;
    const endHp = pokemon.currentHp;
    if (startHp === endHp) {
      setDisplayHp(endHp);
      return;
    }

    const duration = 550;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const val = Math.round(startHp + (endHp - startHp) * t);
      setDisplayHp(val);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevHpRef.current = endHp;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      prevHpRef.current = endHp;
    };
  }, [pokemon.currentHp]);

  const hpRatio =
    pokemon.maxHp > 0 ? Math.max(0, Math.min(1, pokemon.currentHp / pokemon.maxHp)) : 0;
  const hpColors = getHpColor(hpRatio);
  const expRatio =
    pokemon.expToNextLevel > 0
      ? Math.max(0, Math.min(1, pokemon.exp / pokemon.expToNextLevel))
      : 0;

  const nonZeroStages = (Object.entries(pokemon.statStages) as Array<[StatKey, number]>).filter(
    ([, val]) => val !== 0
  );

  return (
    <div
      className={`relative select-none ${bobActive ? "fr-hud-bob" : ""}`}
    >
      {/* Main cream card */}
      <div
        className={`relative border-2 border-[#405850] bg-[#F8F8D8] px-2.5 py-1.5 shadow-[2px_3px_0_0_#405850] ${
          side === "NPC"
            ? "w-[172px] rounded-tl-md rounded-br-md sm:w-[210px]"
            : "w-[184px] rounded-tl-md rounded-br-md sm:w-[224px]"
        }`}
      >
        {/* Row 1: Name + Gender + Level */}
        <div className="flex items-baseline justify-between gap-1 leading-none">
          <div className="flex items-baseline gap-1 truncate">
            <span className="font-pixel text-[15px] font-bold tracking-wide text-[#303838] fr-light-shadow sm:text-[18px]">
              {pokemon.name}
            </span>
            {pokemon.gender === "M" ? (
              <span className="font-pixel text-[14px] font-bold text-[#3898F8] sm:text-[16px]">
                ♂
              </span>
            ) : pokemon.gender === "F" ? (
              <span className="font-pixel text-[14px] font-bold text-[#F86878] sm:text-[16px]">
                ♀
              </span>
            ) : null}
          </div>
          <span className="shrink-0 font-pixel text-[14px] font-bold text-[#303838] fr-light-shadow sm:text-[16px]">
            Lv{pokemon.level}
          </span>
        </div>

        {/* Row 2: Status pill + HP capsule + recessed HP bar */}
        <div className="mt-1 flex items-center justify-end gap-1">
          {pokemon.status !== "NONE" ? (
            <span
              className={`rounded-sm px-1 py-0 font-pixel text-[11px] font-bold leading-tight ${
                STATUS_BADGE_COLORS[pokemon.status] ?? "bg-slate-600 text-white"
              }`}
            >
              {pokemon.status}
            </span>
          ) : null}

          <div className="flex flex-1 items-center rounded-full border border-[#304038] bg-[#405850] px-1.5 py-[2px]">
            <span className="mr-1 font-pixel text-[11px] font-bold leading-none text-[#F8A830]">
              HP
            </span>
            <div className="relative h-[7px] flex-1 overflow-hidden rounded-full border border-[#283830] bg-[#485850]">
              <div
                className="relative h-full transition-all duration-500 ease-out"
                style={{
                  width: `${hpRatio * 100}%`,
                  backgroundColor: hpColors.main,
                }}
              >
                <div
                  className="h-[2px] w-full"
                  style={{ backgroundColor: hpColors.highlight }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Row 3 (Player only): Numeric HP */}
        {side === "PLAYER" ? (
          <div className="mt-0.5 flex justify-end leading-none">
            <span className="font-pixel text-[14px] font-bold tracking-wider text-[#303838] fr-light-shadow sm:text-[16px]">
              {String(displayHp).padStart(2, " ")}/ {pokemon.maxHp}
            </span>
          </div>
        ) : null}

        {/* Row 4 (Player only): EXP bar */}
        {side === "PLAYER" ? (
          <div className="mt-1 flex items-center gap-1">
            <span className="font-pixel text-[10px] font-bold leading-none text-[#D89018]">
              EXP
            </span>
            <div className="relative h-[4px] flex-1 overflow-hidden rounded-sm border border-[#304038] bg-[#405048]">
              <div
                className="h-full bg-[#38B8F8]"
                style={{ width: `${expRatio * 100}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Compact non-intrusive Stat Stage pips */}
      {nonZeroStages.length > 0 ? (
        <div
          className={`mt-1 flex flex-wrap gap-1 ${
            side === "NPC" ? "justify-start" : "justify-end"
          }`}
        >
          {nonZeroStages.map(([stat, val]) => (
            <span
              key={stat}
              className={`rounded border px-1 py-0 font-pixel text-[11px] leading-tight shadow-sm ${
                val > 0
                  ? "border-[#D85828] bg-[#F87838] text-white"
                  : "border-[#2868A8] bg-[#3898F8] text-white"
              }`}
            >
              {STAT_PIP_LABELS[stat]}
              {val > 0 ? `+${val}` : val}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
