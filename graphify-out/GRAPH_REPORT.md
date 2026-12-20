# Graph Report - gemini_sprint_4  (2026-12-20)

## Corpus Check
- 267 files · ~323,102 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .cmd 1, .example 1)

## Summary
- 2730 nodes · 5859 edges · 135 communities (114 shown, 21 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 149 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1149f4f5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useGameStore.ts
- TownScene.ts
- 3. Server-Side Performance (HIGH)
- Phaser 4 Skills & Rules
- Next.js Package & Config
- catalog.ts
- React Rules Taxonomy
- Phaser TownScene Logic
- React Re-render Reference
- React Best Practices Meta
- Derived State & Transitions
- Phase 1 Architecture Plan
- TypeScript Config
- live-browser.js
- JS Caching & Hydration
- Async Waterfall Elimination
- Typed EventBus
- Badge & Bluff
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
- battlePresets.ts
- 7. JavaScript Performance (LOW-MEDIUM)
- 2. Bundle Size Optimization (CRITICAL)
- Vercel React Best Practices Reference (v1.0.0)
- 8. Advanced Patterns (LOW)
- renderDesignVisual
- modern-screenshot.umd.js
- connectSSE
- connectSSE
- updatePendingCounter
- el
- resolveLiveInjectionAnchor
- mockGossipService.ts
- Handle `generate`
- generate_video.py
- riddleService.ts
- Gemini API Development Skill
- live.md
- useGameStore
- new-work.md
- Rules
- npcController.ts
- environment
- createLiveBrowserDomHelpers
- DevStateInspector.tsx
- animate.md
- onboard.md
- Gemini Live API Development Skill
- initPageChat
- The Toolkit
- generate.md
- BattleArena.tsx
- createLiveBrowserSessionState
- astraStrategyService.ts
- substitutions
- initGlobalBar
- clarify.md
- adapt.md
- Generate Report
- useBattleStore.ts
- critique.md
- Android platform
- mountSvelteComponentVariant
- Migration Checklist
- Cloud Run Basics
- document.md
- 6. Rendering Performance (MEDIUM)
- Generate Combined Critique Report
- Simplify the Design
- Hardening Dimensions
- FireRedBattleView.tsx
- DialogueBox.tsx
- Nielsen's 10 Heuristics
- quieter.md
- Visualize: Direction Comps & Asset Production
- optimize.md
- Cognitive Load Assessment
- Common Cognitive Load Violations
- Shape
- layout.md
- New visual work
- iOS platform
- Genie 4 Interactive World Skill
- Persona-Based Design Testing
- Impeccable Asset Producer
- Init flow
- app/page.tsx
- Cloud Run Networking Best Practices and Cost Optimization
- useBattleStore.ts
- Impeccable Manual Edit Applier
- Gemini embeddings and RAG skill
- Prompting Gemini Omni 1.2 Flash
- live-browser-ignores.js
- gemini-api-cli/SKILL.md
- cloud-run-basics/SKILL.md
- transactionExecutor.ts
- Command guidance
- Cloud Run IAM & Security
- Cloud Run CLI
- Getting Started
- Deploying Badge & Bluff to Google Cloud Run
- audit.native.md
- Impeccable Finish Reviewer
- Cloud Run Core Concepts
- impeccable/SKILL.md
- next
- Terraform
- syncPageChatFocus
- typeset.md
- Use Direct VPC egress for faster network egress throughput
- deploy-cloud-run.sh
- Extract Flow
- CREDITS.md (Badge & Bluff Attributions)
- onAnnotDown

## God Nodes (most connected - your core abstractions)
1. `NpcId` - 50 edges
2. `useGameStore` - 43 edges
3. `connectSSE()` - 38 edges
4. `setLiveState()` - 34 edges
5. `resumeSession()` - 33 edges
6. `showToast()` - 33 edges
7. `initGlobalBar()` - 30 edges
8. `el()` - 29 edges
9. `WorldState` - 28 edges
10. `handleKeyDown()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Key Features` --references--> `NpcContextPacket`  [INFERRED]
  README.md → src/lib/npcContextBuilder.ts
- `Dialogue Bluffs, Battle Scouting & Mart Sales` --references--> `PlayerBattleProfile`  [INFERRED]
  README.md → src/types/game.ts
- `Player Style Profiler & Archetypes` --references--> `PlayerBattleProfile`  [INFERRED]
  README.md → src/types/game.ts
- `PlanarEdgeGeometry` --references--> `NpcId`  [EXTRACTED]
  src/components/inspector/RumorWebView.tsx → src/data/npcs.ts
- `TranscribeRequestBody` --references--> `NpcId`  [EXTRACTED]
  src/app/api/transcribe/route.ts → src/data/npcs.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Badge & Bluff Open-Licensed Asset Attributions** — credits_scarloxy_mpwsp01, credits_khurdbeen_pixel_emotes, credits_daniel_linssen_m5x7, credits_kenney_interface_sounds [EXTRACTED 1.00]
- **Phaser 4 SHUTDOWN Cleanup Pattern for Persistent Emitters** — agents_skills_events_system_skill_shutdown_cleanup, agents_skills_scenes_skill_sceneplugin, agents_skills_scale_and_responsive_skill_scalemanager, agents_skills_audio_and_sound_skill_soundmanager, agents_skills_animations_skill_animationmanager [EXTRACTED 1.00]
- **Tailwind CSS v4 Design System Documentation Suite** — agents_skills_tailwind_design_system_skill_doc, agents_skills_tailwind_design_system_references_details_doc, agents_skills_tailwind_design_system_references_advanced_patterns_doc [EXTRACTED 1.00]

## Communities (135 total, 21 thin omitted)

### Community 0 - "useGameStore.ts"
Cohesion: 0.09
Nodes (45): @google/genai, PlanarNodeLayout, CanonicalActionId, dispatchNpcActionToUi(), formatAllowedActionsForPrompt(), getActionsForNpc(), getGeminiFunctionDeclarationsForNpc(), ITEM_ID_ENUM (+37 more)

### Community 1 - "TownScene.ts"
Cohesion: 0.08
Nodes (33): phaser@4.3.0, phaser, FacingDirection, NpcDefinition, NPCS, PLAYER_SPAWN, AUDIO_URLS, CHARACTER_FRAME_SIZE (+25 more)

### Community 3 - "Phaser 4 Skills & Rules"
Cohesion: 0.09
Nodes (48): AGENTS.md (Project Rules), AnimationManager (this.anims), AnimationState (sprite.anims), Skill: animations (Phaser 4.3.0), Skill: audio-and-sound (Phaser 4.3.0), SoundManager (this.sound), Spatial Audio (PannerNode), CameraManager (this.cameras) (+40 more)

### Community 4 - "Next.js Package & Config"
Cohesion: 0.08
Nodes (31): dependencies, @google/genai@^3.12.0, grid-engine@^2.48.0, next@^15.3.0, react@^19.0.0, react-dom@^19.0.0, zustand@^5.0.0, devDependencies (+23 more)

### Community 5 - "catalog.ts"
Cohesion: 0.11
Nodes (37): GuardrailsView(), GuardrailsViewProps, classifyHandoffForGraph(), ELEMENT_STYLES, ElementVisualStyle, formatActionName(), formatArchetype(), formatDiffField() (+29 more)

### Community 6 - "React Rules Taxonomy"
Cohesion: 0.13
Nodes (32): Advanced Patterns (advanced), Eliminating Waterfalls (async), Bundle Size Optimization (bundle), Client-Side Data Fetching (client), JavaScript Performance (js), Rendering Performance (rendering), Re-render Optimization (rerender), Server-Side Performance (server) (+24 more)

### Community 7 - "Phaser TownScene Logic"
Cohesion: 0.08
Nodes (16): directionToFacing(), getOppositeDirection(), TownScene, isSoundManagerReady(), onAudioPlay(), onGossipWave(), onModalClose(), onModalOpen() (+8 more)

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

### Community 13 - "live-browser.js"
Cohesion: 0.03
Nodes (139): absolutizeUrls(), addManualContextText(), applyEditing(), applyGlobalBarLabelState(), applyParamDefaults(), applyParamValue(), applyPlaceholderSizingStyles(), applySavedParamValues() (+131 more)

### Community 14 - "JS Caching & Hydration"
Cohesion: 0.25
Nodes (8): Module-Level Map Cache, Cache Repeated Function Calls, Cache Property Access in Loops, Storage Cache Invalidation on External Changes, Cache Storage API Calls, Synchronous Inline Script Before Hydration, Prevent Hydration Mismatch Without Flickering, Suppress Expected Hydration Mismatches

### Community 17 - "Badge & Bluff"
Cohesion: 0.06
Nodes (35): 16-Pokémon Roster & Party Manager, 1. Install Dependencies, 2. Configure Environment Variables, 3. Run the Development Server, Available Scripts, Badge & Bluff, Canonical Action Registry & Guardrail Validator, Confidential Pokémon Party Manager (`P`) (+27 more)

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

### Community 40 - "battlePresets.ts"
Cohesion: 0.10
Nodes (48): ASTRA_ACE_ALTERNATIVES, ASTRA_PIVOT_ALTERNATIVES, buildAdaptiveNpcBag(), buildAstraGymBag(), buildAstraGymParty(), buildBulbasaur(), buildCharizard(), buildDeterministicAstraStrategyPlan() (+40 more)

### Community 45 - "renderDesignVisual"
Cohesion: 0.07
Nodes (40): buildCollapsible(), buildColorModels(), buildDesignHeader(), buildListHtml(), buildRadiiModels(), buildTypographyModels(), cssSafe(), designEmptyMessage() (+32 more)

### Community 46 - "modern-screenshot.umd.js"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 47 - "connectSSE"
Cohesion: 0.07
Nodes (81): abortSvelteComponentInjection(), applyLiveBarPreference(), applySavedSessionMeta(), cleanup(), clearHandled(), clearMountErrorCard(), clearSession(), closedClipPath() (+73 more)

### Community 48 - "connectSSE"
Cohesion: 0.08
Nodes (60): abandonForeignSession(), abandonSupersededGo(), beginNewLiveConfiguration(), buildInsertPlaceholderSnapshotFromDom(), buildPickedAnchorSnapshot(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure() (+52 more)

### Community 49 - "updatePendingCounter"
Cohesion: 0.11
Nodes (44): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), clearStoredManualApplyState(), declineAgentTargetBusy() (+36 more)

### Community 50 - "el"
Cohesion: 0.08
Nodes (55): actionLabel(), applyConfigureBarChrome(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow() (+47 more)

### Community 51 - "resolveLiveInjectionAnchor"
Cohesion: 0.16
Nodes (19): buildSvelteExpressionTextMap(), buildSveltePropValuesFromLiveElement(), buildSveltePropValuesV2(), cloneWithoutElements(), collectTextNodes(), collectVisibleTexts(), cssEscapeIdent(), elementMatchesOriginalMarkup() (+11 more)

### Community 52 - "mockGossipService.ts"
Cohesion: 0.09
Nodes (34): TownSnapshotStripProps, COUNTER_ELEMENT_MAP, createDefaultPeerTrust(), createInitialMartSalesLedger(), CREATURE_ORDER, CreatureMeta, CREATURES, ELEMENT_TO_CHARM_ID (+26 more)

### Community 53 - "Handle `generate`"
Cohesion: 0.06
Nodes (32): Craft floor, Refuse, Verify, Constraints and failure modes, Flow, /impeccable hooks, Routing, Triage findings (+24 more)

### Community 54 - "generate_video.py"
Cohesion: 0.06
Nodes (32): detect_mime_type(), get_api_key(), main(), sanitize_error(), SanitizedArgumentParser, strip_query_params(), upload_file(), wait_for_active() (+24 more)

### Community 55 - "riddleService.ts"
Cohesion: 0.18
Nodes (17): POST(), RiddleRequestBody, buildVeiledTownHint(), buildFallbackChallenge(), evaluateFallback(), evaluateOpenEndedRiddle(), FALLBACK_RIDDLE_POOL, FallbackRiddleSpec (+9 more)

### Community 56 - "Gemini API Development Skill"
Cohesion: 0.04
Nodes (45): Antigravity Agent, Audio Transcription (Gemini Transcribe 1), Content types (inside `content` array on `model_output` and `user_input` steps), Critical Rules (Always Apply), Current Agents, Current Models (Use These), Current SDKs, Custom Agents (+37 more)

### Community 57 - "live.md"
Cohesion: 0.09
Nodes (21): Apply at system scale, Audit before choosing, Choose a strategy, Contrast and perception, Live-mode signature params, Verify, Visitor mode, Cleanup (+13 more)

### Community 58 - "useGameStore"
Cohesion: 0.08
Nodes (37): react, PhaserTown, PlayPage(), BATTLE_CONTROLS, CONTROLS_SEEN_STORAGE_KEY, ControlsModal(), ControlsModalProps, KeyCap() (+29 more)

### Community 59 - "new-work.md"
Cohesion: 0.07
Nodes (21): Impeccable Documenter, Input Contract, Output Contract, Workflow, Comps, Directions, Operate, Comps (+13 more)

### Community 60 - "Rules"
Cohesion: 0.07
Nodes (25): Accessibility, Animation, Anti-patterns (flag these), Content & Copy, Content Handling, Dark Mode & Theming, Focus States, Forms (+17 more)

### Community 62 - "npcController.ts"
Cohesion: 0.16
Nodes (13): 7-Edge Town Rumor Web, Dialogue Bluffs, Battle Scouting & Mart Sales, Player Style Profiler & Archetypes, Sage Orin's Gemini 4 Riddle Trials, Social Rumor Graph, Riddles & Battle-Style Scouting, createAdaptiveControllerForNpc(), defaultNpcController, INpcController (+5 more)

### Community 63 - "environment"
Cohesion: 0.09
Nodes (21): build, container_name, env_file, environment, image, ports, restart, context (+13 more)

### Community 64 - "createLiveBrowserDomHelpers"
Cohesion: 0.15
Nodes (17): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), own() (+9 more)

### Community 65 - "DevStateInspector.tsx"
Cohesion: 0.18
Nodes (18): CodeIcon(), DevStateInspector(), DevStateInspectorProps, formatBattleActionLabel(), formatReasonTag(), cleanAllCaps(), formatTemperatureLabel(), getActiveStageChips() (+10 more)

### Community 66 - "animate.md"
Cohesion: 0.09
Nodes (20): Accessibility and control, Choose material by meaning, Find the job, Hover, Implement to the runtime, Set the motion thesis, Timing and easing, Verify (+12 more)

### Community 67 - "onboard.md"
Cohesion: 0.09
Nodes (22): Assess Onboarding Needs, Context Over Ceremony, Contextual Help, Design Onboarding Experiences, Documentation & Help, Empty State Design, Feature Discovery & Adoption, Guided Tours & Walkthroughs (+14 more)

### Community 68 - "Gemini Live API Development Skill"
Cohesion: 0.05
Nodes (41): 1. Model Replacements & Routing, 2. Migrating to Gemini Live 1 (`gemini-live-1`) & Live Interactions (`v1beta`), 3. Adopting Gemini Live Duplex 1 (`gemini-live-duplex-1`), 4. Staying on or Migrating to `gemini-4-live` (`BidiGenerateContent`), 5. Migrating to Gemini 4 Live Translate (`gemini-3.5-live-translate-preview` → `gemini-4-live-translate`), 6. Migrating to Gemini Transcribe Live 1 (`gemini-3.5-transcribe-live` → `gemini-transcribe-live-1`), Checklist (`legacy` / `gemini-4-live` → `gemini-live-1`), `gemini-4-live` Background Reasoning Example (`server_content.interaction_status`) (+33 more)

### Community 69 - "initPageChat"
Cohesion: 0.11
Nodes (39): armPageChatForTyping(), buildSteerProcessingDots(), buildSteerQueueHint(), clearSteerAwaitTimer(), collapsePageChat(), expandPageChat(), finishVoiceSession(), focusPageChatInput() (+31 more)

### Community 70 - "The Toolkit"
Cohesion: 0.10
Nodes (20): Animate complex properties, Assess What "Extraordinary" Means Here, For data-heavy interfaces, For functional UI, For performance-critical UI, For visual/marketing surfaces, Implement with Discipline, Interact with the device (+12 more)

### Community 71 - "generate.md"
Cohesion: 0.15
Nodes (11): Step 1: Parse the request, Step 2: Reuse the page, then start, Step 3: Generate, Step 4: Accept and close, append-arrays, append-string, Config drift, Consent prompt (use this phrasing) (+3 more)

### Community 72 - "BattleArena.tsx"
Cohesion: 0.17
Nodes (16): BattleArena(), getVfxSpriteForAttack(), BattleHudCard(), BattleHudCardProps, getHpColor(), STAT_PIP_LABELS, STATUS_BADGE_COLORS, PokeballIcon() (+8 more)

### Community 73 - "createLiveBrowserSessionState"
Cohesion: 0.19
Nodes (17): createLiveBrowserSessionState(), clearHandled(), clearScrollY(), clearSession(), isHandled(), loadSession(), markHandled(), nextCheckpointRevision() (+9 more)

### Community 74 - "astraStrategyService.ts"
Cohesion: 0.08
Nodes (43): AstraStrategyRequestBody, POST(), GossipRequestBody, POST(), POST(), TranscribeRequestBody, TurnRequestBody, RumorWebViewProps (+35 more)

### Community 75 - "substitutions"
Cohesion: 0.10
Nodes (19): images, options, logging, machineType, steps, args, entrypoint, id (+11 more)

### Community 76 - "initGlobalBar"
Cohesion: 0.08
Nodes (43): agentHasWorkInFlight(), agentStatusText(), barPaletteForTheme(), brandMarkSvg(), buildParamsPanel(), clearSteerFocusRecoverTimer(), cursorForInsertAxis(), designPanelCss() (+35 more)

### Community 77 - "clarify.md"
Cohesion: 0.18
Nodes (10): Actions and navigation, Audit the language, Errors and permissions, Forms, Help and instructional text, Loading, empty, and success states, Rewrite by function, Set the message hierarchy (+2 more)

### Community 78 - "adapt.md"
Cohesion: 0.08
Nodes (25): Assess Adaptation Challenge, Breakpoints: Content-Driven, Content Adaptation, Desktop Adaptation (Mobile → Desktop), Detect Input Method, Not Just Screen Size, Email Adaptation (Web → Email), Implement Adaptations, Layout Adaptation Patterns (+17 more)

### Community 79 - "Generate Report"
Cohesion: 0.12
Nodes (15): 1. Accessibility (A11y), 2. Performance, 3. Theming, 4. Responsive Design, 5. Implementation Integrity (CRITICAL), Audit Health Score, Detailed Findings by Severity, Diagnostic Scan (+7 more)

### Community 80 - "useBattleStore.ts"
Cohesion: 0.14
Nodes (30): BattleSfxKey, playBattleSfx(), setBattleAudioMuted(), applyItemEffect(), applyStatStageChange(), calculateDamage(), getActionPriority(), getTypeEffectiveness() (+22 more)

### Community 81 - "critique.md"
Cohesion: 0.13
Nodes (14): Ask the User, Assessment A: Design Review, Assessment B: Detector and Browser Evidence, Assessment Orchestration, Deliver the Report, Hard Invariants, Issue Severity (P0–P3), Persist the Snapshot (+6 more)

### Community 82 - "Android platform"
Cohesion: 0.25
Nodes (8): Android platform, Color & theming, Components & motion, Layout & structure, The Android slop test, Touch targets, Typography, Verifying the build

### Community 83 - "mountSvelteComponentVariant"
Cohesion: 0.09
Nodes (34): acceptedDomAlreadyClean(), applyOriginalAttrsToSvelteAnchor(), clearHandledWrapperReloadStamp(), commitAcceptedSvelteComponentToDom(), commitAcceptedVariantToDom(), componentModuleCandidates(), cyclingCounterText(), cyclingShownVariant() (+26 more)

### Community 84 - "Migration Checklist"
Cohesion: 0.09
Nodes (21): Active Legacy Models (migration recommended), Agent Updates, API Migration: `generateContent` → `Interactions`, API Migration (generateContent → Interactions), Confirm the Migration Scope, Deprecated Models, General-Purpose Model Migrations, Managed Agents (+13 more)

### Community 85 - "Cloud Run Basics"
Cohesion: 0.13
Nodes (15): Cloud Run Basics, Create and execute a Cloud Run job, Deploy a Cloud Run service, Deploy a container image, Deploy a container image to Cloud Run, Deploy a worker pool, Deploy a worker pool from source, Deploy from source code (+7 more)

### Community 86 - "document.md"
Cohesion: 0.15
Nodes (12): Scan mode, Seed mode, Step 1: Find the design assets, Step 2: Auto-extract tokens and stage frontmatter, Step 3: Ask the user for qualitative language, Step 4: Write DESIGN.md, Step 4b: Write `.impeccable/design.json` sidecar (extensions only), Step 5: Confirm and refine (+4 more)

### Community 88 - "Generate Combined Critique Report"
Cohesion: 0.17
Nodes (12): All Findings, Design Health Score, Design Specificity Verdict, Generate Combined Critique Report, Minor Observations, Overall Impression, Persona Red Flags, Priority Issues (+4 more)

### Community 89 - "Simplify the Design"
Cohesion: 0.17
Nodes (11): Assess Current State, Code Simplification, Content Simplification, Document Removed Complexity, Information Architecture, Interaction Simplification, Layout Simplification, Plan Simplification (+3 more)

### Community 90 - "Hardening Dimensions"
Cohesion: 0.17
Nodes (11): Accessibility Resilience, Assess Hardening Needs, Edge Cases & Boundary Conditions, Error Handling, Hardening Dimensions, Input Validation & Sanitization, Internationalization (i18n), Performance Resilience (+3 more)

### Community 91 - "FireRedBattleView.tsx"
Cohesion: 0.13
Nodes (20): BattlePage(), BagOverlay(), BagOverlayProps, renderItemIcon(), BattleArenaProps, CommandPanel(), CommandPanelProps, MAIN_OPTIONS (+12 more)

### Community 92 - "DialogueBox.tsx"
Cohesion: 0.19
Nodes (13): NPC_QUICK_PROMPTS, arrayBufferToBase64(), convertBlobToWav16k(), encodeMonoWav(), isVoiceRecordingSupported(), NATIVE_GEMINI_WEB_MIMES, PREFERRED_MIME_TYPES, RecordedAudioPayload (+5 more)

### Community 93 - "Nielsen's 10 Heuristics"
Cohesion: 0.18
Nodes (11): 10. Help and Documentation, 1. Visibility of System Status, 2. Match Between System and Real World, 3. User Control and Freedom, 4. Consistency and Standards, 5. Error Prevention, 6. Recognition Rather Than Recall, 7. Flexibility and Efficiency of Use (+3 more)

### Community 94 - "quieter.md"
Cohesion: 0.18
Nodes (10): Assess Current State, Color Refinement, Composition Refinement, Motion Reduction, Plan Refinement, Refine the Design, Simplification, Verify Quality (+2 more)

### Community 95 - "Visualize: Direction Comps & Asset Production"
Cohesion: 0.40
Nodes (5): After approval: the comp becomes a spec, Generate three compositional options, One approval point, Plates and provenance, Visualize: Direction Comps & Asset Production

### Community 96 - "optimize.md"
Cohesion: 0.14
Nodes (13): Animation Performance, Assess Performance Issues, Core Web Vitals Optimization, Cumulative Layout Shift (CLS < 0.1), Interaction to Next Paint (INP < 200ms), Largest Contentful Paint (LCP < 2.5s), Loading Performance, Network Optimization (+5 more)

### Community 97 - "Cognitive Load Assessment"
Cohesion: 0.20
Nodes (9): Cognitive Load Assessment, Cognitive Load Checklist, Critique rubric, Extraneous Load: Bad Design, Germane Load: Learning Effort, Heuristics Scoring Guide, Intrinsic Load: The Task Itself, The Working Memory Rule (+1 more)

### Community 98 - "Common Cognitive Load Violations"
Cohesion: 0.22
Nodes (9): 1. The Wall of Options, 2. The Memory Bridge, 3. The Hidden Navigation, 4. The Jargon Barrier, 5. The Visual Noise Floor, 6. The Inconsistent Pattern, 7. The Multi-Task Demand, 8. The Context Switch (+1 more)

### Community 99 - "Shape"
Cohesion: 0.22
Nodes (8): Cadence, Confirm and stop, Phase 1: Discovery interview, Phase 2: Resolve the design direction, Phase 3: Write the brief, Round 1: purpose, people, and outcome, Round 2: material, behavior, and boundaries, Shape

### Community 100 - "layout.md"
Cohesion: 0.09
Nodes (19): Adaptation Strategies, Assess Adaptation Challenge, Implement & Verify, Orientation & foldables, Phone → Tablet (iPad / large screens), Platform → platform (iOS ↔ Android), Web → native (porting a website or web app), /impeccable doctor (+11 more)

### Community 101 - "New visual work"
Cohesion: 0.12
Nodes (17): 1. Decide what is already true, 2. Ask what will change the work, 3. Choose the right amount of invention, 4. Commit the world, 5. Record the decision, 6. Build with full commitment, 7. Inspect and finish, Both paths (+9 more)

### Community 102 - "iOS platform"
Cohesion: 0.22
Nodes (9): Color & materials, Components & controls, iOS platform, Layout & structure, Motion, The iOS slop test, Touch targets, Typography (+1 more)

### Community 103 - "Genie 4 Interactive World Skill"
Cohesion: 0.10
Nodes (19): 1. Backend Endpoint (Node.js / TypeScript), 1. `world_setup` (Mandatory First Client Event), 2. Browser Client (WebRTC Media + DataChannel Controls), 2. `user_action` (Real-Time Controls), 3. Mid-Session `input` Steering & Dialogue, 4. Connection Lifecycle & Errors, Documentation Lookup, Ephemeral Auth Tokens (Browser Security) (+11 more)

### Community 104 - "Persona-Based Design Testing"
Cohesion: 0.25
Nodes (8): 1. Impatient Power User: "Alex", 2. Confused First-Timer: "Jordan", 3. Accessibility-Dependent User: "Sam", 4. Deliberate Stress Tester: "Riley", 5. Distracted Mobile User: "Casey", Persona-Based Design Testing, Project-Specific Personas, Selecting Personas

### Community 105 - "Impeccable Asset Producer"
Cohesion: 0.15
Nodes (11): Act on the receipt, Assemble and review, Plan and asset review, Plan, capture, serve, Core Rule, Decision Comps, Impeccable Asset Producer, Input Contract (+3 more)

### Community 106 - "Init flow"
Cohesion: 0.25
Nodes (8): Completion gate, Init flow, Step 1: Load current state, Step 2: Explore the project, Step 3: Interview for product truth, Step 4: Write PRODUCT.md, Step 5: Record workflow defaults, Step 6: Wrap up or resume

### Community 107 - "app/page.tsx"
Cohesion: 0.06
Nodes (32): ARCHETYPES, COMPARISON_ROWS, FEATURED_POKEMON, HomePage(), NpcShowcaseEntry, SCALABILITY_PILLARS, TONE_BADGE_CLASS, TOWN_NPCS (+24 more)

### Community 108 - "Cloud Run Networking Best Practices and Cost Optimization"
Cohesion: 0.15
Nodes (13): Cloud Run Networking Best Practices and Cost Optimization, Direct VPC Ingress (Worker Pools and Instances), IP address exhaustion strategies, Isolate Outbound Internet Traffic, Monitor IP address usage, Optimize costs, Port exhaustion reduction strategies, Table of Contents (+5 more)

### Community 109 - "useBattleStore.ts"
Cohesion: 0.18
Nodes (17): AppliedItemResult, ItemValidationResult, clonePokemon(), cloneTrainerSnapshot(), getSerializableBattleSnapshot(), SerializableBattleSnapshot, SerializableTrainerSnapshot, BattleStoreState (+9 more)

### Community 110 - "Impeccable Manual Edit Applier"
Cohesion: 0.29
Nodes (6): Checks, Entry Atomicity, Impeccable Manual Edit Applier, Input Contract, Output Contract, Workflow

### Community 111 - "Gemini embeddings and RAG skill"
Cohesion: 0.11
Nodes (16): Create a store, upload a PDF, and query it, File Search reference, Follow-up turns, Import files with metadata and filter retrieval, Batch safely, Choose the right retrieval approach, Chunking and vector operations, Common pitfalls (+8 more)

### Community 112 - "Prompting Gemini Omni 1.2 Flash"
Cohesion: 0.11
Nodes (18): Audio handling in video editing, Available scripts, Binding uploaded images and videos with natural language, Core capabilities, Dependencies and Prerequisites, Gemini Omni Flash Skill, Meta prompting, Prompting Gemini Omni 1.2 Flash (+10 more)

### Community 113 - "live-browser-ignores.js"
Cohesion: 0.52
Nodes (6): globToRegex(), matchesScope(), normalizeIgnoreRule(), normalizeIgnoreValue(), pageCandidates(), resolveDetectIgnores()

### Community 114 - "gemini-api-cli/SKILL.md"
Cohesion: 0.18
Nodes (10): CLI vs SDK, Command structure, Global flags, Input, Install and auth, Managed agents and sandboxes, Media, analysis, and transcription, Multi-turn and structured output (+2 more)

### Community 115 - "cloud-run-basics/SKILL.md"
Cohesion: 0.18
Nodes (5): Usage Attribution, Cloud Run MCP Usage, Endpoint & Authentication, Exposed Tools (Services Only), Setup Instructions

### Community 116 - "transactionExecutor.ts"
Cohesion: 0.13
Nodes (33): POST(), buildPlayerTeamSummary(), SHOP_ITEMS, NPC_KNOWLEDGE_BASE, NpcKnowledgeProfile, AudioKey, generateGeminiTurnProposal(), ACTION_RULES (+25 more)

### Community 117 - "Command guidance"
Cohesion: 0.50
Nodes (3): Command guidance, No-argument routing: the context-aware menu, Workflow questions

### Community 118 - "Cloud Run IAM & Security"
Cohesion: 0.17
Nodes (12): Authenticated (OIDC) Invocation, Best Practices, Cloud Run IAM & Security, Container Security Best Practices, Direct Identity-Aware Proxy (IAP), Important Direct IAP Caveats, Predefined IAM Roles, Public Access (+4 more)

### Community 119 - "Cloud Run CLI"
Cohesion: 0.20
Nodes (10): Basic Syntax, Cloud Run CLI, Cloud Run Instances and Compose, Cloud Run Jobs, Cloud Run Services, Cloud Run Worker Pools, Configuration, Logs, Proxy and Teardown, Environment Variables, Secrets, Resources and Scaling (+2 more)

### Community 120 - "Getting Started"
Cohesion: 0.22
Nodes (8): Cloud Run Client Libraries, Getting Started, Go, Java, Node.js (TypeScript), Python, Source Code Samples, Table of Contents

### Community 121 - "Deploying Badge & Bluff to Google Cloud Run"
Cohesion: 0.22
Nodes (8): 1. Test Locally with Docker, 2. Deploy to Google Cloud Run, Deploying Badge & Bluff to Google Cloud Run, Environment Variables, Files Added for Cloud Run, Option A: Automated script (recommended), Option B: Direct source deploy (`gcloud run deploy --source .`), Option C: Continuous deployment via Cloud Build trigger

### Community 122 - "audit.native.md"
Cohesion: 0.12
Nodes (15): 1. Accessibility (VoiceOver / TalkBack), 2. Performance, 3. Appearance & Theming, 4. Platform Conformance (CRITICAL), 5. Adaptivity, Audit Health Score, Detailed Findings by Severity, Diagnostic Scan (+7 more)

### Community 123 - "Impeccable Finish Reviewer"
Cohesion: 0.29
Nodes (6): Checks, in order, Disposition, Impeccable Finish Reviewer, Input Contract, Output Contract, Verdict Pass

### Community 124 - "Cloud Run Core Concepts"
Cohesion: 0.29
Nodes (6): Autoscaling and Billing Constraints, Choosing a Resource Type, Cloud Run Core Concepts, Container, Sidecar, and GPU Constraints, Deprecations and Migrations, Virtual Private Cloud (VPC) Connectivity

### Community 125 - "impeccable/SKILL.md"
Cohesion: 0.11
Nodes (14): Before you finish, Scope is sovereign, The amplification, The skeleton test, Why it reads flat, Craft (deprecated alias), 1. Establish the system, 2. Gather the evidence (+6 more)

### Community 126 - "next"
Cohesion: 0.13
Nodes (6): next, dynamic, metadata, monoFont, sansFont, viewport

### Community 127 - "Terraform"
Cohesion: 0.29
Nodes (7): Cloud Run Infrastructure as Code, Cloud Run job example, Cloud Run service example, Cloud Run worker pool example, Reference documentation, Terraform, YAML

### Community 128 - "syncPageChatFocus"
Cohesion: 0.23
Nodes (16): attachSteerFocusDebug(), attachSteerFocusGuard(), focusConfigureInput(), focusSteerChat(), isInlineEditActive(), isPageEditableActive(), isPageEditableElement(), notePagePointerDown() (+8 more)

### Community 129 - "typeset.md"
Cohesion: 0.22
Nodes (8): Apply, Line breaks, Live-mode signature params, Optical alignment, Set the system, Two isolated assessments, Verify, Visitor mode

### Community 130 - "Use Direct VPC egress for faster network egress throughput"
Cohesion: 0.50
Nodes (4): Example 1: External traffic to the internet, Example 2: Internal traffic to a Google API, Performance and throughput strategies, Use Direct VPC egress for faster network egress throughput

### Community 132 - "Extract Flow"
Cohesion: 0.25
Nodes (7): Extract Flow, Step 1: Discover the Design System, Step 2: Identify Patterns, Step 3: Plan Extraction, Step 4: Extract & Enrich, Step 5: Migrate, Step 6: Document

### Community 133 - "CREDITS.md (Badge & Bluff Attributions)"
Cohesion: 0.40
Nodes (5): Daniel Linssen m5x7 Pixel Font, CREDITS.md (Badge & Bluff Attributions), Kenney Interface Sounds 1.0 (CC0), khurdbeen Pixel Emotes & Speech Bubbles (CC0), scarloxy MPWSP01 Starter Pack

### Community 135 - "onAnnotDown"
Cohesion: 0.15
Nodes (21): applyPlaceholderDimensions(), beginEditPin(), buildAnnotationsForCapture(), buildPinElement(), cancelEditingPin(), clampPlaceholderSize(), finalizeEditingPin(), initAnnotOverlay() (+13 more)

## Knowledge Gaps
- **100 isolated node(s):** `Vercel / @shuding`, `Daniel Linssen m5x7 Pixel Font`, `Kenney Interface Sounds 1.0 (CC0)`, `khurdbeen Pixel Emotes & Speech Bubbles (CC0)`, `scarloxy MPWSP01 Starter Pack` (+95 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1071 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Badge & Bluff` connect `Badge & Bluff` to `npcController.ts`, `transactionExecutor.ts`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `Vercel / @shuding`, `Daniel Linssen m5x7 Pixel Font`, `Kenney Interface Sounds 1.0 (CC0)` to the rest of the system?**
  _100 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `useGameStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08843537414965986 - nodes in this community are weakly interconnected._
- **Why does `createLiveBrowserDomHelpers()` connect `createLiveBrowserDomHelpers` to `initGlobalBar`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `TownScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.080338266384778 - nodes in this community are weakly interconnected._
- **Why does `NpcId` connect `useGameStore.ts` to `TownScene.ts`, `catalog.ts`, `Phaser TownScene Logic`, `battlePresets.ts`, `mockGossipService.ts`, `useGameStore`, `npcController.ts`, `astraStrategyService.ts`, `FireRedBattleView.tsx`, `transactionExecutor.ts`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `Phaser 4 Skills & Rules` be split into smaller, more focused modules?**
  _Cohesion score 0.08549019607843138 - nodes in this community are weakly interconnected._