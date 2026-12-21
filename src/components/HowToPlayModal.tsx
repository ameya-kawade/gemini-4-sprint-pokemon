"use client";

import { useEffect, useRef } from "react";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { EventBus } from "@/game/EventBus";

interface HowToPlayModalProps {
  open: boolean;
  isFirstVisit?: boolean;
  manageModalLock?: boolean;
  onNext: () => void;
  onClose: () => void;
}

const TOWN_CAST = [
  {
    name: "Prof. Cedar",
    place: "Research Lab",
    note: "Get your League Pass & team tips.",
  },
  {
    name: "Clerk Maya",
    place: "Supply Mart",
    note: "Buy & sell charms and items.",
  },
  {
    name: "Rival Kai",
    place: "Town Square",
    note: "Spar battles & town talk.",
  },
  {
    name: "Sage Orin",
    place: "Whispering Grove",
    note: "Riddles & hidden clues.",
  },
  {
    name: "Trainer Milo",
    place: "Gym Meadow",
    note: "Practice battles to test your team.",
  },
  {
    name: "Leader Astra",
    place: "League Gym",
    note: "Battle for the Verdant Badge.",
  },
] as const;

const MANUAL_ACTIONS = [
  "Supply Mart",
  "Spar Battle",
  "Riddle Trial",
  "Practice Spar",
  "Challenge Gym",
] as const;

export default function HowToPlayModal({
  open,
  isFirstVisit = false,
  manageModalLock = true,
  onNext,
  onClose,
}: HowToPlayModalProps) {
  const nextButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    if (manageModalLock) {
      EventBus.emit("ui-modal-open", { reason: "controls-guide" });
    }

    const onSceneReady = () => {
      if (manageModalLock) {
        EventBus.emit("ui-modal-open", { reason: "controls-guide" });
      }
    };
    EventBus.on("scene-ready", onSceneReady);

    const focusTimer = window.setTimeout(() => {
      nextButtonRef.current?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      EventBus.off("scene-ready", onSceneReady);
      if (manageModalLock) {
        EventBus.emit("ui-modal-close", { reason: "controls-guide" });
      }
    };
  }, [open, manageModalLock, onClose]);

  if (!open) {
    return null;
  }

  const handleClose = () => {
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CLOSE, volume: 0.6 });
    onClose();
  };

  const handleNext = () => {
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
    onNext();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#1a241f]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="gba-frame flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-[var(--color-surface)]">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-5 py-4">
          <div>
            {isFirstVisit ? (
              <span className="mb-1 inline-block rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--color-ink-muted)] uppercase">
                Step 1 of 2
              </span>
            ) : null}
            <h2
              id="how-to-play-title"
              className="font-pixel pixel-32 tracking-wide text-[var(--color-ink)]"
            >
              HOW TO PLAY
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Welcome to <strong className="text-[var(--color-ink)]">Badge &amp; Bluff</strong> — a town adventure where conversations shape the world.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close guide"
            onClick={handleClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-base leading-none text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          >
            &times;
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex flex-col gap-3.5 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-[var(--color-ink-muted)]">
          {/* What this game is + Goal */}
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <h3 className="mb-1.5 text-xs font-bold tracking-wide text-[var(--color-ink)] uppercase">
              Your Goal in Verdant Town
            </h3>
            <p>
              Explore town, chat freely with six characters, gather clues, gear
              up your team, and earn the{" "}
              <strong className="text-[var(--color-ink)]">Verdant Badge</strong>{" "}
              by defeating Leader Astra at the Gym. You can also customize your
              party anytime — rivals don&apos;t know your full lineup until
              battle begins.
            </p>
          </div>

          {/* 2-col mechanics cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Talking & extracting info */}
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
              <h3 className="mb-1.5 text-xs font-bold tracking-wide text-[var(--color-ink)] uppercase">
                Talking &amp; Gathering Clues
              </h3>
              <ul className="flex flex-col gap-1.5">
                <li>
                  <strong className="text-[var(--color-ink)]">Chat in your own words:</strong>{" "}
                  Type anything, tap a quick prompt, or use the mic button to
                  speak.
                </li>
                <li>
                  <strong className="text-[var(--color-ink)]">Dig for info:</strong>{" "}
                  Ask about other characters, battle tips, prices, or town
                  rumors. Helpful answers depend on trust and what you share.
                </li>
                <li>
                  <strong className="text-[var(--color-ink)]">Watch rumors spread:</strong>{" "}
                  Hit <strong className="text-[var(--color-ink)]">Advance Time</strong>{" "}
                  at the top to pass the day — characters share news with each
                  other, which can change hints, attitudes, and shop prices.
                </li>
              </ul>
            </div>

            {/* Asking for services & dynamic actions */}
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
              <h3 className="mb-1.5 text-xs font-bold tracking-wide text-[var(--color-ink)] uppercase">
                Services &amp; Dynamic Actions
              </h3>
              <ul className="flex flex-col gap-1.5">
                <li>
                  <strong className="text-[var(--color-ink)]">Ask naturally:</strong>{" "}
                  Say things like <em>&ldquo;Can I see the shop?&rdquo;</em>,{" "}
                  <em>&ldquo;Let&apos;s battle!&rdquo;</em>, or{" "}
                  <em>&ldquo;Can I get my League Pass?&rdquo;</em> — actions open
                  automatically right from the chat.
                </li>
                <li>
                  <strong className="text-[var(--color-ink)]">Or trigger manually:</strong>{" "}
                  Every character&apos;s dialogue box also includes shortcut
                  buttons so you can jump straight into an activity anytime:
                </li>
              </ul>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {MANUAL_ACTIONS.map((label) => (
                  <span
                    key={label}
                    className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ink)]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Who to meet */}
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <h3 className="mb-2 text-xs font-bold tracking-wide text-[var(--color-ink)] uppercase">
              Who to Meet
            </h3>
            <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
              {TOWN_CAST.map((npc) => (
                <div key={npc.name} className="leading-snug">
                  <span className="font-semibold text-[var(--color-ink)]">
                    {npc.name}
                  </span>{" "}
                  <span className="text-[11px] text-[var(--color-ink-dim)]">
                    &middot; {npc.place}
                  </span>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    {npc.note}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick suggested start */}
          <p className="rounded-lg bg-[var(--color-surface-inset)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
            <strong className="font-semibold text-[var(--color-ink)]">
              Great first run:
            </strong>{" "}
            Ask <strong className="text-[var(--color-ink)]">Prof. Cedar</strong>{" "}
            for your League Pass &rarr; visit{" "}
            <strong className="text-[var(--color-ink)]">Sage Orin</strong> or{" "}
            <strong className="text-[var(--color-ink)]">Rival Kai</strong> for
            clues &amp; a warm-up battle &rarr; stop by{" "}
            <strong className="text-[var(--color-ink)]">Clerk Maya</strong> to
            gear up &rarr; challenge{" "}
            <strong className="text-[var(--color-ink)]">Leader Astra</strong>.
          </p>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-5 py-3">
          <span className="text-[11px] text-[var(--color-ink-dim)]">
            Reopen anytime via Guide below the map.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="gba-btn inline-flex min-h-[40px] shrink-0 items-center rounded-xl border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
            >
              Skip
            </button>
            <button
              ref={nextButtonRef}
              type="button"
              onClick={handleNext}
              className="gba-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border-[#16653e] bg-[#1d8050] px-4 py-2 text-xs font-semibold text-[#faf7f0] hover:border-[#125232] hover:bg-[#176b42] sm:text-sm"
            >
              <span>Next: Controls</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
