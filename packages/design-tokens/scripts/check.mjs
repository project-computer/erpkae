import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { webCss } from '../src/css.ts';
import { dark, light } from '../src/semantic.ts';

const HEX = /^#[0-9a-f]{6}$/i;

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/* Text pairs need 4.5; non-text indicators need 3. */
const PAIRS = [
  ['foreground', 'surface', 4.5],
  ['foreground', 'background', 4.5],
  ['foreground', 'surfaceRaised', 4.5],
  ['foreground', 'surfaceMuted', 4.5],
  ['mutedForeground', 'surface', 4.5],
  ['mutedForeground', 'background', 4.5],
  ['mutedForeground', 'surfaceRaised', 4.5],
  ['mutedForeground', 'surfaceMuted', 4.5],
  ['faint', 'surface', 4.5],
  ['faint', 'background', 4.5],
  ['faint', 'surfaceRaised', 4.5],
  ['primaryForeground', 'primary', 4.5],
  ['primaryForeground', 'primaryHover', 4.5],
  ['primaryForeground', 'primaryActive', 4.5],
  ['accentForeground', 'accent', 4.5],
  ['positiveForeground', 'positive', 4.5],
  ['success', 'successSoft', 4.5],
  ['success', 'background', 4.5],
  ['success', 'surface', 4.5],
  ['warning', 'warningSoft', 4.5],
  ['warning', 'surface', 4.5],
  ['destructive', 'destructiveSoft', 4.5],
  ['destructive', 'surface', 4.5],
  ['info', 'infoSoft', 4.5],
  ['info', 'surface', 4.5],
  ['borderStrong', 'surface', 3],
  ['signal', 'surfaceMuted', 3],
  ['signal', 'background', 3],
  ['focusRing', 'background', 3],
];

for (const [name, theme] of [
  ['light', light],
  ['dark', dark],
]) {
  for (const [key, value] of Object.entries(theme)) {
    assert.ok(
      HEX.test(value) || value.startsWith('rgb('),
      `${name}.${key} is not a color: ${value}`
    );
  }
}

assert.deepEqual(
  Object.keys(light).sort(),
  Object.keys(dark).sort(),
  'light and dark must define the same semantic roles'
);

const rows = [];
for (const [name, theme] of [
  ['light', light],
  ['dark', dark],
]) {
  for (const [fg, bg, min] of PAIRS) {
    if (!HEX.test(theme[fg]) || !HEX.test(theme[bg])) continue;
    const ratio = contrast(theme[fg], theme[bg]);
    rows.push(`${name.padEnd(5)} ${`${fg} / ${bg}`.padEnd(38)} ${ratio.toFixed(2).padStart(6)}  min ${min}`);
    assert.ok(ratio >= min, `${name}: ${fg} on ${bg} = ${ratio.toFixed(2)} < ${min}`);
  }
}

const cssPath = fileURLToPath(
  new URL('../../../apps/web/src/styles/tokens.generated.css', import.meta.url)
);
if (existsSync(cssPath)) {
  assert.equal(
    readFileSync(cssPath, 'utf8'),
    webCss(),
    'tokens.generated.css is stale: run `pnpm tokens`'
  );
}

console.log(rows.join('\n'));
console.log(`\ntokens ok: ${Object.keys(light).length} semantic roles x 2 themes, ${PAIRS.length} contrast pairs`);
