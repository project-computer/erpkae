#!/usr/bin/env node
// Verification gate runner for the erpkae workspace.
// Usage: node .agents/skills/verify/scripts/check.mjs [--base <ref>] [--json]
// Exit codes: 0 = all gates pass (warnings may need review), 1 = failure, 2 = bad usage.

import { spawnSync, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const json = argv.includes('--json');
const baseIdx = argv.indexOf('--base');
const base = baseIdx !== -1 ? argv[baseIdx + 1] : null;
if (baseIdx !== -1 && (!base || base.startsWith('--'))) usage('--base requires a ref');

if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Usage: node .agents/skills/verify/scripts/check.mjs [--base <ref>] [--json]');
  process.exit(0);
}

function usage(msg) {
  console.error(`check.mjs: ${msg}`);
  process.exit(2);
}

function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

let root;
try {
  root = git(['rev-parse', '--show-toplevel']).trim();
} catch {
  usage('not inside a git repository');
}
process.chdir(root);

if (base) {
  try {
    git(['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  } catch {
    usage(`unknown base ref: ${base}`);
  }
}

function sh(command) {
  const started = Date.now();
  const res = spawnSync(command, {
    cwd: root,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const output = `${res.stdout || ''}${res.stderr || ''}`;
  return { code: res.status ?? 1, output, ms: Date.now() - started };
}

const tail = (text, lines = 40) => {
  const all = text.trimEnd().split(/\r?\n/);
  return all.slice(-lines).join('\n');
};

// ---------------------------------------------------------------------------
// Gates
// ---------------------------------------------------------------------------

const gates = [];

function gate(name, status, detail, evidence = {}, ms = 0) {
  gates.push({ name, status, detail, ms, ...evidence });
}

function runGate(name, command, label = command) {
  const result = sh(command);
  gate(name, result.code === 0 ? 'pass' : 'fail',
    result.code === 0 ? `${label} exited 0` : `${label} exited ${result.code}`,
    { command, exitCode: result.code, ms: result.ms, outputTail: result.code === 0 ? '' : tail(result.output) },
    result.ms);
  return result;
}

// 1. Typecheck
runGate('typecheck', 'pnpm typecheck');

// 2. Design tokens: semantic/contrast/hardcoded-value checks + generated-CSS drift
{
  const started = Date.now();
  const check = sh('pnpm design:check');
  const tokenPath = path.join(root, 'apps/web/src/styles/tokens.generated.css');
  const before = existsSync(tokenPath) ? readFileSync(tokenPath) : null;
  const gen = sh('pnpm tokens');
  let drift = false;
  let driftDetail = '';
  if (gen.code === 0 && before !== null) {
    const after = readFileSync(tokenPath);
    if (!before.equals(after)) {
      drift = true;
      driftDetail = 'tokens.generated.css was stale; ran `pnpm tokens` (file restored - regenerate and commit it)';
      writeFileSync(tokenPath, before); // verification must not leave edits behind
    }
  }
  const ok = check.code === 0 && gen.code === 0 && !drift;
  const details = [];
  if (check.code !== 0) details.push(`design:check exited ${check.code}`);
  if (gen.code !== 0) details.push(`tokens generate exited ${gen.code}`);
  if (drift) details.push(driftDetail);
  gate('design tokens', ok ? 'pass' : 'fail',
    ok ? 'design:check passed, generated CSS in sync' : details.join('; '),
    {
      command: 'pnpm design:check && pnpm tokens (drift check)',
      exitCode: ok ? 0 : 1,
      ms: Date.now() - started,
      outputTail: ok ? '' : tail(`${check.output}\n${gen.output}`),
    },
    Date.now() - started);
}

// 3. Tests (explicit gap when the workspace has no test script)
{
  const workspacePackages = [];
  for (const group of ['apps', 'packages']) {
    const dir = path.join(root, group);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkgPath = path.join(dir, entry.name, 'package.json');
      if (!existsSync(pkgPath)) continue;
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
        if (pkg.scripts && typeof pkg.scripts.test === 'string' && pkg.scripts.test.trim()) {
          workspacePackages.push(`${group}/${entry.name}`);
        }
      } catch { /* ignore malformed package.json; build/typecheck will surface it */ }
    }
  }
  if (workspacePackages.length === 0) {
    gate('tests', 'skip', 'no workspace package defines a `test` script', {
      command: 'pnpm -r --if-present test',
      exitCode: null,
      outputTail: '',
    });
  } else {
    runGate('tests', 'pnpm -r --if-present test');
  }
}

// 4. Build
runGate('build', 'pnpm build');

// ---------------------------------------------------------------------------
// Diff audit: test weakening, config loosening, conflict markers
// ---------------------------------------------------------------------------

const TEST_FILE = /(^|\/)(__tests__|tests?|specs?)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$|\.snap$/;
const TEST_CONFIG = /(^|\/)(vitest|jest|playwright|cypress)\.config\.[cm]?[jt]s$|(^|\/)\.github\/workflows\//;

const findings = [];
function finding(severity, file, line, rule, message, excerpt = '') {
  findings.push({ severity, file, line, rule, message, excerpt: excerpt.trim().slice(0, 200) });
}

// Parse unified diff into per-file added/removed lines with line numbers.
const diffArgs = ['diff', '--no-color', '--unified=0', base || 'HEAD', '--'];
const rawDiff = git(diffArgs);
const changes = new Map(); // path -> { added: [{line, text}], removed: [{line, text}] }
const untracked = git(['ls-files', '--others', '--exclude-standard'])
  .split(/\r?\n/).filter(Boolean);

let current = null;
let oldLine = 0;
let newLine = 0;
for (const raw of rawDiff.split('\n')) {
  const line = raw.replace(/\r$/, '');
  if (line.startsWith('diff --git ')) { current = null; continue; }
  if (line.startsWith('+++ ')) {
    const p = line.slice(4).trim();
    current = p === '/dev/null' ? null : p.replace(/^b\//, '');
    if (current && !changes.has(current)) changes.set(current, { added: [], removed: [] });
    continue;
  }
  if (line.startsWith('@@')) {
    const m = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (m) { oldLine = Number(m[1]); newLine = Number(m[2]); }
    continue;
  }
  if (!current) continue;
  const bucket = changes.get(current);
  if (line.startsWith('+')) {
    bucket.added.push({ line: newLine, text: line.slice(1) });
    newLine++;
  } else if (line.startsWith('-')) {
    bucket.removed.push({ line: oldLine, text: line.slice(1) });
    oldLine++;
  }
}

// Treat untracked files as fully added.
for (const file of untracked) {
  if (TEST_FILE.test(file)) {
    const bucket = { added: [], removed: [] };
    try {
      const content = readFileSync(path.join(root, file), 'utf8');
      content.split(/\r?\n/).forEach((text, i) => bucket.added.push({ line: i + 1, text }));
      changes.set(file, bucket);
    } catch { /* unreadable; ignore */ }
  }
}

const changedFiles = [...changes.keys()].sort();
const testFiles = changedFiles.filter((f) => TEST_FILE.test(f));

for (const file of changedFiles) {
  const { added, removed } = changes.get(file);
  const isTest = TEST_FILE.test(file);
  const isTestConfig = TEST_CONFIG.test(file);
  const isPkg = path.basename(file) === 'package.json';
  const isSnapshot = file.endsWith('.snap');

  // Conflict markers anywhere (skip markdown where ======= is a valid underline).
  if (!file.endsWith('.md')) {
    for (const l of added) {
      if (/^(<{7}|={7}|>{7})(\s|$)/.test(l.text)) {
        finding('error', file, l.line, 'conflict-marker', 'Merge conflict marker left in file', l.text);
      }
    }
  }

  if (isTestConfig) {
    finding('warn', file, null, 'test-config-changed',
      'Test runner/CI workflow modified - confirm no test or coverage step was removed, skipped, or loosened');
  }

  if (isSnapshot) {
    finding('warn', file, null, 'snapshot-changed',
      'Snapshot file modified - review every changed snapshot; bulk updates can hide behavior changes');
  }

  if (isPkg) {
    const pattern = /"(test[^"]*|coverage[^"]*|jest|vitest|coverageThreshold|passWithNoTests)"\s*:/;
    for (const l of removed) {
      if (pattern.test(l.text)) {
        finding('warn', file, l.line, 'test-script-removed', 'Test/coverage configuration removed from package.json', l.text);
      }
    }
    for (const l of added) {
      if (pattern.test(l.text) && /\|\|\s*true|passWithNoTests|--runInBand|--silent|exit 0|no-coverage|skip/i.test(l.text)) {
        finding('warn', file, l.line, 'test-script-loosened', 'Test/coverage script appears loosened', l.text);
      }
    }
  }

  if (!isTest) continue;

  let removedTests = 0;
  let removedAssertions = 0;

  for (const l of added) {
    const t = l.text;
    if (/\.only\s*\(|\b(fdescribe|fit)\s*\(\s*['"`]/.test(t)) {
      finding('error', file, l.line, 'only-test', 'Exclusive test focus (.only/fit/fdescribe) disables every other test', t);
    }
    if (/\.(skip|skipIf|todo)\s*\(|\b(xdescribe|xit|xtest)\s*\(\s*['"`]|\b(describe|it|test)\.(skip|todo)\b/.test(t)) {
      finding('warn', file, l.line, 'skipped-test', 'Test disabled or marked todo', t);
    }
    if (/\b(toBeTruthy|toBeDefined|toBeInstanceOf|toBeFalsy)\s*\(|toMatch(Inline)?Snapshot\s*\(|\bassert\.ok\s*\(/.test(t) && /expect\s*\(/.test(t)) {
      finding('warn', file, l.line, 'weakened-assertion', 'Loose or snapshot assertion added - verify it still fails on wrong behavior', t);
    }
    if (/^\s*(\/\/|\/\*|\*)/.test(t) && /\b(expect|assert)\s*[.(]/.test(t)) {
      finding('warn', file, l.line, 'commented-assertion', 'Commented-out assertion added', t);
    }
    if (/\bcatch\s*(\([^)]*\))?\s*\{\s*\}/.test(t)) {
      finding('warn', file, l.line, 'swallowed-error', 'Empty catch block in test may hide failures', t);
    }
  }

  for (const l of removed) {
    if (/\b(it|test|describe)(\.(skip|only|each|concurrent))?\s*\(/.test(l.text)) removedTests++;
    if (/\b(expect\s*\(|assert(\.\w+)?\s*\()/.test(l.text)) removedAssertions++;
  }
  if (removedTests > 0) {
    finding('warn', file, null, 'removed-tests', `${removedTests} test/describe declaration line(s) removed - confirm each case was replaced or its behavior intentionally removed`);
  }
  if (removedAssertions > 0) {
    finding('warn', file, null, 'removed-assertions', `${removedAssertions} assertion line(s) removed - confirm assertions were not dropped to make the suite pass`);
  }
}

const errors = findings.filter((f) => f.severity === 'error');
const warnings = findings.filter((f) => f.severity === 'warn');
const auditFailed = errors.length > 0;

// ---------------------------------------------------------------------------
// Verdict + report
// ---------------------------------------------------------------------------

const failedGates = gates.filter((g) => g.status === 'fail');
const skippedGates = gates.filter((g) => g.status === 'skip');
const failed = failedGates.length > 0 || auditFailed;
const gaps = [];

for (const g of gates) {
  if (g.status === 'skip') gaps.push(`${g.name}: ${g.detail}`);
}
if (gates.find((g) => g.name === 'tests')?.status === 'skip') {
  gaps.push('No automated tests exist in this repo; behavior is only covered by typecheck, design checks, and build.');
}
if (testFiles.length === 0 && gates.find((g) => g.name === 'tests')?.status !== 'skip') {
  gaps.push('No test files were touched by this diff; test suite ran but new behavior may be untested.');
}

const verdict = failed ? 'FAIL' : (skippedGates.length > 0 ? 'PASS WITH GAPS' : 'PASS');

if (json) {
  console.log(JSON.stringify({
    root,
    base: base || 'HEAD',
    verdict,
    failed,
    gates: gates.map((g) => ({
      name: g.name, status: g.status, command: g.command, exitCode: g.exitCode ?? null,
      ms: g.ms, detail: g.detail, outputTail: g.outputTail || '',
    })),
    audit: {
      base: base || 'HEAD',
      changedFiles: changedFiles.length,
      testFiles,
      untrackedTestFiles: untracked.filter((f) => TEST_FILE.test(f)),
      findings,
      errors: errors.length,
      warnings: warnings.length,
      passed: !auditFailed,
    },
    gaps,
  }, null, 2));
  process.exit(failed ? 1 : 0);
}

const lines = [];
lines.push('erpkae verification');
lines.push('');
lines.push(`Base: ${base || 'HEAD'} + working tree`);
lines.push('');
lines.push('Gates');
for (const g of gates) {
  const tag = `[${g.status.toUpperCase()}]`.padEnd(8);
  const timing = g.status === 'skip' ? '' : ` (${(g.ms / 1000).toFixed(1)}s)`;
  lines.push(`  ${tag} ${g.name} - ${g.detail}${timing}`);
  lines.push(`           $ ${g.command}`);
}
lines.push('');
lines.push(`Diff audit (${changedFiles.length} changed file(s), ${testFiles.length} test file(s))`);
if (testFiles.length > 0) {
  lines.push(`  Test files touched: ${testFiles.join(', ')}`);
}
if (untracked.some((f) => TEST_FILE.test(f))) {
  lines.push(`  New untracked test files: ${untracked.filter((f) => TEST_FILE.test(f)).join(', ')}`);
}
if (findings.length === 0) {
  lines.push('  No test-weakening or conflict-marker patterns detected.');
} else {
  for (const f of findings) {
    const loc = f.line ? `${f.file}:${f.line}` : f.file;
    lines.push(`  [${f.severity.toUpperCase()}] ${f.rule} ${loc}`);
    lines.push(`         ${f.message}`);
    if (f.excerpt) lines.push(`         > ${f.excerpt}`);
  }
  lines.push(`  Audit result: ${errors.length} error(s), ${warnings.length} warning(s) - warnings must be adjudicated (see references/test-weakening.md)`);
}

for (const g of failedGates) {
  lines.push('');
  lines.push(`--- ${g.name} output (tail) ---`);
  lines.push(g.outputTail || '(no output captured)');
}

lines.push('');
lines.push(`VERDICT: ${verdict}${warnings.length > 0 && !failed ? ' (review warnings)' : ''}`);
if (gaps.length > 0) {
  lines.push('Gaps:');
  for (const gap of gaps) lines.push(`  - ${gap}`);
}

console.log(lines.join('\n'));
process.exit(failed ? 1 : 0);
