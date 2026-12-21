"use client";

import { useState } from "react";
import { buildDeterministicAstraStrategyPlan } from "@/data/battlePresets";
import {
  RUMOR_GRAPH_EDGES,
  SHOP_ITEMS,
  createDefaultPeerTrust,
  formatMartSalesSummary,
} from "@/data/catalog";
import { NPC_BY_ID, NPCS } from "@/data/npcs";
import {
  ChevronDownIcon,
  LockIcon,
} from "@/components/inspector/InspectorIcons";
import {
  ELEMENT_STYLES,
  classifyHandoffForGraph,
  formatArchetype,
  formatDiffField,
  formatIntelSource,
  formatPokemonName,
} from "@/components/inspector/inspectorFormatters";
import type { NpcId, RumorHandoff, WorldState } from "@/types/game";

interface PlanarNodeLayout {
  id: NpcId;
  x: number;
  y: number;
  shortName: string;
  roleTag: string;
  accent: string;
}

/**
 * Strictly planar 2x3 left-to-right layout with zero edge crossings:
 * Left (Sources): Milo, Kai  |  Mid (Relays): Orin, Maya  |  Right (Outcomes): Astra, Cedar
 */
const PLANAR_NODES: readonly PlanarNodeLayout[] = [
  { id: "npc-milo", x: 50, y: 54, shortName: "Milo", roleTag: "Scout", accent: "#1d8a56" },
  { id: "npc-orin", x: 190, y: 54, shortName: "Orin", roleTag: "Filter", accent: "#277882" },
  { id: "npc-astra", x: 330, y: 54, shortName: "Astra", roleTag: "Gym AI", accent: "#b87c18" },
  { id: "npc-kai", x: 50, y: 152, shortName: "Kai", roleTag: "Gossiper", accent: "#c93b2b" },
  { id: "npc-maya", x: 190, y: 152, shortName: "Maya", roleTag: "Mart", accent: "#b87c18" },
  { id: "npc-cedar", x: 330, y: 152, shortName: "Cedar", roleTag: "Private", accent: "#277882" },
] as const;

interface PlanarEdgeGeometry {
  from: NpcId;
  to: NpcId;
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  ex: number;
  ey: number;
  badgeT: number;
}

const PLANAR_EDGES: readonly PlanarEdgeGeometry[] = [
  { from: "npc-milo", to: "npc-astra", sx: 50, sy: 37, cx: 190, cy: 2, ex: 330, ey: 37, badgeT: 0.5 },
  { from: "npc-milo", to: "npc-orin", sx: 88, sy: 54, cx: 118, cy: 54, ex: 149, ey: 54, badgeT: 0.5 },
  { from: "npc-kai", to: "npc-maya", sx: 88, sy: 152, cx: 118, cy: 152, ex: 149, ey: 152, badgeT: 0.5 },
  { from: "npc-maya", to: "npc-cedar", sx: 228, sy: 152, cx: 258, cy: 152, ex: 289, ey: 152, badgeT: 0.5 },
  { from: "npc-kai", to: "npc-orin", sx: 70, sy: 135, cx: 116, cy: 103, ex: 162, ey: 73, badgeT: 0.5 },
  { from: "npc-kai", to: "npc-astra", sx: 88, sy: 140, cx: 190, cy: 103, ex: 289, ey: 67, badgeT: 0.5 },
  { from: "npc-maya", to: "npc-astra", sx: 214, sy: 135, cx: 262, cy: 105, ex: 306, ey: 73, badgeT: 0.52 },
] as const;

function quadPoint(
  sx: number,
  sy: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * sx + 2 * mt * t * cx + t * t * ex,
    y: mt * mt * sy + 2 * mt * t * cy + t * t * ey,
  };
}

function getPeerTrust(
  npcsState: WorldState["npcs"],
  listener: NpcId,
  speaker: NpcId
): number {
  return (
    npcsState[listener].peerTrust?.[speaker] ??
    createDefaultPeerTrust(listener)[speaker]
  );
}

function trustColorClass(score: number): string {
  if (score >= 70) return "text-[var(--color-verdant-ink)]";
  if (score >= 30) return "text-[var(--color-brass-ink)]";
  return "text-[var(--color-cinnabar-ink)]";
}

interface RumorWebViewProps {
  world: WorldState;
}

export default function RumorWebView({ world }: RumorWebViewProps) {
  const [selectedNpcId, setSelectedNpcId] = useState<NpcId>("npc-astra");
  const npcsState = world.npcs;
  const lastHandoffs = world.lastHandoffs;
  const pendingSeeds = world.pendingRumorSeeds;
  const lastGossipDiff = world.lastGossipDiff;

  const selectedNpc = NPC_BY_ID[selectedNpcId];
  const selectedState = npcsState[selectedNpcId];

  const astraPlan =
    world.astraStrategyPlan ?? buildDeterministicAstraStrategyPlan(world);
  const astraIntel = formatIntelSource(world.astraIntelSource);

  return (
    <div className="flex flex-col gap-3">
      {/* Section 1: Interactive Planar Social Trust Graph */}
      <section className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--color-ink)]">
            How Town Rumors Travel
          </h3>
          <span className="text-[11px] text-[var(--color-ink-dim)]">
            Click an NPC to inspect
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[#f7f3ea] px-2 pt-1.5 pb-1.5">
          <svg
            viewBox="0 0 380 182"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Town rumor flow and trust graph from Milo and Kai through Orin and Maya to Leader Astra and Prof. Cedar"
          >
            <defs>
              <marker
                id="rw-arrow-high"
                viewBox="0 0 8 8"
                refX="6.5"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#1d8a56" />
              </marker>
              <marker
                id="rw-arrow-med"
                viewBox="0 0 8 8"
                refX="6.5"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#b87c18" />
              </marker>
              <marker
                id="rw-arrow-low"
                viewBox="0 0 8 8"
                refX="6.5"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#c93b2b" />
              </marker>
              <marker
                id="rw-arrow-sealed"
                viewBox="0 0 8 8"
                refX="6.5"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#277882" />
              </marker>
              <marker
                id="rw-arrow-sales"
                viewBox="0 0 8 8"
                refX="6.5"
                refY="4"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill="#c26a15" />
              </marker>
            </defs>

            {/* Directed Edges */}
            {RUMOR_GRAPH_EDGES.map((edge) => {
              const geom = PLANAR_EDGES.find(
                (g) => g.from === edge.from && g.to === edge.to
              );
              if (!geom) return null;

              const isSealed = edge.to === "npc-cedar";
              const isMartSales =
                edge.from === "npc-maya" && edge.to === "npc-astra";
              const trust = getPeerTrust(npcsState, edge.to, edge.from);
              const activeHop = lastHandoffs.find(
                (h) => h.from === edge.from && h.to === edge.to
              );
              const activeMeta = activeHop
                ? classifyHandoffForGraph(activeHop)
                : null;
              const wasRejected = activeMeta ? !activeMeta.accepted : false;
              const touchesSelected =
                edge.from === selectedNpcId || edge.to === selectedNpcId;

              let stroke = "#b87c18";
              let badgeInk = "#7a4b06";
              let markerEnd = "url(#rw-arrow-med)";
              let dash: string | undefined;
              let badgeText = `${trust}`;

              if (isSealed) {
                stroke = "#277882";
                badgeInk = "#17525a";
                markerEnd = "url(#rw-arrow-sealed)";
                dash = "4 3";
                badgeText = "Sealed";
              } else if (isMartSales) {
                stroke = "#c26a15";
                badgeInk = "#8a4608";
                markerEnd = "url(#rw-arrow-sales)";
                badgeText = `Sales ${trust}`;
              } else if (trust >= 70) {
                stroke = "#1d8a56";
                badgeInk = "#0f5634";
                markerEnd = "url(#rw-arrow-high)";
              } else if (trust < 30) {
                stroke = "#c93b2b";
                badgeInk = "#8f2116";
                markerEnd = "url(#rw-arrow-low)";
                dash = "4 3";
              }

              if (wasRejected && !isSealed) {
                dash = "3 3";
              }

              const badgePos = quadPoint(
                geom.sx,
                geom.sy,
                geom.cx,
                geom.cy,
                geom.ex,
                geom.ey,
                geom.badgeT
              );
              const badgeWidth = badgeText.length > 4 ? 48 : 28;
              const pathD = `M ${geom.sx} ${geom.sy} Q ${geom.cx} ${geom.cy} ${geom.ex} ${geom.ey}`;
              const edgeOpacity = touchesSelected ? (wasRejected ? 0.72 : 1) : 0.34;

              return (
                <g key={`${edge.from}-${edge.to}`} opacity={edgeOpacity}>
                  <title>
                    {activeHop
                      ? `${edge.label}: ${activeHop.effectSummary} (Trust ${trust}/100)`
                      : `${edge.label} · Trust ${trust}/100`}
                  </title>
                  {activeHop && touchesSelected ? (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={activeMeta?.accepted ? 5.5 : 3.5}
                      strokeOpacity={0.2}
                    />
                  ) : null}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={activeHop ? 2.2 : touchesSelected ? 1.85 : 1.35}
                    strokeDasharray={dash}
                    markerEnd={markerEnd}
                  />
                  <rect
                    x={badgePos.x - badgeWidth / 2}
                    y={badgePos.y - 8}
                    width={badgeWidth}
                    height={16}
                    rx={4}
                    fill="#ffffff"
                    stroke={stroke}
                    strokeWidth={touchesSelected ? 1.15 : 0.85}
                  />
                  <text
                    x={badgePos.x}
                    y={badgePos.y + 3.2}
                    textAnchor="middle"
                    fill={badgeInk}
                    fontSize="8.5"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                    fontWeight="700"
                  >
                    {badgeText}
                  </text>
                </g>
              );
            })}

            {/* Clickable NPC Nodes */}
            {PLANAR_NODES.map((node) => {
              const isSelected = node.id === selectedNpcId;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNpcId(node.id)}
                  style={{ cursor: "pointer" }}
                >
                  {isSelected ? (
                    <rect
                      x={node.x - 40.5}
                      y={node.y - 19.5}
                      width={81}
                      height={39}
                      rx={9}
                      fill="none"
                      stroke="#1a241f"
                      strokeWidth="1.4"
                      strokeOpacity="0.8"
                    />
                  ) : null}
                  <rect
                    x={node.x - 38}
                    y={node.y - 17}
                    width={76}
                    height={34}
                    rx={7.5}
                    fill={isSelected ? "#ffffff" : "#faf7f0"}
                    stroke={node.accent}
                    strokeWidth={isSelected ? "1.8" : "1.2"}
                  />
                  <text
                    x={node.x}
                    y={node.y - 2}
                    textAnchor="middle"
                    fill="#1a241f"
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {node.shortName}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 9.5}
                    textAnchor="middle"
                    fill="#55655d"
                    fontSize="8"
                  >
                    {node.roleTag}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Compact Legend */}
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--color-border-subtle)]/80 px-1 pt-1.5 text-[10px] text-[var(--color-ink-dim)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-verdant)]" aria-hidden="true" />
              High trust (70+)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brass)]" aria-hidden="true" />
              Medium (30–69)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-cinnabar)]" aria-hidden="true" />
              Low / Filtered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-2.5 border-t border-dashed border-[var(--color-teal-accent)]" aria-hidden="true" />
              Sealed
            </span>
          </div>
        </div>

        {/* Accessible Keyboard NPC Selector Strip */}
        <div
          role="group"
          aria-label="Inspect townsfolk dossier"
          className="grid grid-cols-3 gap-1 sm:grid-cols-6"
        >
          {PLANAR_NODES.map((node) => {
            const active = node.id === selectedNpcId;
            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={active}
                onClick={(e) => {
                  setSelectedNpcId(node.id);
                  if (e.detail > 0) e.currentTarget.blur();
                }}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[var(--color-brass)]/70 bg-[var(--color-surface-elevated)] text-[var(--color-ink)]"
                    : "border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
                }`}
              >
                {node.shortName}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Selected NPC Live Dossier (single focused view, zero clutter) */}
      <section
        aria-live="polite"
        className="flex flex-col gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-1.5">
          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-[var(--color-ink)]">
              {selectedNpc.name}
            </h4>
            <p className="text-[11px] text-[var(--color-ink-dim)]">
              {selectedNpc.role} · {selectedNpc.location}
            </p>
          </div>
          <span className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-0.5 font-mono text-[11px] text-[var(--color-ink-muted)] tabular-nums">
            Player Trust {selectedState.trust}/100
          </span>
        </div>

        {/* Leader Astra Dossier */}
        {selectedNpcId === "npc-astra" ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--color-ink-muted)]">
                Style read:{" "}
                <strong className="font-semibold text-[var(--color-ink)]">
                  {formatArchetype(selectedState.knownPlayerBattleProfile?.archetype).label}
                </strong>
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  astraIntel.tone === "good"
                    ? "bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                    : astraIntel.tone === "warn"
                      ? "bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                      : "bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]"
                }`}
              >
                {astraIntel.label}
              </span>
            </div>

            {/* Dual Strategy Plan (Plan A vs Plan B) */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <div className="rounded-md border border-[var(--color-verdant)]/30 bg-[var(--color-verdant-soft)] p-2">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-semibold text-[var(--color-verdant-ink)]">
                    Plan A · Counter
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                      ELEMENT_STYLES[astraPlan.counterStrategy.targetElementCountered]
                        .pillClass
                    }`}
                  >
                    vs {astraPlan.counterStrategy.targetElementCountered}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[var(--color-ink)]">
                  {formatPokemonName(astraPlan.counterStrategy.leadSlug)} &amp;{" "}
                  {formatPokemonName(astraPlan.counterStrategy.aceSlug)}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--color-verdant-ink-muted)]">
                  {astraPlan.counterStrategy.summary}
                </p>
              </div>

              <div className="rounded-md border border-[var(--color-brass)]/35 bg-[var(--color-brass-soft)] p-2">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] font-semibold text-[var(--color-brass-ink)]">
                    Plan B · Fallback
                  </span>
                  <span className="text-[10px] font-medium text-[var(--color-brass-ink-muted)]">
                    Safe Pivot
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[var(--color-ink)]">
                  {formatPokemonName(astraPlan.versatileStrategy.safePivotSlug)}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--color-brass-ink-muted)]">
                  {astraPlan.versatileStrategy.summary}
                </p>
              </div>
            </div>

            {/* Incoming Trust Scores */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-1.5 text-[11px]">
              <span className="text-[var(--color-ink-dim)]">Listens to:</span>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                {(["npc-milo", "npc-maya", "npc-kai"] as const).map((src) => {
                  const score = getPeerTrust(npcsState, "npc-astra", src);
                  return (
                    <span key={src} className="text-[var(--color-ink-muted)]">
                      {NPC_BY_ID[src].name.split(" ").pop()}{" "}
                      <strong className={trustColorClass(score)}>{score}</strong>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Milo or Kai Dossier */}
        {selectedNpcId === "npc-milo" || selectedNpcId === "npc-kai" ? (
          <div className="flex flex-col gap-2 text-[11px]">
            {(() => {
              const profile = selectedState.knownPlayerBattleProfile;
              const arch = formatArchetype(profile?.archetype);
              return (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--color-ink-muted)]">
                      Battle style learned (Softmax AI)
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        profile
                          ? "bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                          : "bg-[var(--color-surface-inset)] text-[var(--color-ink-dim)]"
                      }`}
                    >
                      {arch.label}
                    </span>
                  </div>
                  <p className="leading-relaxed text-[var(--color-ink-muted)]">
                    {profile
                      ? profile.summary
                      : selectedNpcId === "npc-milo"
                        ? "Spar Milo in Gym Meadow. He probes your habits and reports directly to Leader Astra (high trust)."
                        : "Talk or spar with Kai in Town Square. Boasts you share with him spread to Maya and Astra."}
                  </p>
                </div>
              );
            })()}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-2">
              <span className="text-[var(--color-ink-dim)]">Reputation with peers:</span>
              <div className="flex flex-wrap gap-3 font-mono tabular-nums">
                <span className="text-[var(--color-ink-muted)]">
                  Astra{" "}
                  <strong
                    className={trustColorClass(
                      getPeerTrust(npcsState, "npc-astra", selectedNpcId)
                    )}
                  >
                    {getPeerTrust(npcsState, "npc-astra", selectedNpcId)}
                  </strong>
                </span>
                <span className="text-[var(--color-ink-muted)]">
                  Orin{" "}
                  <strong
                    className={trustColorClass(
                      getPeerTrust(npcsState, "npc-orin", selectedNpcId)
                    )}
                  >
                    {getPeerTrust(npcsState, "npc-orin", selectedNpcId)}
                  </strong>
                </span>
                {selectedNpcId === "npc-kai" ? (
                  <span className="text-[var(--color-ink-muted)]">
                    Maya{" "}
                    <strong
                      className={trustColorClass(
                        getPeerTrust(npcsState, "npc-maya", "npc-kai")
                      )}
                    >
                      {getPeerTrust(npcsState, "npc-maya", "npc-kai")}
                    </strong>
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* Maya Dossier */}
        {selectedNpcId === "npc-maya" ? (
          <div className="flex flex-col gap-2 text-[11px]">
            <div className="flex flex-wrap gap-1.5">
              {SHOP_ITEMS.map((item) => {
                const mult = world.martPriceMultipliers[item.id] ?? 1;
                const price = Math.round(item.basePrice * mult);
                const shifted = Math.abs(mult - 1) > 0.01;
                return (
                  <span
                    key={item.id}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] tabular-nums ${
                      mult > 1.01
                        ? "border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                        : mult < 0.99
                          ? "border-[var(--color-verdant)]/45 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                          : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)]"
                    }`}
                  >
                    {item.name.replace(" Charm", "")}: {price}G
                    {shifted ? ` (${mult.toFixed(2)}×)` : ""}
                  </span>
                );
              })}
            </div>
            <p className="text-[var(--color-ink-muted)]">
              Anonymous shelf signal to Astra:{" "}
              <span className="text-[var(--color-ink)]">
                {formatMartSalesSummary(world.martSalesLedger)}
              </span>
            </p>
            <p className="border-t border-[var(--color-border-subtle)] pt-2 text-[var(--color-ink-dim)]">
              Trusts Kai at{" "}
              <strong
                className={`font-mono tabular-nums ${trustColorClass(
                  getPeerTrust(npcsState, "npc-maya", "npc-kai")
                )}`}
              >
                {getPeerTrust(npcsState, "npc-maya", "npc-kai")}/100
              </strong>
              . If Kai’s rumors fail to drive real sales, Maya stops spiking prices for him.
            </p>
          </div>
        ) : null}

        {/* Orin Dossier */}
        {selectedNpcId === "npc-orin" ? (
          <div className="flex flex-col gap-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--color-ink-muted)]">
                Filters out unverified boasts; never spreads rumors onward.
              </span>
              <span className="shrink-0 font-mono text-[10px] text-[var(--color-ink-dim)] tabular-nums">
                Riddles: {selectedState.riddlesSolved ?? 0}
              </span>
            </div>
            {(selectedState.reliableRumors ?? []).length === 0 ? (
              <p className="text-[var(--color-ink-dim)]">
                No verified observations logged yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {(selectedState.reliableRumors ?? []).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-md border border-[var(--color-verdant)]/35 bg-[var(--color-verdant-soft)] px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[var(--color-verdant-ink)]">
                      <span>{entry.claimedElement} observation</span>
                      <span className="tabular-nums">{entry.reliabilityScore}% reliable</span>
                    </div>
                    <p className="mt-0.5 text-[var(--color-ink)]">{entry.summary}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}

        {/* Cedar Dossier */}
        {selectedNpcId === "npc-cedar" ? (
          <div className="flex items-start gap-2.5 text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
            <span className="mt-0.5 rounded-md border border-[var(--color-teal-accent)]/35 bg-[#277882]/10 p-1.5 text-[var(--color-teal-ink)]">
              <LockIcon className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-semibold text-[var(--color-ink)]">
                Strict Confidentiality Boundary
              </p>
              <p className="mt-0.5">
                Your real Pokémon squad stays sealed inside the Research Lab. Rumors from Maya and Town Square are blocked here and never leak back out.
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {/* Section 3: Queued Rumors (only shown when rumors are pending) */}
      {pendingSeeds.length > 0 ? (
        <section className="flex flex-col gap-2 rounded-lg border border-[var(--color-brass)]/45 bg-[var(--color-brass-soft)] p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[var(--color-brass-ink)]">
              Queued for Next Wave ({pendingSeeds.length})
            </h3>
            <span className="text-[11px] text-[var(--color-brass-ink-muted)]">
              Click Advance Time to spread
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {pendingSeeds.map((seed) => {
              const elStyle = ELEMENT_STYLES[seed.claimedElement];
              return (
                <div
                  key={seed.id}
                  className="flex flex-col gap-1 rounded-md border border-[var(--color-brass)]/25 bg-[var(--color-surface)] px-2.5 py-2 text-[11px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {NPC_BY_ID[seed.originNpc].name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {seed.kind === "BATTLE_SCOUTING" ? (
                        <span className="rounded bg-[var(--color-brass-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-brass-ink)]">
                          Battle Scout
                        </span>
                      ) : null}
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${elStyle.pillClass}`}
                      >
                        {seed.claimedElement}
                      </span>
                    </div>
                  </div>
                  <p className="text-[var(--color-ink-muted)]">
                    “{seed.rawQuote}”
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Section 4: Latest Gossip Wave Outcome */}
      {lastGossipDiff.length > 0 || lastHandoffs.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-[var(--color-ink)]">
            Latest Wave Outcome
          </h3>

          {lastGossipDiff.length > 0 ? (
            <div className="divide-y divide-[var(--color-border-subtle)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[11px]">
              {lastGossipDiff.map((row, index) => (
                <div
                  key={`${row.field}-${index}`}
                  title={row.reason}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="font-medium text-[var(--color-ink)]">
                    {formatDiffField(row.field)}
                  </span>
                  <span className="font-mono tabular-nums">
                    <span className="text-[var(--color-ink-dim)]">
                      {row.before}
                    </span>
                    <span className="mx-1.5 text-[var(--color-ink-dim)]" aria-hidden="true">
                      →
                    </span>
                    <span className="font-semibold text-[var(--color-verdant-ink)]">
                      {row.after}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {lastHandoffs.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {lastHandoffs.map((hop: RumorHandoff, index: number) => {
                const meta = classifyHandoffForGraph(hop);
                const fromName = NPC_BY_ID[hop.from].name.split(" ").pop();
                const toName = NPC_BY_ID[hop.to].name.split(" ").pop();
                return (
                  <span
                    key={`${hop.id}-${index}`}
                    title={hop.effectSummary}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                      meta.accepted
                        ? "border-[var(--color-verdant)]/35 bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-ink-dim)]"
                    }`}
                  >
                    <span>
                      {fromName}→{toName}:
                    </span>
                    <span className="font-semibold">{meta.label}</span>
                  </span>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Section 5: Progressive Disclosure Ledger (All 6 NPCs' believed rumors) */}
      <details className="group rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]">
          <span>Full Town Rumor Ledger (All 6 NPCs)</span>
          <ChevronDownIcon className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <dl className="divide-y divide-[var(--color-border-subtle)] border-t border-[var(--color-border-subtle)] px-3 py-1 text-[11px]">
          {NPCS.map((npc) => {
            const rumors = npcsState[npc.id].heardRumors;
            return (
              <div key={npc.id} className="py-2">
                <dt className="font-semibold text-[var(--color-ink)]">
                  {npc.name}
                </dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--color-ink-muted)]">
                  {npc.id === "npc-cedar"
                    ? "Sealed private — never shares or receives town gossip."
                    : rumors.length === 0
                      ? "No rumors believed yet."
                      : rumors[0]}
                </dd>
              </div>
            );
          })}
        </dl>
      </details>
    </div>
  );
}
