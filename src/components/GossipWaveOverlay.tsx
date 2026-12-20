"use client";

import { useEffect, useState } from "react";
import NpcSprite from "@/components/showcase/NpcSprite";
import { useGameStore } from "@/store/useGameStore";
import type { TimeOfDay } from "@/types/game";

const NEXT_TIME_OF_DAY: Record<TimeOfDay, TimeOfDay> = {
  Morning: "Afternoon",
  Afternoon: "Evening",
  Evening: "Morning",
};

const ACTIVE_STAGES: readonly string[] = [
  "Whispers leaving Town Square…",
  "NPCs weighing rumor reliability…",
  "Clerk Maya reviewing Mart demand…",
  "Leader Astra updating Dual-Plan Strategy…",
];

const QUIET_STAGES: readonly string[] = [
  "Checking quiet town records…",
  "Syncing Supply Mart sales telemetry…",
  "Leader Astra confirming Gym strategy…",
];

// Coordinates inside a 360x156 SVG canvas matching the real 7-edge rumor graph
const GRAPH_NODES = [
  {
    id: "kai",
    name: "Kai",
    src: "/assets/sprites/npc-kai.png",
    x: 48,
    y: 44,
    delay: "0ms",
  },
  {
    id: "milo",
    name: "Milo",
    src: "/assets/sprites/npc-milo.png",
    x: 48,
    y: 118,
    delay: "280ms",
  },
  {
    id: "maya",
    name: "Maya",
    src: "/assets/sprites/npc-maya.png",
    x: 178,
    y: 36,
    delay: "180ms",
  },
  {
    id: "orin",
    name: "Orin",
    src: "/assets/sprites/npc-orin.png",
    x: 178,
    y: 120,
    delay: "420ms",
  },
  {
    id: "cedar",
    name: "Cedar",
    src: "/assets/sprites/npc-cedar.png",
    x: 310,
    y: 36,
    delay: "520ms",
  },
  {
    id: "astra",
    name: "Astra",
    src: "/assets/sprites/npc-astra.png",
    x: 310,
    y: 110,
    delay: "620ms",
  },
] as const;

const GRAPH_EDGES = [
  { id: "kai-astra", d: "M 48 44 Q 182 82 310 110", stroke: "#b87c18", sealed: false },
  { id: "kai-maya", d: "M 48 44 Q 112 24 178 36", stroke: "#b87c18", sealed: false },
  { id: "kai-orin", d: "M 48 44 Q 108 92 178 120", stroke: "#b87c18", sealed: false },
  { id: "maya-cedar", d: "M 178 36 Q 244 18 310 36", stroke: "#277882", sealed: true },
  { id: "maya-astra", d: "M 178 36 Q 248 64 310 110", stroke: "#1d8a56", sealed: false },
  { id: "milo-astra", d: "M 48 118 Q 180 100 310 110", stroke: "#1d8a56", sealed: false },
  { id: "milo-orin", d: "M 48 118 Q 113 134 178 120", stroke: "#1d8a56", sealed: false },
] as const;

export default function GossipWaveOverlay() {
  const isAdvancingTime = useGameStore((s) => s.isAdvancingTime);
  const timeOfDay = useGameStore((s) => s.world.timeOfDay);
  const pendingCount = useGameStore((s) => s.world.pendingRumorSeeds.length);
  const [stageIndex, setStageIndex] = useState(0);

  const stages = pendingCount > 0 ? ACTIVE_STAGES : QUIET_STAGES;

  useEffect(() => {
    if (!isAdvancingTime) {
      setStageIndex(0);
      return;
    }
    const interval = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % stages.length);
    }, 1150);
    return () => window.clearInterval(interval);
  }, [isAdvancingTime, stages.length]);

  if (!isAdvancingTime) {
    return null;
  }

  const nextTime = NEXT_TIME_OF_DAY[timeOfDay];
  const stageText = stages[stageIndex] ?? stages[0];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Advancing time to ${nextTime}. ${stageText}`}
      className="animate-sim-fade-in absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-[#1a241f]/50 p-4 backdrop-blur-[2px]"
    >
      <div className="gba-frame relative w-full max-w-md overflow-hidden rounded-2xl bg-[var(--color-surface)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 shrink-0 animate-spin text-[var(--color-verdant-ink)] motion-reduce:animate-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <circle cx="12" cy="12" r="9" className="opacity-25" />
              <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
            </svg>
            <span className="font-pixel pixel-24 tracking-wide text-[var(--color-ink)]">
              {pendingCount > 0 ? "RUMORS SPREADING" : "ADVANCING TOWN"}
            </span>
          </div>
          <span className="rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-ink)]">
            {timeOfDay} &rarr; {nextTime}
          </span>
        </div>

        {/* Animated 7-edge rumor web */}
        <div className="px-4 pt-4 pb-3">
          <div className="relative mx-auto h-[164px] w-full max-w-[368px] rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)]/65">
            <svg
              viewBox="0 0 360 156"
              className="h-full w-full"
              aria-hidden="true"
            >
              {GRAPH_EDGES.map((edge) => (
                <path
                  key={edge.id}
                  d={edge.d}
                  fill="none"
                  stroke={edge.stroke}
                  strokeWidth={edge.sealed ? 1.5 : 2}
                  strokeDasharray={edge.sealed ? "4 5" : "5 7"}
                  strokeOpacity={edge.sealed ? 0.55 : 0.85}
                  strokeLinecap="round"
                  className="animate-gossip-dash"
                />
              ))}
            </svg>

            {GRAPH_NODES.map((node) => (
              <div
                key={node.id}
                className="animate-gossip-node absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${(node.x / 360) * 100}%`,
                  top: `${(node.y / 156) * 100}%`,
                  animationDelay: node.delay,
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="rounded-lg shadow-sm">
                    <NpcSprite
                      src={node.src}
                      alt={node.name}
                      size={32}
                      rounded="md"
                    />
                  </div>
                  <span className="mt-0.5 rounded bg-[var(--color-surface)]/92 px-1.5 text-[10px] font-semibold leading-tight text-[var(--color-ink)]">
                    {node.name}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Live stage message */}
          <div className="mt-3 flex flex-col items-center gap-1 text-center">
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              {stageText}
            </p>
            <p className="text-xs text-[var(--color-ink-muted)]">
              {pendingCount > 0
                ? `Processing ${pendingCount} queued rumor${pendingCount > 1 ? "s" : ""} across town…`
                : "Updating NPC notes and Gym preparation…"}
            </p>
          </div>
        </div>

        {/* Indeterminate progress sweep */}
        <div className="relative h-1.5 w-full overflow-hidden bg-[var(--color-surface-inset)]">
          <div className="animate-gossip-sweep h-full w-2/5 rounded-full bg-[var(--color-verdant)]" />
        </div>
      </div>
    </div>
  );
}
