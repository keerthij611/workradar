import assert from "node:assert/strict";
import { test } from "node:test";
import { blocked, buildWork, decisions, openItems, type Action } from "../src/lib/engine";
import { cleanContact, hashPassword } from "../src/lib/session";
import { backupSummary, checkSummary, PREPARED_SUMMARY, promptItems } from "../src/lib/summary";

const act = (itemId: string, type: Action["type"], value: string | null = null): Action => ({ id: itemId + type, itemId, type, value, createdAt: "" });
const item = (actions: Action[], id: string) => buildWork(actions).find((i) => i.id === id)!;

test("the unowned customer problem is first", () => {
  assert.equal(openItems(buildWork())[0].id, "EM-12");
});

test("every item has a reason in words", () => {
  assert.ok(buildWork().every((i) => i.reason.length > 0));
});

test("starting numbers", () => {
  assert.equal(decisions(buildWork()).length, 5);
  assert.deepEqual(blocked(buildWork()).map((i) => i.id).sort(), ["JI-102", "JI-103", "JI-111"]);
});

test("a chain behind someone on leave is stuck", () => {
  assert.equal(item([], "JI-103").blockerState, "stuck");
  assert.deepEqual([...item([], "JI-101").waiters].sort(), ["JI-102", "JI-103"]);
});

test("giving the blocker to an available person turns stuck into waiting", () => {
  assert.equal(item([act("JI-101", "assign", "ravi")], "JI-103").blockerState, "waiting");
});

test("giving a blocked task to someone else does not unblock it", () => {
  assert.equal(item([act("JI-102", "assign", "vikram")], "JI-102").blockerState, "stuck");
});

test("finishing the blocker unblocks the next task", () => {
  assert.equal(item([act("JI-101", "done")], "JI-102").openBlocker, undefined);
});

test("done and snooze clear decisions", () => {
  const work = buildWork([act("EM-15", "done"), act("SL-21", "snooze", "Tomorrow 9 am")]);
  assert.equal(decisions(work).length, 3);
});

test("unknown ids, people and options are ignored", () => {
  const work = buildWork([act("XX-1", "done"), act("EM-12", "assign", "nobody"), act("EM-12", "snooze", "forever")]);
  assert.equal(work.find((i) => i.id === "EM-12")!.owner, null);
  assert.equal(work.find((i) => i.id === "EM-12")!.status, "open");
});

test("the AI checker rejects bad answers", () => {
  const ids = promptItems(buildWork()).map((i) => i.id);
  const line = (text: string, cited: string[]) => JSON.stringify({ lines: [{ text, ids: cited }] });
  assert.ok(checkSummary(line("Customers are charged twice.", ["EM-12"]), ids));
  assert.equal(checkSummary("not json", ids), null);
  assert.equal(checkSummary(line("Made up.", ["ZZ-999"]), ids), null);
  assert.equal(checkSummary(line("See JI-999.", ["EM-12"]), ids), null);
  assert.equal(checkSummary(line("No citation.", []), ids), null);
  assert.equal(checkSummary(JSON.stringify({ lines: [] }), ids), null);
});

test("the backup summary follows your actions", () => {
  const work = buildWork([act("EM-12", "assign", "ravi")]);
  assert.match(backupSummary(work)[0].text, /Owner: Ravi/);
});

test("the prepared AI summary passes the same check as a live answer", () => {
  const ids = promptItems(buildWork()).map((i) => i.id);
  assert.ok(checkSummary(JSON.stringify({ lines: PREPARED_SUMMARY }), ids));
});

test("sign-in checks the email or mobile number", () => {
  assert.equal(cleanContact("email", " Sam@Example.com "), "sam@example.com");
  assert.equal(cleanContact("mobile", "+91 98765-43210"), "+919876543210");
  assert.equal(cleanContact("email", "sam@"), null);
  assert.equal(cleanContact("mobile", "12345"), null);
});

test("passwords are hashed with a salt", async () => {
  const hash = await hashPassword("correct horse", "a");
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(hash, await hashPassword("correct horse", "a"));
  assert.notEqual(hash, await hashPassword("correct horse", "b"));
  assert.notEqual(hash, await hashPassword("wrong horse", "a"));
});
