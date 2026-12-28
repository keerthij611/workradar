import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [root, out] = process.argv.slice(2);
const { chromium } = await import(pathToFileURL(`${root}/node_modules/playwright-core/index.mjs`));
const css = readFileSync(`${root}/src/app/globals.css`, "utf8");
const base = process.env.BASE_URL || "https://workradar-xi.vercel.app";
const links = { "/team": "Team", "/signin": "SignIn", "/": "Main", "/feed": "Feed", "/item/JI-101": "Item", "/search": "Search", "/activity": "Activity" };
const browser = await chromium.launch({ channel: "msedge" });
const screens = [
  ["SignIn", "0 · Sign in", "/signin", 1280],
  ["SignInPhone", "9 · Sign in on a phone", "/signin", 390],
  ["Main", "1 · Dashboard", "/", 1280],
  ["Feed", "2 · Priority feed", "/feed", 1280],
  ["Team", "3b · Team", "/team", 1280],
  ["Item", "3 · Item details", "/item/JI-101", 1280, async (p) => p.getByRole("button", { name: "Assign" }).click()],
  ["Search", "4 · Search", "/search", 1280, async (p) => p.getByRole("searchbox").fill("checkout")],
  ["Activity", "5 · Empty state: no decisions yet", "/activity", 1280],
  ["NoResult", "6 · Empty state: no search result", "/search", 1280, async (p) => p.getByRole("searchbox").fill("zebra")],
  ["Error", "7 · Error state: summary unavailable", "/", 1280, null, true],
  ["Phone", "8 · Dashboard on a phone", "/", 390],
];
const boards = {}; const order = []; let x = 0, y = 0, rowH = 0;
for (const [name, title, path, w, step, fail] of screens) {
  const page = await (await browser.newContext({ viewport: { width: w, height: 800 } })).newPage();
  if (fail) await page.route("**/api/summary", (r) => r.abort());
  if (path !== "/signin") await page.addInitScript(() => localStorage.setItem("workradar-user", JSON.stringify({ method: "email", value: "demo@workradar.app", name: "Ananya" })));
  await page.goto(base + path);
  await page.locator("main h1").first().waitFor();
  if (path === "/") await page.locator(".summary li, .summary .banner").first().waitFor();
  if (step) await step(page);
  const h = await page.evaluate(() => Math.max(800, document.documentElement.scrollHeight));
  let body = await page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll("script, next-route-announcer, template").forEach((n) => n.remove());
    clone.querySelectorAll("input").forEach((n) => n.setAttribute("value", document.querySelector("input[type=search]")?.value ?? ""));
    return clone.innerHTML;
  });
  body = body.replace(/<!--[\s\S]*?-->/g, "").replace(/<(input|br)([^>]*?)\/?>/g, "<$1$2/>").replace(/ autofocus=""/g, "")
    .replace(/href="([^"]*)"/g, (m, href) => (links[href] ? `href="${links[href]}.dc.html"` : 'href="#"'));
  if (body.includes("{{")) throw new Error("template braces in " + name);
  writeFileSync(`${out}/${name}.dc.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
${css}
</style>
</helmet>
<div style="width: ${w}px; min-height: ${h}px; position: relative; isolation: isolate; overflow: hidden; background: #f3f6f4">${body}</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`);
  if (order.length && order.length % 4 === 0) { x = 0; y += rowH + 120; rowH = 0; }
  boards[`${name}.dc.html`] = { x, y, w, h, title };
  order.push(`${name}.dc.html`);
  x += w + 80; rowH = Math.max(rowH, h);
  console.log(name, w, h);
}
writeFileSync(`${out}/canvas.json`, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: "WorkRadar Decision Queue UX", launch: { view: "canvas" }, pages: [], boards, order, notes: {}, designSystems: [] }, null, 2));
await browser.close();
