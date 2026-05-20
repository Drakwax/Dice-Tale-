# PRD — Underground Story Generator

## Original Problem Statement
Create a story generator: all kinds of stories, all topics, generated when you click on a dice (1–6). Include export to PDF, print, story page flipper, save/load/delete stories, short/medium/long/epic sizes, with auto-generated titles and chapters.

## User Choices
- AI engine: Gemini 3 Flash via Emergent Universal LLM key
- Dice behavior: fully random topic + genre on every roll; dice value = chaos/intensity dial
- Persistence: MongoDB backend (no auth)
- Design vibe: "Underground" — brutalist, gritty, dark, monospace terminal aesthetic

## Architecture
- Backend: FastAPI + Motor (MongoDB)
- LLM: `emergentintegrations` LlmChat → gemini-3-flash-preview, returns JSON
- Frontend: React 19 + React Router 7 + Tailwind (custom brutalist theme) + Shadcn UI + Framer Motion + sonner + jsPDF

## Implemented (2026-02)
- `POST /api/stories/generate` — AI-generates story (title, genre, topic, chapters) per dice & size
- `POST /api/stories` — save to MongoDB (UUID id, ISO datetime)
- `GET /api/stories` — list (sorted desc, excludes `_id`)
- `GET /api/stories/{id}` — fetch single
- `DELETE /api/stories/{id}` — purge
- HomePage: dice roller (1–6) with animated face, size selector (Short/Medium/Long/Epic), Spacebar shortcut
- ReaderPage: terminal-pager flipper (cover + N chapters), prev/next, keyboard arrows, progress bar, save, PDF export, print layout
- LibraryPage: bento grid of saved stories, open, delete-with-confirm AlertDialog, empty state
- Design: Anton + JetBrains Mono + Chivo, signal-red + acid-yellow on void black, harsh borders, noise overlay, scanlines, brutalist hover shadows, dice-roll animation

## Testing
- Iteration 1: 100% backend (9/9 pytest), 100% frontend critical flows. One minor UX issue (toast overlap) — fixed by repositioning toaster to bottom-right.

## Backlog
- P1: Edit story title / annotate chapters
- P1: Custom topic input (manual mode alongside dice)
- P2: Story cover-image generation (Nano Banana)
- P2: Share story via public read-only link
- P2: TTS narration (OpenAI TTS) for the reader
- P2: Genre filter & search in Archive
- P2: Resilience: persist generated-story in sessionStorage so /read survives reload
