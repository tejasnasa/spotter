# Spotter — Demo Script, Study Guide & Submission Email

## 1. Three-minute demo video script

| Time | On screen | Say |
|---|---|---|
| **0:00 – 0:20** | Landing page (`/`) with the moving lime dot | "Most fitness apps rely on streaks, which punish the exact day a beginner needs help. Spotter is a mobile fitness app for complete beginners and their friends, built around one idea: *every rep moves you forward*." |
| **0:20 – 1:00** | Tap **Start** → `/start` → answer 3 quick picks → `/today` → `/move/[setId]` | "There's no login or password. A new visitor starts in a private demo crew with three clearly labelled demo friends. I pick my starting point, minutes, and space, build today's set, and do one move. Each rep nudges our crew's lime dot forward, and partial effort still counts." |
| **1:00 – 1:50** | Tap **Need a spot** on `/today` → show `/crew` → tap **I've got you** on Mika's open request | "When today feels too heavy, I tap **Need a spot**. I keep one short move and hand the rest to my crew. A friend picks up those moves rescaled to their own level. The first claim wins, and my day finishes without waiting on anyone. On Crew, I can also help a friend back." |
| **1:50 – 2:20** | Open `/you` → tap **Skip ahead 3 days (demo)** → `/today` | "Coming back after a few days away shouldn't feel like failure. In the demo crew I can skip ahead 3 days. Today greets me with *Good to see you* and a gentle 2-minute comeback set—with zero missed-day counters or guilt." |
| **2:20 – 2:50** | Show optional note on `/today`, then briefly show `src/server/ai/build-set.ts` and `src/server/safety.ts` | "AI chooses and phrases, while code decides what is safe and what counts. Before any DeepSeek call, warning signs like chest pain are blocked in code. Every reply is validated with zod, and if AI is off or times out after 8 seconds, deterministic starter sets take over immediately." |
| **2:50 – 3:00** | Crew route dot advancing on `/crew` | "Spotter. Every rep moves you forward." |

---

## 2. Study guide for live Q&A

### Core architecture
- **Single Next.js 16 App Router app** on Vercel with **Neon Postgres** (via Drizzle ORM + `pg`), **ui-sdk**, **Tailwind CSS v4**, and **DeepSeek** via the `openai` SDK.
- **Plain server rule functions** in `src/server/` (`clock.ts`, `progress.ts`, `safety.ts`, `sets.ts`, `spots.ts`, `crews.ts`) keep business logic easy to read, test, and modify.
- **Phone frame & design tokens** in `src/app/globals.css`: `#050706` background, `#101A10` top glow, `#B7FF00` lime accent, `#101800` text on lime, Manrope font, 14 px button radius, 18 px card radius.

### Key files to know
| File | What it does |
|---|---|
| `src/content/moves.ts` | 12 hand-written beginner moves with cues, easier versions, targets for 3 levels, and allowed places. |
| `src/content/copy.ts` | All UI copy and `BANNED_COPY_WORDS` (enforced by unit tests so guilt/streak words never slip in). |
| `src/server/db/schema.ts` | 11 Postgres tables with constraints (`unique (user_id, local_date)`, `unique set_move_id` on `progress_events`, `check steps between 0 and 10`). |
| `src/server/progress.ts` | `computeStepsForMove(repsDone, target)` — every move is worth 0–10 steps. |
| `src/server/sets.ts` | `isComebackDay`, `createOrGetTodaySet`, and idempotent `finishSetMove`. |
| `src/server/spots.ts` | `requestSpot`, conditional `claimSpot`, `releaseStaleClaims`, and `maybeAutoFulfillDemoSpot`. |
| `src/server/ai/build-set.ts` | DeepSeek call with `reasoning_effort: "none"`, JSON mode, zod validation, banned-word filter, and 8s timeout. |
| `src/server/ai/fallback.ts` | Deterministic starter set planner used when AI is off, slow, or invalid. |
| `src/server/safety.ts` | Blocks warning signs in optional daily notes before any AI call. |

### Practice live changes
1. **Change comeback threshold from 2 days to 3 days:** open `src/server/sets.ts`, look at `isComebackDay`, and adjust `daysBetweenDates(...) >= 3` (currently `>= 3` means after 2 full days away, the 3rd day is a comeback day).
2. **Add a new move:** add one object to `MOVES` in `src/content/moves.ts`. Both `fallback.ts` and `build-set.ts` automatically pick it up through `getAllowedMoves(place)`.
3. **Add a new preset spot reply:** add an entry to `COPY.spot.replies` in `src/content/copy.ts`.

### Why the dot never moves backwards
`progress_events` is append-only with a unique index on `set_move_id` and a database check `steps >= 0 AND steps <= 10`. Crew progress is always `sum(progress_events.steps)`.

### Why two friends can't both claim a spot
`claimSpot` runs a single conditional SQL update (`WHERE id = ... AND status = 'open' AND crew_id = ...`) inside a database transaction. If no row is returned, another crew member got there first.

---

## 3. Ready-to-send submission email

- **To:** `discovertalent.team@gmail.com`
- **Subject:** `AI Product Intern Round 2 – Tejas`

**Body:**

> Hi team,
>
> Here is my Round 2 submission for **Spotter**, a mobile fitness web app for complete beginners and their friends built around "Every rep moves you forward" and the **Need a spot** crew mechanic.
>
> **Links & files (also inside the shared Google Drive folder):**
> - **Live app:** https://spotter-obt2orsji-tejas-nasas-projects.vercel.app
> - **Source code (GitHub):** https://github.com/tejasnasa/spotter
> - **Google Drive folder (with `spotter.zip`, demo video, notes):** [PASTE YOUR GOOGLE DRIVE LINK HERE]
>
> Thank you for the opportunity to build this!
>
> Best,
> Tejas
