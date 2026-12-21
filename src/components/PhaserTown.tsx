"use client";

import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { createGameConfig } from "@/game/config";
import { EventBus } from "@/game/EventBus";
import { PreloadScene } from "@/game/scenes/PreloadScene";
import { TownScene } from "@/game/scenes/TownScene";
import { useGameStore } from "@/store/useGameStore";

interface PhaserTownProps {
  isFullscreen?: boolean;
}

export default function PhaserTown({ isFullscreen = false }: PhaserTownProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || gameRef.current) {
      return;
    }

    const config = createGameConfig(container, [PreloadScene, TownScene]);
    const game = new Phaser.Game(config);
    gameRef.current = game;

    const syncMaxZoom = () => {
      if (!game.scale) {
        return;
      }
      const maxZoom = game.scale.getMaxZoom();
      if (maxZoom !== game.scale.zoom) {
        game.scale.setMaxZoom();
      }
    };

    const onSceneReady = () => {
      EventBus.emit("audio-mute-changed", {
        muted: useGameStore.getState().muted,
      });
    };

    game.scale.on(Phaser.Scale.Events.RESIZE, syncMaxZoom);
    EventBus.on("scene-ready", onSceneReady);

    const observer = new ResizeObserver(() => {
      game.scale.refresh();
      syncMaxZoom();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      EventBus.off("scene-ready", onSceneReady);
      game.scale.off(Phaser.Scale.Events.RESIZE, syncMaxZoom);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game?.scale) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      game.scale.refresh();
      const maxZoom = game.scale.getMaxZoom();
      if (maxZoom !== game.scale.zoom) {
        game.scale.setMaxZoom();
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isFullscreen]);

  return (
    <div
      ref={containerRef}
      aria-label="Verdant Town interactive overworld canvas"
      onPointerDown={() => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }}
      className={`pixelated relative flex w-full items-center justify-center overflow-hidden rounded-xl border-2 border-[var(--color-border-strong)] bg-[#203028] shadow-[0_14px_30px_-14px_rgba(38,32,20,0.32)] [&_canvas]:!m-0 ${
        isFullscreen ? "h-full min-h-[320px]" : "h-[480px] sm:h-[540px]"
      }`}
    />
  );
}
