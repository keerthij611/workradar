import { buildWork, isValidAction } from "@/lib/engine";
import { backupSummary, checkSummary, PREPARED_SUMMARY, promptData, promptItems, SYSTEM_PROMPT, type Summary } from "@/lib/summary";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// The browser sends only its actions. The text shown to the AI is rebuilt here from
// the server's own data, so nobody can use this route to send their own prompt.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const actions = Array.isArray(body?.actions) ? body.actions.slice(0, 200).filter(isValidAction) : [];
  const work = buildWork(actions);
  const backup = (note: string): Response =>
    Response.json({ source: "backup", lines: backupSummary(work), note } satisfies Summary);

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    if (!actions.length)
      return Response.json({ source: "prepared", lines: PREPARED_SUMMARY, note: "Written by AI ahead of time for this demo morning. It is not generated live." } satisfies Summary);
    return backup("You have made changes, so this summary was rewritten by fixed rules.");
  }

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: `DATA:\n${promptData(work)}` }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return backup("The AI service is unavailable, so this summary was written by fixed rules.");
    const data = await res.json();
    const lines = checkSummary(data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "", promptItems(work).map((i) => i.id));
    if (!lines) return backup("The AI answer failed our fact check, so this summary was written by fixed rules.");
    return Response.json({ source: "ai", lines } satisfies Summary);
  } catch {
    return backup("The AI took too long, so this summary was written by fixed rules.");
  }
}
