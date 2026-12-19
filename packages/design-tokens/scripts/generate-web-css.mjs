import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webCss } from '../src/css.ts';

const out = fileURLToPath(
  new URL('../../../apps/web/src/styles/tokens.generated.css', import.meta.url)
);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, webCss(), 'utf8');
console.log(`tokens → ${out}`);
