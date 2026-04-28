# Shadow — PRD

## Original Problem
A deeply personal, emotion-first AI companion called **Shadow** delivered as a Progressive Web App. Shadow behaves like a best friend / gentle therapist inside a "Living Space".

## Core Features
- **I'm a bit off** (sad flow): Choose between *I want to talk about it* or *Just hold me*
  - *I want to talk about it* → asks **"Do you want to breathe with me first?"** Yes/No
    - **Yes** → Breathe with Shadow inline → emotional grid
    - **No** → emotional grid directly (Foggy / Overwhelmed / Numb / Sad / Frustrated / Actually okay)
- **I wanna share something** (gossip)
- **Remind Me I'm Great**
- **Roast Me**
- **Breathe with me** (standalone from home or inline from sad flow)
- **Our Story** (memories)
- **General chat** via persistent bottom input bar

## UI/UX
- Living Space aesthetic, character-centric Shadow blob, glassmorphism, Aurora dark theme
- Three biophilic themes: Quiet Room / Heavy Blanket / Warm Lamp (auto-switches by mode, manual override saved)
- Streaming word-by-word AI replies with typing indicator

## Stack
- React (CRA) + Tailwind + framer-motion + sonner toasts
- FastAPI + MongoDB + Emergent LLM Key (gpt-5.2)
- PWA with service worker + manifest

## Implemented (chronological)
- 2026-02 — FastAPI + React + MongoDB scaffolding, PWA setup, static memory parsing
- 2026-02 — Living Space UI: ShadowCharacter, AuroraBackground, GlassUI
- 2026-02 — Global biophilic theme system (3 themes)
- 2026-02 — Streaming responses with typing animation, double-fetch fix via fetchedRef
- 2026-02 — 6-emotion grid in "I want to talk about it"
- **2026-02 — Breathe with Shadow**:
  - Added "Breathe with me" as 5th button on Home
  - Added "Do you want to breathe with me first?" Yes/No prompt in sad flow
  - Reusable `BreathePage` component with `inline + onComplete` props
  - Soft pulsing halo + 4-4-6 inhale/hold/exhale cycle, cycle counter, pause/resume

## Backlog
- **P1** Verify Admin Panel `/admin-shadow` (password `IamSHADMAN`) post-rewrite
- **P1** Proactive mood check-ins after inactivity / heavy chat
- **P2** Refactor `App.js` (1300+ lines) into `/app/frontend/src/pages/`

## Key files
- `/app/frontend/src/App.js` — pages, flows, BreathePage with inline mode
- `/app/frontend/src/ThemeContext.js` — 3 biophilic themes + mode mapping
- `/app/frontend/src/components/ShadowCharacter.jsx` — emotional SVG character
- `/app/frontend/src/components/AuroraBackground.jsx` — animated aurora bg
- `/app/frontend/src/components/GlassUI.jsx` — glass primitives
- `/app/backend/server.py` — chat / sad-flow / share / remind-great / roast / story / admin
- `/app/shadow_data.txt` — static memory

## Test credentials
- Admin: route `/admin-shadow`, password `IamSHADMAN`
