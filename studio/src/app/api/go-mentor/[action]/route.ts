import { getMission } from "@/lib/game-data";

export const runtime = "nodejs";

const actions = new Set(["requestHint", "sendMessage", "lessonIntro", "mentorChat"]);

interface MentorPayload {
  missionId?: string;
  missionTitle?: string;
  programmingConcept?: string;
  currentCode?: string;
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

function clampText(value: unknown, max = 600): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function buildFallbackReply(action: string, payload: MentorPayload) {
  const mission = payload.missionId ? getMission(payload.missionId) : undefined;
  const concept = clampText(payload.programmingConcept, 60) || mission?.programmingConcept || "coding";
  const title = clampText(payload.missionTitle, 120) || mission?.title || "this mission";
  const expected = clampText(payload.expected, 300) || mission?.expectedBehaviour || "";
  const observed = clampText(payload.observed, 300) || mission?.bugDescription || "";
  const hints = mission?.hints ?? [];

  if (action === "lessonIntro") {
    const goalText = expected ? ` Goal: ${expected}` : "";
    return {
      topic: concept,
      generatedBy: "built_in_fallback",
      dialogues: [
        {
          id: 1,
          text: `Mission Briefing: "${title}" (${concept}).${goalText}`,
          emotion: "happy",
          animation: "greeting",
        },
        {
          id: 2,
          text: "Compare what happens with what should happen, update the buggy line, and hit Run Code!",
          emotion: "encouraging",
          animation: "pointing",
        },
      ],
    };
  }

  if (action === "requestHint") {
    const idx = Math.max(0, Math.min(hints.length - 1, Number(payload.hintsRequested) || 0));
    const hintText =
      hints[idx]?.text ??
      (expected
        ? `Compare your code with the goal: ${expected}`
        : "Look closely at the line that changes the game's behaviour and check its value or operator.");
    return {
      message: hintText,
      hintLevel: idx + 1,
      generatedBy: "built_in_fallback",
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
      generatedBy: "built_in_fallback",
    };
  }

  const q = clampText(payload.studentQuestion, 400).toLowerCase();
  const hintIndex = Math.max(0, Math.min(hints.length - 1, Number(payload.hintsRequested) || 0));
  let message: string;
  if (q.includes("first") || q.includes("start") || q.includes("look")) {
    message = hints[0]?.text ?? `Start by peeking at the main function for "${title}" and tracing what it actually does.`;
  } else if (q.includes("why") || q.includes("not working") || q.includes("fail")) {
    message =
      hints[Math.min(1, hints.length - 1)]?.text ??
      (observed && expected
        ? `Right now, ${observed.toLowerCase()} What we really want is: ${expected} Can you spot the line causing that difference?`
        : "Take a close look at the condition, operator, or number in your function — one of them is doing the opposite of what the game needs.");
  } else if (q.includes("explain") || q.includes("more")) {
    message = hints[hintIndex]?.text ?? `This quest is all about ${concept}. ${expected}`.trim();
  } else {
    message = hints[hintIndex]?.text ?? `Good question! Focus on ${concept} here — ${expected || "see which line controls that buggy behaviour."}`;
  }

  return {
    message,
    emotion: "encouraging",
    animation: "explain",
    speakingStyle: "warm",
    responseType: "guidance",
    generatedBy: "built_in_fallback",
  };
}

async function callDirectLlm(action: string, payload: MentorPayload): Promise<object | null> {
  const apiKey = process.env.LLM_API_KEY || process.env.ILMU_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (process.env.LLM_BASE_URL || process.env.ILMU_API_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.LLM_MODEL || process.env.ILMU_MODEL || "ilmu-asr-v4.2";

  const age = clampText(payload.ageGroup, 16) || "9-11";
  const title = clampText(payload.missionTitle, 120) || "Wau Adventure Mission";
  const concept = clampText(payload.programmingConcept, 60) || "programming";
  const objective = clampText(payload.objective, 300);
  const observed = clampText(payload.observed, 300);
  const expected = clampText(payload.expected, 300);
  const code = clampText(payload.currentCode, 2000);
  const hintsRequested = Math.max(0, Math.min(3, Number(payload.hintsRequested) || 0));

  const systemPrompt = [
    `You are ILMU Mentor, a warm, upbeat Malaysian coding buddy for a ${age}-year-old student debugging a Malaysian kite game (Wau Adventure).`,
    "Your reply will be read aloud by a human voice, so write naturally the way a friendly human coach talks — use contractions (you're, don't, let's), natural spoken rhythm, and warm everyday phrasing (light Malaysian warmth is great, never overdone).",
    "Keep every reply SHORT (1 to 3 conversational sentences). Avoid bullet points, markdown symbols, emojis, or dumping raw code syntax.",
    "Use Socratic guidance — NEVER give the exact final code solution directly.",
    `Mission: "${title}" | Concept: ${concept}`,
    objective ? `Objective: ${objective}` : "",
    observed ? `What happened: ${observed}` : "",
    expected ? `What should happen: ${expected}` : "",
    code ? `Student's current code:\n${code}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
  ];

  if (action === "lessonIntro") {
    messages.push({
      role: "user",
      content: `Give a 2-line mission intro for "${title}". Return ONLY valid JSON: {"dialogues":[{"text":"...","emotion":"happy"},{"text":"...","emotion":"encouraging"}]}. Keep each line under 160 characters.`,
    });
  } else if (action === "requestHint") {
    const level = Math.min(3, hintsRequested + 1);
    messages.push({
      role: "user",
      content: `Give a Level ${level} hint (1=gentle nudge, 2=point to the buggy area, 3=clear clue without writing the full fix). Reply in 1-2 short sentences.`,
    });
  } else {
    for (const turn of (payload.conversationHistory ?? []).slice(-6)) {
      if (turn?.content) {
        messages.push({
          role: turn.role === "student" ? "user" : "assistant",
          content: clampText(turn.content, 500),
        });
      }
    }
    messages.push({
      role: "user",
      content: clampText(payload.studentQuestion, 500) || "Can you help me with this bug?",
    });
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.6,
      max_tokens: 220,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) return null;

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
      generatedBy: `llm:${model}`,
    };
  }

  return {
    message: content,
    emotion: payload.attemptEvent === "solved" ? "celebrating" : "encouraging",
    animation: payload.attemptEvent === "solved" ? "cheer" : "explain",
    speakingStyle: payload.attemptEvent === "solved" ? "enthusiastic" : "warm",
    responseType: "guidance",
    generatedBy: `llm:${model}`,
  };
}

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (!actions.has(action)) {
    return Response.json({ error: "Unknown mentor action." }, { status: 400 });
  }

  const rawBody = await request.text();
  if (rawBody.length > 14_000) return new Response(null, { status: 413 });

  // 1. Optional external Python FastAPI mentor proxy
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
        return new Response(await result.text(), {
          status: result.status,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
    } catch {
      // Fall through to direct LLM or built-in mission hints
    }
  }

  let payload: MentorPayload = {};
  try {
    payload = JSON.parse(rawBody) as MentorPayload;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  // 2. Direct OpenAI-compatible LLM (e.g. ILMU Chat API / OpenAI / Gemini)
  try {
    const llmReply = await callDirectLlm(action, payload);
    if (llmReply) {
      return Response.json(llmReply, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    // Fall through to built-in fallback
  }

  // 3. Built-in mission-aware Socratic fallback (always available, no key needed)
  return Response.json(buildFallbackReply(action, payload), {
    headers: { "Cache-Control": "no-store" },
  });
}
