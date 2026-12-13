import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ocRoot = path.resolve(__dirname, '..');
const themesDir = path.join(ocRoot, 'themes');
const desktopPluginDir = path.join(ocRoot, 'desktop-plugin');
const desktopThemesDir = path.join(desktopPluginDir, 'themes');

const STEPS = ['100', '200', '300', '400', '500', '600', '700', '800', '900'];
const STATES = ['$hovered', '$focused', '$pressed', '$selected', '$disabled'];
const VARIANTS = ['primary', 'secondary', 'destructive'];
const FEEDBACK = ['error', 'warning', 'success', 'info'];
const SYNTAX_KEYS = [
  'comment',
  'keyword',
  'function',
  'variable',
  'string',
  'number',
  'type',
  'operator',
  'punctuation',
];
const MARKDOWN_KEYS = [
  'text',
  'heading',
  'link',
  'linkText',
  'code',
  'blockQuote',
  'emphasis',
  'strong',
  'horizontalRule',
  'listItem',
  'listEnumeration',
  'image',
  'imageText',
  'codeBlock',
];

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const HUE_REF_RE = /^\$hue\.([^.]+)\.(100|200|300|400|500|600|700|800|900)$/;
const HUE_ALIAS_RE = /^\$hue\.(.+)$/;

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isColorValue(v) {
  return typeof v === 'string' && (HEX_RE.test(v) || v === 'transparent' || (v.length > 1 && v.startsWith('$')));
}

function isHueColorValue(v) {
  return typeof v === 'string' && (HEX_RE.test(v) || HUE_REF_RE.test(v));
}

function parseHexRgb(hex) {
  let clean = hex.slice(1);
  if (clean.length === 3 || clean.length === 4) {
    clean = [...clean].map((ch) => ch + ch).join('');
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function luminance(hex) {
  const [r, g, b] = parseHexRgb(hex)
    .map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1, hex2) {
  const l1 = luminance(hex1);
  const l2 = luminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function deepMerge(base, override) {
  if (!isObject(base)) return override;
  if (!isObject(override)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(override)) {
    if (isObject(v) && isObject(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function checkStateful(file, obj, pathStr, complete) {
  if (!isObject(obj)) {
    fail(`${file}: ${pathStr} must be an object`);
    return;
  }
  const allowed = new Set(['base', ...STATES]);
  for (const k of Object.keys(obj)) {
    if (!allowed.has(k)) fail(`${file}: unknown key ${pathStr}.${k}`);
  }
  if (complete && obj.base === undefined) {
    fail(`${file}: missing required ${pathStr}.base`);
  }
  for (const [k, v] of Object.entries(obj)) {
    if (!isColorValue(v)) fail(`${file}: invalid ColorValue at ${pathStr}.${k}: ${JSON.stringify(v)}`);
  }
}

function checkActions(file, obj, pathStr, complete) {
  if (!isObject(obj)) {
    fail(`${file}: ${pathStr} must be an object`);
    return;
  }
  const allowed = new Set(VARIANTS);
  for (const k of Object.keys(obj)) {
    if (!allowed.has(k)) fail(`${file}: unknown action variant ${pathStr}.${k}`);
  }
  for (const variant of VARIANTS) {
    if (obj[variant] !== undefined) {
      checkStateful(file, obj[variant], `${pathStr}.${variant}`, complete);
    } else if (complete) {
      fail(`${file}: missing required ${pathStr}.${variant}`);
    }
  }
}

function checkTokens(file, obj, pathStr, complete) {
  // text
  if (obj.text !== undefined) {
    const t = obj.text;
    if (!isObject(t)) {
      fail(`${file}: ${pathStr}.text must be an object`);
    } else {
      for (const req of complete ? ['base', 'muted'] : []) {
        if (t[req] === undefined) fail(`${file}: missing required ${pathStr}.text.${req}`);
      }
      for (const opt of ['base', 'muted', 'faint', 'selection']) {
        if (t[opt] !== undefined && !isColorValue(t[opt])) {
          fail(`${file}: invalid ColorValue at ${pathStr}.text.${opt}`);
        }
      }
      if (t.action !== undefined) checkActions(file, t.action, `${pathStr}.text.action`, complete);
      else if (complete) fail(`${file}: missing required ${pathStr}.text.action`);

      if (t.formfield !== undefined) checkStateful(file, t.formfield, `${pathStr}.text.formfield`, complete);
      else if (complete) fail(`${file}: missing required ${pathStr}.text.formfield`);

      if (t.feedback !== undefined) {
        if (!isObject(t.feedback)) fail(`${file}: ${pathStr}.text.feedback must be an object`);
        else {
          for (const kind of FEEDBACK) {
            const fb = t.feedback[kind];
            if (fb === undefined) {
              if (complete) fail(`${file}: missing required ${pathStr}.text.feedback.${kind}`);
            } else if (!isObject(fb)) {
              fail(`${file}: ${pathStr}.text.feedback.${kind} must be an object`);
            } else {
              if (complete && fb.base === undefined) fail(`${file}: missing ${pathStr}.text.feedback.${kind}.base`);
              if (fb.base !== undefined && !isColorValue(fb.base)) {
                fail(`${file}: invalid ColorValue at ${pathStr}.text.feedback.${kind}.base`);
              }
              if (fb.muted !== undefined && !isColorValue(fb.muted)) {
                fail(`${file}: invalid ColorValue at ${pathStr}.text.feedback.${kind}.muted`);
              }
            }
          }
        }
      } else if (complete) {
        fail(`${file}: missing required ${pathStr}.text.feedback`);
      }
    }
  } else if (complete) {
    fail(`${file}: missing required ${pathStr}.text`);
  }

  // background
  if (obj.background !== undefined) {
    const b = obj.background;
    if (!isObject(b)) {
      fail(`${file}: ${pathStr}.background must be an object`);
    } else {
      if (complete && b.base === undefined) fail(`${file}: missing required ${pathStr}.background.base`);
      for (const opt of ['base', 'selection']) {
        if (b[opt] !== undefined && !isColorValue(b[opt])) {
          fail(`${file}: invalid ColorValue at ${pathStr}.background.${opt}`);
        }
      }
      if (b.raised !== undefined) {
        if (!isObject(b.raised)) fail(`${file}: ${pathStr}.background.raised must be an object`);
        else {
          for (const k of ['base', 'high', 'max']) {
            if (b.raised[k] === undefined) {
              if (complete) fail(`${file}: missing required ${pathStr}.background.raised.${k}`);
            } else if (!isColorValue(b.raised[k])) {
              fail(`${file}: invalid ColorValue at ${pathStr}.background.raised.${k}`);
            }
          }
        }
      } else if (complete) {
        fail(`${file}: missing required ${pathStr}.background.raised`);
      }
      if (b.action !== undefined) checkActions(file, b.action, `${pathStr}.background.action`, complete);
      else if (complete) fail(`${file}: missing required ${pathStr}.background.action`);

      if (b.formfield !== undefined) checkStateful(file, b.formfield, `${pathStr}.background.formfield`, complete);
      else if (complete) fail(`${file}: missing required ${pathStr}.background.formfield`);

      if (b.feedback !== undefined) {
        if (!isObject(b.feedback)) fail(`${file}: ${pathStr}.background.feedback must be an object`);
        else {
          for (const kind of FEEDBACK) {
            const fb = b.feedback[kind];
            if (fb === undefined) {
              if (complete) fail(`${file}: missing required ${pathStr}.background.feedback.${kind}`);
            } else if (!isObject(fb) || (complete && fb.base === undefined) || (fb.base !== undefined && !isColorValue(fb.base))) {
              fail(`${file}: invalid ${pathStr}.background.feedback.${kind}`);
            }
          }
        }
      } else if (complete) {
        fail(`${file}: missing required ${pathStr}.background.feedback`);
      }
    }
  } else if (complete) {
    fail(`${file}: missing required ${pathStr}.background`);
  }

  // border & scrollbar
  for (const single of ['border', 'scrollbar']) {
    if (obj[single] !== undefined) {
      if (!isObject(obj[single]) || (complete && obj[single].base === undefined) || (obj[single].base !== undefined && !isColorValue(obj[single].base))) {
        fail(`${file}: invalid ${pathStr}.${single}`);
      }
    } else if (complete) {
      fail(`${file}: missing required ${pathStr}.${single}`);
    }
  }

  // diff
  if (obj.diff !== undefined) {
    const d = obj.diff;
    if (!isObject(d)) {
      fail(`${file}: ${pathStr}.diff must be an object`);
    } else {
      const checkGroup = (grp, keys, grpName) => {
        if (grp === undefined) {
          if (complete) fail(`${file}: missing required ${pathStr}.diff.${grpName}`);
          return;
        }
        if (!isObject(grp)) {
          fail(`${file}: ${pathStr}.diff.${grpName} must be an object`);
          return;
        }
        for (const k of keys) {
          if (grp[k] === undefined) {
            if (complete) fail(`${file}: missing required ${pathStr}.diff.${grpName}.${k}`);
          } else if (!isColorValue(grp[k])) {
            fail(`${file}: invalid ColorValue at ${pathStr}.diff.${grpName}.${k}`);
          }
        }
      };
      checkGroup(d.text, ['added', 'removed', 'context', 'hunkHeader'], 'text');
      checkGroup(d.background, ['added', 'removed', 'context'], 'background');
      checkGroup(d.highlight, ['added', 'removed'], 'highlight');
      if (d.lineNumber !== undefined) {
        if (!isObject(d.lineNumber)) fail(`${file}: ${pathStr}.diff.lineNumber must be an object`);
        else {
          if (complete && d.lineNumber.text === undefined) fail(`${file}: missing ${pathStr}.diff.lineNumber.text`);
          if (d.lineNumber.text !== undefined && !isColorValue(d.lineNumber.text)) {
            fail(`${file}: invalid ${pathStr}.diff.lineNumber.text`);
          }
          checkGroup(d.lineNumber.background, ['added', 'removed'], 'lineNumber.background');
        }
      } else if (complete) {
        fail(`${file}: missing required ${pathStr}.diff.lineNumber`);
      }
    }
  } else if (complete) {
    fail(`${file}: missing required ${pathStr}.diff`);
  }

  // syntax & markdown (must be HueColorValue!)
  for (const [sec, keys] of [
    ['syntax', SYNTAX_KEYS],
    ['markdown', MARKDOWN_KEYS],
  ]) {
    if (obj[sec] !== undefined) {
      if (!isObject(obj[sec])) fail(`${file}: ${pathStr}.${sec} must be an object`);
      else {
        const allowed = new Set(keys);
        for (const k of Object.keys(obj[sec])) {
          if (!allowed.has(k)) fail(`${file}: unknown key ${pathStr}.${sec}.${k}`);
        }
        for (const k of keys) {
          if (obj[sec][k] === undefined) {
            if (complete) fail(`${file}: missing required ${pathStr}.${sec}.${k}`);
          } else if (!isHueColorValue(obj[sec][k])) {
            fail(`${file}: ${pathStr}.${sec}.${k} must be hex or $hue.<name>.<step> (got "${obj[sec][k]}")`);
          }
        }
      }
    } else if (complete) {
      fail(`${file}: missing required ${pathStr}.${sec}`);
    }
  }
}

function resolveHues(file, mode, hueObj) {
  if (!isObject(hueObj)) {
    fail(`${file}: ${mode}.hue must be an object`);
    return null;
  }
  for (const req of ['accent', 'interactive', 'neutral']) {
    if (hueObj[req] === undefined) fail(`${file}: ${mode}.hue missing required semantic hue "${req}"`);
  }

  const resolved = {};
  const resolveOne = (name, stack = []) => {
    if (resolved[name]) return resolved[name];
    if (stack.includes(name)) {
      fail(`${file}: circular hue alias in ${mode}: ${[...stack, name].join(' -> ')}`);
      return null;
    }
    const val = hueObj[name];
    if (val === undefined) {
      fail(`${file}: unknown hue "${name}" in ${mode}`);
      return null;
    }
    if (typeof val === 'string') {
      const m = val.match(HUE_ALIAS_RE);
      if (!m) {
        fail(`${file}: invalid hue alias ${mode}.hue.${name} = "${val}"`);
        return null;
      }
      const target = resolveOne(m[1], [...stack, name]);
      if (target) resolved[name] = target;
      return target;
    }
    if (isObject(val)) {
      const scale = {};
      for (const step of STEPS) {
        if (typeof val[step] !== 'string' || !HEX_RE.test(val[step])) {
          fail(`${file}: ${mode}.hue.${name}.${step} must be valid hex (got ${JSON.stringify(val[step])})`);
          return null;
        }
        scale[step] = val[step];
      }
      resolved[name] = scale;
      return scale;
    }
    fail(`${file}: invalid hue definition ${mode}.hue.${name}`);
    return null;
  };

  for (const name of Object.keys(hueObj)) {
    resolveOne(name);
  }

  // Check neutral scale luminance monotonicity
  if (resolved.neutral) {
    const lums = STEPS.map((s) => luminance(resolved.neutral[s]));
    for (let i = 1; i < lums.length; i++) {
      if (mode === 'light' && lums[i] < lums[i - 1] - 1e-4) {
        warn(`${file}: ${mode}.hue.neutral not monotonic light-ward at step ${STEPS[i - 1]}->${STEPS[i]}`);
      }
      if (mode === 'dark' && lums[i] > lums[i - 1] + 1e-4) {
        warn(`${file}: ${mode}.hue.neutral not monotonic dark-ward at step ${STEPS[i - 1]}->${STEPS[i]}`);
      }
    }
  }

  return resolved;
}

function getByPath(obj, parts) {
  let cur = obj;
  for (const p of parts) {
    if (!isObject(cur) || cur[p] === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
}

function resolveColorRef(file, label, raw, surface, hues, stack = []) {
  if (typeof raw !== 'string') {
    fail(`${file}: ${label} expected string, got ${typeof raw}`);
    return null;
  }
  if (raw === 'transparent' || HEX_RE.test(raw)) return raw;
  if (!raw.startsWith('$')) {
    fail(`${file}: ${label} invalid color "${raw}"`);
    return null;
  }
  if (stack.includes(raw)) {
    fail(`${file}: circular reference at ${label}: ${[...stack, raw].join(' -> ')}`);
    return null;
  }
  const hueMatch = raw.match(HUE_REF_RE);
  if (hueMatch) {
    const [, hueName, step] = hueMatch;
    const scale = hues?.[hueName];
    if (!scale || !scale[step]) {
      fail(`${file}: unresolved hue reference ${raw} at ${label}`);
      return null;
    }
    return scale[step];
  }
  const parts = raw.slice(1).split('.');
  const target = getByPath(surface, parts);
  if (target === undefined) {
    fail(`${file}: unresolved token reference ${raw} at ${label}`);
    return null;
  }
  return resolveColorRef(file, label, target, surface, hues, [...stack, raw]);
}

function verifySurfaceReferences(file, mode, surfaceName, surface, hues) {
  const walk = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('@') || k === 'hue' || k === 'categorical') continue;
      const p = prefix ? `${prefix}.${k}` : k;
      if (isObject(v)) {
        walk(v, p);
      } else if (typeof v === 'string') {
        resolveColorRef(file, `${mode}[${surfaceName}].${p}`, v, surface, hues);
      }
    }
  };
  walk(surface, '');
}

const files = fs.readdirSync(themesDir).filter((f) => f.endsWith('.json')).sort();
if (files.length === 0) {
  fail('No theme JSON files found in opencode/themes/');
}

for (const file of files) {
  const fullPath = path.join(themesDir, file);
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  } catch (e) {
    fail(`${file}: invalid JSON (${e.message})`);
    continue;
  }

  if (!isObject(doc)) {
    fail(`${file}: root must be an object`);
    continue;
  }
  if (!isObject(doc.base)) {
    fail(`${file}: missing required "base" object`);
    continue;
  }
  if (!doc.light && !doc.dark) {
    fail(`${file}: must define at least one of "light" or "dark"`);
    continue;
  }

  if (!Array.isArray(doc.base.categorical) || doc.base.categorical.length === 0) {
    fail(`${file}: base.categorical must be a non-empty array`);
  }
  checkTokens(file, doc.base, 'base', true);
  if (doc.base['@dialog']) {
    checkTokens(file, doc.base['@dialog'], 'base.@dialog', false);
    if (doc.base['@dialog']['@footer']) {
      checkTokens(file, doc.base['@dialog']['@footer'], 'base.@dialog.@footer', false);
    }
  }

  for (const mode of ['light', 'dark']) {
    if (!doc[mode]) continue;
    const modeObj = doc[mode];
    if (!isObject(modeObj)) {
      fail(`${file}: ${mode} must be an object`);
      continue;
    }
    const hues = resolveHues(file, mode, modeObj.hue);
    checkTokens(file, modeObj, mode, false);

    const merged = deepMerge(doc.base, modeObj);
    const categorical = merged.categorical || [];
    for (const cName of categorical) {
      if (!hues || !hues[cName]) {
        fail(`${file}: ${mode} categorical hue "${cName}" not defined in hue table`);
      }
    }

    // Verify page, dialog, and dialog.footer surfaces
    verifySurfaceReferences(file, mode, 'page', merged, hues);
    const dialogSurface = merged['@dialog'] ? deepMerge(merged, merged['@dialog']) : merged;
    verifySurfaceReferences(file, mode, 'dialog', dialogSurface, hues);
    const footerSurface = merged['@dialog']?.['@footer']
      ? deepMerge(dialogSurface, merged['@dialog']['@footer'])
      : dialogSurface;
    verifySurfaceReferences(file, mode, 'dialog.footer', footerSurface, hues);

    // WCAG contrast checks
    const resolve = (surf, expr) => resolveColorRef(file, `${mode}`, expr, surf, hues);
    const bgHex = resolve(merged, '$background.base');
    const textHex = resolve(merged, '$text.base');
    const mutedHex = resolve(merged, '$text.muted');
    const focusBgHex = resolve(merged, '$background.action.primary.$focused');
    const focusTextHex = resolve(merged, '$text.action.primary.$focused');
    const destBgHex = resolve(merged, '$background.action.destructive.base');
    const destTextHex = resolve(merged, '$text.action.destructive.base');
    const dialogBgHex = resolve(dialogSurface, '$background.base');
    const dialogRaisedHex = resolve(dialogSurface, '$background.raised.base');

    if (dialogBgHex && dialogRaisedHex && dialogBgHex.toLowerCase() === dialogRaisedHex.toLowerCase()) {
      warn(`${file} (${mode}): @dialog background.base and background.raised.base collide (${dialogBgHex})`);
    }

    if (bgHex && textHex) {
      const rText = contrastRatio(textHex, bgHex);
      const rMuted = contrastRatio(mutedHex, bgHex);
      const rFocus = contrastRatio(focusTextHex, focusBgHex);
      const rDest = contrastRatio(destTextHex, destBgHex);
      const rDialog = contrastRatio(textHex, dialogBgHex);

      console.log(
        `[Contrast] ${file} (${mode}): text/bg=${rText.toFixed(2)}:1 | muted/bg=${rMuted.toFixed(2)}:1 | focused=${rFocus.toFixed(2)}:1 | destructive=${rDest.toFixed(2)}:1 | dialog=${rDialog.toFixed(2)}:1`
      );
      if (rText < 7) warn(`${file} (${mode}): text/bg contrast ${rText.toFixed(2)}:1 < 7:1`);
      if (rMuted < 4.5) warn(`${file} (${mode}): muted/bg contrast ${rMuted.toFixed(2)}:1 < 4.5:1`);
      if (rFocus < 4.5) warn(`${file} (${mode}): focused row contrast ${rFocus.toFixed(2)}:1 < 4.5:1`);
      if (rDest < 4.5) warn(`${file} (${mode}): destructive button contrast ${rDest.toFixed(2)}:1 < 4.5:1`);
      if (rDialog < 7) warn(`${file} (${mode}): dialog text/bg contrast ${rDialog.toFixed(2)}:1 < 7:1`);
    }
  }
}

// Validate OpenCode Desktop GUI plugin & desktop-theme.json files
const DESKTOP_REQUIRED_PALETTE = ['neutral', 'ink', 'primary', 'success', 'warning', 'error', 'info'];
const DESKTOP_ALLOWED_PALETTE = new Set([
  ...DESKTOP_REQUIRED_PALETTE,
  'accent',
  'interactive',
  'diffAdd',
  'diffDelete',
]);
const DESKTOP_OVERRIDE_RE = /^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|var\(--[a-z0-9-]+\))$/;

function validateDesktopTheme(label, theme) {
  if (!isObject(theme)) {
    fail(`${label}: desktop theme must be an object`);
    return;
  }
  if (typeof theme.name !== 'string' || !theme.name) fail(`${label}: missing string "name"`);
  if (typeof theme.id !== 'string' || !/^[a-z0-9-]+$/.test(theme.id)) {
    fail(`${label}: "id" must match ^[a-z0-9-]+$ (got ${JSON.stringify(theme.id)})`);
  }
  for (const mode of ['light', 'dark']) {
    const v = theme[mode];
    if (!isObject(v) || !isObject(v.palette)) {
      fail(`${label}: missing required "${mode}.palette"`);
      continue;
    }
    for (const k of DESKTOP_REQUIRED_PALETTE) {
      if (v.palette[k] === undefined) fail(`${label}: missing ${mode}.palette.${k}`);
    }
    for (const [k, val] of Object.entries(v.palette)) {
      if (!DESKTOP_ALLOWED_PALETTE.has(k)) fail(`${label}: unknown key ${mode}.palette.${k}`);
      if (typeof val !== 'string' || !HEX_RE.test(val)) {
        fail(`${label}: invalid hex at ${mode}.palette.${k}: ${JSON.stringify(val)}`);
      }
    }
    if (v.overrides !== undefined) {
      if (!isObject(v.overrides)) fail(`${label}: ${mode}.overrides must be an object`);
      else {
        for (const [k, val] of Object.entries(v.overrides)) {
          if (typeof val !== 'string' || !DESKTOP_OVERRIDE_RE.test(val)) {
            fail(`${label}: invalid override value at ${mode}.overrides.${k}: ${JSON.stringify(val)}`);
          }
        }
      }
    }
    if (HEX_RE.test(v.palette.ink) && HEX_RE.test(v.palette.neutral)) {
      const ratio = contrastRatio(v.palette.ink, v.palette.neutral);
      console.log(`[Desktop Contrast] ${theme.id} (${mode}): ink/neutral=${ratio.toFixed(2)}:1`);
      if (ratio < 7) warn(`${label} (${mode}): ink/neutral contrast ${ratio.toFixed(2)}:1 < 7:1`);
    }
  }
}

let desktopThemeCount = 0;
const desktopPkgPath = path.join(desktopPluginDir, 'package.json');
if (!fs.existsSync(desktopPkgPath)) {
  fail('Missing opencode/desktop-plugin/package.json');
} else {
  const pkg = JSON.parse(fs.readFileSync(desktopPkgPath, 'utf8'));
  if (typeof pkg.name !== 'string' || !pkg.name) fail('desktop-plugin/package.json: missing "name"');
  const guiExport = pkg.exports?.['./gui-experimental'];
  if (typeof guiExport !== 'string' || !/\.c?js$/.test(guiExport)) {
    fail(`desktop-plugin/package.json: exports["./gui-experimental"] must point to a .cjs/.js file (got ${JSON.stringify(guiExport)})`);
  } else {
    const bundlePath = path.resolve(desktopPluginDir, guiExport);
    if (!fs.existsSync(bundlePath)) {
      fail(`desktop-plugin: missing bundle ${guiExport}`);
    } else {
      // Simulate OpenCode Desktop evaluatePluginBundle() with strict host-only require whitelist
      const code = fs.readFileSync(bundlePath, 'utf8');
      const ThemeToken = Symbol('Theme');
      const registered = [];
      const mockMod = { exports: {} };
      try {
        new Function('require', 'module', 'exports', code)(
          (id) => {
            if (id === '@opencode/plugin/gui') {
              return {
                Plugin: { define: (def) => def },
                Theme: ThemeToken,
              };
            }
            throw new Error(`Disallowed require in GUI bundle: ${id}`);
          },
          mockMod,
          mockMod.exports
        );
        const plugin = 'default' in mockMod.exports ? mockMod.exports.default : mockMod.exports;
        if (!plugin || typeof plugin.setup !== 'function') {
          fail('desktop-plugin: bundle must default-export Plugin.define({ setup })');
        } else {
          plugin.setup({
            add(token, item) {
              if (token === ThemeToken) registered.push(item);
            },
          });
          if (registered.length === 0) {
            fail('desktop-plugin: setup(ctx) registered 0 themes');
          }
          for (const theme of registered) {
            validateDesktopTheme(`gui-bundle:${theme?.id ?? '?'}`, theme);
          }
          desktopThemeCount = registered.length;
        }
      } catch (e) {
        fail(`desktop-plugin: bundle evaluation failed (${e.message})`);
      }
    }
  }
}

if (fs.existsSync(desktopThemesDir)) {
  for (const df of fs.readdirSync(desktopThemesDir).filter((f) => f.endsWith('.json')).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(desktopThemesDir, df), 'utf8'));
    validateDesktopTheme(`desktop-plugin/themes/${df}`, data);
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

console.log(
  `\nValidation PASSED (${files.length} TUI themes, ${desktopThemeCount} Desktop themes, 0 errors, ${warnings.length} warnings).`
);
