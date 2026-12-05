# ILMUplay

**Play. Debug. Learn. Repeat.**

ILMUplay is an interactive Malaysian-themed coding and debugging platform where learners discover real bugs inside a playable game and fix the underlying code themselves.

Instead of passive coding tutorials, **ILMUplay** splits the experience across two connected devices:
1. **ILMUplay Go** (Dedicated Pocket Handheld Console — currently running as an Android phone POC) — Students fly a traditional *wau bulan* over Kelantan in **Wau Adventure**, hit intentional bugs in gameplay (reversed controls, missing score, broken collisions, missing obstacles, broken shield), and receive wireless live hot-patches. Each bug solved unlocks only that mechanic, letting students assemble a working game piece by piece.
2. **Connected Studio** (Laptop / Web at [ilmuplay.vercel.app](https://ilmuplay.vercel.app)) — A Blockly + JavaScript coding workspace paired to the console via a 6-digit code, featuring a **0ms Console X-Ray Trace** (live visual circuit debugger + auto-generated JavaScript X-Ray), a **1-Tap Detective Proof** conceptual check, and an animated voice-enabled **ILMU Mentor**.

---

## Who Can Use It

- **Young Coders (Ages 9–15):** Beginners transitioning from visual blocks to real JavaScript through hands-on debugging.
- **Students & Classrooms:** Self-paced or guided STEM/CS sessions covering core programming concepts in order:
  1. **Operators & Movement** (*The Confused Kite*)
  2. **Variables & Assignment** (*The Missing Score*)
  3. **Conditionals & Boolean Logic** (*The Invisible Collision*)
  4. **Loops** (*The Lonely Obstacle*)
  5. **Functions & Return Values** (*The Broken Shield*)
- **Educators, Mentors & Parents:** Track progress, mission completion, and hint usage in Connected Studio.

---

## Tools & Technologies

### ILMUplay Go (Game & Mobile App)
- **TypeScript & Vite** — Application core and build tooling
- **Phaser 3** — 2D game rendering and gameplay loop
- **Custom Bounded JS Runtime** (`src/runtime/`) — Safe lexer, recursive-descent parser, AST serializer, and sandboxed interpreter for student code
- **Capacitor 9** — Native Android & iOS packaging
- **Vitest & jsdom** — Unit, runtime, and regression testing

### Connected Studio & Landing Page (`studio/`)
- **Next.js 15 (App Router) & React 19** — Web app, landing page, and `/api/go-session` relay
- **Tailwind CSS v4** — Responsive styling and design tokens
- **Blockly & Monaco Editor** — Dual guided-blocks and text-code editing
- **Framer Motion & Lucide Icons** — UI motion and iconography

### Backend, Pairing & Deployment
- **Vercel** — Hosting for Connected Studio & landing page (`studio/`)
- **Supabase Postgres** (optional via `SUPABASE_URL` & `SUPABASE_SERVICE_KEY`) — Shared pairing session persistence across serverless instances
- **ILMU Mentor** (`studio/ilmu-mentor/`) — Python FastAPI service with bundled knowledge-base retrieval for contextual hints

### Development & Design Tools
- **ILMUCode** — Used to develop the core game engine, runtime, application pages, and basic UI.
- **Antigravity** — Used to design and refine complex UI screens, interactive layouts, and visual polish.

---

## Project Structure

```text
.
├── src/            # ILMUplay Go: game engine, custom JS runtime, missions, validation, mobile shell
├── studio/         # Connected Studio: Next.js landing page, Blockly/Monaco workbench, API routes
├── android/        # Capacitor Android project
├── ios/            # Capacitor iOS project
├── tests/          # Vitest test suites (engine, runtime, validation, regression)
├── docs/           # Architecture notes, integration contracts, deployment & test reports
└── README.md
```

---

## Quick Start

### 1. Install Dependencies
```sh
git clone https://github.com/Risikesan26/ILMUPlay.git
cd ILMUPlay
npm ci
npm --prefix studio ci
```

### 2. Run Locally
- **Connected Studio** (port `3100`):
  ```sh
  npm --prefix studio run dev -- --hostname 0.0.0.0 --port 3100
  ```
- **ILMUplay Go** (port `5173`):
  ```sh
  npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
  ```
- **ILMU Mentor** (optional, port `8008` — see [docs/studio/ilmu-mentor/README.md](docs/studio/ilmu-mentor/README.md)):
  ```sh
  cd studio/ilmu-mentor
  python -m uvicorn app.main:app --host 127.0.0.1 --port 8008
  ```

### 3. Build & Verify
```sh
npm test
npm run build
npm --prefix studio run lint
```

### 4. Android APK Build
```sh
npm run android:sync
cd android && ./gradlew assembleDebug
```
The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
