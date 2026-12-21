"use client";

import {
  PLAYABLE_POKEMON_BY_SLUG,
  buildDeterministicAstraStrategyPlan,
  resolvePlayerSquadSpecies,
} from "@/data/battlePresets";
import { formatMartSalesSummary } from "@/data/catalog";
import { useGameStore } from "@/store/useGameStore";

export default function GymStubModal() {
  const mode = useGameStore((s) => s.mode);
  const world = useGameStore((s) => s.world);
  const gymCounterLead = useGameStore((s) => s.world.gymCounterLead);
  const gymCounterReason = useGameStore((s) => s.world.gymCounterReason);
  const gymVictory = useGameStore((s) => s.world.gymVictory);
  const badgeEarned = useGameStore((s) => s.world.badgeEarned);
  const squadSlugs = resolvePlayerSquadSpecies(world);

  const simulateGymVictory = useGameStore((s) => s.simulateGymVictory);
  const openBattleWithNpc = useGameStore((s) => s.openBattleWithNpc);
  const returnToDialogue = useGameStore((s) => s.returnToDialogue);
  const closeModal = useGameStore((s) => s.closeModal);

  if (mode !== "GYM_STUB") {
    return null;
  }

  const astraPlan =
    world.astraStrategyPlan ?? buildDeterministicAstraStrategyPlan(world);
  const astraLeadMeta =
    PLAYABLE_POKEMON_BY_SLUG[astraPlan.counterStrategy.leadSlug] ??
    PLAYABLE_POKEMON_BY_SLUG.charizard;
  const martSalesSummary = formatMartSalesSummary(world.martSalesLedger);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="verdant-gym-title"
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#1a241f]/50 p-4 backdrop-blur-[2px] overscroll-contain"
    >
      <div className="gba-frame flex w-full max-w-xl flex-col gap-3.5 rounded-xl p-5">
        <div
          className="relative flex items-center justify-between overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-4 py-3"
          style={{
            backgroundImage: "url(/assets/creatures/battle-bg.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div
            className="absolute inset-0 bg-[#faf7f0]/86"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <h2
              id="verdant-gym-title"
              className="font-pixel pixel-32 text-[var(--color-ink)]"
            >
              Verdant Gym — Leader Astra
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Pre-match scouting preview before stepping onto the Gym floor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => closeModal("gym-stub-close")}
            aria-label="Close Verdant Gym preview"
            className="gba-btn relative z-10 min-h-[32px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            Esc
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-3.5">
            <span className="text-xs font-semibold text-[var(--color-cinnabar-ink)]">
              Astra’s Locked Opener
            </span>
            <div className="flex items-center gap-3">
              <img
                src={astraLeadMeta.frontSprite}
                alt={astraLeadMeta.name}
                width={56}
                height={56}
                className="pixelated h-14 w-14 shrink-0 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-1"
              />
              <div className="flex flex-col">
                <span className="text-base font-semibold text-[var(--color-ink)]">
                  {astraLeadMeta.name}
                </span>
                <span className="text-xs text-[var(--color-ink-muted)]">
                  {gymCounterLead} Lead
                </span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              “{gymCounterReason}”
            </p>
            <div className="flex flex-col gap-1 border-t border-[var(--color-border-subtle)] pt-2 text-[11px]">
              <div>
                <span className="font-semibold text-[var(--color-verdant-ink)]">Plan A: </span>
                <span className="text-[var(--color-ink)]">
                  {astraPlan.counterStrategy.name}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--color-brass-ink)]">Plan B: </span>
                <span className="text-[var(--color-ink)]">
                  {astraPlan.versatileStrategy.name}
                </span>
              </div>
              <span className="font-mono text-[10px] text-[var(--color-ink-dim)]">
                Mart trend: {martSalesSummary}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] p-3.5">
            <span className="text-xs font-semibold text-[var(--color-verdant-ink)]">
              Your Confidential Squad
            </span>
            <div className="flex flex-col gap-2">
              {squadSlugs.map((slug, idx) => {
                const meta = PLAYABLE_POKEMON_BY_SLUG[slug];
                if (!meta) return null;
                return (
                  <div
                    key={slug}
                    className="flex items-center gap-2.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1.5"
                  >
                    <img
                      src={meta.frontSprite}
                      alt={meta.name}
                      width={40}
                      height={40}
                      className="pixelated h-10 w-10 shrink-0"
                    />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-[var(--color-ink)]">
                          {meta.name}
                        </span>
                        {idx === 0 ? (
                          <span className="rounded bg-[var(--color-brass-soft)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--color-brass-ink)]">
                            LEAD
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-[var(--color-ink-dim)]">
                        {meta.types.join("/")} &middot; Strong vs {meta.strongAgainst}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {gymVictory ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[var(--color-verdant)]/40 bg-[var(--color-verdant-soft)] px-3 py-2 text-xs text-[var(--color-verdant-ink)]"
          >
            {badgeEarned
              ? "Victory and Verdant Badge recorded! You conquered Verdant Gym."
              : "Gym Victory recorded! Return to Leader Astra and claim your Verdant Badge."}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <button
            type="button"
            onClick={returnToDialogue}
            className="gba-btn min-h-[36px] rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
          >
            &larr; Back to Astra
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openBattleWithNpc("npc-astra")}
              className="gba-btn min-h-[36px] rounded-lg border-[#16653e] bg-[#1d8050] px-4 py-1.5 text-xs font-semibold text-[#faf7f0] hover:bg-[#176b42]"
            >
              Launch Gym Battle
            </button>

            <button
              type="button"
              disabled={gymVictory}
              onClick={simulateGymVictory}
              className="gba-btn min-h-[36px] rounded-lg border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {gymVictory ? "Victory Recorded" : "Quick-Win (Dev)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
