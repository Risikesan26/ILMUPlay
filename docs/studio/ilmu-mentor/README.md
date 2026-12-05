# ILMU Mentor — AI Programming Tutor for ILMUplay

ILMU Mentor is the AI backend of ILMUplay, a debugging game that teaches
children aged 9–15 to code. It is a **standalone FastAPI service** with a
**Retrieval-Augmented Generation (RAG)** pipeline, a progressive hint system,
age-adaptive tutoring, and bilingual support (English / Bahasa Melayu).

> The main ILMUplay frontend is a separate project. This repo contains **only**
> the AI backend, the RAG knowledge base, and a standalone testing console at
> `http://localhost:8000/`.

---

## 1. Architecture

```
knowledge_base/docs/*.md ──chunking──▶ chunks (79)
                                          │ embed (OpenAI API or local embedder)
                                          ▼
                                    vector store (numpy in-memory
                                          or Supabase pgvector)
                                          │ cosine similarity search
                                          ▼
request ──▶ build_search_query ──▶ retrieved chunks ──▶ LLM prompt ──▶ response
                                                        (or retrieval-grounded
                                                         fallback, flagged)
```

| Module | Purpose |
|---|---|
| `app/main.py` | FastAPI app, CORS, lifespan (index build), static test console |
| `app/api/routes.py` | The four endpoints |
| `app/tutor.py` | Tutoring logic: chat / hint / analyze + fallback composer |
| `app/prompts.py` | Persona, age-band rules, language rules, hint-level rules |
| `app/llm.py` | OpenAI-compatible LLM client (env-configured) |
| `app/rag/chunker.py` | Markdown → heading-based chunks |
| `app/rag/embeddings.py` | OpenAI embedder + offline local embedder |
| `app/rag/vector_store.py` | In-memory numpy store + Supabase pgvector store |
| `app/rag/retriever.py` | Query building, similarity search, filtering |
| `app/schemas.py` | Pydantic request/response models (input validation) |
| `knowledge_base/docs/` | Markdown docs: 13 general concept docs + 6 Wau Adventure game docs |
| `static/index.html` | Standalone testing console |
| `eval/eval_prompts.py` | Prompt evaluation suite (bugs × levels × languages) |

## 2. Setup

Requirements: Python 3.11+.

```bash
cd ilmu-mentor
python -m venv .venv
.venv\Scripts\activate          # Windows  (source .venv/bin/activate on macOS/Linux)
pip install -r requirements.txt
copy .env.example .env          # then edit .env (see below)
uvicorn app.main:app --reload --port 8000
```

- API + interactive docs (Swagger): **http://localhost:8000/docs**
- Test console: **http://localhost:8000/**

### Configuration

Copy `.env.example` → `.env`. Key variables:

| Variable | Default | Notes |
|---|---|---|
| `LLM_PROVIDER` | `openai` | `anthropic` (Messages API, e.g. api.ilmu.ai/anthropic) or `openai` (chat completions / Ollama) |
| `LLM_API_KEY` | *(empty)* | Key for the chosen provider. **Empty = retrieval-only mode** |
| `LLM_BASE_URL` | OpenAI | e.g. `https://api.ilmu.ai/anthropic` for the ILMU gateway |
| `LLM_MODEL` | `gpt-4o-mini` | e.g. `ilmu-glm-5.3` on the ILMU gateway |
| `EMBEDDING_PROVIDER` | `auto` | `auto` / `openai` / `local` (offline, no API needed) |
| `VECTOR_STORE` | `memory` | `memory` (numpy) or `supabase` (pgvector) |
| `RETRIEVAL_TOP_K` | `4` | Chunks injected into each prompt |
| `ALLOWED_ORIGINS` | localhost:3000 | CORS for the ILMUplay frontend |

### Operating modes (honest by design)

| Mode | When | Behaviour |
|---|---|---|
| **Full AI** | `LLM_API_KEY` set (provider `anthropic` or `openai`) | LLM generates grounded responses, `generated_by: "llm"` |
| **Retrieval-only** | no key | Responses composed from retrieved KB sections, **flagged** `generated_by: "retrieval_fallback"` and the message says so. The service never pretends a model is connected. `/api/health` reports `llm_connected: false`. |

The RAG pipeline is genuine in both modes: real chunking, real embeddings,
real vector similarity search over the same corpus.

### Supabase pgvector (optional)

1. Run `data/supabase_schema.sql` in the Supabase SQL editor
   (adjust the `vector(1536)` dimension if you use another embedding model).
2. Set `VECTOR_STORE=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` in `.env`.
3. Restart — chunks are embedded and upserted on startup, searched via the
   `match_ilmu_mentor_kb` RPC (cosine similarity).

## 3. API reference

Base URL: `http://localhost:8000`. All responses share the
`MentorResponse` envelope:

```json
{
  "success": true,
  "concept": "Variables",
  "hint_level": 1,
  "message": "Look at the value being added to your score.",
  "suggested_action": "Check what happens when a star is collected.",
  "next_hint_available": true,
  "language": "en",
  "age_group": "9-11",
  "generated_by": "llm",
  "retrieval": {
    "query": "Variables score is NaN ...",
    "provider": "local:hash-512",
    "chunks": [{"source_doc": "common_mistakes.md", "concept": "Common Programming Mistakes", "title": "8. NaN in score or position", "similarity": 0.62}]
  },
  "error": null
}
```

### GET /api/health

```bash
curl http://localhost:8000/api/health
```
```json
{"status": "ok", "llm_connected": false, "embedding_provider": "local:hash-512",
 "vector_store": "memory:numpy", "knowledge_chunks": 79, "version": "0.1.0"}
```

### POST /api/mentor/chat

```bash
curl -X POST http://localhost:8000/api/mentor/chat -H "Content-Type: application/json" -d '{
  "student": {"age_group": "9-11", "language": "en"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect 10 stars to win",
    "programming_concept": "Variables",
    "expected_behaviour": "Collecting a star adds 10 points",
    "actual_behaviour": "Score shows NaN after collecting a star"
  },
  "code": "let playerName = \"Ali\";\nfunction collectStar() {\n  score += 10;\n}\ncollectStar();",
  "question": "Why is my score showing NaN?"
}'
```

Response (retrieval-only mode, key points shown):

```json
{
  "success": true,
  "concept": "Variables",
  "hint_level": null,
  "message": "Your question: \"Why is my score showing NaN?\"\n\nILMU Mentor is running in retrieval-only mode ... 8. NaN in score or position: ... adding to a variable that was never initialised (undefined + 1 is NaN). Fix: initialise variables (let score = 0;) at the start.",
  "suggested_action": "Compare your code with the Common Programming Mistakes notes above — what's different?",
  "next_hint_available": true,
  "language": "en",
  "age_group": "9-11",
  "generated_by": "retrieval_fallback",
  "retrieval": {"query": "Variables Why is my score showing NaN? ...", "chunks": [ ... ]}
}
```

With `LLM_API_KEY` configured, `message` is the model's tutoring answer
(grounded on the same retrieved chunks) and `generated_by` is `"llm"`.

### POST /api/mentor/hint

```bash
curl -X POST http://localhost:8000/api/mentor/hint -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "ms"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect 10 stars",
    "programming_concept": "Loops",
    "expected_behaviour": "5 enemies spawn",
    "actual_behaviour": "Only 4 enemies appear"
  },
  "code": "for (let i = 1; i < 5; i++) {\n  spawnEnemy();\n}",
  "hint_level": 1,
  "previous_hints": []
}'
```

```json
{
  "success": true,
  "concept": "Loops",
  "hint_level": 1,
  "message": "Cubaan yang baik — jom kita rungkaikan masalah ini ...",
  "suggested_action": "Kembali ke kod kamu dan cari baris yang berkaitan dengan Loops.",
  "next_hint_available": true,
  "language": "ms",
  "generated_by": "retrieval_fallback",
  "retrieval": {"chunks": [{"concept": "Loops", "title": "Common loop bugs", "similarity": 0.34}]}
}
```

`hint_level` must be 1, 2 or 3 (validated). `next_hint_available` is `true`
for levels 1–2, `false` at level 3.

### POST /api/mentor/analyze

```bash
curl -X POST http://localhost:8000/api/mentor/analyze -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "en"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect 10 stars",
    "expected_behaviour": "Collecting a star adds 10 points",
    "actual_behaviour": "Score shows NaN"
  },
  "code": "function collectStar() {\n  score += 10;\n}\ncollectStar();"
}'
```

With an LLM configured, the model returns structured findings (each marked
`confirmed:` or `possible:`); without one, the analysis is the top retrieved
mistake entry. Same envelope, `issues` folded into `message`.

### Input validation

Bad input returns HTTP 422 with FastAPI's standard detail body, e.g.
`hint_level: 4`, `age_group: "8"`, empty `question`, `code` over 8000 chars.

## 4. Integrating with the ILMUplay React frontend

### Option A (recommended): the frontend's existing contract

The ILMUplay repo defines its mentor contract in `INTEGRATION_CONTRACTS.md`
(`MentorAdapter` in `src/lib/types.ts`). This service already implements it:

```
POST /api/mentor/sendMessage   -> MentorRequest  (with studentQuestion)  -> MentorResponse
POST /api/mentor/requestHint   -> MentorRequest  (without studentQuestion) -> MentorResponse
```

Request fields: `studentId`, `gameId`, `missionId`, `programmingConcept`
(`variables`/`operators`/`conditions`/`loops`/`functions`), `currentCode`,
`attemptCount`, `hintsRequested`, `studentQuestion`. Optional extensions the
adapter also accepts: `ageGroup` (`9-11`/`12-15`), `language` (`en`/`ms`),
`conversationHistory`, `hintLevel` (explicit 1–3; otherwise derived from
`hintsRequested`).

Response fields: `message`, `hintLevel` (1–3), `isAnswerRevealed` (true only
at level 3). Wau Adventure mission metadata (titles, concepts, expected vs
actual behaviour) is built in for `mission-01` … `mission-05`; unknown
missions fall back to generic context, so new games work immediately and gain
sharp retrieval once mission docs are added to the knowledge base.

To switch the frontend from its mock to this service, point
`NEXT_PUBLIC_MENTOR_URL` at `http://localhost:8000` and implement
`sendMessage`/`requestHint` in the mentor adapter — no UI changes needed.

### Option B: the full mentor API

The richer endpoints (`/api/mentor/chat`, `/api/mentor/hint`, `/api/mentor/analyze`)
add age-adaptive tutoring, bilingual responses, conversation memory, and
retrieval debug info — use them directly if the frontend can adopt the richer
request shape.

The mentor lives at its own origin (e.g. `http://localhost:8000`). Add it to
the backend's `ALLOWED_ORIGINS` (default already includes
`http://localhost:3000`).

**Recommended client wrapper** (TypeScript, drop into the ILMUplay repo):

```ts
// services/ilmuMentor.ts
const MENTOR_API = import.meta.env.NEXT_PUBLIC_MENTOR_API ?? "http://localhost:8000";

export interface MentorResponse {
  success: boolean;
  concept: string | null;
  hint_level: number | null;
  message: string;
  suggested_action: string | null;
  next_hint_available: boolean | null;
  language: "en" | "ms";
  age_group: "9-11" | "12-15" | null;
  generated_by: "llm" | "retrieval_fallback";
  retrieval?: { query: string; provider: string; chunks: { source_doc: string; concept: string; title: string; similarity: number }[] };
  error: string | null;
}

interface MentorRequest {
  student: { age_group: "9-11" | "12-15"; language: "en" | "ms" };
  game_context: {
    game_name: string;
    mission?: string | null;
    programming_concept?: string | null;
    expected_behaviour?: string | null;
    actual_behaviour?: string | null;
  };
  code?: string | null;
}

type ConversationTurn = { role: "student" | "mentor"; content: string };

async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(`${MENTOR_API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json()).detail ?? res.statusText);
  return res.json();
}

export const askMentor = (
  r: MentorRequest,
  question: string,
  conversation: ConversationTurn[] = [],
  previousHints: string[] = [],
) =>
  post<MentorResponse>("/api/mentor/chat", {
    ...r,
    question,
    conversation_history: conversation,
    previous_hints: previousHints,
  });

export const requestHint = (r: MentorRequest, hintLevel: 1 | 2 | 3, previousHints: string[] = []) =>
  post<MentorResponse>("/api/mentor/hint", { ...r, hint_level: hintLevel, previous_hints: previousHints });

export const analyzeCode = (r: MentorRequest) =>
  post<MentorResponse>("/api/mentor/analyze", r);

export const checkHealth = async () => (await fetch(`${MENTOR_API}/api/health`)).json();
```

**Integration notes:**

- **Conversation memory:** the chat endpoint is stateless; the frontend owns the
  dialogue. Send `conversation_history` (oldest first, roles `student` / `mentor`)
  so follow-up questions like "I already tried that" get context. After each
  response, append the student's question and the mentor's `message` to your
  local history. Cap it client-side (the API accepts max 40 turns; only the
  last 12 are injected into the prompt).
- Send `previous_hints` (the `message` values of earlier hints) so the tutor
  deepens instead of repeating.
- Render `message` as pre-wrapped text (it contains code snippets), show
  `suggested_action` as a highlighted "try this" line, and the three hint
  buttons should call `requestHint` with levels 1/2/3.
- `generated_by === "retrieval_fallback"` signals no LLM key on the server —
  useful for a small "degraded mode" badge in the UI.
- `retrieval.chunks` is optional debug data; you can ignore it in production.
- The backend itself keeps no session state — all context arrives per request.

## 5. Project layout

```
ilmu-mentor/
├── app/
│   ├── main.py            # FastAPI app
│   ├── config.py          # env settings
│   ├── schemas.py         # request/response models
│   ├── llm.py             # LLM client
│   ├── prompts.py         # persona / age / language / hint-level prompts
│   ├── tutor.py           # chat / hint / analyze + fallback
│   ├── api/routes.py
│   └── rag/
│       ├── chunker.py     embeddings.py  vector_store.py  retriever.py
├── knowledge_base/docs/   # 13 markdown docs, 79 chunks
├── static/index.html      # test console
├── data/supabase_schema.sql
├── samples/               # ready-to-run curl/PowerShell request examples
├── requirements.txt
└── .env.example
```

## 6. Error handling

- Invalid input → HTTP 422 (FastAPI/pydantic validation).
- LLM API failure at request time → falls back to retrieval-grounded response
  (flagged), never a crash.
- RAG index failure → `/api/health` reports `status: "degraded"` and endpoints
  return a clear 500 detail.
- Unhandled exceptions → JSON 500 via a global handler.

## 7. Extending the knowledge base

Add or edit markdown files in `knowledge_base/docs/` — each `##` section
becomes one chunk. Restart the service (or let `--reload` pick it up) and the
index rebuilds automatically. Keep sections self-contained: each chunk should
teach one idea, since chunks are retrieved independently.
