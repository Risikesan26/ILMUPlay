// ---------------------------------------------------------------------------
// Native TypeScript RAG Retriever for ILMU Mentor (runs directly on Vercel
// serverless & local Next.js with zero external Python dependency).
//
// Indexes all heading-based chunks compiled from
// `studio/ilmu-mentor/knowledge_base/docs/*.md` using TF-IDF + BM25-weighted
// cosine similarity + concept-aware boosting.
// ---------------------------------------------------------------------------

import { KNOWLEDGE_CHUNKS, type KnowledgeChunk } from "./knowledge-base.generated";

export interface RetrievedKnowledge {
  chunk: KnowledgeChunk;
  score: number;
}

const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "to", "of", "in", "on", "at", "for", "with", "from", "by", "about",
  "into", "it", "its", "this", "that", "these", "those", "my", "your",
  "our", "i", "me", "we", "you", "they", "them", "do", "does", "did",
  "can", "could", "should", "would", "will", "just", "very", "so", "and",
  "or", "but", "if", "then", "else", "as", "what", "how", "why", "where",
  "when", "which", "who", "please", "help", "explain", "tell", "simple",
  "words", "mean", "means", "work", "works", "working", "code", "game",
]);

const CONCEPT_KEYWORDS: Record<string, string[]> = {
  variables: ["variable", "variables", "score", "store", "assign", "assignment", "let", "const", "box"],
  operators: ["operator", "operators", "plus", "minus", "negative", "positive", "coordinate", "coordinates", "sign", "direction", "dy", "speed"],
  conditions: ["condition", "conditions", "conditional", "boolean", "true", "false", "not", "negation", "collision", "collide", "colliding", "&&", "!"],
  loops: ["loop", "loops", "repeat", "for", "while", "iteration", "counter", "spawn", "infinite"],
  functions: ["function", "functions", "return", "parameter", "parameters", "argument", "call", "reusable", "shield"],
  debugging: ["debug", "debugging", "nan", "undefined", "error", "mistake", "syntax", "crash", "event", "events"],
};

function tokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const raw = lower.match(/[a-z0-9_]+|&&|\|\||\+=|-=|===|==|!=|!/g) ?? [];
  const out: string[] = [];
  for (const tok of raw) {
    if (tok.length <= 1 && tok !== "!") continue;
    if (STOPWORDS.has(tok)) continue;
    // Light suffix normalization so "variables" matches "variable", "loops" -> "loop", "colliding" -> "collid"
    const stem =
      tok.length > 4 && tok.endsWith("ing")
        ? tok.slice(0, -3)
        : tok.length > 4 && tok.endsWith("es")
          ? tok.slice(0, -2)
          : tok.length > 3 && tok.endsWith("s") && !tok.endsWith("ss")
            ? tok.slice(0, -1)
            : tok;
    out.push(stem);
  }
  return out;
}

interface IndexedChunk {
  chunk: KnowledgeChunk;
  tf: Map<string, number>;
  length: number;
  titleTokens: Set<string>;
  conceptLower: string;
}

// Precompute IDF table once per cold start (~103 chunks -> <2ms)
const INDEX: IndexedChunk[] = [];
const DOC_FREQ = new Map<string, number>();
let AVG_DOC_LEN = 1;

(function buildIndex() {
  let totalLen = 0;
  for (const chunk of KNOWLEDGE_CHUNKS) {
    const tokens = tokenize(`${chunk.concept} ${chunk.title} ${chunk.text}`);
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    for (const unique of tf.keys()) {
      DOC_FREQ.set(unique, (DOC_FREQ.get(unique) ?? 0) + 1);
    }
    const titleTokens = new Set(tokenize(`${chunk.concept} ${chunk.title}`));
    INDEX.push({
      chunk,
      tf,
      length: Math.max(1, tokens.length),
      titleTokens,
      conceptLower: `${chunk.concept} ${chunk.sourceDoc}`.toLowerCase(),
    });
    totalLen += tokens.length;
  }
  AVG_DOC_LEN = Math.max(1, totalLen / Math.max(1, INDEX.length));
})();

export function detectQuestionConcepts(text: string): string[] {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const [concept, words] of Object.entries(CONCEPT_KEYWORDS)) {
    if (words.some((w) => (w.length <= 2 ? lower.includes(w) : new RegExp(`\\b${w}`, "i").test(lower)))) {
      matched.push(concept);
    }
  }
  return matched;
}

export function retrieveKnowledge(params: {
  query: string;
  conceptHint?: string | null;
  missionId?: string | null;
  topK?: number;
}): RetrievedKnowledge[] {
  const { query, conceptHint, missionId, topK = 4 } = params;
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const qConcepts = detectQuestionConcepts(query);
  const normConceptHint = conceptHint?.trim().toLowerCase() ?? "";
  // Drop mission concept boost if the student explicitly asks about a DIFFERENT concept
  const effectiveConcept =
    qConcepts.length > 0 && normConceptHint && !qConcepts.includes(normConceptHint)
      ? qConcepts[0]
      : normConceptHint || qConcepts[0] || "";

  const missionNum = missionId?.match(/(\d)/)?.[1] ?? "";
  const totalDocs = INDEX.length;
  const k1 = 1.4;
  const b = 0.65;

  const scored: RetrievedKnowledge[] = [];
  for (const entry of INDEX) {
    let score = 0;
    for (const qt of queryTokens) {
      const f = entry.tf.get(qt) ?? 0;
      if (f === 0) continue;
      const df = DOC_FREQ.get(qt) ?? 1;
      const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
      const bm25 = (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + b * (entry.length / AVG_DOC_LEN)));
      score += bm25;
      if (entry.titleTokens.has(qt)) score += idf * 0.85;
    }

    if (score <= 0) continue;

    // Gentle concept, definition & mission alignment boosts
    if (effectiveConcept && entry.conceptLower.includes(effectiveConcept.slice(0, 5))) {
      score *= 1.3;
    }
    if (/\b(what is|what are|define|meaning of)\b/i.test(query) && /^what (is|are)\b/i.test(entry.chunk.title)) {
      score *= 1.8;
    }
    if (missionNum && entry.chunk.sourceDoc.includes(`mission0${missionNum}`)) {
      score *= 1.2;
    } else if (entry.chunk.isMissionDoc && missionNum && !entry.chunk.sourceDoc.includes(`mission0${missionNum}`)) {
      // Avoid pulling a different mission's doc into the active mission
      score *= 0.55;
    }

    scored.push({ chunk: entry.chunk, score: Number(score.toFixed(3)) });
  }

  scored.sort((a, bScore) => bScore.score - a.score);
  return scored.slice(0, topK);
}

/**
 * Formats top retrieved chunks cleanly for LLM prompt injection.
 */
export function formatRagContext(results: RetrievedKnowledge[]): string {
  if (results.length === 0) return "";
  return results
    .map(
      (r, idx) =>
        `[${idx + 1}] ${r.chunk.concept} — ${r.chunk.title} (${r.chunk.sourceDoc}):\n${r.chunk.text.slice(0, 520)}`,
    )
    .join("\n\n");
}

/**
 * Extracts a clean, conversational 1–2 sentence explanation from the best
 * retrieved knowledge-base chunk (stripping markdown code fences & headings)
 * so spoken TTS + chat bubbles sound natural even without an external LLM.
 */
export function summarizeChunkForStudent(chunk: KnowledgeChunk): string {
  const cleaned = chunk.text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();

  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) ?? [cleaned];
  let out = "";
  for (const s of sentences) {
    const candidate = `${out} ${s.trim()}`.trim();
    if (candidate.length > 230 && out.length > 60) break;
    out = candidate;
    if (out.length >= 165) break;
  }
  return out || cleaned.slice(0, 210);
}

export function getRagChunkCount(): number {
  return KNOWLEDGE_CHUNKS.length;
}
