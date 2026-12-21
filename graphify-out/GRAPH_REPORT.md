# Graph Report - gemini_sprint_4  (2026-12-21)

## Corpus Check
- 271 files · ~333,792 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 6, .cmd 1, .example 1)

## Summary
- 2820 nodes · 6136 edges · 146 communities (124 shown, 22 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 149 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `aaadff2a`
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
- TownScene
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
- connectSSE
- Handle `generate`
- generate_video.py
- mockTurnService.ts
- Gemini API Development Skill
- live.md
- useGameStore
- layout.md
- Rules
- AdaptiveSoftmaxNpcController
- environment
- createLiveBrowserDomHelpers
- DevStateInspector.tsx
- animate.md
- onboard.md
- Gemini Live API Development Skill
- initPageChat
- The Toolkit
- riddleService.ts
- BattleArena.tsx
- createLiveBrowserSessionState
- geminiClient.ts
- substitutions
- initGlobalBar
- clarify.md
- adapt.md
- Generate Report
- battle.ts
- critique.md
- Android platform
- syncPageChatFocus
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
- Handle `generate`
- optimize.md
- Cognitive Load Assessment
- Common Cognitive Load Violations
- Shape
- typeset.md
- New visual work
- iOS platform
- Genie 4 Interactive World Skill
- Persona-Based Design Testing
- actOnAgentTarget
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
- groqClient.ts
- new-work.md
- Cloud Run Core Concepts
- impeccable/SKILL.md
- layout.tsx
- Terraform
- worldCollision.ts
- .create
- Use Direct VPC egress for faster network egress throughput
- deploy-cloud-run.sh
- onAnnotDown
- scheduleAcceptCleanup
- mountSvelteComponentVariant
- colorize.md
- TownChiptunePlayer
- Extract Flow
- astraStrategyService.ts
- Generate Report
- playerStyleAnalyzer.ts
- Impeccable Asset Producer
- Diagnostic Scan
- scripts
- assetKeys.ts
- generateGeminiTurnProposal

## God Nodes (most connected - your core abstractions)
1. `NpcId` - 50 edges
2. `useGameStore` - 43 edges
3. `connectSSE()` - 38 edges
4. `setLiveState()` - 34 edges
5. `resumeSession()` - 33 edges
6. `showToast()` - 33 edges
7. `buildMockProposal()` - 30 edges
8. `initGlobalBar()` - 30 edges
9. `WorldState` - 29 edges
10. `TownScene` - 29 edges

## Surprising Connections (you probably didn't know these)
- `Key Features` --references--> `NpcContextPacket`  [INFERRED]
  README.md → src/lib/npcContextBuilder.ts
- `Dialogue Bluffs, Battle Scouting & Mart Sales` --references--> `PlayerBattleProfile`  [INFERRED]
  README.md → src/types/game.ts
- `Player Style Profiler & Archetypes` --references--> `PlayerBattleProfile`  [INFERRED]
  README.md → src/types/game.ts
- `ShopItemQuote` --references--> `ItemId`  [EXTRACTED]
  src/lib/npcContextBuilder.ts → src/types/game.ts
- `AstraStrategyRequestBody` --references--> `WorldState`  [EXTRACTED]
  src/app/api/astra-strategy/route.ts → src/types/game.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Badge & Bluff Open-Licensed Asset Attributions** — credits_scarloxy_mpwsp01, credits_khurdbeen_pixel_emotes, credits_daniel_linssen_m5x7, credits_kenney_interface_sounds [EXTRACTED 1.00]
- **Phaser 4 SHUTDOWN Cleanup Pattern for Persistent Emitters** — agents_skills_events_system_skill_shutdown_cleanup, agents_skills_scenes_skill_sceneplugin, agents_skills_scale_and_responsive_skill_scalemanager, agents_skills_audio_and_sound_skill_soundmanager, agents_skills_animations_skill_animationmanager [EXTRACTED 1.00]
- **Tailwind CSS v4 Design System Documentation Suite** — agents_skills_tailwind_design_system_skill_doc, agents_skills_tailwind_design_system_references_details_doc, agents_skills_tailwind_design_system_references_advanced_patterns_doc [EXTRACTED 1.00]

## Communities (146 total, 22 thin omitted)

### Community 0 - "useGameStore.ts"
Cohesion: 0.06
Nodes (54): TurnRequestBody, FireRedBattleViewProps, PlanarEdgeGeometry, PlanarNodeLayout, RumorWebViewProps, ALL_ELEMENT_TYPES, COUNTER_ELEMENT_MAP, CREATURE_ORDER (+46 more)

### Community 1 - "TownScene.ts"
Cohesion: 0.11
Nodes (24): phaser@4.3.0, phaser, FacingDirection, NpcDefinition, NPCS, PLAYER_SPAWN, EMOTE_ANIM_KEYS, EMOTE_KEYS (+16 more)

### Community 3 - "Phaser 4 Skills & Rules"
Cohesion: 0.09
Nodes (48): AGENTS.md (Project Rules), AnimationManager (this.anims), AnimationState (sprite.anims), Skill: animations (Phaser 4.3.0), Skill: audio-and-sound (Phaser 4.3.0), SoundManager (this.sound), Spatial Audio (PannerNode), CameraManager (this.cameras) (+40 more)

### Community 4 - "Next.js Package & Config"
Cohesion: 0.10
Nodes (27): dependencies, @google/genai@^3.12.0, grid-engine@^2.48.0, next@^15.3.0, react@^19.0.0, react-dom@^19.0.0, zustand@^5.0.0, devDependencies (+19 more)

### Community 5 - "catalog.ts"
Cohesion: 0.11
Nodes (38): GuardrailsView(), classifyHandoffForGraph(), ELEMENT_STYLES, ElementVisualStyle, formatActionName(), formatArchetype(), formatDiffField(), formatIntelSource() (+30 more)

### Community 6 - "React Rules Taxonomy"
Cohesion: 0.13
Nodes (32): Advanced Patterns (advanced), Eliminating Waterfalls (async), Bundle Size Optimization (bundle), Client-Side Data Fetching (client), JavaScript Performance (js), Rendering Performance (rendering), Re-render Optimization (rerender), Server-Side Performance (server) (+24 more)

### Community 7 - "TownScene"
Cohesion: 0.11
Nodes (12): getOppositeFacing(), getWalkAnimKey(), TownScene, onAudioPlay(), onGossipWave(), onTriggerEmote(), BuildingDefinition, footToTilePosition() (+4 more)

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
Nodes (127): absolutizeUrls(), addManualContextText(), applyEditing(), applyGlobalBarLabelState(), applyPlaceholderSizingStyles(), averageRgb01(), bindEditBadgeProxy(), bufferToBase64() (+119 more)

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
Cohesion: 0.09
Nodes (50): ASTRA_ACE_ALTERNATIVES, ASTRA_PIVOT_ALTERNATIVES, buildAdaptiveNpcBag(), buildAstraGymBag(), buildAstraGymParty(), buildBulbasaur(), buildCharizard(), buildDeterministicAstraStrategyPlan() (+42 more)

### Community 45 - "renderDesignVisual"
Cohesion: 0.07
Nodes (40): buildCollapsible(), buildColorModels(), buildDesignHeader(), buildListHtml(), buildRadiiModels(), buildTypographyModels(), cssSafe(), designEmptyMessage() (+32 more)

### Community 46 - "modern-screenshot.umd.js"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 47 - "connectSSE"
Cohesion: 0.06
Nodes (75): applyParamDefaults(), applyParamValue(), applyPlaceholderDimensions(), applySavedParamValues(), applySavedSessionMeta(), buildParamsPanel(), clampVariantIndex(), clearHandled() (+67 more)

### Community 48 - "connectSSE"
Cohesion: 0.08
Nodes (70): abortSvelteComponentInjection(), applyLiveBarPreference(), beginNewLiveConfiguration(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure(), cleanup(), cleanupAcceptedSession() (+62 more)

### Community 49 - "updatePendingCounter"
Cohesion: 0.17
Nodes (28): clearStoredManualApplyState(), fetchPendingCount(), handleManualEditActivity(), hidePendingApplyDock(), manualApplyLoadingText(), manualApplyStateKey(), manualEditEventForCurrentPage(), numberOrNull() (+20 more)

### Community 50 - "el"
Cohesion: 0.07
Nodes (56): actionLabel(), applyConfigureBarChrome(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow() (+48 more)

### Community 51 - "resolveLiveInjectionAnchor"
Cohesion: 0.16
Nodes (19): buildSvelteExpressionTextMap(), buildSveltePropValuesFromLiveElement(), buildSveltePropValuesV2(), cloneWithoutElements(), collectTextNodes(), collectVisibleTexts(), cssEscapeIdent(), elementMatchesOriginalMarkup() (+11 more)

### Community 52 - "connectSSE"
Cohesion: 0.15
Nodes (25): abandonForeignSession(), abandonSupersededGo(), connectSSE(), copyToClipboard(), discardOrphanedSession(), handleAccept(), handleDiscard(), injectVariantsFromSource() (+17 more)

### Community 53 - "Handle `generate`"
Cohesion: 0.06
Nodes (28): Craft floor, Refuse, Verify, Constraints and failure modes, Flow, /impeccable hooks, Routing, Triage findings (+20 more)

### Community 54 - "generate_video.py"
Cohesion: 0.06
Nodes (32): detect_mime_type(), get_api_key(), main(), sanitize_error(), SanitizedArgumentParser, strip_query_params(), upload_file(), wait_for_active() (+24 more)

### Community 55 - "mockTurnService.ts"
Cohesion: 0.27
Nodes (28): buildPlayerTeamSummary(), detectExplicitShopDirection(), detectOfferedAction(), detectPlayerElementClaim(), IntentKind, isAffirmativeReply(), isBusinessSmallTalk(), isDeclinationOrChatOnly() (+20 more)

### Community 56 - "Gemini API Development Skill"
Cohesion: 0.04
Nodes (45): Antigravity Agent, Audio Transcription (Gemini Transcribe 1), Content types (inside `content` array on `model_output` and `user_input` steps), Critical Rules (Always Apply), Current Agents, Current Models (Use These), Current SDKs, Custom Agents (+37 more)

### Community 57 - "live.md"
Cohesion: 0.07
Nodes (25): Step 1: Parse the request, Step 2: Reuse the page, then start, Step 3: Generate, Step 4: Accept and close, Cleanup, Exit, Handle `accept`, Handle `discard` (+17 more)

### Community 58 - "useGameStore"
Cohesion: 0.06
Nodes (57): react, PhaserTown, PlayPage(), BATTLE_CONTROLS, CONTROLS_SEEN_STORAGE_KEY, ControlsModal(), ControlsModalProps, KeyCap() (+49 more)

### Community 59 - "layout.md"
Cohesion: 0.08
Nodes (21): Adaptation Strategies, Assess Adaptation Challenge, Implement & Verify, Orientation & foldables, Phone → Tablet (iPad / large screens), Platform → platform (iOS ↔ Android), Web → native (porting a website or web app), Recommended Actions (+13 more)

### Community 60 - "Rules"
Cohesion: 0.07
Nodes (25): Accessibility, Animation, Anti-patterns (flag these), Content & Copy, Content Handling, Dark Mode & Theming, Focus States, Forms (+17 more)

### Community 62 - "AdaptiveSoftmaxNpcController"
Cohesion: 0.14
Nodes (11): 7-Edge Town Rumor Web, Dialogue Bluffs, Battle Scouting & Mart Sales, Player Style Profiler & Archetypes, Sage Orin's Gemini 4 Riddle Trials, Social Rumor Graph, Riddles & Battle-Style Scouting, INpcController, AdaptiveSoftmaxNpcController, SoftmaxControllerConfig (+3 more)

### Community 63 - "environment"
Cohesion: 0.09
Nodes (21): build, container_name, env_file, environment, image, ports, restart, context (+13 more)

### Community 64 - "createLiveBrowserDomHelpers"
Cohesion: 0.16
Nodes (15): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), raiseHitModal() (+7 more)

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
Cohesion: 0.10
Nodes (43): agentHasWorkInFlight(), armPageChatForTyping(), buildSteerProcessingDots(), buildSteerQueueHint(), clearSteerAwaitTimer(), collapsePageChat(), configureVoiceContext(), expandPageChat() (+35 more)

### Community 70 - "The Toolkit"
Cohesion: 0.10
Nodes (20): Animate complex properties, Assess What "Extraordinary" Means Here, For data-heavy interfaces, For functional UI, For performance-critical UI, For visual/marketing surfaces, Implement with Discipline, Interact with the device (+12 more)

### Community 71 - "riddleService.ts"
Cohesion: 0.21
Nodes (17): POST(), RiddleRequestBody, generateGroqJson(), getGroqChatCandidateModels(), buildFallbackChallenge(), evaluateFallback(), evaluateOpenEndedRiddle(), FALLBACK_RIDDLE_POOL (+9 more)

### Community 72 - "BattleArena.tsx"
Cohesion: 0.13
Nodes (19): BattleArena(), getVfxSpriteForAttack(), BattleHudCard(), BattleHudCardProps, getHpColor(), STAT_PIP_LABELS, STATUS_BADGE_COLORS, PokeballIcon() (+11 more)

### Community 73 - "createLiveBrowserSessionState"
Cohesion: 0.19
Nodes (17): createLiveBrowserSessionState(), clearHandled(), clearScrollY(), clearSession(), isHandled(), loadSession(), markHandled(), nextCheckpointRevision() (+9 more)

### Community 74 - "geminiClient.ts"
Cohesion: 0.06
Nodes (47): Daniel Linssen m5x7 Pixel Font, CREDITS.md (Badge & Bluff Attributions), Kenney Interface Sounds 1.0 (CC0), khurdbeen Pixel Emotes & Speech Bubbles (CC0), scarloxy MPWSP01 Starter Pack, CanonicalActionId, formatAllowedActionsForPrompt(), getActionsForNpc() (+39 more)

### Community 75 - "substitutions"
Cohesion: 0.11
Nodes (18): images, options, logging, steps, args, entrypoint, id, name (+10 more)

### Community 76 - "initGlobalBar"
Cohesion: 0.11
Nodes (29): agentStatusText(), barPaletteForTheme(), brandMarkSvg(), designPanelCss(), detectPageTheme(), own(), pickable(), stopFocusOutIntoChrome() (+21 more)

### Community 77 - "clarify.md"
Cohesion: 0.18
Nodes (10): Actions and navigation, Audit the language, Errors and permissions, Forms, Help and instructional text, Loading, empty, and success states, Rewrite by function, Set the message hierarchy (+2 more)

### Community 78 - "adapt.md"
Cohesion: 0.08
Nodes (25): Assess Adaptation Challenge, Breakpoints: Content-Driven, Content Adaptation, Desktop Adaptation (Mobile → Desktop), Detect Input Method, Not Just Screen Size, Email Adaptation (Web → Email), Implement Adaptations, Layout Adaptation Patterns (+17 more)

### Community 79 - "Generate Report"
Cohesion: 0.12
Nodes (15): 1. Accessibility (A11y), 2. Performance, 3. Theming, 4. Responsive Design, 5. Implementation Integrity (CRITICAL), Audit Health Score, Detailed Findings by Severity, Diagnostic Scan (+7 more)

### Community 80 - "battle.ts"
Cohesion: 0.18
Nodes (17): AppliedItemResult, ItemValidationResult, clonePokemon(), cloneTrainerSnapshot(), getSerializableBattleSnapshot(), SerializableBattleSnapshot, SerializableTrainerSnapshot, BattleStoreState (+9 more)

### Community 81 - "critique.md"
Cohesion: 0.13
Nodes (14): Ask the User, Assessment A: Design Review, Assessment B: Detector and Browser Evidence, Assessment Orchestration, Deliver the Report, Hard Invariants, Issue Severity (P0–P3), Persist the Snapshot (+6 more)

### Community 82 - "Android platform"
Cohesion: 0.25
Nodes (8): Android platform, Color & theming, Components & motion, Layout & structure, The Android slop test, Touch targets, Typography, Verifying the build

### Community 83 - "syncPageChatFocus"
Cohesion: 0.21
Nodes (17): attachSteerFocusDebug(), attachSteerFocusGuard(), clearSteerFocusRecoverTimer(), focusConfigureInput(), focusSteerChat(), isInlineEditActive(), isPageEditableActive(), isPageEditableElement() (+9 more)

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
Cohesion: 0.14
Nodes (21): BattlePage(), BagOverlay(), BagOverlayProps, renderItemIcon(), BattleArenaProps, CommandPanel(), CommandPanelProps, MAIN_OPTIONS (+13 more)

### Community 92 - "DialogueBox.tsx"
Cohesion: 0.16
Nodes (14): DialogueBox(), NPC_QUICK_PROMPTS, arrayBufferToBase64(), convertBlobToWav16k(), encodeMonoWav(), isVoiceRecordingSupported(), NATIVE_GEMINI_WEB_MIMES, PREFERRED_MIME_TYPES (+6 more)

### Community 93 - "Nielsen's 10 Heuristics"
Cohesion: 0.18
Nodes (11): 10. Help and Documentation, 1. Visibility of System Status, 2. Match Between System and Real World, 3. User Control and Freedom, 4. Consistency and Standards, 5. Error Prevention, 6. Recognition Rather Than Recall, 7. Flexibility and Efficiency of Use (+3 more)

### Community 94 - "quieter.md"
Cohesion: 0.18
Nodes (10): Assess Current State, Color Refinement, Composition Refinement, Motion Reduction, Plan Refinement, Refine the Design, Simplification, Verify Quality (+2 more)

### Community 95 - "Handle `generate`"
Cohesion: 0.13
Nodes (15): 1. Read the screenshot (if present), 2. Wrap the element, 3. Load the action's reference, 4. Plan three variants: identity first, then mode, then axes, 5. Apply the freeform prompt (if present), 6. Deliver variants, 7. Parameters (composition-sized, 0-4 per variant), 8. Signal done (+7 more)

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

### Community 100 - "typeset.md"
Cohesion: 0.22
Nodes (8): Apply, Line breaks, Live-mode signature params, Optical alignment, Set the system, Two isolated assessments, Verify, Visitor mode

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

### Community 105 - "actOnAgentTarget"
Cohesion: 0.24
Nodes (19): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), declineAgentTargetBusy(), declineAgentTargetUnresolvable() (+11 more)

### Community 106 - "Init flow"
Cohesion: 0.25
Nodes (8): Completion gate, Init flow, Step 1: Load current state, Step 2: Explore the project, Step 3: Interview for product truth, Step 4: Write PRODUCT.md, Step 5: Record workflow defaults, Step 6: Wrap up or resume

### Community 107 - "app/page.tsx"
Cohesion: 0.07
Nodes (30): ARCHETYPES, COMPARISON_ROWS, FEATURED_POKEMON, HomePage(), NpcShowcaseEntry, SCALABILITY_PILLARS, TONE_BADGE_CLASS, TOWN_NPCS (+22 more)

### Community 108 - "Cloud Run Networking Best Practices and Cost Optimization"
Cohesion: 0.15
Nodes (13): Cloud Run Networking Best Practices and Cost Optimization, Direct VPC Ingress (Worker Pools and Instances), IP address exhaustion strategies, Isolate Outbound Internet Traffic, Monitor IP address usage, Optimize costs, Port exhaustion reduction strategies, Table of Contents (+5 more)

### Community 109 - "useBattleStore.ts"
Cohesion: 0.16
Nodes (29): playBattleSfx(), setBattleAudioMuted(), applyItemEffect(), applyStatStageChange(), calculateDamage(), getActionPriority(), getTypeEffectiveness(), NO_EFFECT (+21 more)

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
Cohesion: 0.15
Nodes (20): POST(), GuardrailsViewProps, SupplyMartModal(), handleBuy(), handleSell(), normalizeActionId(), NPC_BY_ID, ACTION_RULES (+12 more)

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
Cohesion: 0.20
Nodes (9): 1. Test Locally with Docker, 2. Deploy to Google Cloud Run, Deploying Badge & Bluff to Google Cloud Run, Environment Variables, Files Added for Cloud Run, Free Tier Configuration & Cost Safety, Option A: Automated script (recommended), Option B: Direct source deploy (`gcloud run deploy --source .`) (+1 more)

### Community 122 - "groqClient.ts"
Cohesion: 0.18
Nodes (15): dynamic, GET(), POST(), TranscribeRequestBody, getGeminiV1BetaClient(), hasLlmApiKey(), normalizeAudioMimeType(), transcribePlayerVoiceWithGemini() (+7 more)

### Community 123 - "new-work.md"
Cohesion: 0.08
Nodes (21): Impeccable Documenter, Input Contract, Output Contract, Workflow, Checks, in order, Disposition, Impeccable Finish Reviewer, Input Contract (+13 more)

### Community 124 - "Cloud Run Core Concepts"
Cohesion: 0.29
Nodes (6): Autoscaling and Billing Constraints, Choosing a Resource Type, Cloud Run Core Concepts, Container, Sidecar, and GPU Constraints, Deprecations and Migrations, Virtual Private Cloud (VPC) Connectivity

### Community 125 - "impeccable/SKILL.md"
Cohesion: 0.11
Nodes (14): Before you finish, Scope is sovereign, The amplification, The skeleton test, Why it reads flat, Craft (deprecated alias), 1. Establish the system, 2. Gather the evidence (+6 more)

### Community 126 - "layout.tsx"
Cohesion: 0.17
Nodes (5): next, metadata, monoFont, sansFont, viewport

### Community 127 - "Terraform"
Cohesion: 0.29
Nodes (7): Cloud Run Infrastructure as Code, Cloud Run job example, Cloud Run service example, Cloud Run worker pool example, Reference documentation, Terraform, YAML

### Community 128 - "worldCollision.ts"
Cohesion: 0.12
Nodes (15): BORDER_TILE_GID, BUILDINGS, BUSH_HITBOX_OFFSET, BUSH_TILE_GID, CHARACTER_FOOT_BOX, getBuildingColliders(), getWorldBorderColliders(), MAP_HEIGHT_TILES (+7 more)

### Community 129 - ".create"
Cohesion: 0.24
Nodes (8): isSoundManagerReady(), onModalClose(), onModalOpen(), onMuteChanged(), onSoundUnlocked(), onVisibilityChange(), onWindowFocus(), syncAudioFocus()

### Community 130 - "Use Direct VPC egress for faster network egress throughput"
Cohesion: 0.50
Nodes (4): Example 1: External traffic to the internet, Example 2: Internal traffic to a Google API, Performance and throughput strategies, Use Direct VPC egress for faster network egress throughput

### Community 132 - "onAnnotDown"
Cohesion: 0.20
Nodes (17): beginEditPin(), buildAnnotationsForCapture(), buildPinElement(), cancelEditingPin(), clampPlaceholderSize(), finalizeEditingPin(), initAnnotOverlay(), localCoords() (+9 more)

### Community 133 - "scheduleAcceptCleanup"
Cohesion: 0.23
Nodes (14): acceptedDomAlreadyClean(), clearHandledWrapperReloadStamp(), commitAcceptedVariantToDom(), deferredRecoverySuperseded(), ensureAcceptedDomClean(), findAcceptedRuntimeWrappers(), handledWrapperReloadKey(), reloadAfterMissingAcceptedDom() (+6 more)

### Community 134 - "mountSvelteComponentVariant"
Cohesion: 0.21
Nodes (14): applyOriginalAttrsToSvelteAnchor(), commitAcceptedSvelteComponentToDom(), componentModuleCandidates(), describeMountFailure(), detectDevServerBase(), getMountedSvelteComponentAnchor(), importFirstReachable(), keptParamValuesForVisibleVariant() (+6 more)

### Community 135 - "colorize.md"
Cohesion: 0.25
Nodes (7): Apply at system scale, Audit before choosing, Choose a strategy, Contrast and perception, Live-mode signature params, Verify, Visitor mode

### Community 137 - "Extract Flow"
Cohesion: 0.25
Nodes (7): Extract Flow, Step 1: Discover the Design System, Step 2: Identify Patterns, Step 3: Plan Extraction, Step 4: Extract & Enrich, Step 5: Migrate, Step 6: Document

### Community 138 - "astraStrategyService.ts"
Cohesion: 0.20
Nodes (14): AstraStrategyRequestBody, POST(), GossipRequestBody, POST(), PLAYABLE_POKEMON_SLUGS, ASTRA_STRATEGY_SCHEMA, clampNum(), generateAstraDualStrategyWithGemini() (+6 more)

### Community 139 - "Generate Report"
Cohesion: 0.29
Nodes (7): Audit Health Score, Detailed Findings by Severity, Executive Summary, Generate Report, Patterns & Systemic Issues, Platform Conformance Verdict, Positive Findings

### Community 140 - "playerStyleAnalyzer.ts"
Cohesion: 0.57
Nodes (6): analyzePlayerBattle(), buildProfileSummary(), classifyArchetype(), mergeBattleProfiles(), round3(), PlayerBattleArchetype

### Community 141 - "Impeccable Asset Producer"
Cohesion: 0.15
Nodes (11): Act on the receipt, Assemble and review, Plan and asset review, Plan, capture, serve, Core Rule, Decision Comps, Impeccable Asset Producer, Input Contract (+3 more)

### Community 142 - "Diagnostic Scan"
Cohesion: 0.33
Nodes (6): 1. Accessibility (VoiceOver / TalkBack), 2. Performance, 3. Appearance & Theming, 4. Platform Conformance (CRITICAL), 5. Adaptivity, Diagnostic Scan

### Community 143 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

### Community 144 - "assetKeys.ts"
Cohesion: 0.21
Nodes (11): AUDIO_URLS, CHARACTER_FRAME_SIZE, EMOTE_FRAME_SIZE, EMOTE_URLS, MAP_KEYS, MAP_URLS, SCENE_KEYS, SPRITE_URLS (+3 more)

### Community 145 - "generateGeminiTurnProposal"
Cohesion: 1.00
Nodes (3): generateGeminiTurnProposal(), normalizeElementRumor(), parseTurnRaw()

## Knowledge Gaps
- **100 isolated node(s):** `Vercel / @shuding`, `Daniel Linssen m5x7 Pixel Font`, `Kenney Interface Sounds 1.0 (CC0)`, `khurdbeen Pixel Emotes & Speech Bubbles (CC0)`, `scarloxy MPWSP01 Starter Pack` (+95 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1103 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `useGameStore` to `Next.js Package & Config`, `catalog.ts`, `DevStateInspector.tsx`, `BattleArena.tsx`, `FireRedBattleView.tsx`, `DialogueBox.tsx`, `app/page.tsx`, `transactionExecutor.ts`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **What connects `Vercel / @shuding`, `Daniel Linssen m5x7 Pixel Font`, `Kenney Interface Sounds 1.0 (CC0)` to the rest of the system?**
  _100 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `useGameStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06487434248977206 - nodes in this community are weakly interconnected._
- **Why does `BattleState` connect `FireRedBattleView.tsx` to `useGameStore.ts`, `battlePresets.ts`, `useGameStore`, `AdaptiveSoftmaxNpcController`, `BattleArena.tsx`, `battle.ts`, `useBattleStore.ts`, `playerStyleAnalyzer.ts`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `TownScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10846560846560846 - nodes in this community are weakly interconnected._
- **Why does `NpcId` connect `useGameStore.ts` to `TownScene.ts`, `catalog.ts`, `TownScene`, `battlePresets.ts`, `mockTurnService.ts`, `useGameStore`, `AdaptiveSoftmaxNpcController`, `geminiClient.ts`, `FireRedBattleView.tsx`, `transactionExecutor.ts`, `groqClient.ts`, `astraStrategyService.ts`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `Phaser 4 Skills & Rules` be split into smaller, more focused modules?**
  _Cohesion score 0.08549019607843138 - nodes in this community are weakly interconnected._