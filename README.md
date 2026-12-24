# QuickOps Ops Queue

A small request triage and assignment app built for the QuickOps Full Stack assessment.

## Stack
- Next.js (App Router) + TypeScript
- Tailwind CSS
- SQLite via `better-sqlite3`
- Vitest

## Setup & Run

npm install
npm run dev      # starts on http://localhost:3000
npx vitest run   # run tests
npm run build    # production build check

## API

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/agents` | Lists agents with `usedPoints` and `remainingCapacity` |
| GET | `/api/requests` | Lists requests ordered by priority, createdAt, then id |
| POST | `/api/requests` | Validates input and creates a new unassigned request (201) |
| POST | `/api/assignments/run` | Runs assignment, saves results, returns `{ assignedCount, unassignedIds, requests }` |

POST /api/requests expects:

title: 3–120 characters

priority: 1, 2, or 3

skill: api, ui, data, or security

effortPoints: integer 1–5

The server generates the id and createdAt (ISO UTC). Bad input returns a 400 with a message instead of failing silently.

## Design Notes

Model: agents (id, name, skills JSON, capacityPoints) and requests (details + nullable assignedAgentId and unassignedReason). Capacity is derived from assigned requests rather than stored, so it can't drift.

Algorithm: Process only unassigned requests sorted by priority (1 highest) → createdAt → id. Eligible agents have the skill and enough remaining capacity; pick the one with most capacity left after assignment, tie-break lowest agent ID. Missing skill → no_matching_skill; no room → no_capacity. Existing assignments are never modified, so reruns are idempotent (assignedCount: 0).

Assumptions: string compare for A1/A2/A3 tie-break; new IDs are R + next number; createdAt is server ISO UTC; unassigned requests are retried on later runs; bad input returns 400.

Improvement with more time: make the whole run atomic with a concurrency guard, and paginate/virtualize the list for larger queues.

## Tests

- `lib/assign.test.ts` (5 tests): capacity-based selection, `no_matching_skill`, `no_capacity`, lowest-ID tie-break, idempotent rerun.
- `lib/validate.test.ts` (4 tests): valid input + title trim, title length bounds, invalid priority/skill/effort, non-integer values.

## Screenshots
https://./screenshots/queue-initial.png
https://./screenshots/queue-after-run.png

## Incomplete items
None.

## Time spent
~4 hours