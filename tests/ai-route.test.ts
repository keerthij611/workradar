// Runs the real summary route against a stand-in for Gemini, so no key is needed.
// It proves our handling of answers and failures, not the quality of a live model.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST } from "../src/app/api/summary/route";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.GEMINI_API_KEY;
});

async function ask(reply?: () => Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  if (reply) {
    process.env.GEMINI_API_KEY = "test-key";
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      return reply();
    }) as typeof fetch;
  }
  const res = await POST(new Request("http://x/api/summary", { method: "POST", body: JSON.stringify({ actions: [] }) }));
  return { body: await res.json(), calls };
}
const answer = (text: string) => async () => Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
const lines = (text: string, ids: string[]) => answer(JSON.stringify({ lines: [{ text, ids }] }));

test("a good answer is shown as AI written, and the key travels in a header", async () => {
  const { body, calls } = await ask(lines("Customers are charged twice.", ["EM-12"]));
  assert.equal(body.source, "ai");
  assert.ok(!calls[0].url.includes("test-key"));
  assert.equal((calls[0].init.headers as Record<string, string>)["x-goog-api-key"], "test-key");
});

for (const [name, reply] of [
  ["an invented item", lines("Made up.", ["ZZ-999"])],
  ["an answer that is not JSON", answer("Sure! Here is your summary")],
  ["a busy service (503)", async () => new Response("busy", { status: 503 })],
  ["a timeout", async () => Promise.reject(new DOMException("timed out", "TimeoutError"))],
] as const) {
  test(`${name} falls back to the rule-written summary`, async () => {
    const { body } = await ask(reply);
    assert.equal(body.source, "backup");
    assert.ok(body.lines.length > 0);
  });
}

test("with no key, the prepared summary is shown and labelled", async () => {
  const { body } = await ask();
  assert.equal(body.source, "prepared");
});
