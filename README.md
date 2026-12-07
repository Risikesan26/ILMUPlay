<div align="center">

# ILMUplay

**Play. Debug. Learn. Repeat.**

*A Malaysian-themed, two-device interactive debugging platform where young coders (ages 9–15) encounter real bugs mid-game, diagnose them with an AI coding mentor, and beam live fixes wirelessly back to their console.*

[![Live Studio](https://img.shields.io/badge/Live_Studio-ilmuplay.vercel.app-F4711C?style=for-the-badge)](https://ilmuplay.vercel.app)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-15193D?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Phaser 3](https://img.shields.io/badge/Phaser-3.90-2BBFA3?style=for-the-badge)](https://phaser.io)
[![ESP32-S3](https://img.shields.io/badge/Hardware-ESP32--S3_TFT-FFC93C?style=for-the-badge&logo=espressif&logoColor=15193D)](./ILMUplayHandheld)
[![AI](https://img.shields.io/badge/AI_Mentor-ILMU_LLM_%2B_103--Chunk_RAG-6D4AFF?style=for-the-badge)](#the-ai-stack--inside-ilmu-mentor)

</div>

---

## Why ILMUplay?

Most kids' coding tools teach syntax in isolation — drag blocks, print text, move on. **ILMUplay flips the loop:** learners start by *playing* a broken game.

1. **Hit a Real Bug on the Console** — Fly a traditional Kelantanese *wau bulan* kite on **ILMUplay Go** (phone or custom ESP32-S3 pocket handheld). Press UP and the kite dives DOWN. Collect gold coins and the score stays `0`.
2. **Pair & Inspect in Connected Studio** — Link the console to a laptop via a 6-digit code. Inspect the live code in **Scratch-style Block Coding** or **JavaScript (Monaco)** with a **0ms Console X-Ray Trace** and **ILMU Mentor**.
3. **Beam the Fix Live Over Wi-Fi** — Patch the broken logic and hot-reload it straight back to the handheld. Each solved bug permanently unlocks that game mechanic, letting students assemble a working game piece by piece.

---

## System Architecture

```mermaid
flowchart LR
    subgraph CONSOLE["1 · Console (Play & Validate)"]
        GO["ILMUplay Go<br/>Phone / Web · Phaser 3<br/>Sandboxed JS Runtime"]
        HW["ILMUplay Handheld<br/>ESP32-S3 · 320x240 TFT<br/>C++ Firmware"]
    end

    subgraph RELAY["2 · Live Session Relay"]
        API["/api/go-session<br/>6-Digit Pair · Hot-Patch<br/>Supabase Postgres"]
    end

    subgraph STUDIO["3 · Connected Studio (Next.js 15)"]
        UI["Blockly + Monaco Editor<br/>0ms Console X-Ray<br/>Block Spotlight"]
    end

    subgraph AI["4 · ILMU Mentor AI Engine"]
        DIAG["Live Code Diagnostics<br/>mission-guide.ts"]
        RAG["Dual-Engine RAG<br/>19 Docs · 103 Chunks<br/>BM25 / pgvector"]
        LLM["ILMU LLM Gateway<br/>ilmu-glm-5.3<br/>+ Multi-Provider Routing"]
        TTS["Neural SEA Voice<br/>msedge-tts · Prosody<br/>Animated Avatar"]
    end

    GO <-->|Wi-Fi HTTPS| API
    HW <-->|Wi-Fi HTTPS| API
    API <-->|Live Sync| UI
    UI --> DIAG
    DIAG --> RAG
    RAG --> LLM
    LLM -->|Hint + Emotion + Spotlight| UI
    LLM --> TTS
    TTS -->|MP3 Stream| UI
```

---

## The AI Stack — Inside ILMU Mentor

ILMU Mentor isn't a generic chatbot bolted onto a sidebar. It is a **code-aware, retrieval-grounded, voice-enabled Socratic tutoring system** designed specifically for young debuggers aged 9–15.

### 1. Sovereign ILMU LLM + Multi-Provider Auto-Routing
- **Default Model:** Powered by the **ILMU OpenAI-compatible gateway** (`ilmu-glm-5.3` at `https://api.ilmu.ai/v1`).
- **Zero-Config Provider Switching:** Automatically routes requests to **ILMU**, **Anthropic Claude**, **Google Gemini**, or **OpenAI** based on environment configuration or API key prefix (`studio/src/app/api/go-mentor/[action]/route.ts`).

### 2. Dual-Engine RAG Over a 19-Doc, 103-Chunk CS Knowledge Base
Every mentor response is grounded in a curated computer-science & game-debugging curriculum (`studio/ilmu-mentor/knowledge_base/docs/*.md`):

| Knowledge Base Category | Documents | Coverage |
| :--- | :---: | :--- |
| **CS & Debugging Fundamentals** | 13 | Variables, Operators, Conditions, Loops, Functions, Coordinates, Events, Collision Detection, Data Types, Game Logic, JS Fundamentals, Debugging Techniques, Common Mistakes |
| **Wau Adventure Mission Guides** | 6 | Game overview + dedicated diagnostic guides for Missions 01–05 |
| **Compiled Retrieval Index** | **103 chunks** | Heading-based semantic chunks built at pre-build (`studio/scripts/build-rag-kb.mjs`) |

ILMUplay runs **two RAG engines** depending on deployment:
- **Native TypeScript Serverless RAG (`studio/src/lib/mentor-rag.ts`)** — Runs directly inside Next.js / Vercel serverless functions in **< 2ms** with zero external database required. Uses **BM25 + TF-IDF** (`k1 = 1.4, b = 0.65`), suffix stemming, title-token boosting, mission-document isolation, and **cross-concept question detection** (so asking *"what is a loop?"* during the variables mission dynamically drops the mission bias).
- **Optional Python FastAPI Vector RAG Service (`studio/ilmu-mentor/`)** — Full vector retrieval pipeline supporting OpenAI embeddings or deterministic local feature-hashing embeddings, **NumPy** (in-memory) or **Supabase `pgvector`** storage, bilingual **English & Bahasa Melayu (`en` / `ms`)** prompting, and age-band adaptation (**9–11** vs **12–15**).

### 3. Three-Tier Resilient Orchestration (Zero Dead Ends)

```mermaid
flowchart TD
    REQ["Student Question / Hint Request"] --> D["Live Code Diagnosis + 103-Chunk BM25 RAG"]
    D --> T1{"Tier 1: FastAPI Mentor<br/>(ILMU_MENTOR_URL reachable?)"}
    T1 -->|Yes| OUT["Enriched Reply + Block Spotlight + RAG Sources"]
    T1 -->|No / Timeout| T2{"Tier 2: Native RAG + Direct LLM<br/>(ILMU ilmu-glm-5.3 / Gemini / Claude / OpenAI)"}
    T2 -->|Success| OUT
    T2 -->|No Key / Offline| T3["Tier 3: Native RAG + Code-Aware Guide<br/>(Always accurate & available offline)"]
    T3 --> OUT
```

Even without an API key or external Python server, students still receive accurate, live-code-aware RAG guidance and visual block spotlights.

### 4. Live Code Diagnostics & Synchronized Block Spotlight
Before the LLM generates a single token, `diagnoseMissionCode()` (`studio/src/lib/mission-guide.ts`) parses the student's live Blockly or JavaScript code to inspect every editable target slot (`FIXED` vs `STILL_BUGGY`).
- That exact diagnostic state is injected into the LLM prompt so the mentor knows **which specific block is still wrong** and **which ones the student already fixed**.
- The API returns `highlightBlockIds` and `spotlights` alongside the AI reply — lighting up and pulsing the exact broken block in the Blockly workspace in sync with the mentor's explanation.

### 5. Socratic Guardrails & Ephemeral Adaptive Memory
- **Progressive 3-Level Hints:** Level 1 (gentle area clue) → Level 2 (exact block/line + concept) → Level 3 (clear fix guidance), preventing instant answer spoilers.
- **Anti-Bloat Coaching:** Enforces concise 1–2 sentence replies (under 25 words in live Studio mode) with no lecture walls.
- **Honesty Guardrail:** The LLM is strictly instructed *never* to claim code is verified or fixed — only the sandboxed execution engine on **ILMUplay Go / Handheld** validates the real patch.
- **Privacy-First Session Adaptation (`session_context.py`):** Tracks failed attempts, repeated identical wrong code submissions, and hint effectiveness in a temporary 2-hour session store (no accounts or long-term profiling) so the mentor switches teaching angles instead of repeating the same hint.

### 6. Expressive Malaysian / SEA Neural Voice & Animated Avatar
- **Neural Text-to-Speech (`studio/src/app/api/mentor-tts/route.ts`):** Streams natural Southeast Asian English neural speech via `msedge-tts` defaulting to **`en-SG-LunaNeural`** (plus **`ms-MY-YasminNeural`** / **`ms-MY-OsmanNeural`** for Bahasa Melayu), backed by speech-text cleanup (`speech-text.ts`), an in-memory LRU MP3 cache, and pre-generated mission intro clips.
- **Emotion-Driven Prosody & Animation:** Structured LLM fields (`emotion`, `animation`, `speakingStyle`, `responseType`) simultaneously tune voice pitch/speed (`+4% / +2Hz` when celebrating, `-4% / -1Hz` when thinking) and drive the animated SVG mentor avatar (`mentor-avatar.tsx`) to wave, point at blocks, think, lip-sync, and cheer.

---

## The 5 Debugging Missions (*Wau Adventure*)

| # | Mission | Broken Gameplay Symptom | Concept | What Learners Fix |
| :-: | :--- | :--- | :--- | :--- |
| **01** | **The Confused Kite** | Pressing UP makes the wau dive DOWN | Operators & Coordinates | Swap reversed signs on `dy = ±speed` |
| **02** | **The Missing Score** | Collecting gold coins leaves score stuck at `0` | Variables & Assignment | Fix `score += 0` to increment by `1` |
| **03** | **The Invisible Collision** | Kite passes straight through obstacles | Conditionals & Boolean Logic | Remove inverted negation `!isColliding` |
| **04** | **The Lonely Obstacle** | Only 1 obstacle ever spawns in the opening wave | Loops | Update loop bound from `i < 1` to `i < 5` |
| **05** | **The Broken Shield** | Active shield glows, but hits still cost a life | Functions & Return Values | Return live `blockDamage` instead of hardcoded `false` |

---

## Three Targets, One Live Debugging Loop

| Component | Path | Highlights |
| :--- | :--- | :--- |
| **Connected Studio** | [`studio/`](./studio) | Next.js 15, React 19, Tailwind v4, Blockly + Monaco dual editor, 0ms Console X-Ray, 1-Tap Detective Proof, ILMU Mentor AI + Neural Voice |
| **ILMUplay Go** | [`src/`](./src) | Phaser 3 mobile/web game console, Capacitor 9 (Android & iOS), **custom bounded sandboxed JS runtime** (`src/runtime/` — lexer, recursive-descent parser, AST serializer, safe interpreter) |
| **ILMUplay Handheld** | [`ILMUplayHandheld/`](./ILMUplayHandheld) | Dedicated **ESP32-S3 + 320×240 ILI9341 SPI TFT** firmware with direct HTTPS Studio sync, 6-digit pairing, trusted device reconnect, and on-device patch validator |

---

## Project Structure

```text
ILMU_PLAY/
├── src/                        # ILMUplay Go — Phaser 3 game, custom sandboxed JS runtime, mobile shell
├── studio/                     # Connected Studio — Next.js 15 landing page, Blockly/Monaco workbench, APIs
│   ├── src/lib/mentor-rag.ts   # Native serverless 103-chunk BM25 RAG retriever
│   ├── src/lib/mission-guide.ts# Live code diagnostic engine & Block Spotlight targets
│   ├── src/app/api/go-mentor/  # 3-tier AI orchestration route (FastAPI -> RAG+LLM -> RAG Guide)
│   ├── src/app/api/mentor-tts/ # Neural Malaysian/SEA TTS streaming endpoint with prosody + LRU cache
│   └── ilmu-mentor/            # Optional Python FastAPI vector RAG service (NumPy / Supabase pgvector)
├── ILMUplayHandheld/           # ESP32-S3 pocket console C++ firmware (320x240 TFT + Wi-Fi HTTPS)
├── android/ & ios/             # Capacitor 9 native mobile wrappers
├── tests/                      # Vitest suites (engine, sandboxed runtime, validation, regression)
└── docs/                       # Architecture notes, integration contracts & test reports
```

---

## Quick Start

### 1. Clone & Install
```sh
git clone https://github.com/Risikesan26/ILMUPlay.git
cd ILMUPlay
npm ci
npm --prefix studio ci
```

### 2. Configure AI & Session Environment *(optional for local dev)*
Create `studio/.env.local` to enable live LLM generation and persistent pairing across deployments (without keys, Studio runs cleanly with in-memory sessions + native 103-chunk RAG guide):

```env
# AI Mentor — defaults to ILMU LLM (ilmu-glm-5.3 @ https://api.ilmu.ai/v1)
ILMU_API_KEY=your_ilmu_or_llm_api_key
ILMU_MODEL=ilmu-glm-5.3

# Optional: switch neural voice (default: en-SG-LunaNeural; Malay: ms-MY-YasminNeural)
MENTOR_TTS_VOICE=en-SG-LunaNeural

# Optional: Supabase Postgres for Vercel serverless pairing sessions
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key

# Optional: external Python FastAPI RAG mentor service
ILMU_MENTOR_URL=http://127.0.0.1:8008
```

### 3. Run Locally
- **Connected Studio** (`http://localhost:3100`):
  ```sh
  npm --prefix studio run dev -- --hostname 0.0.0.0 --port 3100
  ```
- **ILMUplay Go** (`http://localhost:5173`):
  ```sh
  npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
  ```
- **ILMU Mentor FastAPI Service** *(optional, `http://127.0.0.1:8008` — see [docs/studio/ilmu-mentor/README.md](./docs/studio/ilmu-mentor/README.md))*:
  ```sh
  cd studio/ilmu-mentor
  python -m uvicorn app.main:app --host 127.0.0.1 --port 8008
  ```

### 4. Test, Lint & Build
```sh
npm test                          # Vitest runtime, engine & mission validation suites
npm run build                     # Build ILMUplay Go
npm --prefix studio run lint      # ESLint Connected Studio
```

### 5. Android APK Build
```sh
npm run android:sync
cd android && ./gradlew assembleDebug
```
The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Development Tools

- **ILMUCode** — Core game engine, sandboxed JS runtime, application pages, and initial UI.
- **Antigravity** — Complex UI screens, interactive layouts, AI mentoring polish, and visual design refinement.
