# Graph Report - gemini_sprint_4  (2026-12-19)

## Corpus Check
- 127 files · ~75,935 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .tsbuildinfo 1)

## Summary
- 540 nodes · 854 edges · 40 communities (28 shown, 12 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 45 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- React UI & Modals
- World Data & GridEngine
- React Perf Reference (Core)
- Phaser 4 Skills & Rules
- Next.js Package & Config
- Battle Engine & Guardrails
- React Rules Taxonomy
- Phaser TownScene Logic
- React Re-render Reference
- React Best Practices Meta
- Derived State & Transitions
- Phase 1 Architecture Plan
- TypeScript Config
- Tailwind v4 Design System
- JS Caching & Hydration
- Async Waterfall Elimination
- Typed EventBus
- Asset Credits & Fonts
- Phase 1 Asset & Phaser Rules
- Array Iteration & Immutability
- RegExp, SVG & JSX Hoisting
- Resource Hints & Scripts
- Deferred Reads & Refs
- Server Actions & after()
- RSC Props Serialization
- Static I/O & Request Isolation
- RSC Parallel Fetching
- Loop & Array Combinators
- Conditional & Activity Render
- Cross-Request LRU Cache
- React.cache Deduplication
- SWR Client Deduplication
- DOM Batching & Layout
- Map & Set O(1) Lookups
- Idle Callback Chunking
- SVG Precision Optimization
- Lazy State Initialization
- Top-Level Component Definitions
- PostCSS Config

## God Nodes (most connected - your core abstractions)
1. `Vercel React Best Practices Guide` - 28 edges
2. `useGameStore` - 20 edges
3. `NpcId` - 19 edges
4. `TownScene` - 18 edges
5. `AGENTS.md (Project Rules)` - 18 edges
6. `compilerOptions` - 16 edges
7. `5. Re-render Optimization (MEDIUM)` - 16 edges
8. `7. JavaScript Performance (LOW-MEDIUM)` - 15 edges
9. `React Best Practices README` - 13 edges
10. `EmoteKind` - 12 edges

## Surprising Connections (you probably didn't know these)
- `AGENTS.md (Project Rules)` --references--> `Skill: tailwind-design-system (v4)`  [EXTRACTED]
  AGENTS.md → .agents/skills/tailwind-design-system/SKILL.md
- `AGENTS.md (Project Rules)` --references--> `Skill: tilemaps (Phaser 4.3.0)`  [EXTRACTED]
  AGENTS.md → .agents/skills/tilemaps/SKILL.md
- `AGENTS.md (Project Rules)` --references--> `Skill: animations (Phaser 4.3.0)`  [EXTRACTED]
  AGENTS.md → .agents/skills/animations/SKILL.md
- `AGENTS.md (Project Rules)` --references--> `Skill: audio-and-sound (Phaser 4.3.0)`  [EXTRACTED]
  AGENTS.md → .agents/skills/audio-and-sound/SKILL.md
- `AGENTS.md (Project Rules)` --references--> `Skill: cameras (Phaser 4.3.0)`  [EXTRACTED]
  AGENTS.md → .agents/skills/cameras/SKILL.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Phaser 4 SHUTDOWN Cleanup Pattern for Persistent Emitters** — agents_skills_events_system_skill_shutdown_cleanup, agents_skills_scenes_skill_sceneplugin, agents_skills_scale_and_responsive_skill_scalemanager, agents_skills_audio_and_sound_skill_soundmanager, agents_skills_animations_skill_animationmanager [EXTRACTED 1.00]
- **Tailwind CSS v4 Design System Documentation Suite** — agents_skills_tailwind_design_system_skill_doc, agents_skills_tailwind_design_system_references_details_doc, agents_skills_tailwind_design_system_references_advanced_patterns_doc [EXTRACTED 1.00]
- **Badge & Bluff Open-Licensed Asset Attributions** — credits_scarloxy_mpwsp01, credits_khurdbeen_pixel_emotes, credits_daniel_linssen_m5x7, credits_kenney_interface_sounds [EXTRACTED 1.00]

## Communities (40 total, 12 thin omitted)

### Community 0 - "React UI & Modals"
Cohesion: 0.10
Nodes (35): react, HomePage(), PhaserTown, DialogueBox(), GymStubModal(), InspectorPanel(), TABS, PhaserTown() (+27 more)

### Community 1 - "World Data & GridEngine"
Cohesion: 0.08
Nodes (35): grid-engine@^2.48.0, grid-engine, phaser, FacingDirection, NpcDefinition, NPCS, PLAYER_SPAWN, AUDIO_URLS (+27 more)

### Community 2 - "React Perf Reference (Core)"
Cohesion: 0.05
Nodes (7): 8. Advanced Patterns (LOW), 2. Bundle Size Optimization (CRITICAL), 4. Client-Side Data Fetching (MEDIUM-HIGH), Vercel React Best Practices Reference (v1.0.0), Vercel Fluid Compute, 7. JavaScript Performance (LOW-MEDIUM), 3. Server-Side Performance (HIGH)

### Community 3 - "Phaser 4 Skills & Rules"
Cohesion: 0.07
Nodes (39): AGENTS.md (Project Rules), AnimationManager (this.anims), AnimationState (sprite.anims), Skill: animations (Phaser 4.3.0), Skill: audio-and-sound (Phaser 4.3.0), SoundManager (this.sound), Spatial Audio (PannerNode), CameraManager (this.cameras) (+31 more)

### Community 4 - "Next.js Package & Config"
Cohesion: 0.07
Nodes (31): dependencies, next@^15.3.0, phaser@4.3.0, react@^19.0.0, react-dom@^19.0.0, zustand@^5.0.0, devDependencies, tailwindcss@^4.1.0 (+23 more)

### Community 5 - "Battle Engine & Guardrails"
Cohesion: 0.12
Nodes (33): COUNTER_ELEMENT_MAP, ELEMENT_TO_CHARM_ID, RumorGraphEdge, NpcId, AUDIO_KEYS, AudioKey, EmoteKind, ACTION_RULES (+25 more)

### Community 6 - "React Rules Taxonomy"
Cohesion: 0.13
Nodes (32): Advanced Patterns (advanced), Eliminating Waterfalls (async), Bundle Size Optimization (bundle), Client-Side Data Fetching (client), JavaScript Performance (js), Rendering Performance (rendering), Re-render Optimization (rerender), Server-Side Performance (server) (+24 more)

### Community 7 - "Phaser TownScene Logic"
Cohesion: 0.11
Nodes (9): getOppositeDirection(), TownScene, onAudioPlay(), onGossipWave(), onModalClose(), onModalOpen(), onTriggerEmote(), getTargetDirection() (+1 more)

### Community 8 - "React Re-render Reference"
Cohesion: 0.08
Nodes (3): 5. Re-render Optimization (MEDIUM), React Compiler, 6. Rendering Performance (MEDIUM)

### Community 9 - "React Best Practices Meta"
Cohesion: 0.11
Nodes (23): React Best Practices README, Rule Impact Levels, metadata.json, pnpm build, pnpm dev, pnpm extract-tests, pnpm validate, REFERENCE.md (Compiled Output) (+15 more)

### Community 10 - "Derived State & Transitions"
Cohesion: 0.08
Nodes (23): Use useTransition Over Manual Loading States, useTransition Hook (isPending, startTransition), Narrow Effect Dependencies, Primitive useEffect Dependencies, Boolean Derived State Subscription (useMediaQuery), Subscribe to Derived State, Calculate Derived State During Rendering, Deriving State During Render (no redundant useEffect/useState) (+15 more)

### Community 11 - "Phase 1 Architecture Plan"
Cohesion: 0.13
Nodes (19): Deterministic Battle Engine (src/engine/battleEngine.ts), BattleModal Component, Clerk Maya (Supply Mart NPC), DialogueModal Component, EventBus (src/game/EventBus.ts), grid-engine Scene Plugin, Guardrail Log & Jailbreak Block Demo, InspectorPanel Component (35% Right Pane) (+11 more)

### Community 12 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 13 - "Tailwind v4 Design System"
Cohesion: 0.22
Nodes (9): Tailwind Design System: Advanced Patterns, Native CSS Animations & @starting-style (v4), Dark Mode ThemeProvider (React + v4), Tailwind v3-to-v4 Migration Checklist, cn() Utility (clsx + tailwind-merge), CVA & React 19 Compound/Form/Grid Components, Tailwind Design System: Detailed Patterns, Skill: tailwind-design-system (v4) (+1 more)

### Community 14 - "JS Caching & Hydration"
Cohesion: 0.25
Nodes (8): Module-Level Map Cache, Cache Repeated Function Calls, Cache Property Access in Loops, Storage Cache Invalidation on External Changes, Cache Storage API Calls, Synchronous Inline Script Before Hydration, Prevent Hydration Mismatch Without Flickering, Suppress Expected Hydration Mismatches

### Community 17 - "Asset Credits & Fonts"
Cohesion: 0.40
Nodes (5): Daniel Linssen m5x7 Pixel Font, CREDITS.md (Badge & Bluff Attributions), Kenney Interface Sounds 1.0 (CC0), khurdbeen Pixel Emotes & Speech Bubbles (CC0), scarloxy MPWSP01 Starter Pack

### Community 18 - "Phase 1 Asset & Phaser Rules"
Cohesion: 0.40
Nodes (4): Asset Mapping (assets/ to public/assets/), Badge & Bluff Phase 1 Static UI & Phaser Overworld Plan, Phaser 4.3.0 Compliance Rules, PreloadScene (src/game/scenes/PreloadScene.ts)

### Community 19 - "Array Iteration & Immutability"
Cohesion: 0.50
Nodes (4): Early Return from Functions, Early Length Check for Array Comparisons, Immutable Array Methods (toSorted, toReversed, toSpliced, with), Use toSorted() Instead of sort() for Immutability

### Community 20 - "RegExp, SVG & JSX Hoisting"
Cohesion: 0.50
Nodes (3): Hoist RegExp Creation, Animate SVG Wrapper Instead of SVG Element, Hoist Static JSX Elements

### Community 21 - "Resource Hints & Scripts"
Cohesion: 0.50
Nodes (4): Use React DOM Resource Hints, React DOM Resource Preloading APIs (prefetchDNS, preconnect, preload, preloadModule, preinit, preinitModule), Use defer or async on Script Tags, next/script Component (strategy prop)

### Community 22 - "Deferred Reads & Refs"
Cohesion: 0.50
Nodes (4): Defer State Reads to Usage Point, On-Demand Dynamic State Reads (avoiding useSearchParams/localStorage subscriptions), Use useRef for Transient Values, useRef for High-Frequency Transient Values

### Community 23 - "Server Actions & after()"
Cohesion: 0.50
Nodes (4): Use after() for Non-Blocking Operations, next/server after() API, Authenticate Server Actions Like API Routes, Server Action Authentication, Authorization, and Input Validation (zod)

### Community 24 - "RSC Props Serialization"
Cohesion: 0.50
Nodes (4): Avoid Duplicate Serialization in RSC Props, RSC Reference-Based Deduplication, Minimal Server-to-Client Props Serialization, Minimize Serialization at RSC Boundaries

### Community 25 - "Static I/O & Request Isolation"
Cohesion: 0.50
Nodes (3): Hoist Static I/O to Module Level, Module-Level Static Asset Caching, Avoid Shared Module State for Request Data

### Community 26 - "RSC Parallel Fetching"
Cohesion: 0.50
Nodes (4): RSC Sibling Composition Parallelization, Parallel Data Fetching with Component Composition, Per-Item Promise Chaining, Parallel Nested Data Fetching

### Community 27 - "Loop & Array Combinators"
Cohesion: 0.67
Nodes (3): Combine Multiple Array Iterations, Use flatMap to Map and Filter in One Pass, Use Loop for Min/Max Instead of Sort

### Community 28 - "Conditional & Activity Render"
Cohesion: 0.67
Nodes (3): Use Activity Component for Show/Hide, Use Explicit Conditional Rendering, CSS content-visibility for Long Lists

### Community 29 - "Cross-Request LRU Cache"
Cohesion: 0.67
Nodes (3): Cross-Request LRU Caching, LRUCache (lru-cache) for Cross-Request Caching, React.cache() Per-Request Caching

## Knowledge Gaps
- **100 isolated node(s):** `scarloxy MPWSP01 Starter Pack`, `khurdbeen Pixel Emotes & Speech Bubbles (CC0)`, `Daniel Linssen m5x7 Pixel Font`, `Kenney Interface Sounds 1.0 (CC0)`, `AnimationManager (this.anims)` (+95 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 218 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TownScene` connect `Phaser TownScene Logic` to `React UI & Modals`, `World Data & GridEngine`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **What connects `scarloxy MPWSP01 Starter Pack`, `khurdbeen Pixel Emotes & Speech Bubbles (CC0)`, `Daniel Linssen m5x7 Pixel Font` to the rest of the system?**
  _100 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `React UI & Modals` be split into smaller, more focused modules?**
  _Cohesion score 0.0988235294117647 - nodes in this community are weakly interconnected._
- **Why does `Vercel React Best Practices Reference (v1.0.0)` connect `React Perf Reference (Core)` to `React Re-render Reference`, `Async Waterfall Elimination`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `World Data & GridEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.07632850241545894 - nodes in this community are weakly interconnected._
- **Why does `NpcId` connect `Battle Engine & Guardrails` to `React UI & Modals`, `World Data & GridEngine`, `Phaser TownScene Logic`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `React Perf Reference (Core)` be split into smaller, more focused modules?**
  _Cohesion score 0.05454545454545454 - nodes in this community are weakly interconnected._