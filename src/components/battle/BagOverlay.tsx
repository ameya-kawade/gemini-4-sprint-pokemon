"use client";

import React from "react";
import { PotionIcon, ReviveIcon } from "@/components/battle/PixelIcons";
import type { BagItem, BattleState, ItemCategory } from "@/types/battle";

interface BagOverlayProps {
  battle: BattleState;
  activeCategory: ItemCategory;
  cursor: number;
  feedback: string | null;
  onSelectCategory: (cat: ItemCategory) => void;
  onHoverItem: (idx: number) => void;
  onConfirmItem: (itemId: string) => void;
  onCancel: () => void;
}

function renderItemIcon(item: BagItem) {
  if (item.icon) {
    return (
      <img
        src={item.icon}
        alt={item.name}
        className="pixelated h-5 w-5 shrink-0 object-contain"
      />
    );
  }
  if (item.id === "potion") return <PotionIcon variant="potion" size={20} />;
  if (item.id === "super-potion")
    return <PotionIcon variant="super" size={20} />;
  if (item.id === "max-potion") return <PotionIcon variant="max" size={20} />;
  if (item.id === "revive") return <ReviveIcon variant="revive" size={20} />;
  if (item.id === "max-revive") return <ReviveIcon variant="max" size={20} />;
  return <PotionIcon variant="potion" size={20} />;
}

export default function BagOverlay({
  battle,
  activeCategory,
  cursor,
  feedback,
  onSelectCategory,
  onHoverItem,
  onConfirmItem,
  onCancel,
}: BagOverlayProps) {
  const items = battle.player.bag.filter(
    (item) => item.category === activeCategory && item.quantity > 0
  );
  const clampedCursor = Math.min(cursor, Math.max(0, items.length - 1));
  const selectedItem = items[clampedCursor];

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between bg-[#D8A858] p-2.5 select-none">
      {/* Top Pocket Tabs + Cancel */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(["MEDICINE", "BATTLE_ITEMS"] as ItemCategory[]).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`rounded-t border-2 px-3 py-0.5 font-pixel text-[16px] font-bold sm:text-[18px] ${
                  active
                    ? "border-[#403830] bg-[#F8F8E8] text-[#303840]"
                    : "border-[#785830] bg-[#B08038] text-[#FFF8E0] hover:bg-[#C09048]"
                }`}
              >
                {cat === "MEDICINE" ? "MEDICINE" : "BATTLE ITEMS"}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="rounded border-2 border-[#403830] bg-[#C85848] px-2.5 py-0.5 font-pixel text-[16px] font-bold text-white hover:bg-[#D86858]"
        >
          CLOSE
        </button>
      </div>

      {/* Item List */}
      <div className="my-1.5 flex-1 overflow-y-auto rounded border-2 border-[#403830] bg-[#F8F8E8] p-2">
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center font-pixel text-[18px] text-[#787878]">
            No items in this pocket.
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {items.map((item, idx) => {
              const isSelected = idx === clampedCursor;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => onHoverItem(idx)}
                  onClick={() => onConfirmItem(item.id)}
                  className={`flex items-center justify-between rounded px-2 py-1 text-left transition-colors ${
                    isSelected
                      ? "bg-[#E0E8F8] ring-1 ring-[#686888]"
                      : "hover:bg-[#EFEFE0]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-3 font-pixel text-[13px] text-[#303840]">
                      {isSelected ? "▶" : ""}
                    </span>
                    {renderItemIcon(item)}
                    <span className="font-pixel text-[18px] font-bold text-[#303840] fr-light-shadow">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-pixel text-[17px] font-bold text-[#405850]">
                    x{item.quantity}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Description / Validation Feedback */}
      <div
        className={`flex min-h-[48px] items-center rounded border-2 px-3 py-1.5 font-pixel text-[15px] leading-tight sm:text-[17px] ${
          feedback
            ? "border-[#D8B048] bg-[#483038] text-[#FFF0A8]"
            : "border-[#D8B048] bg-[#285068] text-white fr-pixel-shadow"
        }`}
      >
        {feedback
          ? feedback
          : selectedItem
            ? selectedItem.description
            : "Select an item to use."}
      </div>
    </div>
  );
}
