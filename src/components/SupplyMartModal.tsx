"use client";

import { useEffect, useState } from "react";
import { SHOP_ITEMS } from "@/data/catalog";
import { getItemBuyPrice, getItemSellPrice } from "@/lib/npcContextBuilder";
import { useGameStore } from "@/store/useGameStore";
import type { ItemId } from "@/types/game";

export default function SupplyMartModal() {
  const mode = useGameStore((s) => s.mode);
  const gold = useGameStore((s) => s.world.gold);
  const inventory = useGameStore((s) => s.world.inventory);
  const multipliers = useGameStore((s) => s.world.martPriceMultipliers);
  const npcReaction = useGameStore((s) => s.npcReaction);

  const buyShopItem = useGameStore((s) => s.buyShopItem);
  const sellShopItem = useGameStore((s) => s.sellShopItem);
  const triggerNpcActionReaction = useGameStore(
    (s) => s.triggerNpcActionReaction
  );
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [hasTransacted, setHasTransacted] = useState(false);

  useEffect(() => {
    if (mode === "SHOP") {
      setFeedback(null);
      setHasTransacted(false);
    }
  }, [mode]);

  if (mode !== "SHOP") {
    return null;
  }

  const handleBuy = (itemId: ItemId) => {
    const preWorld = useGameStore.getState().world;
    const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
    const unitPrice = getItemBuyPrice(preWorld, itemId);
    const result = buyShopItem(itemId);
    setFeedback(result);

    if (result.ok && item) {
      setHasTransacted(true);
      const postWorld = useGameStore.getState().world;
      const stockAfter = postWorld.inventory[itemId] ?? 0;
      triggerNpcActionReaction("npc-maya", {
        kind: "BUY_ITEM",
        summary: `Sold 1x ${item.name} to player for ${unitPrice}G. Player now has ${postWorld.gold}G and ${stockAfter}x ${item.name}.`,
        actionBadge: `BOUGHT 1x ${item.name} (-${unitPrice}G)`,
        itemId,
        itemName: item.name,
        quantity: 1,
        unitPrice,
        totalGold: unitPrice,
        goldAfter: postWorld.gold,
        stockAfter,
      });
    }
  };

  const handleSell = (itemId: ItemId) => {
    const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
    const sellPrice = getItemSellPrice(itemId);
    const result = sellShopItem(itemId);
    setFeedback(result);

    if (result.ok && item) {
      setHasTransacted(true);
      const postWorld = useGameStore.getState().world;
      const stockAfter = postWorld.inventory[itemId] ?? 0;
      triggerNpcActionReaction("npc-maya", {
        kind: "SELL_ITEM",
        summary: `Bought back 1x ${item.name} from player for +${sellPrice}G (50% base value). Player now has ${postWorld.gold}G and ${stockAfter}x ${item.name}.`,
        actionBadge: `SOLD 1x ${item.name} (+${sellPrice}G)`,
        itemId,
        itemName: item.name,
        quantity: 1,
        unitPrice: sellPrice,
        totalGold: sellPrice,
        goldAfter: postWorld.gold,
        stockAfter,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="supply-mart-title"
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#1a241f]/50 p-4 backdrop-blur-[2px] overscroll-contain"
    >
      <div className="gba-frame flex w-full max-w-xl flex-col gap-3.5 rounded-xl p-5">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-3">
          <div>
            <h2
              id="supply-mart-title"
              className="font-pixel pixel-32 text-[var(--color-ink)]"
            >
              Supply Mart — Clerk Maya
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Buy charms and tonics at live town rates, or sell owned items back at 50% base value.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--color-brass-ink)] tabular-nums">
              {gold}G
            </span>
            <button
              type="button"
              onClick={() => closeModal("shop-modal-close")}
              aria-label="Close Supply Mart"
              className="gba-btn min-h-[32px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              Esc
            </button>
          </div>
        </div>

        <div className="flex max-h-72 flex-col divide-y divide-[var(--color-border-subtle)] overflow-y-auto overscroll-contain rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]">
          {SHOP_ITEMS.map((item) => {
            const mult = multipliers[item.id] ?? 1;
            const livePrice = Math.round(item.basePrice * mult);
            const sellPrice = getItemSellPrice(item.id);
            const pctDelta = Math.round((mult - 1) * 100);
            const owned = inventory[item.id] ?? 0;
            const canAfford = gold >= livePrice;

            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <img
                    src={item.iconPath}
                    alt={item.name}
                    width={32}
                    height={32}
                    className="pixelated h-8 w-8 shrink-0 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--color-ink)]">
                        {item.name}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--color-ink-dim)] tabular-nums">
                        Owned: <strong className="text-[var(--color-ink-muted)]">{owned}</strong>
                      </span>
                      {pctDelta > 0 ? (
                        <span className="rounded bg-[var(--color-cinnabar-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-cinnabar-ink)] tabular-nums">
                          +{pctDelta}% surge
                        </span>
                      ) : pctDelta < 0 ? (
                        <span className="rounded bg-[var(--color-verdant-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-verdant-ink)] tabular-nums">
                          {pctDelta}% discount
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleBuy(item.id)}
                    className={`gba-btn min-h-[34px] rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                      canAfford
                        ? "border-[#16653e] bg-[#1d8050] text-[#faf7f0] hover:bg-[#176b42]"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-ink-dim)] hover:text-[var(--color-ink-muted)]"
                    }`}
                  >
                    Buy {livePrice}G
                  </button>

                  <button
                    type="button"
                    disabled={owned <= 0}
                    onClick={() => handleSell(item.id)}
                    className="gba-btn min-h-[34px] rounded-lg border-[var(--color-brass)]/50 bg-[var(--color-brass-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--color-brass-ink)] tabular-nums hover:bg-[var(--color-brass)]/25 disabled:cursor-not-allowed disabled:border-[var(--color-border-subtle)] disabled:bg-[var(--color-surface)] disabled:text-[var(--color-ink-dim)]"
                  >
                    Sell +{sellPrice}G
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {feedback ? (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-lg border px-3 py-2 text-xs ${
              feedback.ok
                ? "border-[var(--color-verdant)]/40 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                : "border-[var(--color-cinnabar)]/40 bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        {hasTransacted && npcReaction?.npcId === "npc-maya" ? (
          <div
            aria-live="polite"
            className="flex items-start gap-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-2 text-xs"
          >
            <span className="shrink-0 font-semibold text-[var(--color-brass-ink)]">
              Clerk Maya:
            </span>
            <span className="text-[var(--color-ink)]">
              {`“${npcReaction.text}”`}
            </span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <button
            type="button"
            onClick={returnToDialogue}
            className="gba-btn min-h-[36px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            &larr; Back to Clerk Maya
          </button>
          <span className="font-mono text-[11px] text-[var(--color-ink-dim)]">
            Buy: live rate &middot; Sell: 50% base
          </span>
        </div>
      </div>
    </div>
  );
}
