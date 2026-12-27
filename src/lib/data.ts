// Invented demo story. "Now" is fixed so every screen and test is repeatable.
export const NOW = "2026-12-28T09:30:00";
export const TODAY = "2026-12-28";
export const RELEASE = { name: "New Year's Eve release", date: "2026-12-30", label: "Wed 30 Dec" };
export const MANAGER = "Ananya";

export type Source = "Slack" | "Jira" | "GitHub" | "Email";
export type Decision = "assign" | "reassign" | "answer" | "review" | "approve";

export type Person = { id: string; name: string; role: string; skill: string; awayUntil?: string };

export const PEOPLE: Person[] = [
  { id: "ravi", name: "Ravi", role: "Backend engineer", skill: "backend" },
  { id: "sana", name: "Sana", role: "Android engineer", skill: "mobile" },
  { id: "vikram", name: "Vikram", role: "iOS engineer", skill: "mobile" },
  { id: "meera", name: "Meera", role: "QA engineer", skill: "qa" },
  { id: "joel", name: "Joel", role: "Backend engineer", skill: "backend", awayUntil: "Tue 29 Dec" },
  { id: "farah", name: "Farah", role: "DevOps engineer", skill: "devops" },
];

export type Item = {
  id: string;
  source: Source;
  title: string;
  detail: string;
  owner: string | null;
  skill: string;
  due?: string;
  waitingDays: number;
  customerImpact?: boolean;
  holdsRelease?: boolean;
  blockedBy?: string;
  decision?: Decision;
  ask?: string; // the question put to the manager
  happened?: { at: string; text: string };
  done?: boolean;
};

export const ITEMS: Item[] = [
  { id: "EM-12", source: "Email", title: "Customers report being charged twice", detail: "Support forwarded 14 complaints since Sunday night: one order, two card charges. Refunds are being raised by hand.", owner: null, skill: "backend", due: "2026-12-28", waitingDays: 1, customerImpact: true, holdsRelease: true, decision: "assign", ask: "Who takes this? Nobody owns it.", happened: { at: "Today 07:40", text: "Support escalated 14 double-charge complaints" } },
  { id: "JI-101", source: "Jira", title: "Delivery fee service returns old prices", detail: "The new festive delivery fee is not returned by the service. The checkout screen cannot be finished without it. Joel is on leave until Tuesday.", owner: "joel", skill: "backend", due: "2026-12-28", waitingDays: 3, holdsRelease: true, decision: "reassign", ask: "Joel is away and two people are waiting. Who takes it over?", happened: { at: "Fri 18:10", text: "Joel went on leave with the fee service unfinished" } },
  { id: "JI-102", source: "Jira", title: "Checkout screen shows the festive delivery fee", detail: "Android checkout needs the new fee from the delivery fee service before it can show the total.", owner: "sana", skill: "mobile", due: "2026-12-29", waitingDays: 3, holdsRelease: true, blockedBy: "JI-101" },
  { id: "JI-103", source: "Jira", title: "Full checkout test on the release build", detail: "Regression test of ordering and payment. It can start when the checkout screen is ready.", owner: "meera", skill: "qa", due: "2026-12-29", waitingDays: 1, holdsRelease: true, blockedBy: "JI-102" },
  { id: "JI-110", source: "Jira", title: "Renew the app store signing certificate", detail: "The iOS certificate expires on 29 December. No iOS build can be uploaded without a new one.", owner: "farah", skill: "devops", due: "2026-12-28", waitingDays: 2, holdsRelease: true },
  { id: "JI-111", source: "Jira", title: "Upload the iOS release build for store review", detail: "Store review can take a day, so the upload has to happen early. Waiting for the new signing certificate.", owner: "vikram", skill: "mobile", due: "2026-12-29", waitingDays: 2, holdsRelease: true, blockedBy: "JI-110" },
  { id: "SL-21", source: "Slack", title: "Product asks: ship tipping in this release or cut it?", detail: "Tipping is built but only half tested. Product needs a yes or no before testing starts.", owner: "ananya", skill: "manager", due: "2026-12-28", waitingDays: 2, holdsRelease: true, decision: "answer", ask: "Ship tipping now, or move it to January?", happened: { at: "Today 08:55", text: "Product asked again about tipping" } },
  { id: "GH-231", source: "GitHub", title: "Review: retry failed payments safely", detail: "Ravi's pull request has waited 31 hours for your review. It changes how a failed payment is tried again.", owner: "ravi", skill: "backend", due: "2026-12-29", waitingDays: 2, holdsRelease: true, decision: "review", ask: "Review it yourself or hand it to someone?", happened: { at: "Sun 02:15", text: "Ravi opened the payment retry pull request" } },
  { id: "EM-15", source: "Email", title: "Vikram asks for leave on 31 December", detail: "He wants New Year's Eve off. That is the busiest ordering night of the year.", owner: "ananya", skill: "manager", due: "2026-12-29", waitingDays: 3, decision: "approve", ask: "Approve the leave, and who covers iOS that night?" },
  { id: "SL-22", source: "Slack", title: "Restaurant partners want the holiday menu toggle", detail: "Sales says 40 restaurants asked for a holiday menu switch.", owner: "ravi", skill: "backend", due: "2027-01-08", waitingDays: 4, happened: { at: "Fri 19:02", text: "Sales shared restaurant requests" } },
  { id: "GH-228", source: "GitHub", title: "Order tracking map freezes on older phones", detail: "Fix is in review. Seen on two older Android models.", owner: "sana", skill: "mobile", due: "2026-12-30", waitingDays: 1, happened: { at: "Sat 11:20", text: "Sana opened a fix for the frozen map" } },
  { id: "GH-229", source: "GitHub", title: "Update the image loading library", detail: "Routine update with a small memory saving.", owner: "vikram", skill: "mobile", due: "2027-01-05", waitingDays: 5 },
  { id: "JI-115", source: "Jira", title: "Load test for the New Year's Eve order peak", detail: "Simulate three times a normal Friday. Results decide how many servers to run.", owner: "farah", skill: "devops", due: "2026-12-29", waitingDays: 1, holdsRelease: true, happened: { at: "Sun 21:00", text: "First load test run finished at 2x traffic" } },
  { id: "JI-118", source: "Jira", title: "Coupon code accepts expired coupons", detail: "Found in testing. Small fix, not yet started.", owner: "ravi", skill: "backend", due: "2026-12-30", waitingDays: 2 },
  { id: "SL-25", source: "Slack", title: "On-call plan for 31 December", detail: "The night needs a named first and second responder.", owner: "farah", skill: "devops", due: "2026-12-30", waitingDays: 3 },
  { id: "EM-17", source: "Email", title: "Payment provider announces holiday support hours", detail: "Phone support closes at 8 pm on 31 December; email stays open.", owner: "ravi", skill: "backend", waitingDays: 1, happened: { at: "Today 06:00", text: "Payment provider sent holiday support hours" } },
  { id: "JI-090", source: "Jira", title: "Festive home screen banner", detail: "Shipped to the test build.", owner: "sana", skill: "mobile", waitingDays: 0, done: true, happened: { at: "Fri 17:30", text: "Sana finished the festive banner" } },
  { id: "GH-220", source: "GitHub", title: "Faster restaurant search", detail: "Merged on Saturday.", owner: "ravi", skill: "backend", waitingDays: 0, done: true, happened: { at: "Sat 09:45", text: "Faster restaurant search was merged" } },
  { id: "JI-095", source: "Jira", title: "Crash when the basket is empty", detail: "Fixed and verified by QA.", owner: "meera", skill: "qa", waitingDays: 0, done: true, happened: { at: "Fri 16:05", text: "Meera verified the empty basket crash fix" } },
];
