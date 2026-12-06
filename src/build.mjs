import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import template from './template.mjs';

const root = join(import.meta.dirname, '..');
const themesDir = join(root, 'themes');
mkdirSync(themesDir, { recursive: true });

for (const variant of ['light', 'mirage', 'dark']) {
  const bordered = template(variant, true);
  const unbordered = template(variant, false);

  writeFileSync(
    join(themesDir, `claude-${variant}.json`),
    JSON.stringify(bordered, null, 2) + '\n'
  );
  writeFileSync(
    join(themesDir, `claude-${variant}-unbordered.json`),
    JSON.stringify(unbordered, null, 2) + '\n'
  );
  console.log(
    `Generated claude-${variant} (colors=${Object.keys(bordered.colors).length}, tokenColors=${bordered.tokenColors.length})`
  );
}
