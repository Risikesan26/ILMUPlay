import { getMission } from "@/lib/game-data";
import {
  MISSION_GUIDES,
  diagnoseMissionCode,
  normalizeMissionKey,
  type MissionDiagnosis,
} from "@/lib/mission-guide";
import {
  detectQuestionConcepts,
  formatRagContext,
  getRagChunkCount,
  retrieveKnowledge,
  summarizeChunkForStudent,
  type RetrievedKnowledge,
} from "@/lib/mentor-rag";

export const runtime = "nodejs";

const actions = new Set(["requestHint", "sendMessage", "lessonIntro", "mentorChat"]);

interface MentorPayload {
  missionId?: string;
  missionTitle?: string;
  programmingConcept?: string;
  currentCode?: string;
  editorMode?: "blocks" | "text";
  attemptCount?: number;
  hintsRequested?: number;
  studentQuestion?: string;
  objective?: string;
  expected?: string;
  observed?: string;
  ageGroup?: string;
  attemptEvent?: "failed" | "solved" | null;
  conversationHistory?: { role: "student" | "mentor"; content: string }[];
}

export interface MentorSpotlightItem {
  blockId: string;
  shortLabel: string;
  parentLabel?: string;
  blockLabel: string;
  jsLine: string;
  where: string;
  why: string;
  isFixed: boolean;
}

interface LlmConfig {
  apiKey: string;
  baseUrl: string;
  isAnthropic: boolean;
  provider: "ilmu" | "anthropic" | "gemini" | "openai";
  model: string;
  host: string;
}

const DEFAULT_ILMU_BASE_URL = "https://api.ilmu.ai/v1";
const DEFAULT_ILMU_MODEL = "ilmu-glm-5.3";

function clampText(value: unknown, max = 600): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function resolveLlmConfig(): LlmConfig | null {
  const apiKey = (process.env.ILMU_API_KEY || process.env.LLM_API_KEY || "").trim();
  if (!apiKey) return null;

  const rawEnvBase = (process.env.LLM_BASE_URL || process.env.ILMU_API_BASE_URL || "").trim();
  const explicitProvider = (process.env.LLM_PROVIDER || "").trim().toLowerCase();
  const looksGeminiKey = apiKey.startsWith("AIza");
  const looksAnthropicKey = apiKey.startsWith("sk-ant-");
  const looksOpenAiKey = apiKey.startsWith("sk-proj-");

  // Default to ILMU OpenAI-compatible API (https://api.ilmu.ai/v1 · ilmu-glm-5.3)
  let baseUrl = rawEnvBase;
  if (!baseUrl) {
    if (looksGeminiKey) {
      baseUrl = "https://generativelanguage.googleapis.com/v1beta/openai";
    } else if (looksAnthropicKey || explicitProvider === "anthropic") {
      baseUrl = "https://api.anthropic.com";
    } else if (looksOpenAiKey) {
      baseUrl = "https://api.openai.com/v1";
    } else {
      baseUrl = DEFAULT_ILMU_BASE_URL;
    }
  }

  // Normalize accidental full endpoint URLs pasted into env vars
  baseUrl = baseUrl
    .replace(/\/+$/, "")
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/v1\/messages$/i, "");

  const isAnthropic =
    explicitProvider === "anthropic" ||
    baseUrl.toLowerCase().includes("anthropic") ||
    (looksAnthropicKey && !rawEnvBase);

  const isGemini = !isAnthropic && (looksGeminiKey || baseUrl.toLowerCase().includes("googleapis.com"));
  const isIlmu = !isAnthropic && !isGemini && baseUrl.toLowerCase().includes("ilmu.ai");
  const provider: LlmConfig["provider"] = isAnthropic
    ? "anthropic"
    : isGemini
      ? "gemini"
      : isIlmu
        ? "ilmu"
        : "openai";

  const model =
    (process.env.LLM_MODEL || process.env.ILMU_MODEL || "").trim() ||
    (isGemini ? "gemini-2.0-flash" : provider === "openai" ? "gpt-4o-mini" : DEFAULT_ILMU_MODEL);

  let host = "unknown";
  try {
    host = new URL(baseUrl).host;
  } catch {
    host = "invalid-url";
  }

  return { apiKey, baseUrl, isAnthropic, provider, model, host };
}

function buildSpotlightPayload(
  diagnosis: MissionDiagnosis | null,
  editorMode: "blocks" | "text",
): { highlightBlockIds: string[]; spotlights: MentorSpotlightItem[] } {
  if (!diagnosis) return { highlightBlockIds: [], spotlights: [] };
  const activeIds =
    diagnosis.unfixedBlockIds.length > 0
      ? diagnosis.unfixedBlockIds
      : diagnosis.targets.map((t) => t.blockId);

  const spotlights: MentorSpotlightItem[] = diagnosis.targets.map((t) => ({
    blockId: t.blockId,
    shortLabel: t.shortLabel,
    ...(t.parentLabel ? { parentLabel: t.parentLabel } : {}),
    blockLabel: t.blockLabel,
    jsLine: t.jsLine,
    where: editorMode === "blocks" ? t.whereBlocks : t.whereJs,
    why: t.why,
    isFixed: t.isFixed,
  }));

  return { highlightBlockIds: activeIds, spotlights };
}

function toRagSources(results: RetrievedKnowledge[]) {
  return results.map((r) => ({
    doc: r.chunk.sourceDoc,
    title: r.chunk.title,
    concept: r.chunk.concept,
    score: r.score,
  }));
}

function buildWhereAndWhyMessage(
  diagnosis: MissionDiagnosis,
  editorMode: "blocks" | "text",
): string {
  const unfixed = diagnosis.targets.filter((t) => !t.isFixed);
  if (unfixed.length === 0) {
    return editorMode === "blocks"
      ? "Every highlighted block looks ready! Hit Beam Fix to Console to test it on your game."
      : "Your code already looks set up for the fix! Hit Beam Fix to Console to test it.";
  }

  if (unfixed.length === 1) {
    const t = unfixed[0];
    const alreadyDoneNote =
      diagnosis.fixedBlockIds.length > 0 ? "Nice — you already fixed the first part! " : "";
    const where = editorMode === "blocks" ? t.whereBlocks : t.whereJs;
    return `${alreadyDoneNote}${where} ${t.why}`;
  }

  const guide = MISSION_GUIDES[diagnosis.missionKey];
  if (editorMode === "blocks") {
    const locations = unfixed
      .map((t) => (t.parentLabel ? `"${t.parentLabel}"` : `"${t.blockLabel}"`))
      .join(" and ");
    return `Look inside ${locations} — I lit up the two white boxes to change. ${guide.whySummary}`;
  }
  return `Look at the two lines inside if (up) and if (down). ${guide.whySummary}`;
}

function isConceptQuestion(q: string): boolean {
  return (
    /\b(what is|what are|what does|what do|what's|meaning of|define|difference between|how does a|how do .* work)\b/i.test(q) ||
    (/\b(nan|undefined|boolean|variable|loop|function|operator|coordinate|event|collision|syntax)\b/i.test(q) &&
      !/\b(where|which block|change|adjust|fix|not working|fail)\b/i.test(q))
  );
}

function buildRagGuideReply(
  action: string,
  payload: MentorPayload,
  diagnosis: MissionDiagnosis | null,
  ragResults: RetrievedKnowledge[],
) {
  const editorMode: "blocks" | "text" = payload.editorMode === "text" ? "text" : "blocks";
  const missionKey = normalizeMissionKey(payload.missionId);
  const guide = missionKey ? MISSION_GUIDES[missionKey] : undefined;
  const mission = payload.missionId ? getMission(payload.missionId) : undefined;
  const concept = clampText(payload.programmingConcept, 60) || guide?.conceptLabel || mission?.programmingConcept || "coding";
  const title = clampText(payload.missionTitle, 120) || guide?.title || mission?.title || "this mission";
  const expected = clampText(payload.expected, 300) || guide?.goalSummary || mission?.expectedBehaviour || "";
  const spotlight = buildSpotlightPayload(diagnosis, editorMode);
  const ragSources = toRagSources(ragResults);

  if (action === "lessonIntro") {
    const goalText = expected ? ` Goal: ${expected}` : "";
    return {
      topic: concept,
      generatedBy: "rag_guide",
      ragSources,
      dialogues: [
        {
          id: 1,
          text: `Mission Briefing: "${title}" (${concept}).${goalText}`,
          emotion: "happy",
          animation: "greeting",
        },
        {
          id: 2,
          text: "Compare what happens with what should happen, tap the buggy block, and beam your fix!",
          emotion: "encouraging",
          animation: "pointing",
        },
      ],
    };
  }

  if (action === "requestHint") {
    const hintList = guide ? guide.hints[editorMode] : (mission?.hints.map((h) => h.text) ?? []);
    const idx = Math.max(0, Math.min(Math.max(0, hintList.length - 1), Number(payload.hintsRequested) || 0));

    let hintText: string;
    if (diagnosis && diagnosis.fixedBlockIds.length > 0 && diagnosis.unfixedBlockIds.length > 0 && idx >= 1) {
      hintText = buildWhereAndWhyMessage(diagnosis, editorMode);
    } else if (diagnosis && diagnosis.allTargetsFixed) {
      hintText = "Your editable blocks already match a working fix! Tap Beam Fix to Console to test it.";
    } else {
      hintText =
        hintList[idx] ??
        (ragResults[0]
          ? summarizeChunkForStudent(ragResults[0].chunk)
          : "Look closely at the highlighted block and check its value or operator.");
    }

    return {
      message: hintText,
      hintLevel: idx + 1,
      isAnswerRevealed: idx + 1 >= 3,
      generatedBy: "rag_guide",
      ragSources,
      ...spotlight,
    };
  }

  // mentorChat / sendMessage
  if (payload.attemptEvent === "solved") {
    return {
      message: `Steady lah! You fixed "${title}" and nailed ${concept}. Ready for the next mission?`,
      emotion: "celebrating",
      animation: "cheer",
      speakingStyle: "enthusiastic",
      responseType: "celebration",
      generatedBy: "rag_guide",
      ragSources,
      highlightBlockIds: [],
      spotlights: spotlight.spotlights,
    };
  }

  if (payload.attemptEvent === "failed" && diagnosis) {
    return {
      message: `Almost there! ${buildWhereAndWhyMessage(diagnosis, editorMode)}`,
      emotion: "encouraging",
      animation: "point",
      speakingStyle: "warm",
      responseType: "guidance",
      generatedBy: "rag_guide",
      ragSources,
      ...spotlight,
    };
  }

  const q = clampText(payload.studentQuestion, 400);
  const qLower = q.toLowerCase();
  const hintsRequested = Math.max(0, Number(payload.hintsRequested) || 0);

  // Greeting / small talk
  if (/^(hi|hey|hello|hai|yo)\b/.test(qLower) && qLower.length < 30) {
    return {
      message: `Hey! I'm ILMU Mentor. Tap "Where to change & why" to light up the buggy block, or ask me any coding question!`,
      emotion: "happy",
      animation: "greeting",
      speakingStyle: "warm",
      responseType: "smalltalk",
      generatedBy: "rag_guide",
      ragSources: [],
      highlightBlockIds: [],
      spotlights: spotlight.spotlights,
    };
  }

  // Explicit "where to change / show me / highlight / adjust / stuck"
  if (
    diagnosis &&
    /\b(where|which block|adjust|change|show me|highlight|stuck|struggl|spot|find|first|start)\b/i.test(qLower)
  ) {
    return {
      message: buildWhereAndWhyMessage(diagnosis, editorMode),
      emotion: "encouraging",
      animation: "point",
      speakingStyle: "warm",
      responseType: "guidance",
      generatedBy: "rag_guide",
      ragSources,
      ...spotlight,
    };
  }

  // Conceptual question -> answer directly from the retrieved RAG KB chunk!
  if (isConceptQuestion(q) && ragResults.length > 0) {
    // Prefer a general concept doc chunk over a mission doc when answering "what is X?"
    const generalHit = ragResults.find((r) => !r.chunk.isMissionDoc) ?? ragResults[0];
    const explanation = summarizeChunkForStudent(generalHit.chunk);
    const askedConcepts = detectQuestionConcepts(q);
    const sameConcept =
      guide && (askedConcepts.length === 0 || askedConcepts.includes(guide.concept));

    return {
      message: sameConcept
        ? `${explanation} Want me to light up where ${guide?.concept ?? "this"} is used in your blocks?`
        : explanation,
      emotion: "curious",
      animation: "explain",
      speakingStyle: "warm",
      responseType: "explanation",
      generatedBy: "rag_guide",
      ragSources,
      highlightBlockIds: [],
      spotlights: spotlight.spotlights,
    };
  }

  // "Why is this not working?"
  if (/\b(why|not working|fail|bug|wrong|broken)\b/i.test(qLower)) {
    const firstUnfixed = diagnosis?.targets.find((t) => !t.isFixed);
    const msg = firstUnfixed
      ? `${firstUnfixed.why} ${editorMode === "blocks" ? firstUnfixed.whereBlocks : firstUnfixed.whereJs}`
      : ragResults[0]
        ? summarizeChunkForStudent(ragResults[0].chunk)
        : "Your current block values already look right! Tap Beam Fix to Console to test it.";
    return {
      message: msg,
      emotion: "thinking",
      animation: "explain",
      speakingStyle: "calm",
      responseType: "explanation",
      generatedBy: "rag_guide",
      ragSources,
      ...spotlight,
    };
  }

  // General freeform question: ground in top RAG chunk if strong match, else mission guide
  if (ragResults.length > 0 && ragResults[0].score >= 2.2) {
    const explanation = summarizeChunkForStudent(ragResults[0].chunk);
    return {
      message: explanation,
      emotion: "encouraging",
      animation: "explain",
      speakingStyle: "warm",
      responseType: "explanation",
      generatedBy: "rag_guide",
      ragSources,
      highlightBlockIds: [],
      spotlights: spotlight.spotlights,
    };
  }

  const defaultMsg = diagnosis
    ? buildWhereAndWhyMessage(diagnosis, editorMode)
    : guide?.hints[editorMode][Math.min(2, hintsRequested)] ??
      (ragResults[0]
        ? summarizeChunkForStudent(ragResults[0].chunk)
        : `Focus on ${concept} here — check the highlighted block to see what's causing the bug.`);

  return {
    message: defaultMsg,
    emotion: "encouraging",
    animation: "point",
    speakingStyle: "warm",
    responseType: "guidance",
    generatedBy: "rag_guide",
    ragSources,
    ...spotlight,
  };
}

async function invokeLlmMessages(
  cfg: LlmConfig,
  systemPrompt: string,
  chatMessages: { role: "user" | "assistant"; content: string }[],
  maxTokens: number,
  timeoutMs: number,
): Promise<{ content: string | null; status: number | null; error?: string }> {
  try {
    if (cfg.isAnthropic) {
      const root = cfg.baseUrl.endsWith("/v1") ? cfg.baseUrl.slice(0, -3) : cfg.baseUrl;
      const endpoint = `${root}/v1/messages`;
      const makeCall = (authHeader: Record<string, string>) =>
        fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01",
            ...authHeader,
          },
          body: JSON.stringify({
            model: cfg.model,
            max_tokens: maxTokens,
            temperature: 0.5,
            system: systemPrompt,
            messages: chatMessages,
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });

      let response = await makeCall({ "x-api-key": cfg.apiKey });
      if (response.status === 401 || response.status === 403) {
        response = await makeCall({ Authorization: `Bearer ${cfg.apiKey}` });
      }
      if (!response.ok) {
        const errText = (await response.text().catch(() => "")).slice(0, 140);
        return { content: null, status: response.status, error: `HTTP ${response.status}: ${errText || response.statusText}` };
      }
      const data = (await response.json()) as {
        content?: { type?: string; text?: string }[];
      };
      const content = data.content?.map((b) => b.text ?? "").join("").trim() || null;
      return { content, status: response.status };
    }

    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: [{ role: "system", content: systemPrompt }, ...chatMessages],
        temperature: 0.5,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const errText = (await response.text().catch(() => "")).slice(0, 140);
      return { content: null, status: response.status, error: `HTTP ${response.status}: ${errText || response.statusText}` };
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content?.trim() || null;
    return { content, status: response.status };
  } catch (err) {
    return {
      content: null,
      status: null,
      error: err instanceof Error ? err.message.slice(0, 120) : "LLM request failed",
    };
  }
}

async function callDirectLlm(
  action: string,
  payload: MentorPayload,
  diagnosis: MissionDiagnosis | null,
  ragResults: RetrievedKnowledge[],
): Promise<Record<string, unknown> | null> {
  const cfg = resolveLlmConfig();
  if (!cfg) return null;

  const editorMode: "blocks" | "text" = payload.editorMode === "text" ? "text" : "blocks";
  const age = clampText(payload.ageGroup, 16) || "9-11";
  const title = clampText(payload.missionTitle, 120) || diagnosis?.title || "Wau Adventure Mission";
  const concept = clampText(payload.programmingConcept, 60) || diagnosis?.concept || "programming";
  const objective = clampText(payload.objective, 300);
  const observed = clampText(payload.observed, 300);
  const expected = clampText(payload.expected, 300);
  const code = clampText(payload.currentCode, 2000);
  const hintsRequested = Math.max(0, Math.min(3, Number(payload.hintsRequested) || 0));

  const blockDiagnosticContext = diagnosis
    ? diagnosis.targets
        .map(
          (t) =>
            `- Block "${t.blockLabel}"${t.parentLabel ? ` (inside "${t.parentLabel}")` : ""}: ` +
            `status=${t.isFixed ? "FIXED" : "STILL_BUGGY"} | location=${editorMode === "blocks" ? t.whereBlocks : t.whereJs} | reason=${t.why}`,
        )
        .join("\n")
    : "";

  const ragContext = formatRagContext(ragResults.slice(0, 3));

  const systemPrompt = [
    `You are ILMU Mentor, a warm, friendly Malaysian coding buddy for a ${age}-year-old student debugging Wau Adventure inside ILMUplay Studio.`,
    "Write naturally like a kind human coach (spoken aloud via TTS). Keep every reply SHORT (1 to 3 clear sentences). No bullet lists, markdown symbols, or emojis.",
    editorMode === "blocks"
      ? "The student is in BLOCK CODING mode (Scratch-style blocks with white editable boxes). When guiding their fix, name the exact block & white box to tap AND explain WHY it fixes the bug. The UI highlights the block automatically!"
      : "The student is in JAVASCRIPT mode. Name the exact line to check AND explain WHY.",
    "Ground your explanations in the retrieved RAG knowledge base excerpts below.",
    `Mission: "${title}" | Concept: ${concept} | Editor Mode: ${editorMode}`,
    objective ? `Objective: ${objective}` : "",
    observed ? `Bug: ${observed}` : "",
    expected ? `Goal: ${expected}` : "",
    blockDiagnosticContext ? `Live editable block inspection:\n${blockDiagnosticContext}` : "",
    ragContext ? `Retrieved Knowledge Base (RAG):\n${ragContext}` : "",
    code ? `Student's current code:\n${code}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const chatMessages: { role: "user" | "assistant"; content: string }[] = [];

  if (action === "lessonIntro") {
    chatMessages.push({
      role: "user",
      content: `Give a 2-line mission intro for "${title}". Return ONLY valid JSON: {"dialogues":[{"text":"...","emotion":"happy"},{"text":"...","emotion":"encouraging"}]}. Keep each line under 150 characters.`,
    });
  } else if (action === "requestHint") {
    const level = Math.min(3, hintsRequested + 1);
    chatMessages.push({
      role: "user",
      content: `Give a Level ${level} hint (1=point to the right area & why, 2=pinpoint the exact buggy block & why, 3=clear clue explaining the fix). Reply in 1-2 short sentences.`,
    });
  } else {
    for (const turn of (payload.conversationHistory ?? []).slice(-6)) {
      if (turn?.content) {
        chatMessages.push({
          role: turn.role === "student" ? "user" : "assistant",
          content: clampText(turn.content, 500),
        });
      }
    }
    chatMessages.push({
      role: "user",
      content: clampText(payload.studentQuestion, 500) || "Where should I change the code and why?",
    });
  }

  const { content, error } = await invokeLlmMessages(cfg, systemPrompt, chatMessages, 512, 18_000);
  if (!content) {
    if (error) console.warn(`[ILMU Mentor] Direct LLM (${cfg.provider} @ ${cfg.host}, model=${cfg.model}) failed: ${error}`);
    return null;
  }

  const spotlight = buildSpotlightPayload(diagnosis, editorMode);
  const ragSources = toRagSources(ragResults);
  const qLower = clampText(payload.studentQuestion, 400).toLowerCase();
  const shouldHighlight =
    payload.attemptEvent !== "solved" &&
    (action === "requestHint" ||
      payload.attemptEvent === "failed" ||
      !isConceptQuestion(qLower));

  if (action === "lessonIntro") {
    try {
      const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      const parsed = JSON.parse(cleaned) as { dialogues?: { text?: string; emotion?: string }[] };
      if (Array.isArray(parsed.dialogues) && parsed.dialogues.length > 0) {
        return {
          topic: concept,
          generatedBy: `rag+llm:${cfg.model}`,
          ragSources,
          dialogues: parsed.dialogues.slice(0, 2).map((d, i) => ({
            id: i + 1,
            text: clampText(d.text, 240) || "Let's check the code and fix this bug!",
            emotion: d.emotion || (i === 0 ? "happy" : "encouraging"),
            animation: i === 0 ? "greeting" : "pointing",
          })),
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  if (action === "requestHint") {
    return {
      message: content,
      hintLevel: Math.min(3, hintsRequested + 1),
      isAnswerRevealed: Math.min(3, hintsRequested + 1) >= 3,
      generatedBy: `rag+llm:${cfg.model}`,
      ragSources,
      ...spotlight,
    };
  }

  return {
    message: content,
    emotion: payload.attemptEvent === "solved" ? "celebrating" : "encouraging",
    animation: payload.attemptEvent === "solved" ? "cheer" : shouldHighlight ? "point" : "explain",
    speakingStyle: payload.attemptEvent === "solved" ? "enthusiastic" : "warm",
    responseType: payload.attemptEvent === "solved" ? "celebration" : "guidance",
    generatedBy: `rag+llm:${cfg.model}`,
    ragSources,
    ...(shouldHighlight ? spotlight : { highlightBlockIds: [], spotlights: spotlight.spotlights }),
  };
}

export async function GET(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (action !== "health") {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const url = new URL(request.url);
  const runProbe = url.searchParams.get("probe") === "1";

  const proxyUrl = process.env.ILMU_MENTOR_URL;
  const llmCfg = resolveLlmConfig();
  let proxyReachable = false;
  let proxyLlmConnected = false;

  if (proxyUrl) {
    try {
      const res = await fetch(new URL("/api/health", proxyUrl), {
        signal: AbortSignal.timeout(4_000),
      });
      if (res.ok) {
        const data = (await res.json()) as { status?: string; llm_connected?: boolean };
        proxyReachable = data.status === "ok";
        proxyLlmConnected = Boolean(data.llm_connected);
      }
    } catch {
      proxyReachable = false;
    }
  }

  let llmReachable: boolean | null = null;
  let llmStatus: number | null = null;
  let llmError: string | undefined;

  if (runProbe && llmCfg) {
    const probe = await invokeLlmMessages(
      llmCfg,
      "Reply with OK.",
      [{ role: "user", content: "ping" }],
      8,
      8_000,
    );
    llmReachable = Boolean(probe.content);
    llmStatus = probe.status;
    llmError = probe.error;
  }

  const ragChunks = getRagChunkCount();
  const mode = proxyReachable
    ? proxyLlmConnected
      ? "rag_llm"
      : "rag_retrieval"
    : llmCfg && llmReachable !== false
      ? "rag_llm"
      : "rag_guide";

  return Response.json(
    {
      status: "ok",
      mode,
      ragActive: ragChunks > 0,
      ragChunks,
      proxyConfigured: Boolean(proxyUrl),
      proxyReachable,
      llmConfigured: Boolean(llmCfg) || proxyLlmConnected,
      ...(llmCfg
        ? {
            llmProvider: llmCfg.provider,
            llmHost: llmCfg.host,
            llmModel: llmCfg.model,
          }
        : {}),
      ...(runProbe ? { llmReachable, llmStatus, ...(llmError ? { llmError } : {}) } : {}),
      blockSpotlightSupported: true,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (!actions.has(action)) {
    return Response.json({ error: "Unknown mentor action." }, { status: 400 });
  }

  const rawBody = await request.text();
  if (rawBody.length > 14_000) return new Response(null, { status: 413 });

  let payload: MentorPayload = {};
  try {
    payload = JSON.parse(rawBody) as MentorPayload;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const editorMode: "blocks" | "text" = payload.editorMode === "text" ? "text" : "blocks";
  const diagnosis = diagnoseMissionCode(payload.missionId, payload.currentCode);
  const spotlight = buildSpotlightPayload(diagnosis, editorMode);

  // Run native RAG retrieval over all 103 KB chunks on every request.
  // When the student asks a standalone concept question (e.g. "what is a loop?"
  // while on the variables mission), query on their question directly so the
  // mission's concept doesn't drown out what they actually asked.
  const studentQ = clampText(payload.studentQuestion, 300);
  const askedConcepts = detectQuestionConcepts(studentQ);
  const missionConcept = clampText(payload.programmingConcept, 80).toLowerCase();
  const isCrossConceptQuestion =
    studentQ.length > 0 &&
    (isConceptQuestion(studentQ) ||
      (askedConcepts.length > 0 && Boolean(missionConcept) && !askedConcepts.includes(missionConcept)));

  const ragQuery = isCrossConceptQuestion
    ? studentQ
    : [
        studentQ,
        missionConcept,
        clampText(payload.observed, 160),
        clampText(payload.expected, 160),
        diagnosis?.title ?? "",
      ]
        .filter(Boolean)
        .join(" ");

  const ragResults = retrieveKnowledge({
    query: ragQuery,
    conceptHint: isCrossConceptQuestion ? askedConcepts[0] ?? null : payload.programmingConcept,
    missionId: isCrossConceptQuestion ? null : payload.missionId,
    topK: 4,
  });

  // 1. Optional external Python FastAPI RAG mentor proxy
  const base = process.env.ILMU_MENTOR_URL;
  if (base) {
    try {
      const result = await fetch(new URL(`/api/mentor/${action}`, base), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: rawBody,
        signal: AbortSignal.timeout(25_000),
      });
      if (result.ok) {
        const proxyJson = (await result.json()) as Record<string, unknown>;
        const enriched = {
          ...proxyJson,
          ragSources: toRagSources(ragResults),
          ...(payload.attemptEvent === "solved"
            ? { highlightBlockIds: [], spotlights: spotlight.spotlights }
            : spotlight),
        };
        return Response.json(enriched, {
          status: result.status,
          headers: { "Cache-Control": "no-store" },
        });
      }
    } catch {
      // Fall through to native RAG + direct LLM
    }
  }

  // 2. Native RAG + Direct LLM (OpenAI / Anthropic / Gemini / ILMU Gateway)
  try {
    const llmReply = await callDirectLlm(action, payload, diagnosis, ragResults);
    if (llmReply) {
      return Response.json(llmReply, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    // Fall through to native RAG + live code-aware guide
  }

  // 3. Native RAG + Live Code-Aware Guide (always accurate & available, 103 KB chunks)
  return Response.json(buildRagGuideReply(action, payload, diagnosis, ragResults), {
    headers: { "Cache-Control": "no-store" },
  });
}
