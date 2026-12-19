"use client";

import { useState } from "react";
import { SHOP_ITEMS } from "@/data/catalog";
import { useGameStore } from "@/store/useGameStore";
import type { ItemId } from "@/types/game";

export default function SupplyMartModal() {
  const mode = useGameStore((s) => s.mode);
  const gold = useGameStore((s) => s.world.gold);
  const inventory = useGameStore((s) => s.world.inventory);
  const multipliers = useGameStore((s) => s.world.martPriceMultipliers);

  const buyShopItem = useGameStore((s) => s.buyShopItem);
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  if (mode !== "SHOP") {
    return null;
  }

  const handleBuy = (itemId: ItemId) => {
    const result = buyShopItem(itemId);
    setFeedback(result);
  };

  return (
    <div
      role="dialog"
      aria-label="Clerk Maya's Supply Mart"
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4"
    >
      <div className="gba-frame flex w-full max-w-xl flex-col gap-3 rounded-lg p-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <div>
            <h2 className="font-pixel pixel-32 text-amber-300">
              Supply Mart — Clerk Maya
            </h2>
            <p className="font-mono text-xs text-slate-400">
              Prices react dynamically to town rumor waves and Merchant trust.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-amber-500/60 bg-amber-950/80 px-2.5 py-1 font-mono text-xs font-bold text-amber-200">
              {gold}G
            </span>
            <button
              type="button"
              onClick={() => closeModal("shop-modal-close")}
              className="gba-btn rounded border-slate-500 bg-slate-800 px-2.5 py-0.5 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
            >
              Esc
            </button>
          </div>
        </div>

        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
          {SHOP_ITEMS.map((item) => {
            const mult = multipliers[item.id] ?? 1;
            const livePrice = Math.round(item.basePrice * mult);
            const pctDelta = Math.round((mult - 1) * 100);
            const owned = inventory[item.id] ?? 0;
            const canAfford = gold >= livePrice;

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded border border-slate-700 bg-slate-950/85 px-3 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={item.iconPath}
                    alt={item.name}
                    width={32}
                    height={32}
                    className="pixelated h-8 w-8 shrink-0 rounded border border-slate-700 bg-slate-900 p-0.5"
                  />
                  <div className="flex flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-pixel pixel-16 text-slate-100">
                        {item.name}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Owned: {owned}
                      </span>
                      {pctDelta > 0 ? (
                        <span className="rounded border border-rose-500/60 bg-rose-950/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-200">
                          +{pctDelta}% RUMOR SPIKE
                        </span>
                      ) : pctDelta < 0 ? (
                        <span className="rounded border border-emerald-500/60 bg-emerald-950/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                          {pctDelta}% TRUST DISCOUNT
                        </span>
                      ) : null}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {item.description}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`font-mono text-xs font-bold ${
                      pctDelta > 0
                        ? "text-rose-300"
                        : pctDelta < 0
                          ? "text-emerald-300"
                          : "text-amber-200"
                    }`}
                  >
                    {livePrice}G
                  </span>
                  <button
                    type="button"
                    onClick={() => handleBuy(item.id)}
                    className={`gba-btn rounded px-3 py-1 font-pixel pixel-16 ${
                      canAfford
                        ? "border-emerald-400 bg-emerald-800 text-emerald-50 hover:bg-emerald-700"
                        : "border-slate-600 bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    Buy
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {feedback ? (
          <div
            className={`rounded border px-3 py-1.5 font-mono text-xs ${
              feedback.ok
                ? "border-emerald-500/60 bg-emerald-950/70 text-emerald-200"
                : "border-rose-500/60 bg-rose-950/70 text-rose-200"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-slate-700 pt-2">
          <button
            type="button"
            onClick={returnToDialogue}
            className="gba-btn rounded border-slate-500 bg-slate-800 px-3 py-1 font-pixel pixel-16 text-slate-200 hover:bg-slate-700"
          >
            &larr; Back to Maya
          </button>
          <span className="font-mono text-[11px] text-slate-400">
            Base Charm: 150G &middot; Heal Tonic: 100G
          </span>
        </div>
      </div>
    </div>
  );
}
