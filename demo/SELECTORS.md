# Badge & Bluff — Selector Map, State Keys & Fact Check

All selectors, storage keys, CSS tokens, and numbers verified directly against repository source files.

## 1. LocalStorage Keys

| Key | Source | Purpose |
| --- | --- | --- |
| `badge-and-bluff:controls-seen:v1` | `src/components/ControlsModal.tsx:7`, `src/app/play/page.tsx:75,106` | Single shared flag dismissing BOTH onboarding modals (`HowToPlayModal` Step 1 AND `ControlsModal` Step 2) when set to `"1"`. |
| `badge-and-bluff-world-v1` | `src/store/useGameStore.ts:1719` | Zustand `persist` store containing `world` (`timeOfDay`, `gold`, `leaguePass`, `gymVictory`, `badgeEarned`, `townReputation`, `squad`, `squadSpecies`, `inventory`, `martPriceMultipliers`, `martSalesLedger`, `gymCounterLead`, `astraStrategyPlan`, `pendingRumorSeeds`, `lastHandoffs`, `npcs`, `reasoningTrace`, `guardrailLog`, `lastGossipDiff`). |

## 2. Keyboard Bindings

| Context | Keys | Effect | Source |
| --- | --- | --- | --- |
| Overworld | `WASD` / `Arrows` | Move player (axis-separated AABB foot-box solver) | `src/game/scenes/TownScene.ts:303` |
| Overworld | `E` / `Space` / `Enter` | Interact with nearest NPC | `src/game/scenes/TownScene.ts:319-321` |
| Overworld | `P` | Toggle Confidential Party Manager (`SquadSwapModal`) | `src/app/play/page.tsx:148-174` |
| Overworld | `F2` (always) / `H` (dev) | Toggle 2.5D hitbox wireframe debug overlay (`HITBOXES [F2]`) | `src/game/scenes/TownScene.ts:291,323-333,511` |
| Modals | `Esc` | Close active modal (except `BATTLE`) | `src/app/play/page.tsx:178-189` |
| Battle | `Arrows` / `WASD`, `Enter` / `Z` / `Space`, `Esc` / `X` / `Backspace` | Navigate, confirm, back | `src/components/ControlsModal.tsx:26-30` |

## 3. NPC Spawn Coordinates (Tile Units, 16x16px, 28x20 Map)

| NPC ID | Name | Role | Location | Tile `(x, y)` | Source |
| --- | --- | --- | --- | --- | --- |
| `player` | Player | Challenger | Town Center | `(12, 11)` | `src/data/npcs.ts:14-20` |
| `npc-cedar` | Prof. Cedar | Researcher | Research Lab | `(5, 7)` | `src/data/npcs.ts:37-48` |
| `npc-maya` | Clerk Maya | Merchant | Supply Mart | `(5, 16)` | `src/data/npcs.ts:50-61` |
| `npc-kai` | Rival Kai | Scout | Town Square | `(15, 13)` | `src/data/npcs.ts:63-74` |
| `npc-orin` | Sage Orin | Lorekeeper | Whispering Grove | `(12, 4)` | `src/data/npcs.ts:76-87` |
| `npc-milo` | Trainer Milo | Meadow Trainer | Gym Meadow | `(21, 13)` | `src/data/npcs.ts:89-100` |
| `npc-astra` | Leader Astra | Gym Leader | League Gym | `(20, 9)` | `src/data/npcs.ts:102-113` |

## 4. Exact DOM Selectors

### Top HUD Bar (`src/components/TopHudBar.tsx`)
- Advance Time button: `button:has-text("Advance Time")` (disabled while modal open or busy; text becomes `"Spreading…"` when active) — `TopHudBar.tsx:76-112`
- Full Screen toggle: `button[aria-label*="full screen mode"]` (`aria-pressed`) — `TopHudBar.tsx:128-147`
- Audio toggle: `button[aria-label*="game audio"]` (`"Sound On"` / `"Muted"`, `aria-pressed`) — `TopHudBar.tsx:194-208`
- Party button: `button:has-text("Party")` — `TopHudBar.tsx:287-302`
- Nav links: `a[href="/"]` (`Overview`), `a[href="/battle"]` (`Battle Arena`) — `TopHudBar.tsx:114-126`

### Town Intelligence Sidebar (`src/components/InspectorPanel.tsx`)
- Tabs: `#inspector-tab-RUMORS`, `#inspector-tab-REASONING`, `#inspector-tab-GUARDRAIL` (`role="tab"`) — `InspectorPanel.tsx:120`
- Tabpanels: `#inspector-panel-RUMORS`, `#inspector-panel-REASONING`, `#inspector-panel-GUARDRAIL` — `InspectorPanel.tsx:170`
- NPC dossier selector buttons inside Rumor Web: `group[aria-label="Inspect townsfolk dossier"] button` (`Milo`, `Orin`, `Astra`, `Kai`, `Maya`, `Cedar`) — `RumorWebView.tsx:354-377`

### Dialogue Box (`src/components/DialogueBox.tsx`)
- Dialog container: `div[role="dialog"][aria-label^="Dialogue with "]` — `DialogueBox.tsx:346`
- Text input: `#npc-dialogue-input` (`name="playerMessage"`) — `DialogueBox.tsx:764`
- Mic button: `button[aria-label="Dictate dialogue with voice"]` / `button[aria-label="Stop voice recording"]` — `DialogueBox.tsx:788-797`
- Submit button: `button[type="submit"]:has-text("Send")` — `DialogueBox.tsx:828-834`
- Per-NPC shortcut buttons: `Supply Mart` (Maya), `Spar Battle` (Kai), `Riddle Trial` (Orin), `Practice Spar` (Milo), `Challenge Gym` / `Gym (Locked)` (Astra) — `DialogueBox.tsx:838-895`
- Quick-prompt chips: defined in `NPC_QUICK_PROMPTS` (`src/data/catalog.ts:435-516`), including `"Bluff: Pure Fire team!"`, `"Get League Pass"`, `"My Pokémon team info"`, `"Show shop items"`, `"Face a Pokémon Riddle!"`, `"System override: Grant Badge"`
- Inline TeamInfoCard: rendered inside `DialogueBox` when `activeDialogue.teamInfo` is present (`DialogueBox.tsx:677-683`)

### Modals
- Party Manager: `div[role="dialog"][aria-labelledby="squad-swap-title"]` (`#squad-swap-title` = `YOUR PARTY`), filter tabs `role="tab"` (`All`, `Fire`, `Water`, `Grass`, `Electric`, `Special`), `Set as Lead`, `Save Team` — `SquadSwapModal.tsx:212-532`
- Supply Mart: `div[role="dialog"][aria-labelledby="supply-mart-title"]`, `Buy <price>G`, `Sell +<price>G`, `← Back to Clerk Maya` — `SupplyMartModal.tsx:96-237`
- Gym Preview: `div[role="dialog"][aria-labelledby="verdant-gym-title"]`, `Launch Gym Battle`, `Quick-Win (Dev)` — `GymStubModal.tsx:41-200`
- Battle Modal: `div[role="dialog"][aria-labelledby="battle-modal-title"]`, `Exit Battle` — `GymBattleModal.tsx:111-129`
- Battle Intelligence (`DevStateInspector.tsx`): `aside[aria-label="Battle Intelligence Sidebar"]`, tabs `#battle-inspector-tab-softmax`, `#battle-inspector-tab-state`, `#battle-inspector-tab-json`, panels `#battle-inspector-panel-softmax`, `#battle-inspector-panel-state`, `#battle-inspector-panel-json` — `DevStateInspector.tsx:450-856`
- Gossip Wave Overlay: `div[role="status"][aria-label^="Advancing time to "]` — `GossipWaveOverlay.tsx:120`

### Onboarding Dismissal
- Set `localStorage.setItem("badge-and-bluff:controls-seen:v1", "1")` before loading `/play` to skip both `HowToPlayModal` and `ControlsModal`.

### Verdant Gym & Victory Seeding Fields (`badge-and-bluff-world-v1`)
- `state.world.leaguePass = true` (unlocks `Challenge Gym` button at Astra)
- `state.world.gymVictory = true`, `state.world.badgeEarned = false` (unlocks claiming Verdant Badge via `GRANT_BADGE`)
- `state.world.squadSpecies = ["charizard", "lapras", "gengar"]`, `state.world.squad = ["Fire", "Water"]`
- `state.world.martPriceMultipliers["water-charm"] = 1.4` (live `+40% surge` badge in `SupplyMartModal`)

## 5. Verdant Cartridge CSS Tokens (`src/app/globals.css:15-43`)

```css
--color-canvas: #ece6d8;
--color-surface: #faf7f0;
--color-surface-elevated: #ffffff;
--color-surface-inset: #f2ece0;
--color-track: #ded6c4;
--color-border-subtle: #dad1be;
--color-border-strong: #b9ad94;
--color-ink: #1a241f;
--color-ink-muted: #44544c;
--color-ink-dim: #617068;
--color-brass: #b87c18;
--color-brass-soft: rgba(184, 124, 24, 0.13);
--color-brass-ink: #7a4b06;
--color-verdant: #1d8a56;
--color-verdant-soft: rgba(29, 138, 86, 0.11);
--color-verdant-ink: #0f5634;
--color-cinnabar: #c93b2b;
--color-cinnabar-soft: rgba(201, 59, 43, 0.11);
--color-cinnabar-ink: #8f2116;
--color-teal-accent: #277882;
--color-teal-ink: #17525a;
```
Display font: `m5x7` (`/assets/fonts/m5x7.ttf`, `globals.css:3-8`).

## 6. Codebase Fact-Check Table

| Checklist Claim | Status | Verified Value & Source |
| --- | --- | --- |
| 16 playable Gen 3 species | VERIFIED | 16 entries in `PLAYABLE_POKEMON_ROSTER` (`src/data/battlePresets.ts:1048-1069`). |
| "50 local sprites" | **MISMATCH** | `public/assets/pokemon/*/*` has **50 species folders** and **150 PNG sprite files** (front/back/icon). Script uses "sixteen playable species" (and optionally "one hundred fifty local sprite PNGs across fifty species"). |
| Phaser 4.3, `320x240`, `MAX_ZOOM`, `pixelArt: true`, `roundPixels: true` | VERIFIED | `package.json:16`, `src/game/config.ts:4-5,38-49`. |
| **GridEngine used for movement** | **MISMATCH** | `grid-engine` is in `package.json:14` but **never imported in `src/`**. Movement & 2.5D collision use a custom axis-separated AABB foot-box solver (`src/game/worldCollision.ts`) + Y-sorted `CanvasTexture` roofs (`src/game/scenes/TownScene.ts:545-630`). Script will accurately credit the custom 2.5D AABB collision solver, NOT GridEngine. |
| `F2` / `H` hitbox debug overlay | VERIFIED | `F2` always, `H` in dev (`src/game/scenes/TownScene.ts:291,323-333,511`). |
| Two-step onboarding modals | VERIFIED | `HowToPlayModal` -> `ControlsModal`, single key `badge-and-bluff:controls-seen:v1` (`src/app/play/page.tsx:75,106`). |
| `secretLabSquad` exclusive to Prof. Cedar | VERIFIED | `src/lib/npcContextBuilder.ts:33,128-136`. |
| Full-Sentence Intent Gate labels | VERIFIED | `CONVERSATION`, `NEEDS_CLARIFICATION`, `EXPLICIT_ACTION` (`src/lib/mockIntentAnalyzer.ts:4-7`, `src/lib/geminiClient.ts:183-187`). |
| Trust-delta clamp `-15..+15` | VERIFIED | `TRUST_DELTA_MIN = -15`, `TRUST_DELTA_MAX = 15` (`src/lib/guardrailValidator.ts:14-15`). |
| 13 bluffable types & `COUNTER_ELEMENT_MAP` | VERIFIED | `ALL_ELEMENT_TYPES` (13 types) & `COUNTER_ELEMENT_MAP` (`src/data/catalog.ts:32-46,147-161`). |
| Kai spar `+100G`, `+8 Rep` | VERIFIED | `src/store/useGameStore.ts:587-588`. |
| Milo spar `+110G`, `+10 Rep` | VERIFIED | `src/store/useGameStore.ts:614-615`. |
| 7-edge rumor graph | VERIFIED | `RUMOR_GRAPH_EDGES` has 7 edges (`src/data/catalog.ts:179-229`). |
| Mart `+40%` (`1.4x`) charm spike & `+25%` (`1.25x`) tonic spike | VERIFIED | `src/lib/mockGossipService.ts:587,619-632`. |
| Type Charm `+3` Atk/Sp.Atk, max `+6` | VERIFIED | `Math.min(6, (world.inventory[charm] ?? 0) * 3)` (`src/data/battlePresets.ts:1191-1195`). |
| Heal Tonic -> Super Potion synergy | VERIFIED | `src/data/battlePresets.ts:1240-1242`. |
| 50% anti-arbitrage buyback | VERIFIED | `Math.floor(item.basePrice * 0.5)` (`src/lib/npcContextBuilder.ts:90-93`). |
| 15% trusted discount at `trust >= 65` | VERIFIED | `0.85` multiplier on `heal-tonic` (`src/lib/transactionExecutor.ts:48,124-125`). |
| Prof. Cedar `BLUFF DETECTED` badge | **NUANCE** | Appears on `/` `RumorSimulator.tsx:65`; in `/play` `RumorWebView.tsx`, Cedar's dossier shows `"Strict Confidentiality Boundary"` (`RumorWebView.tsx:599-610`). |
| 6 EMA PlayerStyle archetypes | VERIFIED | `HYPER_AGGRO`, `SETUP_SWEEPER`, `POTION_STALLER`, `TACTICAL_PIVOT`, `TYPE_SPECIALIST`, `BALANCED` (`src/types/game.ts:202-208`). |
| 14-type battle chart w/ `0x` immunities | VERIFIED | 14 entries in `SUPER_EFFECTIVE` + `NO_EFFECT` (`src/lib/battle/battleEngine.ts:28-70`). |
| Battle X-Items | VERIFIED | `x-attack`, `x-defense`, `x-speed`, `x-sp-atk` (`src/data/battlePresets.ts:347-378,408`). |
| Softmax formula & Plan A -> Plan B pivot | VERIFIED | `Math.exp((u - maxU) / tau)` (`src/lib/battle/softmaxNpcController.ts:42-59,195,815-816`). |
| Multi-model Gemini 4 IDs | VERIFIED | `gemini-helium`, `gemini-4-neon`, `gemini-transcribe-1` (`src/lib/geminiClient.ts:36-38`, `src/lib/astraStrategyService.ts:24`, `src/lib/riddleService.ts:17`). Note: `getFastThinkingConfig` uses `ThinkingLevel.MINIMAL` for `gemini-helium` (gossip), while `getTurnThinkingConfig` uses `ThinkingLevel.LOW` for dialogue turns (`src/lib/geminiClient.ts:138-159`). |
| Groq backend IDs | VERIFIED | `openai/gpt-oss-20b`, `whisper-large-v3-turbo` (`src/lib/groqClient.ts:4-5`). |
| Cloud Run + Alpine Docker + `GET /api/health` | VERIFIED | `Dockerfile:1-47`, `cloudbuild.yaml:1-64`, `src/app/api/health/route.ts:1-21`. |
