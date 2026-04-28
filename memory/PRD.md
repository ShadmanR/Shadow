# Shadow — PRD

## Original Problem
A deeply personal, emotion-first AI companion called **Shadow** delivered as a Progressive Web App. Shadow behaves like a best friend / gentle therapist inside a "Living Space".

## Core Features
- **I'm a bit off** (sad flow): *I want to talk about it* → Breathe-with-me prompt → emotion grid, OR *Just hold me*
- **I wanna share something** (gossip)
- **Remind Me I'm Great**
- **Roast Me**
- **Breathe with me** (standalone from home or inline from sad flow)
- **Dump it here** — no-response safe void; Shadow only replies "I heard you. 🖤"
- **Soft Notifications** — true browser web push, frequency selectable (Off / Rare / Sometimes / Often). Curated friend-like one-liners, never repetitive.
- **A Letter For You** — once-a-week longer letter from a curated pool. Glowing envelope on home, push notification when one arrives.
- **Our Story** (memories)
- **General chat** via persistent bottom input bar

## UI/UX
- Living Space aesthetic, Shadow blob character, glassmorphism, Aurora dark theme
- 3 biophilic themes (Quiet Room / Heavy Blanket / Warm Lamp) — auto-switches by mode, manual override saved
- Streaming word-by-word AI replies + typing indicator

## Stack
- React (CRA) + Tailwind + framer-motion + sonner toasts
- FastAPI + MongoDB + APScheduler + pywebpush + Emergent LLM Key (gpt-5.2)
- PWA with service worker + manifest + Web Push (VAPID)

## API Endpoints
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/chat` | streaming chat |
| POST | `/api/sad-flow` | sad flow choice |
| POST | `/api/share` | gossip |
| GET  | `/api/remind-great` | hype |
| GET  | `/api/roast` | playful roast |
| GET  | `/api/story` | memories |
| POST | `/api/dump` | save dump message (NEVER fed to AI) |
| GET  | `/api/admin/dumps` | admin view of dumps |
| GET  | `/api/push/vapid-public-key` | public VAPID key |
| POST | `/api/push/subscribe` | save push sub + frequency |
| POST | `/api/push/frequency` | change frequency |
| POST | `/api/push/unsubscribe` | remove subscription |
| GET  | `/api/push/status` | check subscription state |
| GET  | `/api/letter/check` | poll for a new letter |
| POST | `/api/admin/login` | admin auth |
| GET  | `/api/admin/conversations` | full chat logs |

## Implemented (chronological)
- 2026-02 — FastAPI + React + MongoDB scaffolding, PWA setup
- 2026-02 — Living Space UI, biophilic themes
- 2026-02 — Streaming responses + double-fetch fix
- 2026-02 — 6-emotion grid in *I want to talk about it*
- 2026-02 — Breathe with Shadow (home + inline in sad flow)
- **2026-02 — Soft Notifications + Just Dump It Here + A Letter For You**:
  - True browser web push via VAPID + pywebpush + APScheduler (5 min ticks)
  - 20 curated friend-tone notification messages, never repeats last 6
  - 10 curated soft letters, weekly cadence, first letter delivered immediately
  - Glowing envelope on Home, beautiful serif Letter modal
  - Dump page with "I heard you. 🖤" reply, saved to `dumps` collection (never used by AI)
  - Notification frequency picker in side menu (Off / Rare / Sometimes / Often)
  - Fixed: menu button now hidden on sub-pages so back buttons aren't covered

## Backlog
- **P1** Verify Admin Panel `/admin-shadow` (password `IamSHADMAN`) for new admin/dumps view
- **P1** Proactive in-app mood check-ins (Shadow speaks first when user opens after long silence)
- **P2** Refactor `App.js` (1700+ lines) into `/app/frontend/src/pages/`

## Key files
- `/app/frontend/src/App.js` — pages, flows, NotificationSettings, LetterModal, DumpItHerePage
- `/app/frontend/src/pushHelper.js` — VAPID subscribe/unsub, letter check
- `/app/frontend/src/ThemeContext.js` — 3 biophilic themes + mode mapping
- `/app/frontend/src/components/ShadowCharacter.jsx` — emotional SVG character
- `/app/frontend/src/components/AuroraBackground.jsx` — animated aurora bg
- `/app/frontend/src/components/GlassUI.jsx` — glass primitives
- `/app/frontend/public/service-worker.js` — push + click handling
- `/app/backend/server.py` — all endpoints + push scheduler
- `/app/backend/messages_pool.py` — curated notification + letter pools

## Test credentials
- Admin: route `/admin-shadow`, password `IamSHADMAN`

## Mongo collections
- `messages` — chat history (sessioned)
- `dumps` — user-only "dump it here" entries
- `push_subs` — push subscriptions { endpoint, subscription, user_name, frequency, next_send_at, next_letter_at, recent_messages, used_letter_indices }
- `user_state` — letter scheduling per user_name (when no push sub)
