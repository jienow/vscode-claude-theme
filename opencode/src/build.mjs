import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { light, mirage, dark } from '../../src/palette.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ocRoot = path.resolve(__dirname, '..');
const themesDir = path.join(ocRoot, 'themes');
const desktopPluginDir = path.join(ocRoot, 'desktop-plugin');
const desktopThemesDir = path.join(desktopPluginDir, 'themes');

const SCHEMA_URL = 'https://opencode.ai/theme.json';
const DESKTOP_SCHEMA_URL = 'https://opencode.ai/desktop-theme.json';

/**
 * Resolve a Color to an opaque 6-digit lowercase hex string against a background.
 */
function solidHex(color, bg) {
  const resolved = color.a < 0.996 ? color.blend(bg) : color;
  return resolved.hex().toLowerCase();
}

/**
 * Mix two Color instances: ratio=0 returns `a`, ratio=1 returns `b`.
 */
function mix(a, b, ratio) {
  return b.alpha(ratio).blend(a);
}

/**
 * Generate a 9-step (100..900) semantic hue scale anchored at step 400 (`seed`).
 * - Dark mode:  100 (lightest) -> 400 (seed) -> 900 (darkest, blended toward darkBg)
 * - Light mode: 100 (darkest)  -> 400 (seed) -> 900 (lightest, blended toward lightBg)
 */
function buildColorScale(seed, bg, fg, isDark) {
  if (isDark) {
    return {
      100: solidHex(mix(seed, fg, 0.72), bg),
      200: solidHex(mix(seed, fg, 0.42), bg),
      300: solidHex(mix(seed, fg, 0.2), bg),
      400: solidHex(seed, bg),
      500: solidHex(mix(seed, bg, 0.36), bg),
      600: solidHex(mix(seed, bg, 0.66), bg),
      700: solidHex(mix(seed, bg, 0.8), bg),
      800: solidHex(mix(seed, bg, 0.9), bg),
      900: solidHex(mix(seed, bg, 0.96), bg),
    };
  }
  return {
    100: solidHex(mix(seed, fg, 0.74), bg),
    200: solidHex(mix(seed, fg, 0.48), bg),
    300: solidHex(mix(seed, fg, 0.22), bg),
    400: solidHex(seed, bg),
    500: solidHex(mix(seed, bg, 0.48), bg),
    600: solidHex(mix(seed, bg, 0.78), bg),
    700: solidHex(mix(seed, bg, 0.88), bg),
    800: solidHex(mix(seed, bg, 0.94), bg),
    900: solidHex(mix(seed, bg, 0.98), bg),
  };
}

/**
 * Build the 9-step neutral gray scale anchored on the exact Claude surfaces.
 * Step semantics used by OpenCode V2:
 *   100 = text.base, 200 = dialog footer muted, 300 = text.muted, 400 = text.faint
 *   500 = background.raised.max, 600 = background.raised.high,
 *   700 = background.raised.base, 800 = subtle raised/dialog, 900 = background.base
 */
function buildNeutralScale(p, variant) {
  const bg = p.editor.bg;
  if (variant === 'light') {
    return {
      100: solidHex(p.editor.fg, bg),
      200: solidHex(mix(p.editor.fg, p.ui.fg, 0.45), bg),
      300: solidHex(p.ui.fg, bg),
      400: solidHex(p.editor.lineNumber.normal, bg),
      500: solidHex(p.ui.line, bg),
      600: solidHex(p.surface.sunk, bg),
      700: solidHex(p.ui.bg, bg),
      800: solidHex(mix(p.ui.bg, p.editor.bg, 0.5), bg),
      900: solidHex(p.editor.bg, bg),
    };
  }
  if (variant === 'mirage') {
    return {
      100: solidHex(p.editor.fg, bg),
      200: solidHex(mix(p.editor.fg, p.ui.fg, 0.42), bg),
      300: solidHex(p.ui.fg, bg),
      400: solidHex(p.editor.lineNumber.normal, bg),
      500: solidHex(p.ui.line.lighten(0.05), bg),
      600: solidHex(p.editor.line.lighten(0.03), bg),
      700: solidHex(p.ui.panel.bg, bg),
      800: solidHex(mix(p.editor.bg, p.ui.panel.bg, 0.45), bg),
      900: solidHex(p.editor.bg, bg),
    };
  }
  // dark
  return {
    100: solidHex(p.editor.fg, bg),
    200: solidHex(mix(p.editor.fg, p.ui.fg, 0.42), bg),
    300: solidHex(p.ui.fg, bg),
    400: solidHex(p.editor.lineNumber.normal, bg),
    500: solidHex(p.ui.line.lighten(0.04), bg),
    600: solidHex(p.ui.popup.bg, bg),
    700: solidHex(p.ui.panel.bg, bg),
    800: solidHex(mix(p.editor.bg, p.ui.panel.bg, 0.5), bg),
    900: solidHex(p.editor.bg, bg),
  };
}

/**
 * Build mode-specific hue table and semantic tokens for a given Claude variant.
 */
function buildModeTokens(variant) {
  const palettes = { light, mirage, dark };
  const p = palettes[variant];
  const isDark = variant !== 'light';
  const bg = p.editor.bg;
  const fg = p.editor.fg;
  const hex = (color) => solidHex(color, bg);

  const gray = buildNeutralScale(p, variant);
  const terracotta = buildColorScale(p.common.accent.tint, bg, fg, isDark);
  // Keep focused/selected terracotta row gently tinted like VS Code/JetBrains selectionActive
  terracotta[600] = solidHex(p.common.accent.tint.alpha(isDark ? 0.28 : 0.2), bg);
  terracotta[700] = solidHex(p.common.accent.tint.alpha(isDark ? 0.16 : 0.11), bg);

  const hue = {
    gray,
    terracotta,
    red: buildColorScale(p.common.error, bg, fg, isDark),
    orange: buildColorScale(p.syntax.keyword, bg, fg, isDark),
    yellow: buildColorScale(p.syntax.func, bg, fg, isDark),
    green: buildColorScale(p.vcs.added, bg, fg, isDark),
    cyan: buildColorScale(p.syntax.tag, bg, fg, isDark),
    blue: buildColorScale(p.vcs.modified, bg, fg, isDark),
    purple: buildColorScale(p.syntax.constant, bg, fg, isDark),
    accent: '$hue.terracotta',
    interactive: '$hue.terracotta',
    neutral: '$hue.gray',
  };

  const punctColor = isDark ? fg.darken(0.22) : fg.lighten(0.28);
  const diffAddBg = p.vcs.added.alpha(isDark ? 0.14 : 0.14).blend(bg);
  const diffRemBg = p.vcs.removed.alpha(isDark ? 0.15 : 0.13).blend(bg);
  const diffAddNumBg = p.vcs.added.alpha(isDark ? 0.22 : 0.22).blend(bg);
  const diffRemNumBg = p.vcs.removed.alpha(isDark ? 0.22 : 0.2).blend(bg);
  const diffHiAdd = isDark ? p.syntax.string : p.vcs.added.darken(0.18);
  const diffHiRem = isDark ? p.syntax.markup : p.common.error;

  const findMatchBg = p.editor.findMatch.inactive.blend(bg);
  const findCurrentBg = p.editor.findMatch.active.blend(bg);

  // Boost light-mode yellow/green feedback slightly for comfortable readability on #FAF9F5
  const warningText = isDark ? p.syntax.func : p.syntax.func.darken(0.18);
  const successText = isDark ? p.vcs.added : p.vcs.added.darken(0.2);

  const tokens = {
    text: {
      base: '$hue.neutral.100',
      muted: '$hue.neutral.300',
      faint: '$hue.neutral.400',
      selection: '$text.base',
      action: {
        primary: {
          base: '$text.base',
          $hovered: '$text.base',
          $focused: '$text.base',
          $pressed: '$text.base',
          $selected: '$hue.interactive.400',
          $disabled: '$text.faint',
        },
        secondary: {
          base: '$text.muted',
          $hovered: '$text.base',
          $focused: '$hue.interactive.300',
          $selected: '$hue.interactive.400',
          $disabled: '$text.faint',
        },
        destructive: {
          base: hex(p.common.accent.on),
          $disabled: '$text.muted',
        },
      },
      formfield: {
        base: '$text.base',
        $hovered: '$hue.interactive.400',
        $focused: '$hue.interactive.400',
        $pressed: '$hue.interactive.300',
        $selected: '$hue.interactive.400',
        $disabled: '$text.faint',
      },
      feedback: {
        error: {
          base: hex(p.common.error),
          muted: '$hue.red.300',
        },
        warning: {
          base: hex(warningText),
          muted: '$hue.yellow.300',
        },
        success: {
          base: hex(successText),
          muted: '$hue.green.300',
        },
        info: {
          base: hex(p.vcs.modified),
          muted: '$hue.blue.300',
        },
      },
    },
    background: {
      base: '$hue.neutral.900',
      selection: '$hue.interactive.600',
      raised: {
        base: '$hue.neutral.700',
        high: '$hue.neutral.600',
        max: '$hue.neutral.500',
      },
      action: {
        primary: {
          base: 'transparent',
          $hovered: '$hue.neutral.700',
          $focused: '$hue.interactive.600',
          $pressed: '$hue.interactive.600',
          $selected: '$hue.interactive.700',
        },
        secondary: {
          base: 'transparent',
          $hovered: '$hue.neutral.700',
          $focused: '$hue.neutral.600',
        },
        destructive: {
          base: '$hue.red.400',
          $hovered: '$hue.red.300',
        },
      },
      formfield: {
        base: '$background.base',
        $focused: '$background.raised.base',
      },
      feedback: {
        error: { base: '$background.base' },
        warning: { base: '$background.base' },
        success: { base: '$background.base' },
        info: { base: '$background.base' },
      },
    },
    border: {
      base: hex(p.ui.line),
    },
    scrollbar: {
      base: hex(p.editor.lineNumber.normal),
    },
    diff: {
      text: {
        added: hex(successText),
        removed: hex(isDark ? p.vcs.removed : p.common.error),
        context: hex(p.ui.fg),
        hunkHeader: hex(p.vcs.modified),
      },
      background: {
        added: hex(diffAddBg),
        removed: hex(diffRemBg),
        context: '$background.raised.base',
      },
      highlight: {
        added: hex(diffHiAdd),
        removed: hex(diffHiRem),
      },
      lineNumber: {
        text: hex(p.editor.lineNumber.normal),
        background: {
          added: hex(diffAddNumBg),
          removed: hex(diffRemNumBg),
        },
      },
    },
    find: {
      text: {
        current: '$text.base',
      },
      background: {
        match: hex(findMatchBg),
        current: hex(findCurrentBg),
      },
    },
    syntax: {
      comment: hex(p.syntax.comment),
      keyword: hex(p.syntax.keyword),
      function: hex(p.syntax.func),
      variable: hex(p.editor.fg),
      string: hex(p.syntax.string),
      number: hex(p.syntax.constant),
      type: hex(p.syntax.entity),
      operator: hex(p.syntax.operator),
      punctuation: hex(punctColor),
    },
    markdown: {
      text: hex(p.editor.fg),
      heading: hex(p.common.accent.tint),
      link: hex(p.syntax.entity),
      linkText: hex(p.syntax.tag),
      code: hex(p.syntax.regexp),
      blockQuote: hex(p.ui.fg),
      emphasis: hex(p.syntax.special),
      strong: hex(p.syntax.keyword),
      horizontalRule: hex(p.ui.line),
      listItem: hex(p.common.accent.tint),
      listEnumeration: hex(p.syntax.tag),
      image: hex(p.syntax.entity),
      imageText: hex(p.syntax.tag),
      codeBlock: hex(p.editor.fg),
    },
    '@dialog': {
      background: {
        base: '$hue.neutral.700',
        raised: {
          base: '$hue.neutral.600',
          high: '$hue.neutral.500',
          max: '$hue.neutral.500',
        },
        action: {
          primary: {
            $hovered: '$hue.neutral.600',
          },
          secondary: {
            $hovered: '$hue.neutral.600',
          },
        },
      },
      '@footer': {
        text: {
          muted: '$hue.neutral.200',
        },
      },
    },
  };

  return { hue, tokens };
}

const CATEGORICAL = ['accent', 'blue', 'purple', 'green', 'yellow', 'cyan'];

/**
 * Build a complete OpenCode V2 theme document.
 * `baseVariant` seeds the complete `base` token tree; any provided mode overrides
 * only what differs (plus its complete `hue` table).
 */
function buildThemeDocument({ lightVariant, darkVariant }) {
  const primaryVariant = darkVariant ?? lightVariant;
  const primary = buildModeTokens(primaryVariant);

  const doc = {
    $schema: SCHEMA_URL,
    base: {
      categorical: CATEGORICAL,
      ...primary.tokens,
    },
  };

  if (lightVariant) {
    if (lightVariant === primaryVariant) {
      doc.light = { hue: primary.hue };
    } else {
      const l = buildModeTokens(lightVariant);
      doc.light = {
        hue: l.hue,
        text: {
          action: {
            destructive: l.tokens.text.action.destructive,
          },
          feedback: l.tokens.text.feedback,
        },
        border: l.tokens.border,
        scrollbar: l.tokens.scrollbar,
        diff: l.tokens.diff,
        find: l.tokens.find,
        syntax: l.tokens.syntax,
        markdown: l.tokens.markdown,
      };
    }
  }

  if (darkVariant) {
    if (darkVariant === primaryVariant) {
      doc.dark = { hue: primary.hue };
    } else {
      const d = buildModeTokens(darkVariant);
      doc.dark = {
        hue: d.hue,
        text: {
          action: {
            destructive: d.tokens.text.action.destructive,
          },
          feedback: d.tokens.text.feedback,
        },
        border: d.tokens.border,
        scrollbar: d.tokens.scrollbar,
        diff: d.tokens.diff,
        find: d.tokens.find,
        syntax: d.tokens.syntax,
        markdown: d.tokens.markdown,
      };
    }
  }

  return doc;
}

const TARGETS = [
  { file: 'claude.json', lightVariant: 'light', darkVariant: 'mirage', desc: 'Adaptive Light + Mirage' },
  { file: 'claude-light.json', lightVariant: 'light', darkVariant: null, desc: 'Light only' },
  { file: 'claude-mirage.json', lightVariant: null, darkVariant: 'mirage', desc: 'Mirage (warm charcoal) only' },
  { file: 'claude-dark.json', lightVariant: null, darkVariant: 'dark', desc: 'Dark (deep charcoal) only' },
];

/**
 * Build a Desktop ThemeVariant conforming to https://opencode.ai/desktop-theme.json
 */
function buildDesktopVariant(variant) {
  const palettes = { light, mirage, dark };
  const p = palettes[variant];
  const isDark = variant !== 'light';
  const bg = p.editor.bg;
  const hex = (color) => solidHex(color, bg);

  const success = isDark ? p.vcs.added : p.vcs.added.darken(0.2);
  const warning = isDark ? p.syntax.func : p.syntax.func.darken(0.18);
  const diffDelete = isDark ? p.vcs.removed : p.common.error;
  const comment = isDark ? p.syntax.comment : mix(p.syntax.comment, p.ui.fg, 0.45);

  return {
    palette: {
      neutral: hex(p.editor.bg),
      ink: hex(p.editor.fg),
      primary: hex(p.common.accent.tint),
      accent: hex(isDark ? p.common.accent.tint : mirage.common.accent.tint),
      interactive: hex(p.common.accent.tint),
      success: hex(success),
      warning: hex(warning),
      error: hex(p.common.error),
      info: hex(p.vcs.modified),
      diffAdd: hex(p.vcs.added),
      diffDelete: hex(diffDelete),
    },
    overrides: {
      'syntax-comment': hex(comment),
      'syntax-keyword': hex(p.syntax.keyword),
      'syntax-string': hex(p.syntax.string),
      'syntax-primitive': hex(p.syntax.func),
      'syntax-property': hex(p.syntax.tag),
      'syntax-type': hex(p.syntax.entity),
      'syntax-constant': hex(p.syntax.constant),
    },
  };
}

const DESKTOP_TARGETS = [
  { id: 'claude', name: 'Claude', lightVariant: 'light', darkVariant: 'mirage' },
  { id: 'claude-dark', name: 'Claude Dark', lightVariant: 'light', darkVariant: 'dark' },
];

function buildDesktopThemes() {
  fs.mkdirSync(desktopThemesDir, { recursive: true });
  const themes = [];

  for (const t of DESKTOP_TARGETS) {
    const doc = {
      $schema: DESKTOP_SCHEMA_URL,
      name: t.name,
      id: t.id,
      light: buildDesktopVariant(t.lightVariant),
      dark: buildDesktopVariant(t.darkVariant),
    };
    const outPath = path.join(desktopThemesDir, `${t.id}.json`);
    fs.writeFileSync(outPath, JSON.stringify(doc, null, 2) + '\n', 'utf8');
    themes.push(doc);
    console.log(
      `Generated opencode/desktop-plugin/themes/${t.id}.json (${t.name}: ${t.lightVariant} + ${t.darkVariant})`
    );
  }

  const pkg = {
    name: 'claude-theme',
    version: '0.1.0',
    private: true,
    description: 'Warm editorial Claude Light, Mirage, and Dark themes for OpenCode Desktop',
    exports: {
      './gui-experimental': './gui-experimental.cjs',
    },
  };
  fs.writeFileSync(path.join(desktopPluginDir, 'package.json'), JSON.stringify(pkg, null, 2) + '\n', 'utf8');

  // Self-contained CommonJS bundle evaluated by OpenCode Desktop's evaluatePluginBundle().
  // Only requires the host-shared "@opencode/plugin/gui" module (no relative requires).
  const cjsBundle = [
    '// Generated by opencode/src/build.mjs — do not edit directly.',
    '"use strict";',
    '',
    'const { Plugin, Theme } = require("@opencode/plugin/gui");',
    '',
    `const THEMES = ${JSON.stringify(themes, null, 2)};`,
    '',
    'module.exports = Plugin.define({',
    '  setup(ctx) {',
    '    for (const theme of THEMES) {',
    '      ctx.add(Theme, theme);',
    '    }',
    '  },',
    '});',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(desktopPluginDir, 'gui-experimental.cjs'), cjsBundle, 'utf8');
  console.log(`Generated opencode/desktop-plugin/gui-experimental.cjs (${themes.length} desktop themes)`);
}

function ensurePluginSymlink(sourceDir, linkPath) {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  let stat = null;
  try {
    stat = fs.lstatSync(linkPath);
  } catch {
    stat = null;
  }

  const resolvedSource = path.resolve(sourceDir);
  if (stat) {
    if (stat.isSymbolicLink()) {
      const currentTarget = path.resolve(path.dirname(linkPath), fs.readlinkSync(linkPath));
      if (currentTarget.toLowerCase() === resolvedSource.toLowerCase()) {
        console.log(`Symlink already up to date: ${linkPath} -> ${resolvedSource}`);
        return;
      }
      fs.unlinkSync(linkPath);
    } else {
      throw new Error(`Refusing to overwrite non-symlink path: ${linkPath}`);
    }
  }

  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  fs.symlinkSync(resolvedSource, linkPath, linkType);
  console.log(`Linked ${linkPath} -> ${resolvedSource} (${linkType})`);
}

fs.mkdirSync(themesDir, { recursive: true });

for (const target of TARGETS) {
  const doc = buildThemeDocument(target);
  const outPath = path.join(themesDir, target.file);
  fs.writeFileSync(outPath, JSON.stringify(doc, null, 2) + '\n', 'utf8');
  const modes = ['light', 'dark'].filter((m) => Boolean(doc[m])).join('+');
  console.log(`Generated opencode/themes/${target.file} [${modes}] (${target.desc})`);
}

buildDesktopThemes();

if (process.argv.includes('--install')) {
  const opencodeConfigDir = path.join(os.homedir(), '.config', 'opencode');
  const globalThemesDir = path.join(opencodeConfigDir, 'themes');
  fs.mkdirSync(globalThemesDir, { recursive: true });
  for (const target of TARGETS) {
    const src = path.join(themesDir, target.file);
    const dst = path.join(globalThemesDir, target.file);
    fs.copyFileSync(src, dst);
    console.log(`Installed ${dst}`);
  }

  const pluginLinkPath = path.join(opencodeConfigDir, 'plugins', 'claude-theme');
  ensurePluginSymlink(desktopPluginDir, pluginLinkPath);
}
