# Testing ILMU Mentor

This branch adds the **ILMU Mentor AI tutor backend** (RAG, FastAPI) and wires
the ILMUplay Studio chat panel to it. Here's how to try it.

## Quick test — backend only (2 minutes)

```bash
cd ilmu-mentor
python -m venv .venv
.venv\Scripts\activate            # Windows; `source .venv/bin/activate` on Mac/Linux
pip install -r requirements.txt
copy .env.example .env            # fill in an LLM key for full AI mode
python -m uvicorn app.main:app --port 8000
```

Then open **http://localhost:8000/** — the standalone test console with chat,
hint-level buttons, age group and English/Bahasa Melayu selectors.

- **No LLM key?** The service still runs: responses come from the
  retrieval-grounded fallback and are clearly flagged
  (`generated_by: "retrieval_fallback"`) — it never pretends the AI is live.
- Full API docs at http://localhost:8000/docs

API smoke tests: `bash samples/sample_requests.sh` (server must be running).
Prompt quality checks: `python eval/eval_prompts.py` (needs an LLM key).

## Full stack — backend + game frontend

Terminal 1 (backend):

```bash
cd ilmu-mentor
# activate venv as above
python -m uvicorn app.main:app --port 8000
```

Terminal 2 (frontend):

```bash
npm install
npm run dev
```

Then set your mentor URL in `.env.local` (create it in the repo root, it's
gitignored):

```
NEXT_PUBLIC_MENTOR_URL=http://localhost:8000
```

Open **http://localhost:3000**, go to Wau Adventure → Mission 1 → Studio →
**Mentor** panel. Ask "Why isn't my score increasing?" or tap a hint button —
the answer comes from the real AI tutor (replies take ~5-10 seconds; the LLM
is generating, not hanging). Without the env var, the frontend falls back to
the mock mentor automatically.

## What to look for while testing

1. **Level 1 hints** give a clue and a question — the answer is never revealed.
2. **Level 3** shows the corrected code and explains why it works.
3. **Ages 9–11** get simple vocabulary and block-programming references;
   **12–15** get more technical explanations.
4. **Bahasa Melayu** works end-to-end (select it in the test console, or pass
   `language: "ms"` from the frontend).
5. Follow-up questions remember the conversation (send `conversationHistory`).

Found something off? Note the mission, age group, language, and hint level —
that's exactly what the eval suite checks, so we can add it as a regression
test.

## LLM key

Get one for the ILMU gateway (Anthropic-compatible). Then in
`ilmu-mentor/.env` (gitignored — never commit it):

```
LLM_PROVIDER=anthropic
LLM_API_KEY=<your key>
LLM_BASE_URL=https://api.ilmu.ai/anthropic
LLM_MODEL=ilmu-glm-5.3
```

Details, API reference, and architecture: **ilmu-mentor/README.md**
