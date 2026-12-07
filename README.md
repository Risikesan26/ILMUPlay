<div align="center">

# ILMUplay

### **We built a game console that ships broken — so kids fix its code live over Wi-Fi.**

[![ILMUplay Studio](https://img.shields.io/badge/ILMUplay_Studio-ilmuplay.vercel.app-F4711C?style=for-the-badge)](https://ilmuplay.vercel.app)
[![ILMUplay Go Hardware](https://img.shields.io/badge/ILMUplay_Go-ESP32--S3_TFT-FFC93C?style=for-the-badge&logo=espressif&logoColor=15193D)](./ILMUplayHandheld)
[![Next.js 15](https://img.shields.io/badge/Studio-Next.js_15-15193D?style=for-the-badge&logo=nextdotjs&logoColor=white)](./studio)
[![Phaser 3](https://img.shields.io/badge/Go_Mobile-Phaser_3-2BBFA3?style=for-the-badge)](./src)
[![ILMUplay Mentor](https://img.shields.io/badge/ILMUplay_Mentor-ILMU_LLM_%2B_103--Chunk_RAG-6D4AFF?style=for-the-badge)](#inside-the-ai--ilmuplay-mentor)

<br/>

<img src="./docs/images/hero-handheld-studio.jpg" alt="3D-printed ILMUplay Go handheld running Wau Adventure next to ILMUplay Studio on a laptop" width="100%" />

*3D-printed **ILMUplay Go** (ESP32-S3 + 320×240 TFT) paired wirelessly to **ILMUplay Studio**.*

</div>

---

## Who It's For

| 🧒 Young Coders (Ages 9–15) | 🏫 Classrooms & STEM Clubs | 🏡 Parents & Mentors |
| :--- | :--- | :--- |
| Move from **Block Coding** to real **JavaScript** by fixing bugs inside a playable Malaysian game. | Run guided or self-paced debugging labs backed by **ILMUplay Mentor** (EN / BM, zero setup). | Turn screen time into real problem-solving — kids collect **Concept Power Cards** as they patch **ILMUplay Go**. |

---

## See It In Action

Press **UP** and the Kelantanese *wau bulan* dives **DOWN**. Grab a coin and the score stays `0`. Every mission hides a real bug — kids debug it in **Blocks** or **JavaScript** inside **ILMUplay Studio** with **ILMUplay Mentor**, then beam the patch straight back to **ILMUplay Go**.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/images/live-gameplay-sync.jpg" alt="Flying Wau Adventure on ILMUplay Go while ILMUplay Studio shows Go connected" width="100%" />
      <br/>
      <strong>1 · Play & Live Sync</strong> — Fly over Kelantan paddy fields on <strong>ILMUplay Go</strong> while <strong>ILMUplay Studio</strong> tracks progress over Wi-Fi (<code>Go connected</code>).
    </td>
    <td width="50%" valign="top">
      <img src="./docs/images/handheld-bug-screen.jpg" alt="Close-up of ILMUplay Go displaying Bug Found Mission 03 The Invisible Collision" width="100%" />
      <br/>
      <strong>2 · Hit a Bug → Beam the Fix</strong> — <strong>ILMUplay Go</strong> freezes on the bug, shows a clue, and pushes the broken code to <strong>ILMUplay Studio</strong>.
    </td>
  </tr>
</table>

```diff
// Mission 01 — The Confused Kite (patched live over Wi-Fi)
  if (up) {
-   dy = speed;     // Bug: positive y dives DOWN
+   dy = -speed;    // Fix: y = 0 is top — negative climbs UP
  }
```

---

## System Architecture

```mermaid
flowchart TB
    subgraph L1["1 · ILMUplay Go (Play & Verify)"]
        direction LR
        HW["ILMUplay Go (Handheld)<br/>ESP32-S3 · 320x240 TFT<br/>C++ Firmware + On-Device Validator"]
        GO["ILMUplay Go (Mobile / Web)<br/>Android / iOS / Web · Phaser 3<br/>Custom Sandboxed JS Interpreter"]
    end

    subgraph L2["2 · ILMUplay Studio (Cloud Sync & Editor)"]
        direction LR
        RELAY["Session Relay (/api/go-session)<br/>6-Digit Pairing · Hot-Patch Queue<br/>Supabase Postgres"]
        STUDIO["ILMUplay Studio Workbench<br/>Next.js 15 · Blockly + Monaco<br/>0ms Console X-Ray · Block Spotlight"]
    end

    subgraph L3["3 · ILMUplay Mentor (AI Coaching Engine)"]
        direction LR
        DIAG["Live Code Diagnostics<br/>mission-guide.ts<br/>FIXED vs STILL_BUGGY"]
        RAG["Dual-Engine RAG<br/>19 Docs · 103 Chunks<br/>BM25 (<2ms) / FastAPI pgvector"]
        LLM["LLM Gateway<br/>ILMU ilmu-glm-5.3 (default)<br/>+ Gemini · Claude · OpenAI"]
        TTS["SEA Neural Voice<br/>msedge-tts (en-SG / ms-MY)<br/>Emotion Prosody + SVG Avatar"]
    end

    HW <-->|"Wi-Fi HTTPS"| RELAY
    GO <-->|"Wi-Fi HTTPS"| RELAY
    RELAY <-->|"Live State"| STUDIO

    STUDIO -->|"Live Code + Question"| DIAG
    DIAG -->|"Slot Diagnosis"| RAG
    RAG -->|"Top-K CS Chunks"| LLM
    LLM -->|"Short Hint + Spotlight IDs"| STUDIO
    LLM -->|"Emotion + Style"| TTS
    TTS -->|"MP3 Audio"| STUDIO

    classDef console fill:#1E3A5F,stroke:#38BDF8,stroke-width:2px,color:#FFFFFF
    classDef studio fill:#1B2440,stroke:#F4711C,stroke-width:2px,color:#FFFFFF
    classDef ai fill:#271E54,stroke:#A78BFA,stroke-width:2px,color:#FFFFFF

    class HW,GO console
    class RELAY,STUDIO studio
    class DIAG,RAG,LLM,TTS ai
```

---

## Inside the AI — ILMUplay Mentor

No generic sidebar chatbot — **ILMUplay Mentor** reads the student's live blocks, retrieves CS curriculum chunks, highlights the exact buggy block, and speaks in a natural Southeast Asian voice.

| AI Layer | How It Works |
| :--- | :--- |
| **ILMU LLM Gateway** | Defaults to **`ilmu-glm-5.3`** (`api.ilmu.ai/v1`) with zero-config auto-routing for **Gemini**, **Claude**, and **OpenAI**. |
| **Dual-Engine 103-Chunk RAG** | Native serverless TypeScript **BM25 + TF-IDF** (`< 2ms` on Vercel, cross-concept detection) + optional Python **FastAPI + `pgvector`** service with EN/BM & age-band (9–11 / 12–15) prompting. |
| **Live Code Diagnostics + Spotlight** | `diagnoseMissionCode()` checks each editable slot (`FIXED` / `STILL_BUGGY`) before prompting, then pulses the exact broken Blockly block in sync with the reply. |
| **3-Tier Zero-Downtime Fallback** | `FastAPI Vector RAG` → `Native RAG + Direct LLM` → `Native RAG Code Guide` — never breaks even offline or without an API key. |
| **Socratic Guardrails** | 3-level progressive hints, `< 25`-word live coaching replies, ephemeral 2-hour struggle memory, and an honesty rule (only **ILMUplay Go**'s runtime can mark a fix verified). |
| **SEA Neural Voice + Avatar** | `msedge-tts` (`en-SG-LunaNeural` / `ms-MY-YasminNeural`) with emotion-driven pitch/speed prosody, LRU MP3 cache, and an animated SVG mentor puppet. |

<details>
<summary><strong>Inspect the 3-Tier AI Pipeline & 19-Doc RAG Knowledge Base</strong></summary>

```mermaid
flowchart LR
    Q["Student Question"] --> PREP["Live Code Check<br/>+ 103-Chunk BM25"]
    PREP --> T1{"1. FastAPI Mentor<br/>Reachable?"}
    T1 -->|Yes| OUT["Reply + Block Spotlight<br/>+ RAG Sources"]
    T1 -->|No| T2{"2. LLM API Key<br/>Configured?"}
    T2 -->|Yes| OUT
    T2 -->|No / Offline| T3["3. Native RAG +<br/>Code-Aware Guide"]
    T3 --> OUT

    classDef step fill:#1B2440,stroke:#2BBFA3,stroke-width:2px,color:#FFFFFF
    classDef gate fill:#271E54,stroke:#FFC93C,stroke-width:2px,color:#FFFFFF
    class Q,PREP,T3,OUT step
    class T1,T2 gate
```

- **13 CS & Debugging Guides:** `variables`, `operators`, `conditions`, `loops`, `functions`, `coordinates`, `events`, `collision_detection`, `data_types`, `game_logic`, `javascript_fundamentals`, `debugging_techniques`, `common_mistakes`
- **6 Mission Guides:** `wau_adventure_overview` + dedicated diagnostics for `mission01`–`mission05` (compiled into **103 chunks** via `studio/scripts/build-rag-kb.mjs`)

</details>

---

## The 5 Bugs (*Wau Adventure*)

| # | Mission | What's Broken on ILMUplay Go | Concept | Fix |
| :-: | :--- | :--- | :--- | :--- |
| **01** | **The Confused Kite** | UP dives down, DOWN climbs up | Operators | `dy = -speed` / `dy = speed` |
| **02** | **The Missing Score** | Coins leave score stuck at `0` | Variables | `score += 1` |
| **03** | **The Invisible Collision** | Kite passes through obstacles | Conditions | `!isColliding` → `isColliding` |
| **04** | **The Lonely Obstacle** | Only 1 obstacle ever spawns | Loops | `i < 1` → `i < 5` |
| **05** | **The Broken Shield** | Active shield still loses a life | Functions | `return false` → `return blockDamage` |

---

## Components in This Repo

| Component | Path | Stack |
| :--- | :--- | :--- |
| **ILMUplay Go (Handheld)** | [`ILMUplayHandheld/`](./ILMUplayHandheld) | ESP32-S3 · 320×240 ILI9341 TFT · C++ Wi-Fi HTTPS · 6-digit pair · on-device validator |
| **ILMUplay Go (Mobile / Web)** | [`src/`](./src) | TypeScript · Vite · Phaser 3 · Capacitor 9 (Android/iOS) · custom sandboxed JS runtime |
| **ILMUplay Studio** | [`studio/`](./studio) | Next.js 15 · React 19 · Tailwind v4 · Blockly + Monaco · **ILMUplay Mentor** AI + Neural TTS |

---

## Quick Start

```sh
git clone https://github.com/Risikesan26/ILMUPlay.git && cd ILMUPlay
npm ci && npm --prefix studio ci

# ILMUplay Studio (http://localhost:3100)
npm --prefix studio run dev -- --hostname 0.0.0.0 --port 3100

# ILMUplay Go mobile/web console (http://localhost:5173)
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

<details>
<summary><strong>Env Setup, Optional FastAPI ILMUplay Mentor, Tests & Android APK</strong></summary>

**Optional `studio/.env.local`** *(works out of the box locally without keys using in-memory sessions + native 103-chunk RAG)*:
```env
ILMU_API_KEY=your_ilmu_or_llm_api_key
ILMU_MODEL=ilmu-glm-5.3
MENTOR_TTS_VOICE=en-SG-LunaNeural
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key
ILMU_MENTOR_URL=http://127.0.0.1:8008
```

**Optional Python FastAPI Vector RAG ILMUplay Mentor (`:8008`):**
```sh
cd studio/ilmu-mentor
python -m uvicorn app.main:app --host 127.0.0.1 --port 8008
```

**Verify & Build APK:**
```sh
npm test && npm run build && npm --prefix studio run lint
npm run android:sync && cd android && ./gradlew assembleDebug
```

</details>

---

## Development Tools

> **Built primarily with ILMUCode** — powering the core architecture and implementation of **ILMUplay**, supported by Codex and Antigravity for integration and visual polish.

| Tool | Role | What It Built |
| :--- | :---: | :--- |
| **ILMUCode** | **Primary** | Core **ILMUplay Go** game engine, custom sandboxed JS runtime, **ILMUplay Studio** application pages, core **ILMUplay Mentor** logic, and foundational UI. |
| **Codex** | Supporting | Cross-system code integration connecting **ILMUplay Go**, **ILMUplay Studio**, and **ILMUplay Mentor** (session relay contracts, live patch sync, and end-to-end verification). |
| **Antigravity** | Supporting | Complex UI screen refinement, interactive layouts, and visual polish. |
