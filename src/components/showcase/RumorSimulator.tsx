"use client";

import { memo, useCallback, useRef, useState } from "react";
import NpcSprite from "@/components/showcase/NpcSprite";

type SignalMode = "bluff" | "scouting";
type BluffElement =
  | "Fire"
  | "Water"
  | "Grass"
  | "Electric"
  | "Ghost"
  | "Dragon";
type ScoutingArchetype = "POTION_STALLER" | "HYPER_AGGRO" | "TACTICAL_PIVOT";

interface SpriteRef {
  name: string;
  src: string;
}

interface SimulationOutcome {
  id: string;
  label: string;
  playerPrompt: string;
  sourceName: string;
  sourceSprite: string;
  sourceBadge: string;
  sourceNote: string;
  mayaDelta: string;
  mayaItem: string;
  mayaPriceFrom: string;
  mayaPriceTo: string;
  mayaReason: string;
  mayaTone: "brass" | "cinnabar";
  cedarVerdict: string;
  cedarTone: "cinnabar" | "verdant";
  cedarNote: string;
  planAName: string;
  planARole: string;
  planALead: SpriteRef;
  planAAce: SpriteRef;
  planATemp: string;
  planAFocus: string;
  planBName: string;
  planBPivot: SpriteRef;
  planBTemp: string;
  switchTrigger: string;
}

const BLUFF_OUTCOMES: Record<BluffElement, SimulationOutcome> = {
  Fire: {
    id: "Fire",
    label: "Fire",
    playerPrompt: "\"I'm sweeping the Gym with pure Fire types.\"",
    sourceName: "Rival Kai",
    sourceSprite: "/assets/sprites/npc-kai.png",
    sourceBadge: "DIALOGUE_BLUFF",
    sourceNote: "Broadcasts Fire rumor to Astra, Maya, and Orin.",
    mayaDelta: "+40%",
    mayaItem: "Water Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Counter-charm spiked on Fire rumor.",
    mayaTone: "brass",
    cedarVerdict: "BLUFF DETECTED",
    cedarTone: "cinnabar",
    cedarNote: "Lab record shows no Fire lead. Kept confidential from town.",
    planAName: "Tide Lock",
    planARole: "Hard-counters rumored Fire lead.",
    planALead: {
      name: "Poliwrath",
      src: "/assets/pokemon/water/poliwrath/front.png",
    },
    planAAce: {
      name: "Dragonite",
      src: "/assets/pokemon/dragon/dragonite/front.png",
    },
    planATemp: "0.22",
    planAFocus: "PHYSICAL_WALL",
    planBName: "Safe Anchor",
    planBPivot: {
      name: "Lapras",
      src: "/assets/pokemon/ice/lapras/front.png",
    },
    planBTemp: "0.34",
    switchTrigger: "Switch if player opens Electric or Grass instead of Fire.",
  },
  Water: {
    id: "Water",
    label: "Water",
    playerPrompt: "\"My Water team is going to wash Astra away.\"",
    sourceName: "Rival Kai",
    sourceSprite: "/assets/sprites/npc-kai.png",
    sourceBadge: "DIALOGUE_BLUFF",
    sourceNote: "Broadcasts Water rumor across the 7-edge town graph.",
    mayaDelta: "+40%",
    mayaItem: "Grass Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Counter-charm spiked on Water rumor.",
    mayaTone: "brass",
    cedarVerdict: "BLUFF DETECTED",
    cedarTone: "cinnabar",
    cedarNote: "Checks secret Lab squad quietly. Zero leak to Maya or Astra.",
    planAName: "Overgrowth Trap",
    planARole: "Punishes expected Water opener.",
    planALead: {
      name: "Venusaur",
      src: "/assets/pokemon/grass/venusaur/front.png",
    },
    planAAce: {
      name: "Raichu",
      src: "/assets/pokemon/electric/raichu/front.png",
    },
    planATemp: "0.22",
    planAFocus: "OFFENSE_BREAK",
    planBName: "Storm Fallback",
    planBPivot: {
      name: "Gengar",
      src: "/assets/pokemon/ghost/gengar/front.png",
    },
    planBTemp: "0.34",
    switchTrigger: "Switch if Fire lead appears or Grass eats a super-effective hit.",
  },
  Grass: {
    id: "Grass",
    label: "Grass",
    playerPrompt: "\"Nobody in Verdant Town survives my Grass squad.\"",
    sourceName: "Rival Kai",
    sourceSprite: "/assets/sprites/npc-kai.png",
    sourceBadge: "DIALOGUE_BLUFF",
    sourceNote: "Spreads Grass claim to Gym, Mart, and Whispering Grove.",
    mayaDelta: "+40%",
    mayaItem: "Fire Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Counter-charm spiked on Grass rumor.",
    mayaTone: "brass",
    cedarVerdict: "RECORD MATCH",
    cedarTone: "verdant",
    cedarNote: "Rumor matches secret Bulbasaur. Logged privately in Lab.",
    planAName: "Cinder Press",
    planARole: "Pressures rumored Grass lineup early.",
    planALead: {
      name: "Charizard",
      src: "/assets/pokemon/fire/charizard/front.png",
    },
    planAAce: {
      name: "Gengar",
      src: "/assets/pokemon/ghost/gengar/front.png",
    },
    planATemp: "0.20",
    planAFocus: "OFFENSE_BREAK",
    planBName: "Balanced Pivot",
    planBPivot: {
      name: "Rhydon",
      src: "/assets/pokemon/rock/rhydon/front.png",
    },
    planBTemp: "0.33",
    switchTrigger: "Pivot if Water or Rock counters Charizard on turn 1.",
  },
  Electric: {
    id: "Electric",
    label: "Electric",
    playerPrompt: "\"Volt tackles only. Astra won't move first.\"",
    sourceName: "Rival Kai",
    sourceSprite: "/assets/sprites/npc-kai.png",
    sourceBadge: "DIALOGUE_BLUFF",
    sourceNote: "Spreads Electric threat note through Town Square.",
    mayaDelta: "+40%",
    mayaItem: "Water Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Counter-charm spiked on Ground counter.",
    mayaTone: "brass",
    cedarVerdict: "BLUFF DETECTED",
    cedarTone: "cinnabar",
    cedarNote: "Lab holds no Electric ace. Town remains uninformed.",
    planAName: "Ground Wall",
    planARole: "Nullifies Electric with Ground immunity.",
    planALead: {
      name: "Rhydon",
      src: "/assets/pokemon/rock/rhydon/front.png",
    },
    planAAce: {
      name: "Venusaur",
      src: "/assets/pokemon/grass/venusaur/front.png",
    },
    planATemp: "0.21",
    planAFocus: "PHYSICAL_WALL",
    planBName: "Midrange Shift",
    planBPivot: {
      name: "Exeggutor",
      src: "/assets/pokemon/grass/exeggutor/front.png",
    },
    planBTemp: "0.34",
    switchTrigger: "Pivot if player baits Electric rumor with a Water/Ice opener.",
  },
  Ghost: {
    id: "Ghost",
    label: "Ghost",
    playerPrompt: "\"My strategy is to sweep with Gengar and Ghost moves.\"",
    sourceName: "Rival Kai",
    sourceSprite: "/assets/sprites/npc-kai.png",
    sourceBadge: "DIALOGUE_BLUFF",
    sourceNote: "Catches Gengar name & Ghost claim; spreads it quietly.",
    mayaDelta: "+40%",
    mayaItem: "Grass Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Counter-charm spiked on Ghost rumor.",
    mayaTone: "brass",
    cedarVerdict: "BLUFF DETECTED",
    cedarTone: "cinnabar",
    cedarNote: "Lab roster check stays strictly private; zero town leak.",
    planAName: "Mirror Haunt",
    planARole: "Answers rumored Ghost lead with Ghost speed.",
    planALead: {
      name: "Gengar",
      src: "/assets/pokemon/ghost/gengar/front.png",
    },
    planAAce: {
      name: "Venusaur",
      src: "/assets/pokemon/grass/venusaur/front.png",
    },
    planATemp: "0.22",
    planAFocus: "SPEED_CONTROL",
    planBName: "Bulky Anchor",
    planBPivot: {
      name: "Lapras",
      src: "/assets/pokemon/ice/lapras/front.png",
    },
    planBTemp: "0.34",
    switchTrigger: "Switch if player actually opens Psychic, Ground, or Fire.",
  },
  Dragon: {
    id: "Dragon",
    label: "Dragon",
    playerPrompt: "\"I am bringing Dragonite to crush Verdant Gym.\"",
    sourceName: "Rival Kai",
    sourceSprite: "/assets/sprites/npc-kai.png",
    sourceBadge: "DIALOGUE_BLUFF",
    sourceNote: "Maps Dragonite to Dragon type & queues a bluff seed.",
    mayaDelta: "+40%",
    mayaItem: "Water Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Counter-charm spiked on Ice counter.",
    mayaTone: "brass",
    cedarVerdict: "BLUFF DETECTED",
    cedarTone: "cinnabar",
    cedarNote: "Cross-checks Lab record privately without warning Astra.",
    planAName: "Frost Check",
    planARole: "Punishes rumored Dragon lead with Ice Beam.",
    planALead: {
      name: "Lapras",
      src: "/assets/pokemon/ice/lapras/front.png",
    },
    planAAce: {
      name: "Dragonite",
      src: "/assets/pokemon/dragon/dragonite/front.png",
    },
    planATemp: "0.21",
    planAFocus: "OFFENSE_BREAK",
    planBName: "Neutral Pivot",
    planBPivot: {
      name: "Rhydon",
      src: "/assets/pokemon/rock/rhydon/front.png",
    },
    planBTemp: "0.33",
    switchTrigger: "Pivot if Electric or Fighting forces Lapras off the floor.",
  },
};

const SCOUTING_OUTCOMES: Record<ScoutingArchetype, SimulationOutcome> = {
  POTION_STALLER: {
    id: "POTION_STALLER",
    label: "Potion Staller",
    playerPrompt: "Telemetry: 3 heals used at ~38% HP during practice spar.",
    sourceName: "Trainer Milo",
    sourceSprite: "/assets/sprites/npc-milo.png",
    sourceBadge: "BATTLE_SCOUTING",
    sourceNote: "Quietly reports verified healing habits straight to Astra.",
    mayaDelta: "+25%",
    mayaItem: "Heal Tonic",
    mayaPriceFrom: "100G",
    mayaPriceTo: "125G",
    mayaReason: "Healing demand surged after scouting.",
    mayaTone: "cinnabar",
    cedarVerdict: "OBSERVED LIVE",
    cedarTone: "verdant",
    cedarNote: "Unrevealed Lab slots stay hidden; only battle logs travel.",
    planAName: "Stall Breaker",
    planARole: "Sets up on predictable heal turns.",
    planALead: {
      name: "Charizard",
      src: "/assets/pokemon/fire/charizard/front.png",
    },
    planAAce: {
      name: "Dragonite",
      src: "/assets/pokemon/dragon/dragonite/front.png",
    },
    planATemp: "0.23",
    planAFocus: "OFFENSE_BREAK",
    planBName: "Setup Punish",
    planBPivot: {
      name: "Electabuzz",
      src: "/assets/pokemon/electric/electabuzz/front.png",
    },
    planBTemp: "0.32",
    switchTrigger: "Reads player healing threshold to trigger free setup moves.",
  },
  HYPER_AGGRO: {
    id: "HYPER_AGGRO",
    label: "Hyper Aggro",
    playerPrompt: "Telemetry: 92% attack turns, 0 setups, aggressive KO chasing.",
    sourceName: "Trainer Milo",
    sourceSprite: "/assets/sprites/npc-milo.png",
    sourceBadge: "BATTLE_SCOUTING",
    sourceNote: "Shares confirmed move-category profile with Astra & Orin.",
    mayaDelta: "+25%",
    mayaItem: "Heal Tonic",
    mayaPriceFrom: "100G",
    mayaPriceTo: "125G",
    mayaReason: "Tougher matchups raise Tonic demand.",
    mayaTone: "brass",
    cedarVerdict: "OBSERVED LIVE",
    cedarTone: "verdant",
    cedarNote: "Confirmed EMA archetype update from real spar telemetry.",
    planAName: "Iron Bulwark",
    planARole: "Absorbs non-stop offensive pressure.",
    planALead: {
      name: "Poliwrath",
      src: "/assets/pokemon/water/poliwrath/front.png",
    },
    planAAce: {
      name: "Rhydon",
      src: "/assets/pokemon/rock/rhydon/front.png",
    },
    planATemp: "0.20",
    planAFocus: "PHYSICAL_WALL",
    planBName: "Counter Tempo",
    planBPivot: {
      name: "Lapras",
      src: "/assets/pokemon/ice/lapras/front.png",
    },
    planBTemp: "0.31",
    switchTrigger: "Switches proactively into resistances when facing lethal hits.",
  },
  TACTICAL_PIVOT: {
    id: "TACTICAL_PIVOT",
    label: "Tactical Pivot",
    playerPrompt: "Telemetry: 34% switch rate chasing type-chart advantages.",
    sourceName: "Trainer Milo",
    sourceSprite: "/assets/sprites/npc-milo.png",
    sourceBadge: "BATTLE_SCOUTING",
    sourceNote: "Reports switching cadence and revealed bench species.",
    mayaDelta: "+40%",
    mayaItem: "Counter Charm",
    mayaPriceFrom: "150G",
    mayaPriceTo: "210G",
    mayaReason: "Gossip lifts counter-charm pricing.",
    mayaTone: "brass",
    cedarVerdict: "OBSERVED LIVE",
    cedarTone: "verdant",
    cedarNote: "Only revealed Pokémon appear in scouting notes.",
    planAName: "Switch Hunter",
    planARole: "Targets predicted bench switch-ins.",
    planALead: {
      name: "Gengar",
      src: "/assets/pokemon/ghost/gengar/front.png",
    },
    planAAce: {
      name: "Raichu",
      src: "/assets/pokemon/electric/raichu/front.png",
    },
    planATemp: "0.24",
    planAFocus: "SPEED_CONTROL",
    planBName: "Coverage Anchor",
    planBPivot: {
      name: "Venusaur",
      src: "/assets/pokemon/grass/venusaur/front.png",
    },
    planBTemp: "0.33",
    switchTrigger: "Scores coverage moves that punish predicted bench switch-ins.",
  },
};

const BLUFF_OPTIONS: readonly { id: BluffElement; label: string }[] = [
  { id: "Fire", label: "Fire" },
  { id: "Water", label: "Water" },
  { id: "Grass", label: "Grass" },
  { id: "Electric", label: "Electric" },
  { id: "Ghost", label: "Ghost" },
  { id: "Dragon", label: "Dragon" },
];

const SCOUTING_OPTIONS: readonly { id: ScoutingArchetype; label: string }[] = [
  { id: "POTION_STALLER", label: "Potion Staller" },
  { id: "HYPER_AGGRO", label: "Hyper Aggro" },
  { id: "TACTICAL_PIVOT", label: "Tactical Pivot" },
];

const MAYA_PORTRAIT = (
  <NpcSprite
    src="/assets/sprites/npc-maya.png"
    alt="Clerk Maya"
    size={36}
    rounded="md"
  />
);

const CEDAR_PORTRAIT = (
  <NpcSprite
    src="/assets/sprites/npc-cedar.png"
    alt="Prof. Cedar"
    size={36}
    rounded="md"
  />
);

const ASTRA_PORTRAIT = (
  <NpcSprite
    src="/assets/sprites/npc-astra.png"
    alt="Leader Astra"
    size={36}
    rounded="md"
  />
);

const KAI_PORTRAIT = (
  <NpcSprite
    src="/assets/sprites/npc-kai.png"
    alt="Rival Kai"
    size={36}
    rounded="md"
  />
);

const MILO_PORTRAIT = (
  <NpcSprite
    src="/assets/sprites/npc-milo.png"
    alt="Trainer Milo"
    size={36}
    rounded="md"
  />
);

const PLUS_SIGN = (
  <span aria-hidden="true" className="text-xs text-[var(--color-ink-dim)]">
    +
  </span>
);

const CascadeArrow = memo(function CascadeArrow({ label }: { label: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-1.5 bg-[var(--color-surface-inset)]/45 py-0.5 text-[10px] font-medium tracking-wide text-[var(--color-ink-dim)] uppercase"
    >
      <svg
        viewBox="0 0 12 10"
        className="h-2.5 w-3 text-[var(--color-border-strong)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 1v7M2.5 5 6 8.5 9.5 5" />
      </svg>
      <span>{label}</span>
    </div>
  );
});

const CASCADE_RUMOR_GRAPH = (
  <CascadeArrow label="Spreads across 7-edge rumor graph" />
);
const CASCADE_ASTRA = <CascadeArrow label="Synthesized by Leader Astra" />;

export default function RumorSimulator() {
  const [mode, setMode] = useState<SignalMode>("bluff");
  const [bluffElement, setBluffElement] = useState<BluffElement>("Fire");
  const [archetype, setArchetype] =
    useState<ScoutingArchetype>("POTION_STALLER");
  const bluffTabRef = useRef<HTMLButtonElement>(null);
  const scoutingTabRef = useRef<HTMLButtonElement>(null);

  const selectBluffTab = useCallback(() => setMode("bluff"), []);
  const selectScoutingTab = useCallback(() => setMode("scouting"), []);

  const handleTabKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (
        event.key === "ArrowRight" ||
        event.key === "ArrowLeft" ||
        event.key === "Home" ||
        event.key === "End"
      ) {
        event.preventDefault();
        setMode((prev) => {
          const next: SignalMode =
            event.key === "Home"
              ? "bluff"
              : event.key === "End"
                ? "scouting"
                : prev === "bluff"
                  ? "scouting"
                  : "bluff";
          (next === "bluff" ? bluffTabRef : scoutingTabRef).current?.focus();
          return next;
        });
      }
    },
    []
  );

  const handleOptionClick = useCallback(
    (id: string) => {
      if (mode === "bluff") {
        setBluffElement(id as BluffElement);
      } else {
        setArchetype(id as ScoutingArchetype);
      }
    },
    [mode]
  );

  const outcome =
    mode === "bluff"
      ? BLUFF_OUTCOMES[bluffElement]
      : SCOUTING_OUTCOMES[archetype];

  const activeOptionId = mode === "bluff" ? bluffElement : archetype;
  const options = mode === "bluff" ? BLUFF_OPTIONS : SCOUTING_OPTIONS;
  const sourcePortrait = mode === "bluff" ? KAI_PORTRAIT : MILO_PORTRAIT;

  return (
    <div
      className="gba-frame flex w-full flex-col overflow-hidden rounded-2xl"
      aria-label="Interactive town rumor and Gemini 4 strategy preview"
    >
      {/* Simulator Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-pixel pixel-24 text-[var(--color-ink)]">
            LIVE RUMOR SIMULATOR
          </span>
          <span className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--color-ink-muted)]">
            DEMO
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Signal type"
          className="flex items-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-0.5"
        >
          <button
            ref={bluffTabRef}
            id="sim-tab-bluff"
            type="button"
            role="tab"
            tabIndex={mode === "bluff" ? 0 : -1}
            aria-selected={mode === "bluff"}
            aria-controls="sim-tabpanel"
            onClick={selectBluffTab}
            onKeyDown={handleTabKeyDown}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              mode === "bluff"
                ? "bg-[var(--color-ink)] text-[var(--color-surface)]"
                : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            Dialogue Bluff
          </button>
          <button
            ref={scoutingTabRef}
            id="sim-tab-scouting"
            type="button"
            role="tab"
            tabIndex={mode === "scouting" ? 0 : -1}
            aria-selected={mode === "scouting"}
            aria-controls="sim-tabpanel"
            onClick={selectScoutingTab}
            onKeyDown={handleTabKeyDown}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              mode === "scouting"
                ? "bg-[var(--color-ink)] text-[var(--color-surface)]"
                : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            Battle Scouting
          </button>
        </div>
      </div>

      {/* Screen-reader live announcement on preset changes */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`Showing ${mode === "bluff" ? "dialogue bluff" : "battle scouting"} simulation for ${outcome.label}. ${outcome.mayaItem} ${outcome.mayaDelta} to ${outcome.mayaPriceTo}. Cedar: ${outcome.cedarVerdict}. Astra Plan A: ${outcome.planAName}.`}
      </div>

      <div
        id="sim-tabpanel"
        role="tabpanel"
        aria-labelledby={
          mode === "bluff" ? "sim-tab-bluff" : "sim-tab-scouting"
        }
      >
        {/* Preset Selector Strip */}
        <div className="flex flex-col gap-2 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--color-ink-dim)]">
              {mode === "bluff"
                ? "Pick a bluff to tell Rival Kai:"
                : "Pick observed battle habit:"}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {options.map((opt) => {
                const isActive = opt.id === activeOptionId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleOptionClick(opt.id)}
                    className={`gba-btn rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      isActive
                        ? "border-[var(--color-verdant-ink)] bg-[var(--color-verdant)] text-[#faf7f0]"
                        : "border-[var(--color-border-subtle)] bg-[var(--color-surface-inset)] text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="min-h-[1.25rem] rounded-md bg-[var(--color-surface-inset)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-ink)]">
            {outcome.playerPrompt}
          </p>
        </div>

        {/* 3-Row Cascading Town Reaction (persistent DOM — zero remount flicker) */}
        <div className="divide-y divide-[var(--color-border-subtle)] bg-[var(--color-surface)]">
          {/* Step A: Source Propagation */}
          <div className="flex items-start gap-3 px-4 py-2.5">
            {sourcePortrait}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--color-ink)]">
                  {outcome.sourceName}
                </span>
                <span className="rounded bg-[var(--color-brass-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-brass-ink)]">
                  {outcome.sourceBadge}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
                {outcome.sourceNote}
              </p>
            </div>
          </div>

          {CASCADE_RUMOR_GRAPH}

          {/* Step B: Clerk Maya + Prof. Cedar (Split Row) */}
          <div className="grid grid-cols-1 divide-y divide-[var(--color-border-subtle)] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="flex items-start gap-3 px-4 py-2.5">
              {MAYA_PORTRAIT}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-[var(--color-ink)]">
                    Clerk Maya
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      outcome.mayaTone === "cinnabar"
                        ? "bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
                        : "bg-[var(--color-brass-soft)] text-[var(--color-brass-ink)]"
                    }`}
                  >
                    {outcome.mayaDelta}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                  {outcome.mayaItem}:{" "}
                  <span className="font-mono text-[var(--color-ink-dim)] line-through tabular-nums">
                    {outcome.mayaPriceFrom}
                  </span>{" "}
                  <span className="font-mono font-semibold text-[var(--color-ink)] tabular-nums">
                    {outcome.mayaPriceTo}
                  </span>
                </p>
                <p className="mt-0.5 min-h-[1.875rem] text-[11px] leading-snug text-[var(--color-ink-dim)]">
                  {outcome.mayaReason}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 px-4 py-2.5">
              {CEDAR_PORTRAIT}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-[var(--color-ink)]">
                    Prof. Cedar
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      outcome.cedarTone === "cinnabar"
                        ? "bg-[var(--color-cinnabar-soft)] text-[var(--color-cinnabar-ink)]"
                        : "bg-[var(--color-verdant-soft)] text-[var(--color-verdant-ink)]"
                    }`}
                  >
                    {outcome.cedarVerdict}
                  </span>
                </div>
                <p className="mt-0.5 min-h-[2.125rem] text-xs leading-snug text-[var(--color-ink-muted)]">
                  {outcome.cedarNote}
                </p>
              </div>
            </div>
          </div>

          {CASCADE_ASTRA}

          {/* Step C: Leader Astra Gemini 4 Dual-Plan Strategy */}
          <div className="bg-[var(--color-surface-inset)]/65 px-4 py-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {ASTRA_PORTRAIT}
                <div>
                  <div className="text-sm font-semibold text-[var(--color-ink)]">
                    Leader Astra &mdash; Dual-Plan Strategy
                  </div>
                  <div className="font-mono text-[11px] text-[var(--color-teal-ink)]">
                    gemini-4-neon &middot; Softmax controller
                  </div>
                </div>
              </div>
              <span className="rounded border border-[var(--color-teal-accent)]/35 bg-[var(--color-surface-elevated)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-teal-ink)]">
                {outcome.planAFocus}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {/* Plan A */}
              <div className="flex flex-col gap-2 rounded-lg border border-[var(--color-verdant)]/35 bg-[var(--color-surface)] p-3">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-[var(--color-verdant-ink)]">
                    Plan A &middot; {outcome.planAName}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)] tabular-nums">
                    &tau;={outcome.planATemp}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <img
                      src={outcome.planALead.src}
                      alt={outcome.planALead.name}
                      width={40}
                      height={40}
                      className="pixelated h-10 w-10"
                    />
                    <span className="text-xs font-medium text-[var(--color-ink)]">
                      {outcome.planALead.name}
                    </span>
                  </div>
                  {PLUS_SIGN}
                  <div className="flex items-center gap-1.5">
                    <img
                      src={outcome.planAAce.src}
                      alt={outcome.planAAce.name}
                      width={40}
                      height={40}
                      className="pixelated h-10 w-10"
                    />
                    <span className="text-xs font-medium text-[var(--color-ink)]">
                      {outcome.planAAce.name}
                    </span>
                  </div>
                </div>
                <p className="mt-auto min-h-[1.875rem] text-[11px] leading-snug text-[var(--color-ink-muted)]">
                  {outcome.planARole}
                </p>
              </div>

              {/* Plan B */}
              <div className="flex flex-col gap-2 rounded-lg border border-[var(--color-border-strong)]/60 bg-[var(--color-surface)] p-3">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-[var(--color-brass-ink)]">
                    Plan B &middot; {outcome.planBName}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)] tabular-nums">
                    &tau;={outcome.planBTemp}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <img
                    src={outcome.planBPivot.src}
                    alt={outcome.planBPivot.name}
                    width={40}
                    height={40}
                    className="pixelated h-10 w-10"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--color-ink)]">
                      {outcome.planBPivot.name} pivot
                    </div>
                  </div>
                </div>
                <p className="mt-auto min-h-[1.875rem] text-[11px] leading-snug text-[var(--color-ink-muted)]">
                  {outcome.switchTrigger}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Note */}
      <div className="border-t border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-2 text-[11px] text-[var(--color-ink-dim)]">
        Showing 6 of 13 bluffable Pokémon types (Fire, Water, Grass, Electric,
        Flying, Fighting, Ice, Poison, Psychic, Ghost, Dragon, Ground, Rock).
        Live game computes prices, audits, and strategies dynamically.
      </div>
    </div>
  );
}
