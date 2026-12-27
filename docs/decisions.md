# Spotter Decisions

## Product premise

Spotter is a mobile fitness web app for complete beginners and their friends. Each person gets one small daily set (up to 10 minutes). On a hard day, they can tap **Need a spot**, keep one short move, and hand the rest to their crew. A friend picks up those moves at their own level. Every rep moves the crew's lime dot forward along a shared weekly route.

## Core constraints

- No streaks, leaderboards, missed-day counters, or calorie numbers.
- Guest-first identity with no passwords or accounts.
- Private demo crew with three clearly labelled Demo friends so a solo visitor can try everything immediately.
- AI chooses and phrases; deterministic code enforces safety, volume, time limits, and scoring. The app works fully with AI turned off.
- No free text between users (preset replies only).

## Review objections and responses

| Perspective | Objection | Response |
|---|---|---|
| Researcher | People might feel awkward asking friends to do their workout. | Keep the request lightweight ("Need a spot"), let the requester keep one short move so it never feels like dumping everything, and support preset replies ("Got you", "Rest up"). |
| Product lead | Solo visitors or reviewers opening the link alone will see an empty crew. | Create a private demo crew with three clearly labelled fictional friends and simulated activity that responds within seconds. |
| Marketer | A generic fitness tracker won't stand out. | Lead with the literal mechanic: "Every rep moves you forward" and "Need a spot" — something a group chat can't do. |
| Critic | AI can hallucinate unsafe exercises or fail slowly on a live demo. | Restrict AI to choosing from 12 hand-written moves, enforce an 8-second timeout, validate with zod, and fall back to deterministic starter sets. Run warning-sign safety checks before any AI call. |

## User interview notes (placeholder)

To be updated with anonymous notes from 3–5 beginners:
1. What happened the last time you stopped working out?
2. Would you do two minutes of a friend's workout for them? Would you ask them to do yours?
3. What would make asking feel awkward?
