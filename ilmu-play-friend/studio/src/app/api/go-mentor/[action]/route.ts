const actions = new Set(["requestHint", "sendMessage", "lessonIntro", "mentorChat"]);

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  const base = process.env.ILMU_MENTOR_URL;
  if (!base || !actions.has(action)) {
    return Response.json({ error: "Mentor is unavailable." }, { status: 503 });
  }
  try {
    const body = await request.text();
    if (body.length > 14_000) return new Response(null, { status: 413 });
    const result = await fetch(new URL(`/api/mentor/${action}`, base), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(50_000),
    });
    return new Response(await result.text(), {
      status: result.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Mentor is unavailable." }, { status: 503 });
  }
}
