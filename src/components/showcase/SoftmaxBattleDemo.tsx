"use client";

import { useEffect, useMemo, useState } from "react";

type ScenarioId = "opening" | "heal-read" | "ko-window" | "swap-bluff";

interface CandidateMove {
  id: string;
  label: string;
  utility: number;
  reasonTag: string;
}

interface BattleScenario {
  id: ScenarioId;
  shortLabel: string;
  badge: string;
  badgeTone: "verdant" | "brass" | "cinnabar" | "teal";
  planLabel: string;
  defaultTemp: number;
  playerName: string;
  playerSprite: string;
  playerHpPct: number;
  playerActionNote: string;
  npcDialogue: string;
  effect: "idle" | "heal" | "hit" | "swap";
  candidates: readonly CandidateMove[];
}

const SCENARIOS: readonly BattleScenario[] = [
  {
    id: "opening",
    shortLabel: "Opening",
    badge: "Turn 1",
    badgeTone: "teal",
    planLabel: "Plan A · Tide Lock",
    defaultTemp: 0.38,
    playerName: "CHARIZARD",
    playerSprite: "/assets/pokemon/fire/charizard/front.png",
    playerHpPct: 100,
    playerActionNote: "Lead: Charizard (100% HP)",
    npcDialogue: "Turn 1: Poliwrath weighs balanced odds across moves.",
    effect: "idle",
    candidates: [
      {
        id: "bubble",
        label: "BUBBLE BEAM",
        utility: 2.6,
        reasonTag: "2× Super Effective",
      },
      {
        id: "bulk-up",
        label: "BULK UP",
        utility: 2.35,
        reasonTag: "Safe Setup Window",
      },
      {
        id: "brick",
        label: "BRICK BREAK",
        utility: 2.05,
        reasonTag: "Neutral Coverage",
      },
      {
        id: "switch",
        label: "SWITCH: VENUSAUR",
        utility: 1.7,
        reasonTag: "Hold Matchup",
      },
    ],
  },
  {
    id: "heal-read",
    shortLabel: "Heal Read",
    badge: "Outplay",
    badgeTone: "brass",
    planLabel: "Plan A · Scouted",
    defaultTemp: 0.26,
    playerName: "CHARIZARD",
    playerSprite: "/assets/pokemon/fire/charizard/front.png",
    playerHpPct: 38,
    playerActionNote: "You healed at ~38% HP",
    npcDialogue: "Astra read your Potion habit! Bulk Up surges.",
    effect: "heal",
    candidates: [
      {
        id: "bulk-up",
        label: "BULK UP",
        utility: 4.8,
        reasonTag: "Outplay: Heal-Read (+2.55)",
      },
      {
        id: "bubble",
        label: "BUBBLE BEAM",
        utility: 4.48,
        reasonTag: "2× Super Effective",
      },
      {
        id: "brick",
        label: "BRICK BREAK",
        utility: 3.95,
        reasonTag: "Resisted (0.5×)",
      },
      {
        id: "switch",
        label: "SWITCH: VENUSAUR",
        utility: 0.1,
        reasonTag: "No Need to Pivot",
      },
    ],
  },
  {
    id: "ko-window",
    shortLabel: "KO Window",
    badge: "Lethal",
    badgeTone: "cinnabar",
    planLabel: "Plan A · Finisher",
    defaultTemp: 0.22,
    playerName: "CHARIZARD",
    playerSprite: "/assets/pokemon/fire/charizard/front.png",
    playerHpPct: 18,
    playerActionNote: "Charizard dropped to 18% HP",
    npcDialogue: "KO in range! Setup drops to −4.0; Bubble Beam locks.",
    effect: "hit",
    candidates: [
      {
        id: "bubble",
        label: "BUBBLE BEAM",
        utility: 5.65,
        reasonTag: "Guaranteed KO Ready",
      },
      {
        id: "brick",
        label: "BRICK BREAK",
        utility: 1.9,
        reasonTag: "Low Damage Backup",
      },
      {
        id: "switch",
        label: "SWITCH: VENUSAUR",
        utility: -0.6,
        reasonTag: "Stay In to KO",
      },
      {
        id: "bulk-up",
        label: "BULK UP",
        utility: -4.0,
        reasonTag: "Skip Setup (KO Ready)",
      },
    ],
  },
  {
    id: "swap-bluff",
    shortLabel: "Swap Bluff",
    badge: "Plan B",
    badgeTone: "verdant",
    planLabel: "Plan B · Versatile",
    defaultTemp: 0.34,
    playerName: "RAICHU",
    playerSprite: "/assets/pokemon/electric/raichu/front.png",
    playerHpPct: 100,
    playerActionNote: "You swapped in Raichu!",
    npcDialogue: "Surprise Electric swap! Astra pivots to Plan B.",
    effect: "swap",
    candidates: [
      {
        id: "switch",
        label: "SWITCH: VENUSAUR",
        utility: 4.35,
        reasonTag: "Resist Pivot (0.5× Elec)",
      },
      {
        id: "bubble",
        label: "BUBBLE BEAM",
        utility: 3.95,
        reasonTag: "Incoming 2× Threat",
      },
      {
        id: "brick",
        label: "BRICK BREAK",
        utility: 3.6,
        reasonTag: "Neutral Coverage",
      },
      {
        id: "bulk-up",
        label: "BULK UP",
        utility: -3.2,
        reasonTag: "Too Dangerous to Setup",
      },
    ],
  },
];

function computeSoftmax(utilities: readonly number[], temperature: number): number[] {
  if (utilities.length === 0) return [];
  const tau = Math.max(0.08, temperature);
  const maxU = Math.max(...utilities);
  const exps = utilities.map((u) => Math.exp((u - maxU) / tau));
  const sum = exps.reduce((acc, v) => acc + v, 0);
  if (sum <= 0 || !Number.isFinite(sum)) {
    return utilities.map(() => 1 / utilities.length);
  }
  return exps.map((v) => v / sum);
}

const BADGE_CLASSES: Record<BattleScenario["badgeTone"], string> = {
  verdant: "bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]",
  brass: "bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]",
  cinnabar: "bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]",
  teal: "bg-[var(--color-teal-accent)]/14 text-[var(--color-teal-ink)]",
};

const TOP_PCT_CLASSES: Record<BattleScenario["badgeTone"], string> = {
  verdant: "text-[var(--color-verdant-ink)]",
  brass: "text-[var(--color-brass-ink)]",
  cinnabar: "text-[var(--color-cinnabar-ink)]",
  teal: "text-[var(--color-teal-ink)]",
};

const TOP_BAR_CLASSES: Record<BattleScenario["badgeTone"], string> = {
  verdant: "bg-[var(--color-verdant)]",
  brass: "bg-[var(--color-brass)]",
  cinnabar: "bg-[var(--color-cinnabar)]",
  teal: "bg-[var(--color-teal-accent)]",
};

function hpBarColor(pct: number): string {
  if (pct <= 22) return "bg-[#c93b2b]";
  if (pct <= 50) return "bg-[#d4921e]";
  return "bg-[#1d8a56]";
}

export default function SoftmaxBattleDemo() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [temperature, setTemperature] = useState<number>(SCENARIOS[0].defaultTemp);
  const [isPlaying, setIsPlaying] = useState(true);
  const [userPinnedTemp, setUserPinnedTemp] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setScenarioIdx((prev) => {
        const nextIdx = (prev + 1) % SCENARIOS.length;
        if (!userPinnedTemp) {
          setTemperature(SCENARIOS[nextIdx].defaultTemp);
        }
        return nextIdx;
      });
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isPlaying, userPinnedTemp]);

  const scenario = SCENARIOS[scenarioIdx];

  const ranked = useMemo(() => {
    const probs = computeSoftmax(
      scenario.candidates.map((c) => c.utility),
      temperature
    );
    return scenario.candidates
      .map((candidate, idx) => ({
        ...candidate,
        probability: probs[idx] ?? 0,
      }))
      .sort((a, b) => b.probability - a.probability);
  }, [scenario, temperature]);

  const handleSelectScenario = (idx: number) => {
    setScenarioIdx(idx);
    setIsPlaying(false);
    setUserPinnedTemp(false);
    setTemperature(SCENARIOS[idx].defaultTemp);
  };

  const handleTempChange = (value: number) => {
    setUserPinnedTemp(true);
    setTemperature(value);
  };

  const handleResetTemp = () => {
    setUserPinnedTemp(false);
    setTemperature(scenario.defaultTemp);
  };

  return (
    <div
      className="flex flex-col"
      aria-label="Interactive animation showing how player moves shift NPC AI Softmax probabilities"
    >
      {/* Battle Arena Viewport */}
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        <img
          src="/assets/creatures/battle-bg.png"
          alt="Verdant Town GBA battle arena backdrop"
          className="pixelated h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a241f]/30 via-transparent to-transparent" />

        {/* Scenario Mode Pill (top-left) */}
        <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 rounded-md border border-[#283440] bg-[#f8f8f0]/95 px-2 py-1 text-[11px] font-semibold text-[#1a241f] shadow-sm">
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${BADGE_CLASSES[scenario.badgeTone]}`}
          >
            {scenario.badge}
          </span>
          <span className="truncate">{scenario.planLabel}</span>
        </div>

        {/* Opposing Poliwrath (NPC) */}
        <div
          key={`npc-${scenario.id}`}
          className={`absolute top-[13%] right-[13%] flex flex-col items-center ${
            scenario.effect === "hit" ? "fr-lunge-npc" : ""
          }`}
        >
          <img
            src="/assets/pokemon/water/poliwrath/front.png"
            alt="Poliwrath opposing sprite"
            width={96}
            height={96}
            className="pixelated relative z-10 h-20 w-20 sm:h-24 sm:w-24"
          />
          <span
            aria-hidden="true"
            className="-mt-3 h-3 w-16 rounded-full bg-[#1a241f]/35 blur-[2px] sm:w-20"
          />
        </div>

        {/* Player Active Pokémon + mini HP HUD */}
        <div className="absolute bottom-[9%] left-[8%] z-10 flex items-end gap-2 sm:left-[10%]">
          <div
            key={`player-${scenario.id}`}
            className={`relative flex flex-col items-center ${
              scenario.effect === "hit"
                ? "fr-hit-blink"
                : scenario.effect === "swap"
                  ? "fr-pokemon-spawn"
                  : ""
            }`}
          >
            {scenario.effect === "heal" ? (
              <span
                aria-hidden="true"
                className="fr-heal-sparkle pointer-events-none absolute -top-2 right-1 z-20 h-3 w-3 rounded-full bg-[#4ade80] shadow-[0_0_8px_#4ade80]"
              />
            ) : null}
            {scenario.effect === "heal" ? (
              <span
                aria-hidden="true"
                className="fr-heal-sparkle pointer-events-none absolute top-2 left-0 z-20 h-2.5 w-2.5 rounded-full bg-[#fef08a] shadow-[0_0_6px_#fef08a]"
                style={{ animationDelay: "160ms" }}
              />
            ) : null}
            <img
              src={scenario.playerSprite}
              alt={`${scenario.playerName} challenger sprite`}
              width={96}
              height={96}
              className="pixelated relative z-10 h-20 w-20 sm:h-24 sm:w-24"
            />
            <span
              aria-hidden="true"
              className="-mt-3 h-3 w-16 rounded-full bg-[#1a241f]/35 blur-[2px] sm:w-20"
            />
          </div>

          <div className="mb-3 rounded-md border border-[#283440] bg-[#f8f8f0]/95 px-2.5 py-1.5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] font-bold tracking-tight text-[#1a241f]">
                {scenario.playerName}
              </span>
              <span className="font-mono text-[10px] font-semibold text-[#44544c] tabular-nums">
                {scenario.playerHpPct}%
              </span>
            </div>
            <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-[#d8d3c4]">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${hpBarColor(
                  scenario.playerHpPct
                )}`}
                style={{ width: `${scenario.playerHpPct}%` }}
              />
            </div>
            <div className="mt-1 text-[10px] font-medium text-[#44544c]">
              {scenario.playerActionNote}
            </div>
          </div>
        </div>
      </div>

      {/* Classic FireRed Dialogue Strip */}
      <div className="border-t border-[var(--color-border-strong)] bg-[#283440] p-2">
        <div className="firered-frame flex items-center justify-between gap-3 rounded-lg px-3.5 py-2">
          <p
            key={`dlg-${scenario.id}`}
            className="animate-sim-fade-in font-pixel pixel-24 firered-text-shadow text-[#283038]"
          >
            {scenario.npcDialogue}
          </p>
          <svg
            aria-hidden="true"
            viewBox="0 0 12 10"
            className="firered-caret h-2.5 w-3 shrink-0 text-[#c93b2b]"
            fill="currentColor"
          >
            <polygon points="0,0 12,0 6,10" />
          </svg>
        </div>
      </div>

      {/* Live Softmax Probability Distribution Panel */}
      <div className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3.5">
        {/* Scenario Switcher + Play/Pause */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Battle situation presets"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SCENARIOS.map((s, idx) => {
              const active = idx === scenarioIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectScenario(idx)}
                  className={`gba-btn rounded-md px-2 py-1 text-[11px] font-semibold ${
                    active
                      ? "border-[var(--color-verdant-ink)] bg-[var(--color-verdant)] text-[#faf7f0]"
                      : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  {s.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? "Pause animation" : "Play animation"}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-2 py-1 text-[11px] font-semibold text-[var(--color-ink-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
          >
            {isPlaying ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className="h-3 w-3"
                fill="currentColor"
              >
                <rect x="2" y="1.5" width="3" height="9" rx="0.6" />
                <rect x="7" y="1.5" width="3" height="9" rx="0.6" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className="h-3 w-3"
                fill="currentColor"
              >
                <polygon points="2.5,1.5 10.5,6 2.5,10.5" />
              </svg>
            )}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>
        </div>

        {/* Animated Softmax Bars */}
        <div className="flex flex-col gap-2">
          {ranked.map((item, idx) => {
            const pct = Math.round(item.probability * 100);
            const isTop = idx === 0;
            return (
              <div key={item.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`truncate font-mono text-[11px] font-semibold ${
                        isTop
                          ? "text-[var(--color-ink)]"
                          : "text-[var(--color-ink-muted)]"
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="hidden truncate text-[10px] text-[var(--color-ink-dim)] sm:inline">
                      {item.reasonTag}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
                    <span className="text-[var(--color-ink-dim)]">
                      U={item.utility >= 0 ? `+${item.utility.toFixed(2)}` : item.utility.toFixed(2)}
                    </span>
                    <span
                      className={`w-9 text-right font-bold ${
                        isTop
                          ? TOP_PCT_CLASSES[scenario.badgeTone]
                          : "text-[var(--color-ink-muted)]"
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-inset)]">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${
                      isTop
                        ? TOP_BAR_CLASSES[scenario.badgeTone]
                        : "bg-[var(--color-border-strong)]/70"
                    }`}
                    style={{ width: `${Math.max(item.probability * 100, pct > 0 ? 2 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Temperature Slider */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-2.5">
          <label
            htmlFor="softmax-temp-slider"
            className="flex items-center gap-2 text-[11px] font-medium text-[var(--color-ink-muted)]"
          >
            <span>Temperature</span>
            <code className="rounded bg-[var(--color-surface-inset)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-ink)] tabular-nums">
              &tau; = {temperature.toFixed(2)}
            </code>
          </label>
          <div className="flex flex-1 items-center gap-2 sm:max-w-[230px]">
            <span className="font-mono text-[10px] text-[var(--color-ink-dim)]">
              Sharp
            </span>
            <input
              id="softmax-temp-slider"
              type="range"
              min={0.16}
              max={0.55}
              step={0.01}
              value={temperature}
              onChange={(e) => handleTempChange(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-[var(--color-verdant)]"
            />
            <span className="font-mono text-[10px] text-[var(--color-ink-dim)]">
              Wild
            </span>
            {userPinnedTemp ? (
              <button
                type="button"
                onClick={handleResetTemp}
                className="shrink-0 font-mono text-[10px] font-semibold text-[var(--color-verdant-ink)] hover:underline"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
