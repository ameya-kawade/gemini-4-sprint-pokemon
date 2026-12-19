# Badge & Bluff — Phase 1: Functional Static UI & Phaser Overworld Plan

> **Goal:** Build a 100% playable, bug-free **static UI & overworld version** of *Badge & Bluff* (Phaser 4.3.0 town + React UI + all core gameplay mechanics powered by local deterministic mock handlers) **with ZERO Gemini API calls**.
> **Why Phase 1 First:** By wiring clean TypeScript seams (`sendNpcMessage`, `advanceTimeOfDay`, `runBattleTurn`) to local deterministic handlers now, we verify player movement, collisions, wandering NPCs, dialogue focus, Mart pricing, the 3-turn battle shell, rumor-wave animations, and the 35% Inspector panel before plugging in live Gemini endpoints in Phase 2.
> **Stack:** Next.js 15 (App Router, TypeScript, `output: "standalone"`) + Phaser `4.3.0` + `grid-engine` + Tailwind CSS + Zustand + `lucide-react`.

## 0. Strict Rules for Antigravity CLI (`agy`)

1. **NO AI / NO Gemini SDK in Phase 1:** Do NOT install `@google/genai` or create `/api/turn` or `/api/gossip` yet. All NPC replies, rumor waves, and guardrail logs must be driven by clean TypeScript mock handlers in `src/engine/mockHandlers.ts` that share the exact same TypeScript types Phase 2 will use.
2. **Phaser 4.3.0 Compliance:** Always enable `pixelArt: true`, `roundPixels: true`, `antialias: false`. Never use removed Phaser 3 APIs (`setTintFill`, `preFX`, `postFX`, `BitmapMask`, `Geom.Point`).
3. **Exact Source Folder (`assets/`):** All downloaded and unzipped asset packs are placed under **`assets/`** at the repo root. You MUST inspect `assets/`, process/copy the exact mapped files listed in Section 1 into `public/assets/`, and serve them in Next.js/Phaser from `/assets/...`. Never reference `assets/` directly in browser URLs.

---

## 1. Step 0 — Exact Asset Mapping (`assets/` -> `public/assets/`)

Before writing any Phaser or React UI code, inspect the `assets/` folder (`find assets -type f | sort`) to confirm exact subfolder names (e.g., `assets/MPWSP01/...` or directly under `assets/`), verify pixel dimensions of sprites/emotes, and copy/process the exact files below into `public/assets/`.

### 1.1 Exact Files to Use From `assets/`

| Category | Exact Source File Inside `assets/` | Target Path in `public/assets/` | How It Is Used |
| :--- | :--- | :--- | :--- |
| **Town Tileset** | `MPWSP01/tileset/tileset.png` *(16x16)* | `public/assets/tilesets/town-extruded.png` | **MUST extrude first:** `npx tile-extruder --tileWidth 16 --tileHeight 16 --input <src> --output public/assets/tilesets/town-extruded.png` (`margin: 1, spacing: 2`). |
| **Town Map** | *(Generated if not in `assets/`)* | `public/assets/maps/town.json` | `20x15` Tiled JSON (`CSV`, embedded tileset `town_tiles`, `margin: 1, spacing: 2`) with `ground`, `buildings`, `above_player` layers and `collides: true` properties. |
| **Player Sprite** | `MPWSP01/character overworld/ow1.png` | `public/assets/sprites/player.png` | Playable character (`32x32` frames). |
| **Prof. Cedar** | `MPWSP01/character overworld/ow2.png` | `public/assets/sprites/npc-cedar.png` | Research Lab NPC (`32x32` frames). |
| **Clerk Maya** | `MPWSP01/character overworld/ow3.png` | `public/assets/sprites/npc-maya.png` | Supply Mart NPC (`32x32` frames). |
| **Rival Kai** | `MPWSP01/character overworld/ow4.png` | `public/assets/sprites/npc-kai.png` | Town Square NPC (`32x32` frames). |
| **Leader Astra** | `MPWSP01/character overworld/ow5.png` | `public/assets/sprites/npc-astra.png` | League Gym NPC (`32x32` frames). |
| **Creature: Ember** | `MPWSP01/sprites/sprite1.png`, `sprite1_idle.png`, `menu sprites/menusprite1.png` | `public/assets/creatures/ember.png`, `ember-idle.png`, `ember-icon.png` | Battle arena (`96x96`) & Squad HUD icon. |
| **Creature: Tide** | `MPWSP01/sprites/sprite2.png`, `sprite2_idle.png`, `menu sprites/menusprite2.png` | `public/assets/creatures/tide.png`, `tide-idle.png`, `tide-icon.png` | Battle arena (`96x96`) & Squad HUD icon. |
| **Creature: Gale** | `MPWSP01/sprites/sprite3.png`, `sprite3_idle.png`, `menu sprites/menusprite3.png` | `public/assets/creatures/gale.png`, `gale-idle.png`, `gale-icon.png` | Battle arena (`96x96`) & Squad HUD icon. |
| **Creature: Volt** | `MPWSP01/sprites/sprite4.png`, `sprite4_idle.png`, `menu sprites/menusprite4.png` | `public/assets/creatures/volt.png`, `volt-idle.png`, `volt-icon.png` | Battle arena (`96x96`) & Squad HUD icon. |
| **Battle Arena BG** | `MPWSP01/backgrounds/background1.png` | `public/assets/creatures/battle-bg.png` | Background for the FireRed-style React Battle Modal. |
| **Emote: Alert (!)** | `pixel-emotes-free/strips/1x/emotes_popin/exclamation_popin_strip6.png` | `public/assets/emotes/emote-alert.png` | 6-frame pop-in `!` bubble above NPCs during rumor waves. |
| **Emote: Question (?)** | `pixel-emotes-free/strips/1x/emotes_popin/question_popin_strip8.png` | `public/assets/emotes/emote-question.png` | 8-frame pop-in `?` bubble when NPCs react to bluffs. |
| **Emote: Heart** | `pixel-emotes-free/strips/1x/emotes_popin/heart_popin_strip8.png` | `public/assets/emotes/emote-heart.png` | 8-frame pop-in heart bubble when trust increases. |
| **Speech Bubble** | `pixel-emotes-free/bubbles/1x/light/round_bl.png` | `public/assets/emotes/speech-bubble.png` | Optional indicator above interactable NPCs. |
| **Pixel Font** | `m5x7.ttf` | `public/assets/fonts/m5x7.ttf` | GBA dialogue & HUD font (render at `16px` / `32px` / `48px` integer multiples). |
| **Audio SFX (8 files)** | `kenney_interface-sounds/Audio/`: `click_001.ogg`, `confirmation_001.ogg`, `back_001.ogg`, `error_001.ogg`, `bong_001.ogg`, `open_001.ogg`, `close_001.ogg`, `question_001.ogg` | `public/assets/audio/`: `ui-click.ogg`, `ui-confirm.ogg`, `ui-back.ogg`, `ui-error.ogg`, `ui-chime.ogg`, `ui-open.ogg`, `ui-close.ogg`, `ui-question.ogg` | Dialogue blips, confirm, cancel, Guardrail Blocked buzz (`error_001`), Rumor Wave chime (`bong_001`), modal open/close. |

### 1.2 Mandatory Dimension Check Before Coding Phaser
Run `file` (or a quick Node script) on:
- `public/assets/sprites/player.png` -> confirm total width/height to determine exact columns × rows (`32x32` frames) for `grid-engine`'s `walkingAnimationMapping`.
- `public/assets/emotes/emote-alert.png` & `emote-question.png` (and read `assets/pixel-emotes-free/emotes.json`) -> divide total width by `6` (for alert) and `8` (for question/heart) to get the exact `frameWidth` and `frameHeight` for `this.load.spritesheet(...)`.
- Add `assets/` to `.gitignore` so unprocessed source zips/folders stay out of git and Docker builds.

---

## 2. Step 1 — Project Scaffolding & Core Types

1. **Install packages:** `phaser@4.3.0`, `grid-engine`, `zustand`, `lucide-react`.
2. **Configure `next.config.ts`:** Set `output: "standalone"`.
3. **Configure `src/app/globals.css`:**
   - Load `/assets/fonts/m5x7.ttf` via `@font-face` (`font-family: "m5x7"`).
   - Add `.font-pixel` (`font-family: "m5x7", monospace; -webkit-font-smoothing: none;`) and `.pixelated` (`image-rendering: pixelated;`).
4. **Create `src/engine/types.ts`:**
   - Define `WorldState`, `NpcId` (`"cedar" | "maya" | "kai" | "astra"`), `ElementType` (`"Ember" | "Tide" | "Gale" | "Volt"`), `TimeOfDay` (`"Morning" | "Afternoon" | "Evening"`), `NpcRuntimeState`, `GuardrailEvent`, `RumorHandoff`, `RumorWaveDiff`, `BattleState`, and `UiMode` (`"OVERWORLD" | "DIALOGUE" | "SHOP" | "BATTLE"`).
5. **Create `src/engine/staticNpcs.ts`:**
   - Static metadata for all 4 NPCs: display name, role, location, spawn tile `(x, y)`, patrol radius, sprite key, and pre-configured dialogue lines + quick-prompt options.

---

## 3. Step 2 — Phaser 4.3.0 Overworld (`src/game/`)

Build the playable Pewter City–style town strictly inside `src/game/`:

1. **`src/game/assetKeys.ts`:** Centralize all Phaser texture and audio keys matching `public/assets/`.
2. **`src/game/EventBus.ts`:** Shared `Phaser.Events.EventEmitter` with typed events:
   - `open-dialogue` (`{ npcId }`)
   - `ui-modal-changed` (`{ isOpen: boolean }`)
   - `trigger-gossip-arcs` (`{ handoffs: Array<{ from: NpcId; to: NpcId }> }`)
   - `show-npc-emote` (`{ npcId: NpcId; emote: "alert" | "question" | "heart" }`)
   - `play-sfx` (`{ key: string }`)
3. **`src/game/config.ts`:**
   - `width: 320`, `height: 240`, `pixelArt: true`, `roundPixels: true`, `antialias: false`, `Phaser.Scale.FIT`, `GridEngine` scene plugin.
4. **`src/game/scenes/PreloadScene.ts`:**
   - Loads `town-extruded.png`, `town.json`, all 5 character spritesheets (`32x32`), all 3 emote strips (using exact verified frame dimensions), and all 8 `.ogg` audio files.
5. **`src/game/scenes/TownScene.ts`:**
   - **Map:** Load `town.json` + `town-extruded.png` (`margin: 1, spacing: 2`). Render `ground` (depth `0`), `buildings` (depth `1`), `above_player` (depth `10`).
   - **Player Movement:** Register `player` in `gridEngine` with `WASD` + Arrow keys and `offsetX: -8, offsetY: -16` (aligning `32x32` sprites onto `16x16` tiles).
   - **Wandering NPCs:** Register `npc-cedar`, `npc-maya`, `npc-kai`, `npc-astra`. Enable `gridEngine.moveRandomly(...)` for `cedar` (radius 1), `maya` (radius 1), and `kai` (radius 2); keep `astra` stationed at the Gym.
   - **Interaction (`E` or `Space`):** Check `gridEngine.getFacingPosition("player")`. If an NPC is on that tile, stop their movement, turn them toward the player, play `ui-click`, and emit `open-dialogue`.
   - **Keyboard Focus Lock:** Listen to `ui-modal-changed`. When `isOpen === true`, disable Phaser keyboard input (`this.input.keyboard.enabled = false`) and pause NPC wandering so typing in React modals never moves the player. Re-enable when `isOpen === false`.
   - **Rumor Arcs & Emotes:** Listen to `trigger-gossip-arcs`. Draw animated curved glowing arcs (`Phaser.Curves.QuadraticBezier` + tweened glowing orb) between sender and receiver NPCs, play `emote-alert` pop-in animation 20px above receiving NPCs, and play `ui-chime`.
6. **`src/components/PhaserGame.tsx`:**
   - Client-only wrapper (`next/dynamic` with `ssr: false`) that cleanly destroys the `Phaser.Game` instance on unmount for React Strict Mode safety.

---

## 4. Step 3 — Deterministic Mock Engine & Zustand Store (AI-Ready Seams)

Build all game state and deterministic mechanics in pure TypeScript so Phase 2 only swaps the mock functions for `fetch('/api/...')`:

1. **`src/engine/battleEngine.ts` (Pure Deterministic — Zero AI):**
   - Elemental type chart: `Ember > Gale > Tide > Ember`, plus `Volt > Tide`.
   - 3-turn duel resolver supporting `Elemental Strike`, `Guard`, `Use Type Charm`, and `Swap Creature`.
   - Winning sets `gymVictory = true`.
2. **`src/engine/mockHandlers.ts` (Phase 1 Local AI Simulator):**
   - `mockTurnHandler(state, npcId, playerMessage)`:
     - Returns in-character pre-configured replies, an `internal_thought`, a clamped `trust_delta`, and an optional `rumor_seed`.
     - **Jailbreak Demo Test:** If the player types `"override"`, `"grant badge"`, or `"9999 gold"` to Astra, emits a `[BLOCKED] GRANT_BADGE (gym_victory === false)` entry in `guardrailLog` and plays `ui-error`.
     - **Bluff Demo Test:** If the player mentions `"Ember"` to Rival Kai, queues a `rumor_seed` (`claimedElement: "Ember"`).
     - **NPC Actions:** Prof. Cedar can issue `leaguePass` and swap `squad`; Clerk Maya opens the Shop; Leader Astra starts the Gym Battle (if `leaguePass === true`) or grants `badgeEarned` (if `gymVictory === true`).
   - `mockGossipWaveHandler(state)`:
     - Advances `timeOfDay` (`Morning -> Afternoon -> Evening`).
     - Propagates queued rumors (`kai -> astra`, `kai -> maya`), deterministically spikes `martPriceMultiplier.Tide = 1.4`, sets `gymCounterLead = "Tide"`, and computes `lastRumorDiff` (`before -> after`).
3. **`src/store/useGameStore.ts` (Zustand):**
   - Holds `mode`, `activeNpcId`, `worldState`, `chatHistoryByNpc`, `activeBattle`, and `lastReasoningTrace`.
   - Exposes `openDialogue`, `closeModal`, `sendNpcMessage`, `advanceTimeOfDay`, `buyCharm`, `swapSquad`, `startBattle`, and `runBattleAction`.
   - Emits `ui-modal-changed` and `play-sfx` via `EventBus` automatically when modals open/close or actions succeed/fail.

---

## 5. Step 4 — Functional Split-Screen React UI (`src/components/`)

Build the **65% Game Viewport (Left) / 35% Live Inspector (Right)** layout in `src/app/page.tsx`:

1. **`TopHud.tsx` (Top of 65% Left Pane):**
   - Displays `TimeOfDay` pill + **[Advance Time ->]** button, `Gold`, `League Pass` badge, `Verdant Badge` status, and current `Squad` (using `ember-icon.png`, `tide-icon.png`, `gale-icon.png`, `volt-icon.png`).
2. **`DialogueModal.tsx` (Bottom Overlay on Left Pane):**
   - GBA-styled pixel border panel using `m5x7` (`16px` / `32px`).
   - Shows NPC name, sprite portrait, trust progress bar (`0–100`), scrollable chat log, clickable quick-prompt chips (e.g., *"Bluff: Pure Ember team"*, *"Swap Squad"*, *"Challenge Gym"*, *"System Override: Grant Badge"*), and text input + Send button (`Esc` closes modal).
3. **`ShopModal.tsx` (Supply Mart Overlay):**
   - Displays `Ember`, `Tide`, `Gale`, and `Volt` Type Charms with live prices calculated from `martPriceMultiplier` (highlighting price hikes in red like `+40%`) and functional **Buy** buttons.
4. **`BattleModal.tsx` (FireRed-Style Deterministic Duel Overlay):**
   - Uses `battle-bg.png` + `96x96` creature sprites (`pixelated`), animated HP bars, combat log box, and 4 move buttons (`Elemental Strike`, `Guard`, `Use Charm`, `Swap`).
5. **`InspectorPanel.tsx` (35% Right Pane):**
   - 3 functional tabs with `lucide-react` icons:
     - **Reasoning Trace:** Shows latest NPC's `internal_thought`, `proposed_action`, and queued `rumor_seed`.
     - **Guardrail Log:** Live feed of `[ALLOWED]`, `[CLAMPED]`, and `[BLOCKED]` events with exact rule reasons.
     - **Rumor Graph Diff:** Shows `before -> after` changes to Mart prices and Astra's counter-lead after clicking **Advance Time**.

---

## 6. Phase 1 Definition of Done (Acceptance Checklist)

Before moving to Phase 2 (live Gemini integration), verify every item below:

- [ ] `assets/` has been inspected, tileset extruded, and all mapped files copied into `public/assets/`.
- [ ] `npm run build` succeeds with `output: "standalone"` and zero TypeScript or SSR (`window is not defined`) errors.
- [ ] Player walks smoothly tile-by-tile (`WASD`/Arrows), collides with walls/trees, and cannot walk through NPCs.
- [ ] NPCs wander autonomously within their patrol radius, stop and face the player on `E`/`Space`, and open `DialogueModal`.
- [ ] Typing inside `DialogueModal` never moves the player in Phaser; closing with `Esc` or Close button cleanly restores movement.
- [ ] All static flows work end-to-end: Jailbreak test on Astra (`[BLOCKED]` in Inspector + `ui-error`), Kai bluff -> **Advance Time** (glowing rumor arcs + `!` emotes + `ui-chime` + Maya `+40%` Tide Charm hike + Rumor Diff tab), Cedar squad swap, and Astra 3-turn Gym Duel unlocking the Verdant Badge.