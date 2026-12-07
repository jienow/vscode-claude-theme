import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jbRoot = path.resolve(__dirname, '..');
const resourcesDir = path.join(jbRoot, 'resources');
const outputDir = path.join(jbRoot, 'output');

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function luminance(hex) {
  const clean = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(clean.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1, hex2) {
  const l1 = luminance(hex1);
  const l2 = luminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// 1. Validate plugin.xml
const pluginXmlPath = path.join(resourcesDir, 'META-INF', 'plugin.xml');
if (!fs.existsSync(pluginXmlPath)) {
  fail('Missing META-INF/plugin.xml');
} else {
  const xml = fs.readFileSync(pluginXmlPath, 'utf8');
  if (!xml.includes('<depends>com.intellij.modules.platform</depends>')) {
    fail('plugin.xml missing <depends>com.intellij.modules.platform</depends>');
  }
  const providers = [...xml.matchAll(/<themeProvider\s+id="([^"]+)"\s+path="([^"]+)"\s*\/>/g)];
  if (providers.length === 0) {
    fail('plugin.xml has no <themeProvider> entries');
  }
  for (const [, id, relPath] of providers) {
    const full = path.join(resourcesDir, relPath.replace(/^\//, ''));
    if (!fs.existsSync(full)) {
      fail(`themeProvider ${id} points to missing file: ${relPath}`);
    }
  }
}

// 2. Validate SVG icons
for (const icon of ['pluginIcon.svg', 'pluginIcon_dark.svg']) {
  const p = path.join(resourcesDir, 'META-INF', icon);
  if (!fs.existsSync(p)) {
    fail(`Missing META-INF/${icon}`);
  } else {
    const svg = fs.readFileSync(p, 'utf8');
    if (!svg.includes('width="40"') || !svg.includes('height="40"')) {
      warn(`${icon} should be 40x40 for JetBrains Marketplace`);
    }
  }
}

// 3. Validate each .theme.json and linked .xml
const themesDir = path.join(resourcesDir, 'themes');
const themeFiles = fs.readdirSync(themesDir).filter((f) => f.endsWith('.theme.json'));
const hexRe = /^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/;

for (const f of themeFiles) {
  const jsonPath = path.join(themesDir, f);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } catch (e) {
    fail(`${f}: invalid JSON (${e.message})`);
    continue;
  }

  const namedColors = new Set(Object.keys(data.colors || {}));
  for (const [k, v] of Object.entries(data.colors || {})) {
    if (typeof v !== 'string' || !hexRe.test(v)) {
      fail(`${f}: colors.${k} has invalid hex "${v}"`);
    }
  }

  // Recursively check ui string color references
  function checkUi(obj, prefix) {
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === 'object') {
        checkUi(v, `${prefix}.${k}`);
      } else if (typeof v === 'string') {
        if (!hexRe.test(v) && !namedColors.has(v)) {
          fail(`${f}: ${prefix}.${k} references unknown color "${v}"`);
        }
      }
    }
  }
  checkUi(data.ui || {}, 'ui');

  // Check linked editorScheme XML
  const schemeRel = data.editorScheme;
  if (!schemeRel || !schemeRel.startsWith('/')) {
    fail(`${f}: editorScheme must start with '/' (got "${schemeRel}")`);
    continue;
  }
  const schemePath = path.join(resourcesDir, schemeRel.replace(/^\//, ''));
  if (!fs.existsSync(schemePath)) {
    fail(`${f}: missing linked editorScheme ${schemeRel}`);
    continue;
  }

  const xml = fs.readFileSync(schemePath, 'utf8');
  // Ensure no '#' in XML color values
  const hashValues = [...xml.matchAll(/value="(#[^"]+)"/g)];
  if (hashValues.length > 0) {
    fail(`${schemeRel}: found '#' in XML color value: ${hashValues[0][1]}`);
  }
  // Ensure all hex values are 6-digit (no 8-digit alpha)
  const colorOpts = [...xml.matchAll(/<option name="(FOREGROUND|BACKGROUND|EFFECT_COLOR|ERROR_STRIPE_COLOR|[A-Z0-9_]+)" value="([^"]*)"\/>/g)];
  for (const [, optName, val] of colorOpts) {
    if (val === '' || optName === 'FONT_TYPE' || optName === 'EFFECT_TYPE') continue;
    if (!/^[0-9A-Fa-f]{6}$/.test(val)) {
      fail(`${schemeRel}: option ${optName} has non-6-hex value "${val}"`);
    }
  }

  // Contrast check
  const bgMatch = xml.match(/<option name="TEXT">[\s\S]*?<option name="BACKGROUND" value="([0-9A-Fa-f]{6})"\/>/);
  const fgMatch = xml.match(/<option name="TEXT">[\s\S]*?<option name="FOREGROUND" value="([0-9A-Fa-f]{6})"\/>/);
  if (bgMatch && fgMatch) {
    const ratio = contrastRatio(fgMatch[1], bgMatch[1]);
    console.log(`[Contrast] ${data.name}: text/bg = ${ratio.toFixed(2)}:1`);
    if (ratio < 7) {
      warn(`${data.name}: text/bg contrast ${ratio.toFixed(2)}:1 is below 7:1`);
    }
  }
}

// 4. Validate packaged ZIP structure
const zipPath = path.join(outputDir, 'claude-theme-jetbrains-0.1.0.zip');
if (!fs.existsSync(zipPath)) {
  fail(`Missing packaged zip: ${zipPath}`);
} else {
  const listing = execFileSync('jar', ['--list', '--file', zipPath], { encoding: 'utf8' });
  if (!listing.includes('claude-theme-jetbrains/lib/claude-theme-jetbrains-0.1.0.jar')) {
    fail('ZIP does not contain claude-theme-jetbrains/lib/claude-theme-jetbrains-0.1.0.jar');
  }
}

if (warnings.length > 0) {
  console.log('\nWarnings:');
  for (const w of warnings) console.log(`  - ${w}`);
}

if (errors.length > 0) {
  console.error('\nValidation FAILED:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('\nValidation PASSED (0 errors).');
