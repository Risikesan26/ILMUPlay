import { getMission } from "@/lib/game-data";
import {
  MISSION_GUIDES,
  diagnoseMissionCode,
  normalizeMissionKey,
  type MissionDiagnosis,
} from "@/lib/mission-guide";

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

function clampText(value: unknown, max = 600): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function buildSpotlightPayload(
  diagnosis: MissionDiagnosis | null,
  editorMode: "blocks" | "text",
): { highlightBlockIds: string[]; spotlights: MentorSpotlightItem[] } {
  if (!diagnosis) return { highlightBlockIds: [], spotlights: [] };
  // Spotlight only still-buggy blocks when some remain; if all look fixed, keep all editable targets visible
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

function buildWhereAndWhyMessage(
  diagnosis: MissionDiagnosis,
  editorMode: "blocks" | "text",
): string {
  const unfixed = diagnosis.targets.filter((t) => !t.isFixed);
  if (unfixed.length === 0) {
    return editorMode === "blocks"
      ? "Every glowing block looks set to a working value already! Hit Beam Fix to Console to test it on your game."
      : "Your code already looks set up for the fix! Hit Beam Fix to Console to test it on your game.";
  }

  if (unfixed.length === 1) {
    const t = unfixed[0];
    const alreadyDoneNote =
      diagnosis.fixedBlockIds.length > 0
        ? "Nice work — you already fixed the first part! "
        : "";
    const where = editorMode === "blocks" ? t.whereBlocks : t.whereJs;
    return `${alreadyDoneNote}${where} ${t.why}`;
  }

  // Multi-block mission (e.g. Mission 1 UP + DOWN)
  const guide = MISSION_GUIDES[diagnosis.missionKey];
  if (editorMode === "blocks") {
    const locations = unfixed
      .map((t) => (t.parentLabel ? `"${t.parentLabel}"` : `"${t.blockLabel}"`))
      .join(" and ");
    return `I've lit up the two blocks to change: tap the white boxes inside ${locations}. ${guide.whySummary}`;
  }
  return `Look at the two lines inside if (up) and if (down) in applyVerticalMove. ${guide.whySummary}`;
}

function buildSmartGuideReply(
  action: string,
  payload: MentorPayload,
  diagnosis: MissionDiagnosis | null,
) {
  const editorMode: "blocks" | "text" = payload.editorMode === "text" ? "text" : "blocks";
  const missionKey = normalizeMissionKey(payload.missionId);
  const guide = missionKey ? MISSION_GUIDES[missionKey] : undefined;
  const mission = payload.missionId ? getMission(payload.missionId) : undefined;
  const concept = clampText(payload.programmingConcept, 60) || guide?.conceptLabel || mission?.programmingConcept || "coding";
  const title = clampText(payload.missionTitle, 120) || guide?.title || mission?.title || "this mission";
  const expected = clampText(payload.expected, 300) || guide?.goalSummary || mission?.expectedBehaviour || "";
  const observed = clampText(payload.observed, 300) || guide?.bugSummary || mission?.bugDescription || "";
  const spotlight = buildSpotlightPayload(diagnosis, editorMode);

  if (action === "lessonIntro") {
    const goalText = expected ? ` Goal: ${expected}` : "";
    return {
      topic: concept,
      generatedBy: "smart_code_guide",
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

    // If student already fixed part of a multi-part mission, give targeted next-block guidance!
    let hintText: string;
    if (diagnosis && diagnosis.fixedBlockIds.length > 0 && diagnosis.unfixedBlockIds.length > 0 && idx >= 1) {
      hintText = buildWhereAndWhyMessage(diagnosis, editorMode);
    } else if (diagnosis && diagnosis.allTargetsFixed) {
      hintText = "Your editable blocks already match a working fix! Tap Beam Fix to Console to run the test.";
    } else {
      hintText =
        hintList[idx] ??
        (expected
          ? `Compare your code with the goal: ${expected}`
          : "Look closely at the highlighted block and check its value or operator.");
    }

    return {
      message: hintText,
      hintLevel: idx + 1,
      isAnswerRevealed: idx + 1 >= 3,
      generatedBy: "smart_code_guide",
      ...spotlight,
    };
  }

  // mentorChat / sendMessage
  if (payload.attemptEvent === "solved") {
    return {
      message: `Steady lah! You fixed "${title}" and nailed ${concept}. Ready to tackle the next bug?`,
      emotion: "celebrating",
      animation: "cheer",
      speakingStyle: "enthusiastic",
      responseType: "celebration",
      generatedBy: "smart_code_guide",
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
      generatedBy: "smart_code_guide",
      ...spotlight,
    };
  }

  const q = clampText(payload.studentQuestion, 400).toLowerCase();
  const hintsRequested = Math.max(0, Number(payload.hintsRequested) || 0);

  // Greeting / small talk
  if (/^(hi|hey|hello|hai|yo)\b/.test(q) && q.length < 30) {
    return {
      message: `Hey! I'm ILMU Mentor. Stuck finding the right block in "${title}"? Tap "Where should I change & why?" and I'll light it up for you!`,
      emotion: "happy",
      animation: "greeting",
      speakingStyle: "warm",
      responseType: "smalltalk",
      generatedBy: "smart_code_guide",
      highlightBlockIds: [],
      spotlights: spotlight.spotlights,
    };
  }

  // Explicit "where to change / show me / highlight / adjust / stuck / struggling"
  if (
    diagnosis &&
    (q.includes("where") ||
      q.includes("which block") ||
      q.includes("adjust") ||
      q.includes("change") ||
      q.includes("show me") ||
      q.includes("highlight") ||
      q.includes("stuck") ||
      q.includes("struggl") ||
      q.includes("spot") ||
      q.includes("find"))
  ) {
    return {
      message: buildWhereAndWhyMessage(diagnosis, editorMode),
      emotion: "encouraging",
      animation: "point",
      speakingStyle: "warm",
      responseType: "guidance",
      generatedBy: "smart_code_guide",
      ...spotlight,
    };
  }

  // "What should I look at first?"
  if (q.includes("first") || q.includes("start") || q.includes("look")) {
    const msg = diagnosis
      ? buildWhereAndWhyMessage(diagnosis, editorMode)
      : guide?.hints[editorMode][0] ??
        `Start by checking the highlighted block in "${title}" and tracing what it does.`;
    return {
      message: msg,
      emotion: "curious",
      animation: "point",
      speakingStyle: "warm",
      responseType: "guidance",
      generatedBy: "smart_code_guide",
      ...spotlight,
    };
  }

  // "Why is this not working?"
  if (q.includes("why") || q.includes("not working") || q.includes("fail") || q.includes("bug") || q.includes("wrong")) {
    const msg = diagnosis
      ? (() => {
          const firstUnfixed = diagnosis.targets.find((t) => !t.isFixed);
          if (firstUnfixed) {
            return `${firstUnfixed.why} ${editorMode === "blocks" ? firstUnfixed.whereBlocks : firstUnfixed.whereJs}`;
          }
          return "Your current block values already look right! Tap Beam Fix to Console to verify on your game.";
        })()
      : observed && expected
        ? `Right now, ${observed.toLowerCase()} What we want is: ${expected}`
        : "Check the highlighted block — its value or sign is doing the opposite of what the game needs.";
    return {
      message: msg,
      emotion: "thinking",
      animation: "explain",
      speakingStyle: "calm",
      responseType: "explanation",
      generatedBy: "smart_code_guide",
      ...spotlight,
    };
  }

  // "Explain more" / deeper clue
  if (q.includes("explain") || q.includes("more") || q.includes("detail") || q.includes("how")) {
    const hintList = guide ? guide.hints[editorMode] : [];
    const deeper = hintList[Math.min(2, Math.max(1, hintsRequested))] ?? guide?.whySummary;
    const msg =
      deeper ??
      (diagnosis ? buildWhereAndWhyMessage(diagnosis, editorMode) : `This mission focuses on ${concept}. ${expected}`.trim());
    return {
      message: msg,
      emotion: "encouraging",
      animation: "explain",
      speakingStyle: "warm",
      responseType: "explanation",
      generatedBy: "smart_code_guide",
      ...spotlight,
    };
  }

  // Default contextual reply grounded in live code diagnosis
  const defaultMsg = diagnosis
    ? buildWhereAndWhyMessage(diagnosis, editorMode)
    : guide?.hints[editorMode][Math.min(2, hintsRequested)] ??
      `Good question! Focus on ${concept} here — ${expected || "check the highlighted block to see what's causing the bug."}`;

  return {
    message: defaultMsg,
    emotion: "encouraging",
    animation: "point",
    speakingStyle: "warm",
    responseType: "guidance",
    generatedBy: "smart_code_guide",
    ...spotlight,
  };
}

async function callDirectLlm(
  action: string,
  payload: MentorPayload,
  diagnosis: MissionDiagnosis | null,
): Promise<Record<string, unknown> | null> {
  const apiKey = process.env.LLM_API_KEY || process.env.ILMU_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (
    process.env.LLM_BASE_URL ||
    process.env.ILMU_API_BASE_URL ||
    "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  const isAnthropic =
    (process.env.LLM_PROVIDER || "").toLowerCase() === "anthropic" ||
    baseUrl.toLowerCase().includes("anthropic");
  const model =
    process.env.LLM_MODEL ||
    process.env.ILMU_MODEL ||
    (isAnthropic ? "ilmu-glm-5.3" : "gpt-4o-mini");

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

  const systemPrompt = [
    `You are ILMU Mentor, a warm, upbeat Malaysian coding buddy for a ${age}-year-old student debugging a Malaysian kite game (Wau Adventure) inside ILMUplay Studio.`,
    "Your reply will be read aloud by a human voice, so write naturally the way a friendly human coach talks — use contractions (you're, don't, let's), natural spoken rhythm, and warm everyday phrasing (light Malaysian warmth is great, never overdone).",
    "Keep every reply SHORT (2 to 3 conversational sentences). Avoid bullet points, markdown symbols, emojis, or dumping raw code syntax.",
    editorMode === "blocks"
      ? "The student is currently in BLOCK CODING mode (Scratch-style blocks). ALWAYS refer to the exact visual block name and white box/dropdown they need to tap (e.g. 'inside if UP button is pressed, tap the white box on set dy to...') AND clearly explain WHY that block causes the bug. The UI will visually highlight the block(s) you point to!"
      : "The student is currently in JAVASCRIPT mode. Point to the exact function/line to check AND clearly explain WHY it causes the bug.",
    "Guide them clearly to WHERE to look and WHY it's broken without just dumping the finished answer verbatim on the first nudge (unless they ask for Hint Level 3).",
    `Mission: "${title}" | Concept: ${concept} | Editor Mode: ${editorMode}`,
    objective ? `Objective: ${objective}` : "",
    observed ? `What happened: ${observed}` : "",
    expected ? `What should happen: ${expected}` : "",
    blockDiagnosticContext ? `Live editable block inspection:\n${blockDiagnosticContext}` : "",
    code ? `Student's current code:\n${code}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const chatMessages: { role: "user" | "assistant"; content: string }[] = [];

  if (action === "lessonIntro") {
    chatMessages.push({
      role: "user",
      content: `Give a 2-line mission intro for "${title}". Return ONLY valid JSON: {"dialogues":[{"text":"...","emotion":"happy"},{"text":"...","emotion":"encouraging"}]}. Keep each line under 160 characters.`,
    });
  } else if (action === "requestHint") {
    const level = Math.min(3, hintsRequested + 1);
    chatMessages.push({
      role: "user",
      content: `Give a Level ${level} hint (1=point to the right area and explain why, 2=pinpoint the exact buggy block/line and explain why, 3=clear clue explaining what value/change fixes it). Reply in 2 short sentences.`,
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

  let content: string | undefined;

  if (isAnthropic) {
    const root = baseUrl.endsWith("/v1") ? baseUrl.slice(0, -3) : baseUrl;
    const response = await fetch(`${root}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 260,
        temperature: 0.55,
        system: systemPrompt,
        messages: chatMessages,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      content?: { type?: string; text?: string }[];
    };
    content = data.content?.map((b) => b.text ?? "").join("").trim();
  } else {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...chatMessages],
        temperature: 0.55,
        max_tokens: 260,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    content = data.choices?.[0]?.message?.content?.trim();
  }

  if (!content) return null;

  const spotlight = buildSpotlightPayload(diagnosis, editorMode);

  if (action === "lessonIntro") {
    try {
      const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      const parsed = JSON.parse(cleaned) as { dialogues?: { text?: string; emotion?: string }[] };
      if (Array.isArray(parsed.dialogues) && parsed.dialogues.length > 0) {
        return {
          topic: concept,
          generatedBy: `llm:${model}`,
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
      generatedBy: `llm:${model}`,
      ...spotlight,
    };
  }

  return {
    message: content,
    emotion: payload.attemptEvent === "solved" ? "celebrating" : "encouraging",
    animation: payload.attemptEvent === "solved" ? "cheer" : "point",
    speakingStyle: payload.attemptEvent === "solved" ? "enthusiastic" : "warm",
    responseType: payload.attemptEvent === "solved" ? "celebration" : "guidance",
    generatedBy: `llm:${model}`,
    ...(payload.attemptEvent === "solved"
      ? { highlightBlockIds: [], spotlights: spotlight.spotlights }
      : spotlight),
  };
}

export async function GET(_request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (action !== "health") {
    return Response.json({ error: "Not found." }, { status: 404 });
  }

  const proxyUrl = process.env.ILMU_MENTOR_URL;
  const hasLlmKey = Boolean(process.env.LLM_API_KEY || process.env.ILMU_API_KEY);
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

  const mode = proxyReachable
    ? proxyLlmConnected
      ? "rag_llm"
      : "rag_retrieval"
    : hasLlmKey
      ? "direct_llm"
      : "smart_code_guide";

  return Response.json(
    {
      status: "ok",
      mode,
      proxyConfigured: Boolean(proxyUrl),
      proxyReachable,
      llmConfigured: hasLlmKey || proxyLlmConnected,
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
        // Enrich RAG/LLM proxy replies with live block spotlight data so the
        // Block Coding canvas always visually highlights the exact target block(s).
        const enriched = {
          ...proxyJson,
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
      // Fall through to direct LLM or built-in live code-aware guide
    }
  }

  // 2. Direct LLM (OpenAI-compatible OR Anthropic-compatible e.g. api.ilmu.ai/anthropic)
  try {
    const llmReply = await callDirectLlm(action, payload, diagnosis);
    if (llmReply) {
      return Response.json(llmReply, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    // Fall through to built-in live code-aware guide
  }

  // 3. Built-in live code-aware mission guide (always accurate & available, no key needed)
  return Response.json(buildSmartGuideReply(action, payload, diagnosis), {
    headers: { "Cache-Control": "no-store" },
  });
}
