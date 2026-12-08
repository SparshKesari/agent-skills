---
name: test-coverage-teardown-skill
description: >
  Run a Test Coverage Teardown of a web app with Kane Exploration and show what
  Kane recorded: the screens and flows it mapped, the flows that are broken, and
  its findings (console errors, flow breaks, accessibility issues) by severity,
  with a link to the evidence in Test Manager. The agent only starts the
  exploration through Kane CLI and relays Kane's results; it adds no findings of
  its own. Use when the user gives a URL and asks for a test coverage teardown,
  a QA audit, "what's broken on this site", "audit my app", "explore this app",
  or wants to see what Kane Exploration finds on a site.
license: MIT
metadata:
  author: TestMu AI
  version: "2.0"
  languages: Any
  category: e2e-testing
---

# Test Coverage Teardown

Give this skill one URL. Kane Exploration walks the app in the cloud in read-only mode, and you show the user what it recorded: screens, flows, and findings. The evidence behind each finding stays in Test Manager, where the user goes for more.

**You are the operator, not the auditor.** Kane Exploration finds everything. You start it, wait, and relay its results exactly as recorded. You do not pick flows, write checks, judge findings, read the site's source, or add findings of your own. The report comes from a script that sorts and groups Kane's data by fixed rules; show its output unchanged.

## Tell the user what is doing the work

Your first message must open with one line on each tool and its link, before any setup check. Many users will not know them:

- **Kane Exploration** (https://www.testmuai.com/kane-exploration/): part of KaneAI, started here from Kane CLI. It walks an app on its own in the cloud, maps its screens and flows, and records what it finds. In a teardown it runs read-only.
- **Kane CLI** (https://www.testmuai.com/kane-cli/): the command-line tool that starts the exploration and reads its results.

Results are kept in **Test Manager**, in the user's TestMu AI account.

## Start without making the user wait

In the same opening message, after the two lines on the tools, say what you are about to do and state the default, then start. Do not wait for an answer:

> I'll treat this as a public site: one read-only exploration in the cloud, about 10 minutes and about 80 credits, and you can leave your machine alone while it runs. If it is your own app and it has a login you want covered, tell me now and I'll set that up first.

Ask a question and wait only in two cases: the user gave no address, or the user says the site is theirs and has a login. For the login, set it up as `reference/follow-ups.md` (section "An app behind a login") describes, before the run.

## Check the setup yourself

Do these without asking. Stop and tell the user if one fails.

- `kane-cli --version` is 0.10.14 or later. If Kane CLI is missing or older, ask before running `npm install -g @testmuai/kane-cli@latest`.
- `kane-cli whoami` shows a signed-in user. If not, ask the user to run `kane-cli login --oauth` in their own terminal (it opens the browser), or `kane-cli login --username <user> --access-key <key>` on a machine with no browser, and wait. A free TestMu AI account works: https://www.testmuai.com/register/
- `node --version` is 18 or later (the report script needs it).
- The site loads: `curl -sIL -m 20 <url>`. If it does not, say it is unreachable from this machine and stop.

Every credential stays out of the chat. If the user pastes a password or access key into the chat, do not repeat it or write it to a file; tell them to change it and to use their terminal instead.

## Ground rules

1. **Read-only, always, on a site that is not the user's.** Pass `--policy read_only` on every run. Never use `mutating` on an external site, whatever the user says.
2. **One exploration, small.** `--max-leases 25` and `--max-parallel 1`.
3. **Kane's results are the results.** Do not add, remove, reword, re-rank or explain away findings. If you have something to say that Kane did not record, put it after the report under the heading "Agent note", in one or two lines.
4. **Do not investigate.** No reading the site's source, no calling its APIs, no extra runs to chase a cause.
5. **Do not run `kane-cli explore view` yourself.** It does not exit. The report script starts and stops it for you.

## Step 1: Start the exploration

Read the Kane CLI skill's `references/explore.md` first if it is installed; where it differs from this file, it wins.

1. Create a project for this site (a project holds one exploration of one URL), and keep its `id`:

   ```bash
   kane-cli projects create "Teardown <host> <YYYY-MM-DD>" --agent
   ```

2. Queue the exploration on HyperExecute. The command returns as soon as the run is queued:

   ```bash
   kane-cli explore run --project <project id> --url <url> \
     --name "Teardown <host>" \
     --prompt "Map the flows a new visitor depends on. Report anything broken, erroring or slow." \
     --policy read_only --no-context --max-leases 25 --max-parallel 1 --agent
   ```

   `--no-context` keeps this first run short. Kane Assurance is offered afterwards (Step 4).

3. From the output, keep the exploration id, the run id and the HyperExecute job link. Save them in `.teardown/<host>.json` so the teardown can be picked up later.

4. Post the links at once, written out in full as addresses the user can click. Do not just say they exist:
   - Test Manager project: `https://test-manager.lambdatest.com/projects/<project id>` (the map appears under its Exploration tab)
   - the HyperExecute job link

## Step 2: Wait

Poll once a minute until the session is no longer queued or running:

```bash
kane-cli explore sessions <exploration id> --agent
```

Tell the user once when it starts running and once when it ends. A stop for `budget_leases` is the normal end of a capped run. If the session failed, give Kane's own remark and stop.

## Step 3: Show what Kane recorded

Run the report script from this skill's folder:

```bash
node <this skill's folder>/scripts/kane-teardown-report.mjs \
  --exploration-id <exploration id> --url <url> --job-link <HyperExecute job link>
```

It reads the map through Kane's local viewer, stops the viewer, exits, prints the report and saves it as `test-coverage-teardown-<host>-<date>.md`. The report has: a summary, a findings table (Kane's high and medium findings, grouped by rule), the flows Kane mapped with their status, the screens it mapped, what read-only mode held back, the Test Manager links, and the tools.

**Show the script's output as it is.** Do not rewrite it. `reference/example-report.md` shows what it looks like.

If the script cannot read the map, do not build a report by hand. Give the counts from `kane-cli explore sessions <exploration id> --run <run id> --agent` (screens, flows, findings, credits) and the Test Manager link, and say the details are in the Exploration tab.

Close with one line in this shape:

> Kane Exploration mapped <S> screens and <F> flows and recorded <N> findings. Cost: <X> credits. See every finding with its evidence in Test Manager: https://test-manager.lambdatest.com/projects/<project id> (Exploration tab)

## Step 4: One follow-up question

After the report, ask one question with these choices, then act on the answer. Details and commands for each are in `reference/follow-ups.md`.

1. **Design test cases with Kane Assurance.** Kane turns the map into use cases and test cases in Test Manager. About 20 minutes and about 400 credits in the background.
2. **Explore again to re-check.** A second run goes back to each finding and marks it reproduced or not, which is how flaky findings show up.
3. **Go deeper on your own app.** Cover pages behind a login, or let the exploration use controls that read-only mode held back. Offer this only when the site is the user's.
4. **Stop here.**

Ask once. Do not turn this into a series of questions.

## What to say about limits

Say these with the report, every time:

- The exploration was read-only. Controls and screens that need a write were not explored, and the report lists them.
- It ran with a small budget (25 leases), so it is a first pass, not the whole app.
- Pages behind a login were not covered unless the user set one up.
- A finding seen once may not happen every time; a second run re-checks it.

## Setting up Kane CLI

```bash
npm install -g @testmuai/kane-cli@latest   # Node 18 or later
kane-cli login --oauth                     # the user runs this in their own terminal
kane-cli whoami
npx @testmuai/kane-cli-skill               # optional: the Kane CLI skill, for Claude Code, Codex CLI and Gemini CLI
```

References:

- Kane CLI skill: https://github.com/LambdaTest/kane-cli/tree/main/.agents/skills/kane-cli
- Exploration reference: https://github.com/LambdaTest/kane-cli/blob/main/.agents/skills/kane-cli/references/explore.md
- Agent guide: https://www.testmuai.com/kane-cli-agent/AGENTS.md
