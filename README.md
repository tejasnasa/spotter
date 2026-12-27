# Spotter

Spotter is a mobile fitness web app for complete beginners and their friends. Every rep moves your crew's lime dot forward along a shared weekly route. When a day gets too heavy, tap **Need a spot**—keep one short move and hand the rest to your crew.

## Features

- **Guest-first start:** No accounts or passwords. A private demo crew with three clearly labelled **Demo** friends lets anyone try the full app immediately.
- **Daily sets & comeback days:** 2–4 gentle moves picked from a 12-move library, scaled to your starting point, time, and space. Returning after 2+ full days away opens a 2-minute comeback set with no missed-day counters.
- **Need a spot:** Request help on a set while keeping at least one unfinished move. Friends claim it first-come, first-served, with moves rescaled to their own level.
- **Weekly crew route:** Append-only `progress_events` ensure the crew dot never moves backwards. Partial effort counts.
- **AI with honest fallbacks:** Uses DeepSeek (`reasoning_effort: "none"`, JSON mode + zod validation) for set planning. Safety checks for warning signs run before any AI call. When AI is off, slow, or invalid, deterministic starter sets take over immediately.

## Folder map

```text
src/
  app/            Next.js App Router pages, Server Actions, API routes
  components/     PhoneFrame, BottomBar, RouteDot, GuidedPlayer, styled ui-sdk parts
  content/        moves.ts (12 hand-written moves), copy.ts (guilt-free copy)
  server/
    db/           Drizzle schema & client
    ai/           build-set.ts (DeepSeek client), fallback.ts (deterministic planner)
    auth.ts       Guest token generation & SHA-256 hashing
    clock.ts      Timezone-aware local date & week helpers
    crews.ts      Demo crew creation, invites, and data deletion
    progress.ts   Step scoring (0–10 per move)
    safety.ts     Warning-sign check for daily notes
    session.ts    Cookie-backed session loading
    sets.ts       Daily/comeback set creation & idempotent move finishing
    spots.ts      Spot requests, conditional claims, stale release, demo responses
drizzle/          Generated SQL migrations
scripts/          ai-check.ts (live DeepSeek evaluation)
tests/unit/       Vitest unit tests
docs/             decisions.md, ai-log.md
```

## How one spot request flows

1. A user taps **Need a spot** on `/today`, calling `requestSpotAction`.
2. `requestSpot` verifies the set belongs to the user, checks no prior request exists, and ensures at least 2 unfinished moves remain so the requester keeps one.
3. A crew member sees the open request on `/crew` and taps **I've got you** (`claimSpotAction`).
4. `claimSpot` runs a conditional update (`status = 'open'`) inside a transaction so only one friend can claim it, then reassigns the handed-off moves rescaled to the claimer's level.
5. As moves are finished via `finishSetMove`, append-only `progress_events` move the crew dot forward once per move.

## Local development

```bash
npm install
cp .env.example .env.local
# Fill in DATABASE_URL, DATABASE_URL_UNPOOLED, and optionally DEEPSEEK_API_KEY
npm run db:migrate
npm run dev
```

## Verification commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx tsx scripts/ai-check.ts
```

## Credits

Built with Next.js, React, Tailwind CSS, ui-sdk, Drizzle ORM, Neon Postgres, and DeepSeek via the OpenAI SDK.
