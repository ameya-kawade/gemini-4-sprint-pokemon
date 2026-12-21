"use client";

import { useEffect, useRef } from "react";
import { EventBus } from "@/game/EventBus";
import { AUDIO_KEYS } from "@/game/assetKeys";

export const CONTROLS_SEEN_STORAGE_KEY = "badge-and-bluff:controls-seen:v1";

interface ControlsModalProps {
  open: boolean;
  isFirstVisit?: boolean;
  manageModalLock?: boolean;
  onBack?: () => void;
  onClose: () => void;
}

const OVERWORLD_CONTROLS = [
  { action: "Move", keys: ["WASD", "Arrows"] },
  { action: "Talk / interact", keys: ["E", "Space", "Enter"] },
  { action: "Change Pokémon party", keys: ["P"] },
  { action: "Close dialogue / modal", keys: ["Esc"] },
] as const;

const BATTLE_CONTROLS = [
  { action: "Navigate menus", keys: ["Arrows", "WASD"] },
  { action: "Confirm", keys: ["Enter", "Z", "Space"] },
  { action: "Back", keys: ["Esc", "X", "Backspace"] },
] as const;

function KeyCap({ label }: { label: string }) {
  return (
    <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--color-ink)]">
      {label}
    </kbd>
  );
}

export default function ControlsModal({
  open,
  isFirstVisit = false,
  manageModalLock = true,
  onBack,
  onClose,
}: ControlsModalProps) {
  const startButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    if (manageModalLock) {
      EventBus.emit("ui-modal-open", { reason: "controls-guide" });
    }

    // Re-lock input if Phaser finishes booting after this modal mounts
    const onSceneReady = () => {
      if (manageModalLock) {
        EventBus.emit("ui-modal-open", { reason: "controls-guide" });
      }
    };
    EventBus.on("scene-ready", onSceneReady);

    const focusTimer = window.setTimeout(() => {
      startButtonRef.current?.focus();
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

  const handleConfirm = () => {
    EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.7 });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="controls-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleConfirm();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-[#1a241f]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="gba-frame w-full max-w-lg overflow-hidden rounded-2xl bg-[var(--color-surface)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-5 py-4">
          <div>
            {isFirstVisit ? (
              <span className="mb-1 inline-block rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--color-ink-muted)] uppercase">
                Step 2 of 2
              </span>
            ) : null}
            <h2
              id="controls-modal-title"
              className="font-pixel pixel-32 tracking-wide text-[var(--color-ink)]"
            >
              {isFirstVisit ? "WELCOME TO VERDANT TOWN" : "GAME CONTROLS"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
              {isFirstVisit
                ? "Quick controls before you step into town."
                : "Keyboard, voice, and town action shortcuts."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close controls"
            onClick={handleConfirm}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-base leading-none text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 px-5 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Overworld */}
            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
              <h3 className="mb-2.5 text-xs font-bold tracking-wide text-[var(--color-ink)] uppercase">
                Town Overworld
              </h3>
              <dl className="flex flex-col gap-2 text-xs">
                {OVERWORLD_CONTROLS.map((row) => (
                  <div
                    key={row.action}
                    className="flex flex-col gap-1 border-b border-[var(--color-border-subtle)]/70 pb-2 last:border-b-0 last:pb-0"
                  >
                    <dt className="text-[var(--color-ink-muted)]">
                      {row.action}
                    </dt>
                    <dd className="flex flex-wrap items-center gap-1">
                      {row.keys.map((key) => (
                        <KeyCap key={key} label={key} />
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Battle + Special actions */}
            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
                <h3 className="mb-2.5 text-xs font-bold tracking-wide text-[var(--color-ink)] uppercase">
                  Battle Arena
                </h3>
                <dl className="flex flex-col gap-2 text-xs">
                  {BATTLE_CONTROLS.map((row) => (
                    <div
                      key={row.action}
                      className="flex flex-col gap-1 border-b border-[var(--color-border-subtle)]/70 pb-2 last:border-b-0 last:pb-0"
                    >
                      <dt className="text-[var(--color-ink-muted)]">
                        {row.action}
                      </dt>
                      <dd className="flex flex-wrap items-center gap-1">
                        {row.keys.map((key) => (
                          <KeyCap key={key} label={key} />
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-xl border border-[var(--color-teal-accent)]/30 bg-[var(--color-teal-accent)]/8 px-3 py-2.5 text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                Use the <strong className="text-[var(--color-teal-ink)]">Mic</strong> button in dialogue to speak to NPCs, and{" "}
                <strong className="text-[var(--color-verdant-ink)]">Advance Time</strong> in the top bar to spread town rumors.
              </div>
            </div>
          </div>

          <p className="rounded-lg bg-[var(--color-surface-inset)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
            <strong className="font-semibold text-[var(--color-ink)]">
              First step:
            </strong>{" "}
            Visit Prof. Cedar in the Research Lab to claim your League Pass, or
            press <KeyCap label="P" /> to customize your secret party.
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-5 py-3">
          <span className="text-[11px] text-[var(--color-ink-dim)]">
            Reopen anytime via Controls below the map.
          </span>
          <div className="flex items-center gap-2">
            {onBack ? (
              <button
                type="button"
                onClick={() => {
                  EventBus.emit("audio-play", {
                    key: AUDIO_KEYS.BACK,
                    volume: 0.6,
                  });
                  onBack();
                }}
                className="gba-btn inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs font-medium text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
              >
                <span aria-hidden="true">&larr;</span>
                <span>How to Play</span>
              </button>
            ) : null}
            <button
              ref={startButtonRef}
              type="button"
              onClick={handleConfirm}
              className="gba-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border-[#16653e] bg-[#1d8050] px-4 py-2 text-xs font-semibold text-[#faf7f0] hover:border-[#125232] hover:bg-[#176b42] sm:text-sm"
            >
              <span>{isFirstVisit ? "Start Playing" : "Got It"}</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
