import React from "react";
import { PokeballIcon } from "@/components/battle/PixelIcons";
import type { PokemonInstance } from "@/types/battle";

interface PokeballRosterBarProps {
  party: PokemonInstance[];
  align: "left" | "right";
}

function getSlotState(
  mon: PokemonInstance | undefined
): "healthy" | "status" | "fainted" | "empty" {
  if (!mon) return "empty";
  if (mon.isFainted || mon.currentHp <= 0) return "fainted";
  if (mon.status !== "NONE") return "status";
  return "healthy";
}

export default function PokeballRosterBar({
  party,
  align,
}: PokeballRosterBarProps) {
  const slots = Array.from({ length: 6 }, (_, i) => getSlotState(party[i]));

  return (
    <div
      className={`flex flex-col ${
        align === "left" ? "items-start fr-slide-left" : "items-end fr-slide-right"
      }`}
    >
      {/* 6 Pokéball slots */}
      <div
        className={`flex items-center gap-1.5 px-2 pb-0.5 ${
          align === "left" ? "pl-3" : "pr-3"
        }`}
      >
        {slots.map((slot, idx) => (
          <PokeballIcon key={idx} state={slot} size={13} />
        ))}
      </div>

      {/* Horizontal dark-green arrow bar */}
      <div className="relative flex items-center">
        {align === "right" ? (
          <div
            className="h-0 w-0 border-y-[5px] border-r-[8px] border-y-transparent border-r-[#2C4C44]"
            aria-hidden="true"
          />
        ) : null}
        <div className="h-[5px] w-28 border-y border-[#1A302A] bg-[#2C4C44] shadow-sm sm:w-36" />
        {align === "left" ? (
          <div
            className="h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-[#2C4C44]"
            aria-hidden="true"
          />
        ) : null}
      </div>
    </div>
  );
}
