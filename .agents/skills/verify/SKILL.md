---
name: verify
description: Verify code changes before declaring work done. Use after any refactor, feature, bug fix, dependency bump, or other code modification, before reporting completion or opening a PR; also when asked to verify, check, or double-check the work. Runs the repo's real gates, audits the diff for weakened tests, and reports explicit PASS/FAIL with evidence.
---

# Verify

Run the gates and observe the results yourself. Reading the diff is not verification.
"Done" means every gate below was executed after the last edit and its result is stated
explicitly with evidence.

## 1. Run the gates

From the repo root:

```bash
node .agents/skills/verify/scripts/check.mjs
# if the change is on a branch relative to another ref:
node .agents/skills/verify/scripts/check.mjs --base <ref>
# machine-readable:
node .agents/skills/verify/scripts/check.mjs --json
```

The script runs, against the whole workspace:

- `typecheck` - `pnpm typecheck` (all packages)
- `design tokens` - `pnpm design:check` (role/contrast/hardcoded-value checks) plus a
  drift check: regenerates CSS tokens and fails if the committed/working output was stale
  (restores the file; it does not leave edits behind)
- `tests` - `pnpm -r --if-present test`; reported as a **gap** if no package has a `test` script
- `build` - `pnpm build`
- diff audit - flags test weakening, config/CI loosening, and conflict markers in the
  current diff (see step 2)

Do not edit code while the script is running.

## 2. Adjudicate every audit finding

The script only flags candidates; you must judge them. Read
[references/test-weakening.md](references/test-weakening.md) whenever the diff touches
test files, snapshots, test config, CI workflows, or `package.json` test scripts, or when
the audit reports any warning or error.

- Read the actual diff for each flagged file (`git diff HEAD -- <path>`) and decide:
  legitimate change, or weakening? A deleted test, a loosened matcher, a `.skip`, or a
  lowered threshold is weakening unless the change itself justifies it.
- Check that tests removed alongside deleted code were not simply dropped, and that the
  number of test cases and assertions did not silently shrink.
- If a gate was skipped or could not run, say so. Never report a skipped gate as green.

## 3. Report

If any gate or audit error fails: fix the cause, then rerun the **entire** script. Do not
weaken, skip, or delete tests, loosen configs, add `@ts-ignore`/`any` casts, or hide output
to turn a gate green.

Use this shape in the final message:

```text
Verification: PASS | FAIL

| Gate | Command | Result |
| --- | --- | --- |
| typecheck | pnpm typecheck | PASS (exit 0) |
| design tokens | pnpm design:check + drift check | PASS |
| tests | pnpm -r --if-present test | SKIP - no test scripts configured |
| build | pnpm build | PASS |
| diff audit | scripts/check.mjs | PASS / warnings reviewed |

Test-weakening audit: <files checked; each finding and verdict; or "no test files/config touched">
Gaps: <skipped gates, untested areas, or "none">
Evidence: <failing output excerpt, or one-line proof per failing gate; omit if all pass>
```

Rules for the report:

- PASS only if the script ran to completion after the final edit with no gate failures and
  no unresolved audit error.
- Name files and line numbers for every finding; state whether you accepted or fixed it.
- If the tests gate is SKIP, list it under Gaps: typecheck/build passing does not prove
  behavior. Never imply the work was test-verified when no tests exist.
- Stale results are invalid: any edit after the run requires a full rerun.
