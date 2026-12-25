# Detecting weakened tests

A green test run only means something if the tests still assert the behavior. Check the
diff for these patterns before trusting a pass. `scripts/check.mjs` flags the mechanical
ones; the rest require reading the diff.

## What counts as weakening (treat as a failure unless justified by the task)

| Pattern | Examples | Why it is suspicious |
| --- | --- | --- |
| Disabled tests | `.skip`, `.todo`, `xit`, `xdescribe`, `test.skipIf(true)`, tests commented out | Moves a failure out of sight instead of fixing it |
| `.only` left in | `it.only(...)`, `describe.only(...)`, `fit(...)` | Silently stops every other test in the file from running |
| Deleted tests | Removing `it`/`test`/`describe` blocks, deleting test files, dropping cases from a table | Reduces coverage; often paired with deleting the code under test |
| Assertion removed | Deleting `expect(...)`/`assert...` lines, empty test bodies, `return` before assertions | Test now passes no matter what the code does |
| Assertion weakened | `toBe(x)` -> `toBeTruthy()`, `toEqual` -> `toBeDefined()`, exact error match -> `not.toThrow()`, added `toBeInstanceOf` on a loose value, matching a substring instead of the full output | Passes for wrong behavior |
| Error swallowed | `try { ... } catch {}`, `.catch(() => {})`, `if (err) return` inside tests | Hides failures |
| Mocking the subject | Replacing the real dependency under test with a mock/stub that returns the expected value | Tests the mock, not the code |
| Loosened thresholds | Lower coverage %, longer timeouts, more retries, `test.fails`/`test.todo` conversion, disabled lint/type rules in tests | Makes failures disappear without fixing them |
| Snapshot churn | Bulk-updated `.snap` files, new inline snapshots replacing explicit assertions | Review snapshots line by line; never accept blind `-u` churn |
| Config/CI loosening | Test script changed to `|| true` or `--passWithNoTests`, removed test step from CI workflow, coverage gate removed, test files excluded in tsconfig/vitest/jest config | The gate stops gating |
| Skipped hooks / setup | Emptying `beforeEach`, removing cleanup, mocking a failing module globally | Cross-test contamination or masked errors |

## What is not weakening

- Renaming or moving tests when the number of cases and assertions is preserved.
- Adding assertions, cases, or stricter matchers.
- Updating expected values when the task intentionally changes behavior - verify the new
  expectation matches the requested behavior, not the implementation's current output.
- Updating snapshots for an intentional UI change - review the snapshot diff for unrelated
  churn.
- Fixing a flaky test with a deterministic wait or fake timer - not by extending a timeout
  or adding retries until it stops failing.

## How to adjudicate a flagged finding

1. Open the file's diff: `git diff HEAD -- <path>` (or `git diff <base> -- <path>`).
2. Read the surrounding test and the production code it exercises.
3. Ask: if the production change were reverted, would this test fail?
   - If yes, the test still guards the behavior.
   - If no, or if you cannot tell, treat it as weakening.
4. Count cases/assertions before and after: `git diff HEAD --stat -- '*test*' '*spec*'`
   plus the hunks. Removed tests must correspond to removed behavior or be replaced.
5. Check test config and CI diffs for silently disabled steps.
6. If the repo has no test suite at all, say so explicitly as a gap - there are no tests to
   weaken, but also no test evidence.

## Report wording

For each finding: file:line, what changed, verdict (`accepted: <reason>` or `fixed: <what
you changed>`). An accepted finding needs a reason tied to the task, not "tests pass".
