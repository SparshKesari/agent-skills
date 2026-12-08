# Follow-ups after a teardown

Use these only after the user picks one in Step 4. Each one starts from the exploration id and project id saved in `.teardown/<host>.json`. Read the Kane CLI skill's `references/explore.md` before any of them; where it differs from this file, it wins.

## 1. Design test cases with Kane Assurance

Kane Assurance reads the exploration's map and designs use cases and test cases into the same Test Manager project. It designs and saves them; it never runs them.

```bash
kane-cli explore context on <exploration id> --agent      # catches up from the newest finished run
kane-cli explore context status <exploration id> --agent  # poll once a minute until the job is done
```

Tell the user before starting: it runs in the background, took about 20 minutes and about 400 credits when measured on one demo site, and the result is in the Test Manager project. When `status` shows the job finished, relay what it reports (how many test cases were designed and saved, as Kane states it) and give the project link. Do not describe the test cases yourself.

## 2. Explore again to re-check

A later run goes back to each earlier finding and marks it reproduced or not reproduced. Findings that come and go are the flaky ones.

Start another run of the same exploration with the same flags as Step 1 (`--policy read_only --max-leases 25 --max-parallel 1`), as the Kane CLI skill's `references/explore.md` describes for running an exploration again. Wait as in Step 2, then hand over the link again as in Step 3. Point out nothing yourself; Test Manager shows which findings reproduced.

## 3. Go deeper on the user's own app

Only when the user said the site is theirs.

### An app behind a login

1. Create a variables file under `.testmuai/variables/` with empty `user` and `pass` entries, the password marked as a secret. Ask the user to fill it in on their machine, and wait. Never ask for credentials in chat and never print them.
2. Add `--deps "Logged in as {{user}} / {{pass}}"` and `--allow-domain <the app's host>` (plus any other host it signs in on) to `explore run`. Keep `--policy read_only`: the sign-in in `--deps` still runs, nothing else writes.
3. Tell the user where the values go: the secret is stored in their HyperExecute Secrets, and the username in their organisation's Test Manager variables, where it replaces a variable of the same name.
4. If the sign-in fails, the exploration stops with a setup failure. Give Kane's remark and offer the public-pages teardown instead.

### Controls that read-only mode held back

If Test Manager shows screens or controls that read-only mode held back and the user wants them covered, and the app is a test or staging environment they own, they can allow writes. This changes data in the app, so confirm in plain words first: "This run can create, change and delete data in <host>. Is that a test environment, and do you want to go ahead?" Only on a clear yes, run with `--policy mutating` and a `--deny "<control>"` for anything it must never press (delete account, pay, sign out). Never do this on a production app or a site that is not theirs.

## 4. Stop here

Give the Test Manager project link once more and end.
