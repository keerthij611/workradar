// Builds docs/WorkRadar-demo.mp4: slides and the live app, with a computer voice-over.
// node scripts/demo-video.mjs <work-folder> <path-to-ffmpeg>
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";

const [work, ffmpeg] = process.argv.slice(2);
const base = process.env.BASE_URL || "https://workradar-xi.vercel.app";
mkdirSync(work, { recursive: true });
const size = { width: 1280, height: 720 };
let page;

const slide = (title, points, extra = "") =>
  page.setContent(`<body style="margin:0;height:100vh;box-sizing:border-box;padding:70px 90px;background:#14532d;color:#fff;font-family:Segoe UI,sans-serif;display:flex;gap:50px;align-items:center">
  <div style="flex:1"><div style="font-size:20px;opacity:.75;margin-bottom:12px">WorkRadar</div><h1 style="font-size:46px;line-height:1.15;margin:0 0 32px">${title}</h1>
  <ul style="font-size:27px;line-height:1.5;padding-left:26px;margin:0">${points.map((p) => `<li style="margin-bottom:14px">${p}</li>`).join("")}</ul></div>${extra}</body>`);

async function open() {
  await page.goto(base + "/signin");
  await pause(4000);
  await page.getByRole("button", { name: "Mobile number", exact: true }).click();
  await pause(2500);
  await page.getByRole("button", { name: "Email", exact: true }).click();
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Your name").pressSequentially("Ananya", { delay: 90 });
  await page.getByLabel("Email address").pressSequentially("ananya@example.com", { delay: 60 });
  await page.getByLabel("Password", { exact: true }).pressSequentially("demo-pass-2026", { delay: 60 });
  await pause(1500);
  await page.locator("form").getByRole("button", { name: "Create account" }).click();
  await page.locator(".summary li").first().waitFor();
}
const nav = (name) => page.getByRole("navigation").getByRole("link", { name }).click();
const card = () => page.locator("article.decision");
const show = (selector) => page.locator(selector).first().evaluate((n) => n.scrollIntoView({ behavior: "smooth", block: "center" }));
const top = () => page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
const pause = (ms = 2500) => page.waitForTimeout(ms);
async function assignRavi(scope) {
  await scope.getByRole("button", { name: "Assign" }).click();
  await pause();
  await page.getByRole("button", { name: /^Ravi/ }).click();
}
const phone = () => `<img src="data:image/png;base64,${readFileSync("docs/screenshots/phone-dashboard.png").toString("base64")}" style="height:600px;border-radius:18px">`;

// [what you hear, what happens on screen]
const scenes = [
  ["This is Work Radar, a morning decision queue for engineering managers. I will cover the problem, my product decisions, the live application, how I used A I, and what comes next.",
    () => slide("A manager's morning decision queue", ["The problem", "Product decisions", "The live application", "How AI was used", "What comes next"])],
  ["The problem. A manager starts the day in four places. Slack, Jira, GitHub and email. Each one shows activity. None of them answers the most useful question: what do I, personally, have to decide today?",
    () => slide("Four tools, and no answer to one question", ["Slack, Jira, GitHub and Email each show activity", "“What do I personally have to decide today?”"])],
  ["So important things hide. A customer problem that nobody owns. A teammate who is stuck behind somebody on leave. These can sit unnoticed for hours, especially before a release.",
    () => slide("What gets missed", ["A customer problem with no owner", "A teammate stuck behind someone on leave", "Hours lost before anyone notices"])],
  ["My first decision: show decisions, not only charts. The manager clears a short queue, one item at a time. Second: the order comes from plain rules, with no hidden score. Customers affected first, then release work, then how many tasks are waiting, then the due date, then age.",
    () => slide("Product decisions", ["A queue of decisions, not a wall of charts", "Plain rules, no hidden score:<br>customers → release → people waiting → due date → age", "Every item says why it is there"])],
  ["Third: A I never ranks work and never acts. It only writes a short summary. I should be open about one thing. I did not interview any managers, so my personas and success targets are assumptions that still need testing.",
    () => slide("Guardrails and honesty", ["AI never ranks and never acts", "The manager makes every change, with Undo", "No interviews yet: personas and targets are assumptions", "All data is an invented demo story"])],
  ["Here is the live application. It starts with a sign in. You can use an email address or a mobile number, with a password. I will create an account. This is a demonstration sign in, kept in the browser. It does not verify anyone, and reviewers can use a one click demo account.",
    open],
  ["In our story it is Monday the twenty eighth of December, and a food delivery team must release on Wednesday, before New Year's Eve. The headline says five decisions are waiting.",
    async () => { await top(); }],
  ["This summary was written by A I ahead of time for this demo morning, and it is labelled that way. It is not generated live. Each line has tags that lead to the real items behind it.",
    async () => { await show(".summary"); }],
  ["Four numbers give the quick picture: top work, what needs attention now, blocked tasks, and updates since Friday. On the right we can also see what happened while the manager was away.",
    async () => { await top(); await pause(6000); await show("#happened"); }],
  ["This view shows who is waiting on whom. Joel is on leave. Sana's checkout screen needs Joel's work, and Meera's testing needs Sana's. One absence is holding three people's plans.",
    async () => { await show("#chain-title"); }],
  ["Now the queue. The most serious item is first: customers are being charged twice, and nobody owns it. The card explains why it is first. I press Assign, see who is available and how busy they are, and give it to Ravi.",
    async () => { await show("article.decision"); await pause(7000); await assignRavi(card()); }],
  ["The count drops to four, and the next decision moves up by itself. Undo is always at the bottom.",
    async () => { await top(); }],
  ["The next decision is Joel's unfinished work. I give it to Ravi as well.",
    async () => { await show("article.decision"); await pause(1500); await assignRavi(card()); }],
  ["Look at the chain now. Sana and Meera still wait, but they are no longer stuck behind a person who is away. The tags change from stuck to waiting.",
    async () => { await show("#chain-title"); }],
  ["The priority feed puts all open work from all four sources in one list, each with its reason. I can filter it to only the blocked tasks, or to one source, such as Jira.",
    async () => { await top(); await nav("Priority feed"); await pause(5000); await page.getByRole("link", { name: /^Blocked/ }).click(); await pause(4000); await page.getByRole("combobox").selectOption("Jira"); }],
  ["The team page groups people by what they need from me. Sana and Meera are waiting, others are moving, and Joel is away. Each card shows who is waiting on that person.",
    async () => { await nav("Team"); }],
  ["Opening an item shows its details and the work connected to it. If I try to reassign a blocked task, the app warns me that a new owner will not unblock it.",
    async () => { await page.locator('.person a[href="/item/JI-102"]').click(); await pause(4000); await page.getByRole("button", { name: "Assign" }).click(); await pause(1500); await show(".hint"); }],
  ["I can also snooze it until later.",
    async () => { await page.getByRole("button", { name: "Snooze" }).click(); await pause(2000); await page.getByRole("button", { name: "Tomorrow 9 am" }).click(); }],
  ["Search covers every source, including finished and snoozed work. I type payment and get the matching items.",
    async () => { await nav("Search"); await pause(1500); await page.getByRole("searchbox").pressSequentially("payment", { delay: 220 }); }],
  ["When nothing matches, the app says so clearly and offers a way back.",
    async () => { await page.getByRole("searchbox").fill("zebra"); }],
  ["Activity records every decision I made. Any step can be undone, and I can reset the whole demo. Nothing is sent to Slack, Jira, GitHub or email.",
    async () => { await nav("Activity"); await pause(6000); await page.getByRole("button", { name: "Undo" }).first().click(); await pause(2500); await page.getByRole("button", { name: "Reset the demo" }).click(); }],
  ["Things can fail. Here I have deliberately cut the connection to the summary. The app says it could not be loaded, and everything else keeps working.",
    async () => { await page.route("**/api/summary", (r) => r.abort()); await nav("Dashboard"); await page.locator(".summary .banner").waitFor(); await show(".summary"); }],
  ["It also works on a phone. The same queue and the same actions fit a narrow screen.",
    () => slide("On a phone", ["Same queue, same actions", "No sideways scrolling"], phone())],
  ["Now the A I workflow. I used Claude Code to shape the idea, write the requirements, build the app, write the tests and prepare the documents. I chose the direction and the tools, and reviewed the results. When the first sign in was only a practice code, I asked for a proper one.",
    () => slide("How AI was used", ["Claude Code: idea, requirements, code, tests, documents", "Design canvas: screens exported from the built app", "My choices: the direction, Next.js, Supabase", "My feedback: a proper sign-in and a livelier background", "Tests and screenshot reviews checked the output"])],
  ["The code is ready for Google Gemini to write the summary live. The server builds what the model sees, checks that every cited item is real, and uses a rule written summary if anything fails. No key is set, so live generation has not been tested.",
    () => slide("How the AI summary is protected", ["The server, not the browser, builds the prompt", "Every cited item is checked", "If anything fails, rules write the summary", "Live generation is not yet tested: no key is set"])],
  ["Testing found real problems. Screenshots showed the decision queue sat too low on the page, so the layout changed. Today, fourteen rule tests and twenty six browser checks, on laptop and phone sizes, pass.",
    () => slide("Testing and fixes", ["The queue was too low on the page: layout changed", "A confusing “No owner” line was reworded", "14 rule tests and 26 browser checks pass"])],
  ["The main trade offs: invented data instead of live connections, so the demo is repeatable. Simple rules instead of a smart score, so every order can be explained. And a sign in kept in the browser, which needs no paid service but is not real security.",
    () => slide("Key trade-offs", ["Invented data over live connections: repeatable", "Simple rules over a score: explainable", "Browser-only sign-in: no paid service, not real security"])],
  ["What comes next. Test with five managers and measure how long the first decision takes. Then connect Jira and GitHub, add verified sign in and live A I summaries, and let managers adjust the ordering rules.",
    () => slide("What comes next", ["Time five managers on their first decision", "Connect Jira and GitHub", "Verified sign-in and live AI summaries", "Let managers adjust the rules"])],
  ["That is Work Radar: fewer things to read, and clearer things to decide. Thank you for watching.",
    () => slide("Fewer things to read. Clearer things to decide.", ["workradar-xi.vercel.app", "github.com/keerthij611/workradar"])],
];

// 1. Speak every line into its own file with the Windows voice.
writeFileSync(join(work, "lines.json"), JSON.stringify(scenes.map((s) => s[0])));
writeFileSync(join(work, "speak.ps1"), `Add-Type -AssemblyName System.Speech
$v = New-Object System.Speech.Synthesis.SpeechSynthesizer
$v.SelectVoice('Microsoft Zira Desktop'); $v.Rate = -1
$lines = Get-Content -Raw "$PSScriptRoot\\lines.json" | ConvertFrom-Json
for ($i = 0; $i -lt $lines.Count; $i++) { $v.SetOutputToWaveFile("$PSScriptRoot\\line$i.wav"); $v.Speak($lines[$i]); $v.SetOutputToNull() }
$v.Dispose()`);
execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", resolve(work, "speak.ps1")]);
const seconds = (file) => {
  const wav = readFileSync(file);
  return (wav.length - 46) / wav.readUInt32LE(28);
};

// 2. Record the screen, holding each scene until its line has been spoken.
const browser = await chromium.launch({ channel: "msedge" });
const context = await browser.newContext({ viewport: size, recordVideo: { dir: work, size } });
const started = Date.now();
page = await context.newPage();
const starts = [];
for (const [i, [, act]] of scenes.entries()) {
  const t = Date.now();
  starts.push(t - started);
  await act();
  const rest = (seconds(join(work, `line${i}.wav`)) + 0.9) * 1000 - (Date.now() - t);
  if (rest > 0) await page.waitForTimeout(rest);
  console.log(`scene ${i + 1}/${scenes.length}`);
}
const video = page.video();
await context.close();
await browser.close();

// 3. Join picture and voice.
const inputs = scenes.flatMap((_, i) => ["-i", join(work, `line${i}.wav`)]);
const filter =
  starts.map((ms, i) => `[${i + 1}:a]adelay=${ms}:all=1[a${i}]`).join(";") +
  `;${starts.map((_, i) => `[a${i}]`).join("")}amix=inputs=${starts.length}:normalize=0[a]`;
execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", await video.path(), ...inputs, "-filter_complex", filter, "-map", "0:v", "-map", "[a]",
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-r", "25", "-c:a", "aac", "-b:a", "128k", "-t", String(starts.at(-1) / 1000 + seconds(join(work, `line${scenes.length - 1}.wav`)) + 2), "-movflags", "+faststart", "docs/WorkRadar-demo.mp4"]);
const total = (starts.at(-1) / 1000 + seconds(join(work, `line${scenes.length - 1}.wav`))).toFixed(0);
console.log(`done: ${Math.floor(total / 60)} min ${total % 60} s`);
