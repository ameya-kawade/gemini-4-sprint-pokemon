"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import ControlsModal, {
  CONTROLS_SEEN_STORAGE_KEY,
} from "@/components/ControlsModal";
import DialogueBox from "@/components/DialogueBox";
import GossipWaveOverlay from "@/components/GossipWaveOverlay";
import GymBattleModal from "@/components/GymBattleModal";
import GymStubModal from "@/components/GymStubModal";
import HowToPlayModal from "@/components/HowToPlayModal";
import InspectorPanel from "@/components/InspectorPanel";
import NpcReactionToast from "@/components/NpcReactionToast";
import SquadSwapModal from "@/components/SquadSwapModal";
import SupplyMartModal from "@/components/SupplyMartModal";
import TopHudBar from "@/components/TopHudBar";
import { EventBus } from "@/game/EventBus";
import { useGameStore } from "@/store/useGameStore";
import type { NpcId } from "@/types/game";

const PhaserTown = dynamic(() => import("@/components/PhaserTown"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-live="polite"
      className="flex h-[480px] w-full items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] sm:h-[540px]"
    >
      <span className="font-pixel pixel-32 text-[var(--color-ink-muted)]">
        Loading Verdant Town…
      </span>
    </div>
  ),
});

export default function PlayPage() {
  const mode = useGameStore((s) => s.mode);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [guideModal, setGuideModal] = useState<
    "how-to-play" | "controls" | null
  >(null);
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const isGuideModalOpen = guideModal !== null;

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      void document.documentElement.requestFullscreen?.().catch(() => {
        // Keep CSS full-viewport layout even if native fullscreen is blocked
      });
    } else if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {
        // Ignore exit errors
      });
    }
  }, [isFullscreen]);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(CONTROLS_SEEN_STORAGE_KEY);
      if (!seen) {
        setIsFirstVisit(true);
        setGuideModal("how-to-play");
      }
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  }, []);

  // Own a single Phaser input/audio lock across both intro modals to avoid flicker between steps
  useEffect(() => {
    if (!isGuideModalOpen) return;

    EventBus.emit("ui-modal-open", { reason: "controls-guide" });

    const onSceneReady = () => {
      EventBus.emit("ui-modal-open", { reason: "controls-guide" });
    };
    EventBus.on("scene-ready", onSceneReady);

    return () => {
      EventBus.off("scene-ready", onSceneReady);
      EventBus.emit("ui-modal-close", { reason: "controls-guide" });
    };
  }, [isGuideModalOpen]);

  const handleCloseGuide = useCallback(() => {
    setGuideModal(null);
    setIsFirstVisit(false);
    try {
      window.localStorage.setItem(CONTROLS_SEEN_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  }, []);

  const handleNextToControls = useCallback(() => {
    setGuideModal("controls");
  }, []);

  const handleBackToHowToPlay = useCallback(() => {
    setGuideModal("how-to-play");
  }, []);

  useEffect(() => {
    const onOpenDialogue = (payload: { npcId: NpcId }) => {
      useGameStore.getState().openDialogue(payload.npcId);
      EventBus.emit("ui-modal-open", {
        mode: "DIALOGUE",
        reason: `talk:${payload.npcId}`,
      });
    };

    const onCloseDialogue = () => {
      const state = useGameStore.getState();
      if (state.mode !== "OVERWORLD") {
        useGameStore.setState({
          mode: "OVERWORLD",
          activeNpcId: null,
          isBusy: false,
        });
      }
    };

    EventBus.on("open-dialogue", onOpenDialogue);
    EventBus.on("close-dialogue", onCloseDialogue);

    return () => {
      EventBus.off("open-dialogue", onOpenDialogue);
      EventBus.off("close-dialogue", onCloseDialogue);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) {
        return;
      }
      if (event.key !== "p" && event.key !== "P") {
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (isGuideModalOpen) {
        return;
      }
      const state = useGameStore.getState();
      if (state.mode === "OVERWORLD" && !state.isBusy) {
        event.preventDefault();
        state.openSubModal("SQUAD_SWAP");
      } else if (state.mode === "SQUAD_SWAP") {
        event.preventDefault();
        state.closeModal("party-hotkey-toggle");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isGuideModalOpen]);

  useEffect(() => {
    if (isGuideModalOpen || mode === "OVERWORLD" || mode === "BATTLE") {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        useGameStore.getState().closeModal("escape-key");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isGuideModalOpen, mode]);

  return (
    <main
      id="main-content"
      className={
        isFullscreen
          ? "fixed inset-0 z-40 flex h-screen w-screen flex-col gap-2 overflow-hidden bg-[var(--color-canvas)] p-2 sm:p-3"
          : "mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-4 p-3 lg:flex-row lg:items-stretch lg:p-5"
      }
    >
      {/* Left Pane (~65% normal, 100% in full screen): HUD + Playable Town Viewport + Controls Footer */}
      <section
        id="main-viewport"
        aria-label="Town Overworld"
        className={
          isFullscreen
            ? "flex min-h-0 w-full flex-1 flex-col gap-2"
            : "flex w-full flex-col gap-3 lg:w-[65%]"
        }
      >
        <TopHudBar
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
        />

        <div
          className={
            isFullscreen ? "relative min-h-0 w-full flex-1" : "relative w-full"
          }
        >
          <PhaserTown isFullscreen={isFullscreen} />
          <GossipWaveOverlay />
          <NpcReactionToast />
          <DialogueBox />
          <SquadSwapModal />
          <SupplyMartModal />
          <GymStubModal />
          <GymBattleModal />
        </div>

        <footer className="relative flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3.5 py-2 text-xs text-[var(--color-ink-muted)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
                WASD
              </kbd>
              <span>/ Arrows to move</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
                E
              </kbd>
              <span>or</span>
              <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
                Space
              </kbd>
              <span>to talk</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
                P
              </kbd>
              <span>to change party</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
                Esc
              </kbd>
              <span>to close</span>
            </span>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsFirstVisit(false);
                setGuideModal("how-to-play");
              }}
              className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
            >
              Guide
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFirstVisit(false);
                setGuideModal("controls");
              }}
              className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
            >
              Controls
            </button>
            <button
              type="button"
              aria-expanded={creditsOpen}
              aria-controls="asset-credits-popover"
              onClick={() => setCreditsOpen((prev) => !prev)}
              className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2.5 py-1 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
            >
              Credits
            </button>

            {creditsOpen ? (
              <div
                id="asset-credits-popover"
                role="region"
                aria-label="Asset Credits"
                className="cartridge-panel absolute right-0 bottom-10 z-40 w-80 rounded-xl p-3.5 text-xs text-[var(--color-ink-muted)]"
              >
                <div className="mb-2 flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-1.5">
                  <span className="font-semibold text-[var(--color-ink)]">
                    Asset Credits
                  </span>
                  <button
                    type="button"
                    aria-label="Close credits"
                    onClick={() => setCreditsOpen(false)}
                    className="rounded px-1.5 py-0.5 text-sm text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-elevated)] hover:text-[var(--color-ink)]"
                  >
                    &times;
                  </button>
                </div>
                <ul className="flex flex-col gap-1.5 leading-relaxed">
                  <li>
                    <strong className="text-[var(--color-ink)]">scarloxy</strong>{" "}
                    &mdash; MPWSP01 tileset, sprites &amp; battle backdrop
                  </li>
                  <li>
                    <strong className="text-[var(--color-ink)]">khurdbeen</strong>{" "}
                    &mdash; Pixel Emotes &amp; Speech Bubbles (CC0)
                  </li>
                  <li>
                    <strong className="text-[var(--color-ink)]">
                      Daniel Linssen
                    </strong>{" "}
                    &mdash; m5x7 pixel display font
                  </li>
                  <li>
                    <strong className="text-[var(--color-ink)]">Kenney</strong>{" "}
                    &mdash; Interface Sounds 1.0 (CC0)
                  </li>
                </ul>
              </div>
            ) : null}
          </div>
        </footer>
      </section>

      {/* Right Pane (~35%): Field Journal / Live AI Inspector */}
      {isFullscreen ? null : (
        <section aria-label="Town Intelligence Inspector" className="flex w-full lg:w-[35%]">
          <InspectorPanel />
        </section>
      )}

      <HowToPlayModal
        open={guideModal === "how-to-play"}
        isFirstVisit={isFirstVisit}
        manageModalLock={false}
        onNext={handleNextToControls}
        onClose={handleCloseGuide}
      />

      <ControlsModal
        open={guideModal === "controls"}
        isFirstVisit={isFirstVisit}
        manageModalLock={false}
        onBack={handleBackToHowToPlay}
        onClose={handleCloseGuide}
      />
    </main>
  );
}
