## Required Skills (Load Before Editing)
- Before writing or modifying any Phaser code (`src/game/**`, tilemaps, sprites, animations, cameras, input, audio), read and follow the relevant installed skills: `phaser4-core`, `v4-new-features`, `game-setup-and-config`, `scenes`, `loading-assets`, `tilemaps`, `sprites-and-images`, `animations`, `cameras`, `scale-and-responsive`, `input-keyboard-mouse-touch`, `audio-and-sound`, `events-system`, `time-and-timers`, `tweens`, and `graphics-and-shapes`.
- Before writing Next.js App Router files, `"use client"` boundaries, or React UI (`src/app/**`, `src/components/**`), read `next-best-practices` and `vercel-react-best-practices`.
- Before styling modals, HUD panels, or layouts with Tailwind, read `tailwind-design-system`.
- Before writing or modifying any Gemini API, AI agent, embeddings/RAG, or live multimodal code (`src/lib/geminiClient.ts`, `src/app/api/**`), read and follow `gemini-api-dev` (and `gemini-embeddings-rag`, `gemini-live-api-dev`, `gemini-omni-flash-api`, `genie-4-live-world`, or `gemini-api-cli` when applicable).
- When uncertain about a Phaser API, verify against the skill file or `node_modules/phaser` types rather than assuming Phaser 3 signatures.

## Graphify (Code Search & Auto-Update)
- **Use graphify before raw file searches** whenever `graphify-out/graph.json` exists, to locate files/symbols and minimize token usage:
  - Broad / cross-file questions: `graphify query "<question>" --budget 1500`
  - Targeted lookups (returns terse `file:line` results):
    - `graphify def NAME` — locate a symbol definition
    - `graphify callers NAME` / `graphify callees NAME` — trace references/dependencies (`--depth 3` for multi-hop)
    - `graphify chain FROM TO` — trace a call path
    - `graphify importers FILE_OR_MODULE` — find files importing a module
    - `graphify outline FILE` — inspect a file's symbols before reading the whole file
    - `graphify path "A" "B"` / `graphify explain "X"` — inspect relationships
  - Read only the specific files/line ranges that graphify points to. Use `grep` / `read_file` directly only for literal strings, config values, comments, or when a symbol is missing from the graph.
- **Auto-update graphify after major changes**:
  - After adding/deleting/renaming files, refactoring, changing imports/exports/architecture, or completing a multi-file feature or bugfix, automatically run:
    - `graphify update .` (fast AST-only code update; no LLM tokens required)
    - `graphify update . --force` if intentional deletions reduce the node count
  - If non-code files (docs, images) changed significantly, run `/graphify . --update` instead.
  - Skip updating for trivial single-line edits or comment/copy tweaks.