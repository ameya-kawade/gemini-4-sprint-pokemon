"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import DialogueBox from "@/components/DialogueBox";
import GymBattleModal from "@/components/GymBattleModal";
import GymStubModal from "@/components/GymStubModal";
import InspectorPanel from "@/components/InspectorPanel";
import SquadSwapModal from "@/components/SquadSwapModal";
import SupplyMartModal from "@/components/SupplyMartModal";
import TopHudBar from "@/components/TopHudBar";
import { EventBus } from "@/game/EventBus";
import { useGameStore } from "@/store/useGameStore";

const PhaserTown = dynamic(() => import("@/components/PhaserTown"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[480px] w-full items-center justify-center rounded-lg border-2 border-slate-700 bg-slate-900 sm:h-[540px]">
      <span className="font-pixel pixel-32 text-emerald-300">
        Loading Town...
      </span>
    </div>
  ),
});

export default function HomePage() {
  const mode = useGameStore((s) => s.mode);
  const [creditsOpen, setCreditsOpen] = useState(false);

  useEffect(() => {
    const onOpenDialogue = (payload: {
      npcId: "npc-cedar" | "npc-maya" | "npc-kai" | "npc-astra";
    }) => {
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
    if (mode === "OVERWORLD" || mode === "BATTLE") {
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
  }, [mode]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-3 p-3 lg:flex-row lg:items-stretch lg:p-4">
      {/* Left Pane (~65%): Top HUD + Phaser Canvas + Overlaid GBA Modals + Footer */}
      <section className="flex w-full flex-col gap-2.5 lg:w-[65%]">
        <TopHudBar />

        <div className="relative w-full">
          <PhaserTown />
          <DialogueBox />
          <SquadSwapModal />
          <SupplyMartModal />
          <GymStubModal />
          <GymBattleModal />
        </div>

        <footer className="relative flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <strong className="text-emerald-300">Move:</strong> WASD / Arrows
            </span>
            <span>
              <strong className="text-emerald-300">Talk:</strong> E / Space / Enter
            </span>
            <span>
              <strong className="text-emerald-300">Close:</strong> Esc
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCreditsOpen((prev) => !prev)}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-300 hover:border-slate-500 hover:text-slate-100"
            >
              Credits (CC BY / CC0)
            </button>

            {creditsOpen ? (
              <div className="absolute right-0 bottom-8 z-40 w-80 rounded-md border-2 border-slate-600 bg-slate-950 p-3 font-mono text-[11px] text-slate-300 shadow-2xl">
                <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-bold text-emerald-300">
                    Asset Credits (CREDITS.md)
                  </span>
                  <button
                    type="button"
                    onClick={() => setCreditsOpen(false)}
                    className="text-slate-400 hover:text-slate-100"
                  >
                    &times;
                  </button>
                </div>
                <ul className="flex flex-col gap-1">
                  <li>
                    <strong className="text-slate-100">scarloxy</strong> &mdash;
                    MPWSP01 tileset, sprites, creatures &amp; battle BG
                  </li>
                  <li>
                    <strong className="text-slate-100">khurdbeen</strong> &mdash;
                    Pixel Emotes &amp; Speech Bubbles Free (CC0)
                  </li>
                  <li>
                    <strong className="text-slate-100">Daniel Linssen</strong>{" "}
                    &mdash; m5x7 pixel font
                  </li>
                  <li>
                    <strong className="text-slate-100">Kenney</strong> &mdash;
                    Interface Sounds 1.0 (CC0)
                  </li>
                </ul>
              </div>
            ) : null}
          </div>
        </footer>
      </section>

      {/* Right Pane (~35%): 3-Tab Live Inspector */}
      <section className="flex w-full lg:w-[35%]">
        <InspectorPanel />
      </section>
    </main>
  );
}
