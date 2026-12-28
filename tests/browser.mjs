// Run with the app started: BASE_URL=http://localhost:3000 npm run test:browser
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const base = process.env.BASE_URL || "http://localhost:3000";
const shots = "docs/screenshots";
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
let passed = 0;

async function check(name, fn) {
  await fn();
  passed++;
  console.log("ok -", name);
}

for (const [size, viewport] of [["laptop", { width: 1366, height: 860 }], ["phone", { width: 390, height: 844 }]]) {
  const page = await (await browser.newContext({ viewport })).newPage();
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const text = async () => page.locator("main").innerText();
  const open = async (path) => {
    await page.goto(base + path);
    await page.locator("main h1").first().waitFor();
  };
  const shot = (name) => page.screenshot({ path: `${shots}/${size}-${name}.png` });
  const noSideScroll = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "page scrolls sideways");

  await page.goto(base + "/signin");
  await page.getByRole("button", { name: "Use the demo account" }).click();
  await page.locator(".summary").waitFor();

  await check(`${size}: dashboard`, async () => {
    await open("/");
    await page.locator(".summary .tag").waitFor();
    assert.match(await text(), /5 decisions are waiting/);
    assert.match(await text(), /charged twice/);
    await noSideScroll();
    await shot("dashboard");
  });
  await check(`${size}: assign then undo`, async () => {
    await page.getByRole("button", { name: "Assign" }).click();
    await page.getByRole("button", { name: /^Ravi/ }).click();
    assert.match(await text(), /4 decisions are waiting/);
    await page.getByRole("button", { name: "Undo" }).click();
    assert.match(await text(), /5 decisions are waiting/);
  });
  await check(`${size}: feed counts match the list`, async () => {
    await open("/feed?view=blocked");
    assert.equal(await page.locator("ol.list > li").count(), 3);
    await noSideScroll();
    await shot("feed");
  });
  await check(`${size}: team groups people by what they need`, async () => {
    await open("/team");
    assert.match(await text(), /Stuck: needs your help/);
    assert.match(await text(), /Sana and Meera waiting on Joel/);
    await noSideScroll();
    await shot("team");
  });
  await check(`${size}: item detail, blocked warning and snooze`, async () => {
    await open("/item/JI-102");
    await page.getByRole("button", { name: "Assign" }).click();
    assert.match(await text(), /will not unblock/);
    await noSideScroll();
    await shot("detail");
    await page.getByRole("button", { name: "Snooze" }).click();
    await page.getByRole("button", { name: "Tomorrow 9 am" }).click();
    assert.match(await text(), /This item is snoozed/);
  });
  await check(`${size}: change survives reload, then reset`, async () => {
    await open("/activity");
    assert.match(await text(), /Snoozed/);
    await page.reload();
    await page.getByText(/Snoozed “/).first().waitFor();
    await page.getByRole("button", { name: "Reset the demo" }).click();
    await page.getByText("No decisions yet").waitFor();
    await shot("empty");
  });
  await check(`${size}: search and no result`, async () => {
    await open("/search");
    await page.getByRole("searchbox").fill("payment");
    assert.ok((await page.locator("ul.list > li").count()) > 0);
    await shot("search");
    await page.getByRole("searchbox").fill("zebra");
    assert.match(await text(), /No match/);
  });
  await check(`${size}: unknown item`, async () => {
    await open("/item/NOPE-1");
    assert.match(await text(), /Item not found/);
  });
  await check(`${size}: summary error state`, async () => {
    await page.route("**/api/summary", (r) => r.abort());
    await open("/");
    await page.getByText("The summary could not be loaded").waitFor();
    await shot("error");
    await page.unroute("**/api/summary");
  });
  await check(`${size}: clear the whole queue`, async () => {
    await open("/");
    for (let i = 0; i < 5; i++) await page.locator("article.decision button").filter({ hasText: /Mark|Approve/ }).click();
    assert.match(await text(), /All clear/);
    await shot("all-clear");
  });
  await check(`${size}: create account, sign out, wrong password, sign in (email and mobile)`, async () => {
    await open("/");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/signin");
    await noSideScroll();
    await shot("signin");
    const form = page.locator("form");
    for (const [method, label, value] of [["Email", "Email address", "sam@example.com"], ["Mobile number", "Mobile number", "+91 98765 43210"]]) {
      const fill = async (password) => {
        await page.getByRole("button", { name: method, exact: true }).click();
        await page.getByLabel(label, { exact: true }).fill(value);
        await page.getByLabel("Password", { exact: true }).fill(password);
      };
      await page.getByRole("button", { name: "Create an account" }).click();
      await page.getByLabel("Your name").fill("Sam");
      await fill("practice-pass-1");
      await form.getByRole("button", { name: "Create account" }).click();
      await page.getByText("Good morning, Sam").waitFor();
      await page.getByRole("button", { name: "Sign out" }).click();
      await page.waitForURL("**/signin");
      await fill("not-the-password");
      await form.getByRole("button", { name: "Sign in" }).click();
      await page.getByText("do not match").waitFor();
      await fill("practice-pass-1");
      await form.getByRole("button", { name: "Sign in" }).click();
      await page.getByText("Good morning, Sam").waitFor();
      await page.getByRole("button", { name: "Sign out" }).click();
      await page.waitForURL("**/signin");
    }
    assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes("practice-pass"), "password stored in plain text");
  });
  await check(`${size}: pages are locked when signed out`, async () => {
    await page.goto(base + "/feed");
    await page.waitForURL("**/signin");
  });
  await check(`${size}: no script errors`, async () => assert.deepEqual(errors, []));
}

await browser.close();
console.log(`${passed} checks passed`);
