// A self-running tour in a visible browser window: npm run tour (the app must be running).
import { chromium } from "playwright-core";

const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({ channel: "msedge", headless: process.env.TOUR_CHECK === "1", args: ["--start-maximized"] });
const page = await (await browser.newContext({ viewport: null })).newPage();
page.setDefaultTimeout(30000);

async function say(text, ms = 8000) {
  await page.evaluate((t) => {
    let box = document.getElementById("tour");
    if (!box) {
      box = document.body.appendChild(document.createElement("div"));
      box.id = "tour";
      box.style.cssText = "position:fixed;right:20px;bottom:90px;width:min(420px,90vw);z-index:99;background:#fff3b0;color:#111;border:3px solid #111;border-radius:14px;padding:16px 18px;font:600 18px/1.4 Segoe UI,sans-serif;pointer-events:none";
    }
    box.textContent = t;
  }, text);
  await page.waitForTimeout(process.env.TOUR_CHECK ? 300 : ms);
}
const nav = async (name) => {
  await page.getByRole("navigation").getByRole("link", { name }).click();
  await page.waitForTimeout(1500);
};

await page.goto(base + "/signin");
await say("0. Sign in with an email or mobile number and a password. For the tour we use the demo account.");
await page.getByRole("button", { name: "Use the demo account" }).click();
await page.locator(".summary").waitFor();
await say("1. This is the Dashboard. The big line says how many decisions are waiting for you, the manager.");
await say("2. The four boxes: top work, urgent work, blocked tasks and updates since Friday.");
await say("3. Your first decision: customers are charged twice and nobody owns it. You can Assign, Mark done or Snooze.");
await page.locator("article.decision").getByRole("button", { name: "Assign" }).click();
await say("4. Press Assign. The app lists who is available and how busy each person is.", 6000);
await page.getByRole("button", { name: /^Ravi/ }).click();
await say("5. Ravi has it now. The count went down, and the next decision moved up. The black bar at the bottom has Undo.");
await page.locator("article.decision").getByRole("button", { name: "Assign" }).click();
await page.getByRole("button", { name: /^Ravi/ }).click();
await page.getByRole("heading", { name: "Who is waiting on whom" }).scrollIntoViewIfNeeded();
await say("6. Joel is on leave, so we gave Joel's work to Ravi. Sana and Meera are no longer stuck behind an absent person.", 10000);
await nav("Priority feed");
await say("7. Priority feed: all open work from Slack, Jira, GitHub and Email in one list, each with the reason for its place.");
await page.locator("ol.list a").first().click();
await page.waitForTimeout(1500);
await say("8. Click any item to see its details and the work connected to it.");
await nav("Search");
await page.getByRole("searchbox").pressSequentially("payment", { delay: 180 });
await say("9. Search finds work by word, person or item number.");
await nav("Activity");
await say("10. Activity records every decision. You can undo any of them.");
await page.getByRole("button", { name: "Reset the demo" }).click();
await say("That is the whole app. This window will close now.", 6000);
await browser.close();
console.log("tour finished");
