#!/usr/bin/env node
// Prints what Kane Exploration recorded for one exploration as a markdown
// report: summary, findings, flows and screens. It reads the map through the
// local viewer that `kane-cli explore view` serves, then stops the viewer.
// Read-only. Every row is Kane's own data; this script only sorts and groups.
//
//   node kane-teardown-report.mjs --exploration-id <id> --url <site> [--out <file.md>]
//
// Rules, fixed here so no agent judgement is involved:
//   - findings table: Kane's severity high, then medium; "policy" findings
//     (requests the read-only gate blocked) go in their own section
//   - findings with the same type and rule are one row, with a page count
//   - everything else is counted, not listed
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const arg = (n, d = "") => { const i = process.argv.indexOf("--" + n); return i > -1 ? process.argv[i + 1] : d; };
const id = arg("exploration-id"), site = arg("url"), fromDir = arg("from-dir"), prefix = arg("prefix");
if (!id && !fromDir) { console.error("usage: --exploration-id <id> --url <site> [--out file.md]"); process.exit(2); }
const today = new Date().toISOString().slice(0, 10);
const host = (site || "site").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
const out = arg("out", `test-coverage-teardown-${host.replace(/[^a-z0-9.-]/gi, "-")}-${today}.md`);

let stopViewer = () => {};
async function live() {
  const unix = process.platform !== "win32";
  const child = spawn("kane-cli", ["explore", "view", "--exploration-id", id, "--agent"], { stdio: ["ignore", "pipe", "pipe"], detached: unix });
  // the viewer never exits on its own: stop it and anything it started
  stopViewer = () => { try { unix ? process.kill(-child.pid, "SIGTERM") : child.kill(); } catch {} try { child.kill("SIGKILL"); } catch {} };
  const base = await new Promise((res, rej) => {
    let buf = ""; const t = setTimeout(() => rej(new Error("the map viewer did not start within 40s")), 40000);
    child.stdout.on("data", (d) => { buf += d; const m = buf.match(/"type":"explore_view_started","url":"([^"]+)"/); if (m) { clearTimeout(t); res(m[1]); } });
    child.on("exit", () => { clearTimeout(t); rej(new Error("the map viewer exited: " + buf.slice(-300))); });
  });
  const get = async (p) => { const r = await fetch(base + "api/view/" + p); if (!r.ok) throw new Error(p + " returned " + r.status); return r.json(); };
  const list = async (p) => { let rows = [], cur = null; for (let i = 0; i < 40; i++) { const j = await get(p + (cur ? "?cursor=" + encodeURIComponent(cur) : "")); rows = rows.concat(j.rows || []); cur = j.next; if (!cur) break; } return rows; };
  try { return { summary: await get("summary"), findings: await list("findings"), flows: await list("flows"), screens: await list("junctions") }; }
  finally { stopViewer(); }
}
function saved() {
  const j = (n) => JSON.parse(fs.readFileSync(path.join(fromDir, prefix + n + ".json"), "utf8"));
  return { summary: j("summary"), findings: j("findings").rows, flows: j("flows").rows, screens: j("junctions").rows };
}

const data = fromDir ? saved() : await live().catch((e) => { stopViewer(); console.error("Could not read the map: " + e.message); process.exit(1); });
const { summary, findings, flows, screens } = data;
fs.mkdirSync(".teardown", { recursive: true });
fs.writeFileSync(path.join(".teardown", `kane-map-${host}.json`), JSON.stringify(data));

const cell = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").trim();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const sevOrder = { high: 0, medium: 1, low: 2, info: 3 };
const kindOrder = ["flow_break", "console", "network", "accessibility"];
const kindName = (k) => cap(String(k || "other").replace(/_/g, " "));
const open = findings.filter((f) => f.status !== "resolved");
const policy = open.filter((f) => f.kind === "policy");
const notes = open.filter((f) => f.kind !== "policy" && (sevOrder[f.severity] ?? 3) >= 2);
const main = open.filter((f) => f.kind !== "policy" && (sevOrder[f.severity] ?? 3) < 2);

const groups = new Map();
for (const f of main) {
  const rule = f.title.replace(/\s*\([^)]*\)\s*$/, "");
  const where = ((f.title.match(/\bon (\S+?)\)?$/) || f.description.match(/^On (\S+)/) || [])[1] || "").replace(/[,.]$/, "");
  const key = f.severity + "|" + f.kind + "|" + rule;
  const g = groups.get(key) || { sev: f.severity, kind: f.kind, rule, pages: new Set(), seen: 0, flaky: false };
  if (where) g.pages.add(where.replace(/^https?:\/\//, "").replace(/^[^/]+/, "") || "/");
  g.seen += f.occ?.count || 1; g.flaky = g.flaky || (f.feedback || []).some((x) => /flaky/i.test(JSON.stringify(x)));
  groups.set(key, g);
}
const rows = [...groups.values()].sort((a, b) => sevOrder[a.sev] - sevOrder[b.sev]
  || ((kindOrder.indexOf(a.kind) + 1 || 9) - (kindOrder.indexOf(b.kind) + 1 || 9)) || b.pages.size - a.pages.size);

const count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const flowStatus = count(flows, (f) => f.status || "unknown");
const run = (summary.runs || []).slice(-1)[0] || {};
const credits = run.credits?.total != null ? Math.round(run.credits.total) : "not reported";
const pid = summary.project_id, tm = pid ? `https://test-manager.lambdatest.com/projects/${pid}` : "";

const L = [];
L.push(`# Test Coverage Teardown: ${host}`, "");
L.push(`${site || host} · ${today} · explored read-only by Kane Exploration`, "");
L.push("Everything below is what Kane Exploration recorded, in its own words. Nothing was added or judged by the agent.", "");
L.push("## Summary", "");
L.push("| Screens mapped | Flows mapped | Flows verified | Flows broken | Findings | High | Medium | Credits used |", "|---|---|---|---|---|---|---|---|");
L.push(`| ${screens.length} | ${flows.length} | ${flowStatus.verified || 0} | ${flowStatus.broken || 0} | ${open.length} | ${main.filter((f) => f.severity === "high").length} | ${main.filter((f) => f.severity === "medium").length} | ${credits} |`, "");
if (tm) L.push(`**Full results in Test Manager:** ${tm} (open the Exploration tab for the map, every finding and its evidence)`, "");
L.push("## Findings", "");
if (rows.length) {
  L.push("| Severity | Type | Finding | Where | Times seen |", "|---|---|---|---|---|");
  for (const g of rows.slice(0, 25)) {
    const p = [...g.pages]; const where = p.length > 1 ? `${p.length} pages, such as ${p[0]}` : p[0] || "";
    L.push(`| ${cap(g.sev)} | ${kindName(g.kind)} | ${cell(g.rule)}${g.flaky ? " (flaky)" : ""} | ${cell(where)} | ${g.seen} |`);
  }
  if (rows.length > 25) L.push("", `${rows.length - 25} more rows are in Test Manager.`);
} else L.push("Kane recorded no high or medium findings.");
if (notes.length) { const c = count(notes, (f) => kindName(f.kind)); L.push("", `Lower-level notes, not listed: ${Object.entries(c).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(", ")}.`); }
L.push("", "## Flows Kane mapped", "");
if (flows.length) {
  const fo = { broken: 0, unverified: 1, verified: 2 };
  L.push("| Flow | Status | Findings on it |", "|---|---|---|");
  for (const f of [...flows].sort((a, b) => (fo[a.status] ?? 1) - (fo[b.status] ?? 1)).slice(0, 30)) L.push(`| ${cell(f.name) || "(unnamed)"} | ${cap(f.status || "unknown")} | ${(f.finding_ids || []).length} |`);
} else L.push("No flows were mapped.");
L.push("", "## Screens Kane mapped", "");
if (screens.length) {
  L.push("| Screen | Address | Findings on it |", "|---|---|---|");
  for (const s of screens.slice(0, 30)) L.push(`| ${cell(s.name || s.heading) || "(unnamed)"} | ${cell((s.url_pattern || s.url || "").replace(/^https?:\/\//, "").replace(/^[^/]+/, "") || "/")} | ${(s.finding_ids || []).length} |`);
} else L.push("No screens were mapped.");
if (policy.length || notes.some((f) => f.kind === "coverage")) {
  L.push("", "## What read-only mode held back", "");
  if (policy.length) {
    const uniq = [...new Set(policy.map((f) => f.title.replace(/ blocked.*$/, "")))];
    L.push(`Kane ran read-only, so it stopped ${policy.length} request${policy.length === 1 ? "" : "s"} that would have written to the site${uniq.length ? `, such as ${uniq.slice(0, 4).join(", ")}` : ""}. Screens that load their content through such requests were captured without that content.`);
  }
  const cov = notes.filter((f) => f.kind === "coverage").map((f) => cell(f.title));
  if (cov.length) L.push("", "Not explored:", ...cov.slice(0, 6).map((t) => `- ${t}`));
}
L.push("", "## See the evidence in Test Manager", "");
L.push("Each finding has a clip, screenshots, and its console and network records. The full map of screens and flows is there too.", "");
if (tm) L.push(`- Map, findings and evidence: ${tm} (open the Exploration tab)`);
if (arg("job-link")) L.push(`- Exploration job on HyperExecute: ${arg("job-link")}`);
L.push(`- On this machine: \`kane-cli explore view --exploration-id ${summary.exploration_id || id}\``);
L.push("", "## About the tools", "");
L.push("- [Kane Exploration](https://www.testmuai.com/kane-exploration/), part of KaneAI, walked the app in the cloud in read-only mode and recorded everything above.");
L.push("- [Kane CLI](https://www.testmuai.com/kane-cli/) started the exploration and read its results. Source and docs: https://github.com/LambdaTest/kane-cli");
L.push("");
fs.writeFileSync(out, L.join("\n"));
console.log(L.join("\n"));
console.error(`\nSaved as ${path.resolve(out)}`);
stopViewer();
process.exit(0);
