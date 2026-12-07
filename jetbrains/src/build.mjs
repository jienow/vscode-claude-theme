import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { light, mirage, dark } from '../../src/palette.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jbRoot = path.resolve(__dirname, '..');
const resourcesDir = path.join(jbRoot, 'resources');
const themesDir = path.join(resourcesDir, 'themes');
const outputDir = path.join(jbRoot, 'output');

const PLUGIN_NAME = 'claude-theme-jetbrains';
const PLUGIN_VERSION = '0.1.0';

function solidHex(color, bg) {
  const resolved = color.a < 0.996 ? color.blend(bg) : color;
  return resolved.hex().toUpperCase();
}

function xmlHex(color, bg) {
  return solidHex(color, bg).replace('#', '');
}

function buildNamedColors(p, isDark) {
  const uiBg = p.ui.bg;
  const editorBg = p.editor.bg;
  const accent = p.common.accent.tint;
  const hoverBg = isDark ? uiBg.lighten(0.06) : uiBg.darken(0.04);
  const pressedBg = isDark ? uiBg.lighten(0.11) : uiBg.darken(0.08);
  const inputBg = isDark ? p.ui.panel.bg : p.ui.popup.bg;
  const buttonBg = isDark ? p.ui.panel.bg.lighten(0.04) : p.ui.popup.bg;
  const disabledFg = isDark ? p.ui.fg.darken(0.32) : p.ui.fg.lighten(0.35);
  const selectionActiveSolid = p.ui.selection.active.blend(uiBg);
  const selectionNormalSolid = p.ui.selection.normal.blend(uiBg);
  const editorSelectionSolid = p.editor.selection.active.blend(editorBg);
  const accentHover = isDark ? accent.lighten(0.1) : accent.darken(0.08);
  const accentMuted = accent.alpha(0.45).blend(uiBg);
  const focusRing = accent.alpha(0.65).blend(uiBg);
  const scrollThumb = isDark ? p.ui.fg.alpha(0.28) : p.ui.fg.alpha(0.25);
  const scrollThumbHover = isDark ? p.ui.fg.alpha(0.48) : p.ui.fg.alpha(0.45);
  const warningColor = p.syntax.func;
  const infoBg = p.vcs.modified.alpha(isDark ? 0.16 : 0.12).blend(p.ui.popup.bg);
  const errorBg = p.common.error.alpha(isDark ? 0.18 : 0.12).blend(p.ui.popup.bg);
  const warnBg = warningColor.alpha(isDark ? 0.16 : 0.14).blend(p.ui.popup.bg);

  return {
    sunkBg: p.surface.sunk.hex().toUpperCase(),
    uiBg: uiBg.hex().toUpperCase(),
    panelBg: p.ui.panel.bg.hex().toUpperCase(),
    popupBg: p.ui.popup.bg.hex().toUpperCase(),
    editorBg: editorBg.hex().toUpperCase(),
    inputBg: inputBg.hex().toUpperCase(),
    buttonBg: buttonBg.hex().toUpperCase(),
    hoverBg: hoverBg.hex().toUpperCase(),
    pressedBg: pressedBg.hex().toUpperCase(),
    fg: p.editor.fg.hex().toUpperCase(),
    uiFg: p.ui.fg.hex().toUpperCase(),
    disabledFg: disabledFg.hex().toUpperCase(),
    border: p.ui.line.hex().toUpperCase(),
    accent: accent.hex().toUpperCase(),
    accentHover: accentHover.hex().toUpperCase(),
    accentMuted: accentMuted.hex().toUpperCase(),
    onAccent: p.common.accent.on.hex().toUpperCase(),
    focusRing: focusRing.hex().toUpperCase(),
    selectionActive: selectionActiveSolid.hex().toUpperCase(),
    selectionNormal: selectionNormalSolid.hex().toUpperCase(),
    editorSelection: editorSelectionSolid.hex().toUpperCase(),
    error: p.common.error.hex().toUpperCase(),
    warning: warningColor.hex().toUpperCase(),
    vcsAdded: p.vcs.added.hex().toUpperCase(),
    vcsModified: p.vcs.modified.hex().toUpperCase(),
    vcsRemoved: p.vcs.removed.hex().toUpperCase(),
    scrollThumb: scrollThumb.hex().toUpperCase(),
    scrollThumbHover: scrollThumbHover.hex().toUpperCase(),
    infoBg: infoBg.hex().toUpperCase(),
    errorBg: errorBg.hex().toUpperCase(),
    warnBg: warnBg.hex().toUpperCase(),
  };
}

function buildThemeJson({ name, isDark, schemeFile, palette }) {
  const colors = buildNamedColors(palette, isDark);
  const iconGrey = colors.uiFg;
  const iconBlue = colors.vcsModified;
  const iconGreen = colors.vcsAdded;
  const iconRed = colors.error;
  const iconYellow = colors.warning;

  return {
    name,
    dark: isDark,
    author: 'jienow',
    editorScheme: `/themes/${schemeFile}`,
    colors,
    ui: {
      '*': {
        background: 'uiBg',
        foreground: 'fg',
        infoForeground: 'uiFg',
        selectionBackground: 'selectionActive',
        selectionForeground: 'fg',
        selectionInactiveBackground: 'selectionNormal',
        selectionInactiveForeground: 'fg',
        selectionBackgroundInactive: 'selectionNormal',
        lightSelectionBackground: 'selectionActive',
        lightSelectionForeground: 'fg',
        lightSelectionInactiveBackground: 'selectionNormal',
        lightSelectionInactiveForeground: 'fg',
        hoverBackground: 'hoverBg',
        borderColor: 'border',
        separatorColor: 'border',
        disabledBackground: 'uiBg',
        disabledForeground: 'disabledFg',
        disabledText: 'disabledFg',
        inactiveBackground: 'uiBg',
        inactiveForeground: 'uiFg',
        focusColor: 'focusRing',
        focusedBorderColor: 'accent',
        errorForeground: 'error',
        modifiedItemForeground: 'vcsModified',
        arc: 6,
      },
      MainWindow: {
        background: 'sunkBg',
        Tab: {
          background: 'uiBg',
          selectedBackground: 'editorBg',
          selectedInactiveBackground: 'panelBg',
          hoverBackground: 'hoverBg',
          foreground: 'uiFg',
          selectedForeground: 'fg',
          borderColor: 'border',
        },
      },
      Island: {
        arc: 14,
        borderWidth: 2,
        borderColor: 'uiBg',
        inactiveAlpha: 0.44,
      },
      MainToolbar: {
        background: 'uiBg',
        inactiveBackground: 'uiBg',
        borderColor: 'border',
        Dropdown: {
          hoverBackground: 'hoverBg',
          pressedBackground: 'pressedBg',
        },
        Icon: {
          hoverBackground: 'hoverBg',
          pressedBackground: 'pressedBg',
        },
      },
      ActionButton: {
        hoverBackground: 'hoverBg',
        hoverBorderColor: 'hoverBg',
        pressedBackground: 'pressedBg',
        pressedBorderColor: 'pressedBg',
        focusedBorderColor: 'accent',
      },
      Button: {
        startBackground: 'buttonBg',
        endBackground: 'buttonBg',
        startBorderColor: 'border',
        endBorderColor: 'border',
        foreground: 'fg',
        focusedBorderColor: 'accent',
        shadowWidth: 0,
        default: {
          foreground: 'onAccent',
          startBackground: 'accent',
          endBackground: 'accent',
          startBorderColor: 'accent',
          endBorderColor: 'accent',
          focusedBorderColor: 'accentHover',
          focusColor: 'focusRing',
        },
      },
      Borders: {
        color: 'border',
        ContrastBorderColor: 'border',
      },
      ComboBox: {
        background: 'inputBg',
        nonEditableBackground: 'inputBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionForeground: 'fg',
        ArrowButton: {
          background: 'inputBg',
          nonEditableBackground: 'inputBg',
          iconColor: 'uiFg',
        },
      },
      TextField: {
        background: 'inputBg',
        foreground: 'fg',
        caretForeground: 'accent',
        selectionBackground: 'editorSelection',
        selectionForeground: 'fg',
      },
      TextArea: {
        background: 'inputBg',
        foreground: 'fg',
        caretForeground: 'accent',
        selectionBackground: 'editorSelection',
        selectionForeground: 'fg',
      },
      FormattedTextField: {
        background: 'inputBg',
        foreground: 'fg',
      },
      PasswordField: {
        background: 'inputBg',
        foreground: 'fg',
      },
      Editor: {
        background: 'editorBg',
        foreground: 'fg',
        shortcutForeground: 'accent',
      },
      EditorPane: {
        background: 'editorBg',
        inactiveBackground: 'editorBg',
        splitBorder: 'border',
      },
      EditorTabs: {
        background: 'uiBg',
        borderColor: 'border',
        underTabsBorderColor: 'border',
        underlineColor: 'accent',
        inactiveUnderlineColor: 'accentMuted',
        underlineHeight: 2,
        underlinedTabBackground: 'editorBg',
        underlinedTabForeground: 'fg',
        inactiveUnderlinedTabBackground: 'panelBg',
        inactiveUnderlinedTabForeground: 'uiFg',
        hoverBackground: 'hoverBg',
        hoverSelectedBackground: 'editorBg',
        inactiveColoredFileBackground: 'uiBg',
      },
      DefaultTabs: {
        background: 'uiBg',
        borderColor: 'border',
        hoverBackground: 'hoverBg',
        underlineColor: 'accent',
        inactiveUnderlineColor: 'accentMuted',
        underlinedTabBackground: 'panelBg',
        underlinedTabForeground: 'fg',
        underlineHeight: 2,
      },
      ToolWindow: {
        background: 'uiBg',
        Header: {
          background: 'uiBg',
          inactiveBackground: 'uiBg',
          borderColor: 'border',
        },
        HeaderTab: {
          hoverBackground: 'hoverBg',
          hoverInactiveBackground: 'hoverBg',
          selectedBackground: 'panelBg',
          selectedInactiveBackground: 'panelBg',
          underlinedTabBackground: 'panelBg',
          underlinedTabInactiveBackground: 'panelBg',
          underlineColor: 'accent',
          inactiveUnderlineColor: 'accentMuted',
          underlineHeight: 2,
        },
        Stripe: {
          background: 'sunkBg',
          borderColor: 'border',
        },
        Button: {
          hoverBackground: 'hoverBg',
          selectedBackground: 'selectionNormal',
          selectedForeground: 'accent',
        },
      },
      Tree: {
        background: 'uiBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionInactiveBackground: 'selectionNormal',
        selectionForeground: 'fg',
        hoverBackground: 'hoverBg',
        hoverInactiveBackground: 'hoverBg',
        modifiedItemForeground: 'vcsModified',
        hash: 'border',
      },
      List: {
        background: 'uiBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionInactiveBackground: 'selectionNormal',
        selectionForeground: 'fg',
        hoverBackground: 'hoverBg',
        hoverInactiveBackground: 'hoverBg',
      },
      Table: {
        background: 'uiBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionInactiveBackground: 'selectionNormal',
        selectionForeground: 'fg',
        hoverBackground: 'hoverBg',
        gridColor: 'border',
        stripeColor: 'panelBg',
      },
      Menu: {
        background: 'popupBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionForeground: 'fg',
        borderColor: 'border',
        separatorColor: 'border',
      },
      MenuBar: {
        background: 'uiBg',
        foreground: 'fg',
        borderColor: 'border',
        hoverBackground: 'hoverBg',
        selectionBackground: 'selectionActive',
      },
      MenuItem: {
        background: 'popupBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionForeground: 'fg',
        acceleratorForeground: 'uiFg',
        acceleratorSelectionForeground: 'fg',
      },
      PopupMenu: {
        background: 'popupBg',
        foreground: 'fg',
        borderColor: 'border',
        selectionBackground: 'selectionActive',
        selectionForeground: 'fg',
      },
      Popup: {
        background: 'popupBg',
        borderColor: 'border',
        inactiveBorderColor: 'border',
        innerBorderColor: 'border',
        Header: {
          activeBackground: 'panelBg',
          inactiveBackground: 'uiBg',
        },
        Advertiser: {
          background: 'panelBg',
          foreground: 'uiFg',
          borderColor: 'border',
        },
        Toolbar: {
          background: 'panelBg',
          borderColor: 'border',
        },
      },
      CompletionPopup: {
        background: 'popupBg',
        foreground: 'fg',
        selectionBackground: 'selectionActive',
        selectionInactiveBackground: 'selectionNormal',
        matchForeground: 'accent',
      },
      SearchEverywhere: {
        Header: {
          background: 'panelBg',
        },
        SearchField: {
          background: 'inputBg',
          borderColor: 'border',
          infoForeground: 'uiFg',
        },
        Tab: {
          selectedBackground: 'selectionActive',
          selectedForeground: 'fg',
        },
        List: {
          separatorColor: 'border',
          separatorForeground: 'uiFg',
        },
      },
      StatusBar: {
        background: 'sunkBg',
        borderColor: 'border',
        hoverBackground: 'hoverBg',
        Widget: {
          foreground: 'uiFg',
          hoverForeground: 'fg',
          hoverBackground: 'hoverBg',
          pressedBackground: 'pressedBg',
        },
      },
      NavBar: {
        borderColor: 'border',
      },
      Panel: {
        background: 'uiBg',
        foreground: 'fg',
      },
      ScrollBar: {
        Transparent: {
          thumbColor: 'scrollThumb',
          thumbBorderColor: 'scrollThumb',
          hoverThumbColor: 'scrollThumbHover',
          hoverThumbBorderColor: 'scrollThumbHover',
        },
        thumbColor: 'scrollThumb',
        thumbBorderColor: 'scrollThumb',
        hoverThumbColor: 'scrollThumbHover',
        hoverThumbBorderColor: 'scrollThumbHover',
      },
      ProgressBar: {
        trackColor: 'border',
        progressColor: 'accent',
        indeterminateStartColor: 'accent',
        indeterminateEndColor: 'accentMuted',
        passedColor: 'vcsAdded',
        failedColor: 'error',
      },
      Link: {
        activeForeground: 'accent',
        hoverForeground: 'accentHover',
        pressedForeground: 'accentHover',
        visitedForeground: 'accent',
      },
      SegmentedButton: {
        selectedStartBorderColor: 'accent',
        selectedEndBorderColor: 'accent',
        selectedButtonColor: 'selectionActive',
        focusedSelectedButtonColor: 'selectionActive',
      },
      TabbedPane: {
        background: 'uiBg',
        foreground: 'fg',
        hoverColor: 'hoverBg',
        focusColor: 'selectionActive',
        underlineColor: 'accent',
        contentAreaColor: 'border',
      },
      Notification: {
        background: 'popupBg',
        borderColor: 'border',
        foreground: 'fg',
        errorBackground: 'errorBg',
        errorBorderColor: 'error',
        errorForeground: 'fg',
        MoreButton: {
          background: 'panelBg',
          foreground: 'uiFg',
        },
      },
      Banner: {
        informativeBackground: 'infoBg',
        informativeBorderColor: 'vcsModified',
        warningBackground: 'warnBg',
        warningBorderColor: 'warning',
        errorBackground: 'errorBg',
        errorBorderColor: 'error',
      },
      VersionControl: {
        Log: {
          Commit: {
            currentBranchBackground: 'selectionNormal',
            hoveredBackground: 'hoverBg',
            unmatchedForeground: 'uiFg',
          },
        },
        RefLabel: {
          backgroundBase: 'panelBg',
          foreground: 'fg',
        },
      },
      WelcomeScreen: {
        background: 'editorBg',
        SidePanel: {
          background: 'uiBg',
        },
        Projects: {
          background: 'editorBg',
          selectionBackground: 'selectionActive',
          selectionInactiveBackground: 'selectionNormal',
          actions: {
            background: 'panelBg',
            selectionBackground: 'selectionActive',
          },
        },
        Details: {
          background: 'editorBg',
        },
      },
      FileColor: {
        Yellow: colors.warnBg,
        Green: colors.infoBg,
        Blue: colors.infoBg,
        Violet: colors.selectionNormal,
        Orange: colors.selectionNormal,
        Rose: colors.errorBg,
      },
    },
    icons: {
      ColorPalette: {
        'Actions.Grey': iconGrey,
        'Actions.Red': iconRed,
        'Actions.Yellow': iconYellow,
        'Actions.Green': iconGreen,
        'Actions.Blue': iconBlue,
        'Actions.GreyInline': iconGrey,
        'Actions.GreyInline.Dark': iconGrey,
        'Objects.Grey': iconGrey,
        'Objects.RedStatus': iconRed,
        'Objects.Red': iconRed,
        'Objects.Pink': iconRed,
        'Objects.Yellow': iconYellow,
        'Objects.YellowDark': iconYellow,
        'Objects.Green': iconGreen,
        'Objects.GreenAndroid': iconGreen,
        'Objects.Blue': iconBlue,
        'Objects.Purple': colors.accent,
        'Objects.BlackText': colors.fg,
        'Checkbox.Background.Default': colors.inputBg,
        'Checkbox.Border.Default': colors.border,
        'Checkbox.Foreground.Selected': colors.onAccent,
        'Checkbox.Background.Selected': colors.accent,
        'Checkbox.Border.Selected': colors.accent,
        'Checkbox.Focus.Wide': colors.focusRing,
        'Checkbox.Focus.Thin.Default': colors.accent,
        'Checkbox.Focus.Thin.Selected': colors.accent,
      },
    },
  };
}

function attrXml(name, opts = {}) {
  const entries = Object.entries(opts).filter(([, v]) => v !== undefined && v !== null);
  if (entries.length === 0) {
    return `    <option name="${name}"/>`;
  }
  const inner = entries
    .map(([k, v]) => `        <option name="${k}" value="${v}"/>`)
    .join('\n');
  return [
    `    <option name="${name}">`,
    `      <value>`,
    inner,
    `      </value>`,
    `    </option>`,
  ].join('\n');
}

function buildEditorSchemeXml({ name, isDark, palette: p }) {
  const parentScheme = isDark ? 'Darcula' : 'Default';
  const bg = p.editor.bg;
  const fg = p.editor.fg;
  const hex = (color) => xmlHex(color, bg);

  const selActive = hex(p.editor.selection.active);
  const selInactive = hex(p.editor.selection.inactive);
  const findActive = hex(p.editor.findMatch.active);
  const findInactive = hex(p.editor.findMatch.inactive);
  const indentNormal = hex(p.editor.indentGuide.normal);
  const indentActive = hex(p.editor.indentGuide.active);
  const braceMatchBg = hex(p.common.accent.tint.alpha(isDark ? 0.28 : 0.22));
  const idUnderCaretBg = hex(p.common.accent.tint.alpha(isDark ? 0.18 : 0.14));
  const writeIdUnderCaretBg = hex(p.vcs.modified.alpha(isDark ? 0.22 : 0.18));
  const foldedBg = hex(p.ui.panel.bg);
  const inlayBg = hex(p.ui.line.alpha(isDark ? 0.55 : 0.5));
  const diffAddBg = hex(p.vcs.added.alpha(isDark ? 0.16 : 0.15));
  const diffModBg = hex(p.vcs.modified.alpha(isDark ? 0.16 : 0.14));
  const diffDelBg = hex(p.vcs.removed.alpha(isDark ? 0.16 : 0.14));
  const errorStripe = hex(p.common.error);
  const warnStripe = hex(p.syntax.func);
  const mutedFg = hex(p.ui.fg);
  const punctFg = hex(isDark ? fg.darken(0.22) : fg.lighten(0.28));

  const colorsBlock = [
    ['ADDED_LINES_COLOR', hex(p.vcs.added)],
    ['ANNOTATIONS_COLOR', hex(p.ui.fg)],
    ['CARET_COLOR', hex(p.common.accent.tint)],
    ['CARET_ROW_COLOR', hex(p.editor.line)],
    ['CONSOLE_BACKGROUND_KEY', hex(p.editor.bg)],
    ['DELETED_LINES_COLOR', hex(p.vcs.removed)],
    ['DIFF_SEPARATORS_BACKGROUND', hex(p.ui.panel.bg)],
    ['DOCUMENTATION_COLOR', hex(p.ui.popup.bg)],
    ['ERROR_HINT', errorStripe],
    ['FILESTATUS_ADDED', hex(p.vcs.added)],
    ['FILESTATUS_DELETED', hex(p.vcs.removed)],
    ['FILESTATUS_MODIFIED', hex(p.vcs.modified)],
    ['FILESTATUS_NOT_CHANGED_IMMEDIATE', hex(p.vcs.modified)],
    ['FILESTATUS_UNKNOWN', hex(p.syntax.markup)],
    ['FOLDED_TEXT_BORDER_COLOR', hex(p.ui.line)],
    ['GUTTER_BACKGROUND', hex(p.editor.bg)],
    ['INDENT_GUIDE', indentNormal],
    ['INFORMATION_HINT', hex(p.ui.popup.bg)],
    ['LINE_NUMBERS_COLOR', hex(p.editor.lineNumber.normal)],
    ['LINE_NUMBER_ON_CARET_ROW_COLOR', hex(p.editor.lineNumber.active)],
    ['LOOKUP_COLOR', hex(p.ui.popup.bg)],
    ['METHOD_SEPARATORS_COLOR', hex(p.ui.line)],
    ['MODIFIED_LINES_COLOR', hex(p.vcs.modified)],
    ['NOTIFICATION_BACKGROUND', hex(p.ui.popup.bg)],
    ['QUESTION_HINT', hex(p.ui.popup.bg)],
    ['RECENT_LOCATIONS_SELECTION', selActive],
    ['RIGHT_MARGIN_COLOR', hex(p.ui.line)],
    ['SELECTED_INDENT_GUIDE', indentActive],
    ['SELECTED_TEARLINE_COLOR', hex(p.common.accent.tint)],
    ['SELECTION_BACKGROUND', selActive],
    ['SELECTION_FOREGROUND', ''],
    ['SEPARATOR_ABOVE_COLOR', hex(p.ui.line)],
    ['SEPARATOR_BELOW_COLOR', hex(p.ui.line)],
    ['SOFT_WRAP_SIGN_COLOR', hex(p.ui.fg)],
    ['TEARLINE_COLOR', hex(p.ui.line)],
    ['VCS_ANNOTATIONS_COLOR_1', hex(p.vcs.modified.alpha(0.18))],
    ['VCS_ANNOTATIONS_COLOR_2', hex(p.vcs.added.alpha(0.16))],
    ['VCS_ANNOTATIONS_COLOR_3', hex(p.common.accent.tint.alpha(0.18))],
    ['VCS_ANNOTATIONS_COLOR_4', hex(p.syntax.constant.alpha(0.16))],
    ['VCS_ANNOTATIONS_COLOR_5', hex(p.ui.panel.bg)],
    ['VISUAL_INDENT_GUIDE', indentNormal],
    ['WHITESPACES', hex(p.ui.line)],
    ['WHITESPACES_MODIFIED_LINES_COLOR', hex(p.vcs.modified)],
  ]
    .map(([k, v]) => `    <option name="${k}" value="${v}"/>`)
    .join('\n');

  const attrs = [
    // Base text
    attrXml('TEXT', { FOREGROUND: hex(fg), BACKGROUND: hex(bg) }),
    attrXml('INJECTED_LANGUAGE_FRAGMENT', { BACKGROUND: hex(p.ui.panel.bg) }),
    attrXml('FOLDED_TEXT_ATTRIBUTES', { FOREGROUND: mutedFg, BACKGROUND: foldedBg }),
    attrXml('INLAY_DEFAULT', { FOREGROUND: mutedFg, BACKGROUND: inlayBg }),
    attrXml('INLAY_TEXT_WITHOUT_BACKGROUND', { FOREGROUND: mutedFg }),
    attrXml('INLINE_PARAMETER_HINT', { FOREGROUND: mutedFg, BACKGROUND: inlayBg }),
    attrXml('INLINE_PARAMETER_HINT_CURRENT', { FOREGROUND: hex(fg), BACKGROUND: selInactive }),

    // Search & selection highlights
    attrXml('SEARCH_RESULT_ATTRIBUTES', { BACKGROUND: findInactive, ERROR_STRIPE_COLOR: hex(p.syntax.func) }),
    attrXml('WRITE_SEARCH_RESULT_ATTRIBUTES', { BACKGROUND: findActive, ERROR_STRIPE_COLOR: hex(p.common.accent.tint) }),
    attrXml('TEXT_SEARCH_RESULT_ATTRIBUTES', { BACKGROUND: findActive, EFFECT_COLOR: hex(p.common.accent.tint), ERROR_STRIPE_COLOR: hex(p.common.accent.tint) }),
    attrXml('IDENTIFIER_UNDER_CARET_ATTRIBUTES', { BACKGROUND: idUnderCaretBg, ERROR_STRIPE_COLOR: hex(p.common.accent.tint) }),
    attrXml('WRITE_IDENTIFIER_UNDER_CARET_ATTRIBUTES', { BACKGROUND: writeIdUnderCaretBg, ERROR_STRIPE_COLOR: hex(p.vcs.modified) }),
    attrXml('MATCHED_BRACE_ATTRIBUTES', { BACKGROUND: braceMatchBg, EFFECT_COLOR: hex(p.common.accent.tint), FONT_TYPE: 1 }),
    attrXml('UNMATCHED_BRACE_ATTRIBUTES', { FOREGROUND: errorStripe, FONT_TYPE: 1 }),
    attrXml('HYPERLINK_ATTRIBUTES', { FOREGROUND: hex(p.syntax.entity), EFFECT_COLOR: hex(p.syntax.entity), EFFECT_TYPE: 1 }),
    attrXml('FOLLOWED_HYPERLINK_ATTRIBUTES', { FOREGROUND: hex(p.syntax.constant), EFFECT_COLOR: hex(p.syntax.constant), EFFECT_TYPE: 1 }),
    attrXml('TODO_DEFAULT_ATTRIBUTES', { FOREGROUND: hex(p.common.accent.tint), FONT_TYPE: 2, ERROR_STRIPE_COLOR: hex(p.common.accent.tint) }),

    // Diagnostics
    attrXml('ERRORS_ATTRIBUTES', { EFFECT_COLOR: errorStripe, ERROR_STRIPE_COLOR: errorStripe, EFFECT_TYPE: 2 }),
    attrXml('WARNING_ATTRIBUTES', { EFFECT_COLOR: warnStripe, ERROR_STRIPE_COLOR: warnStripe, EFFECT_TYPE: 2 }),
    attrXml('WEAK_WARNING_ATTRIBUTES', { EFFECT_COLOR: hex(p.ui.fg), ERROR_STRIPE_COLOR: hex(p.ui.fg), EFFECT_TYPE: 2 }),
    attrXml('WRONG_REFERENCES_ATTRIBUTES', { FOREGROUND: errorStripe }),
    attrXml('NOT_USED_ELEMENT_ATTRIBUTES', { FOREGROUND: mutedFg }),
    attrXml('DEPRECATED_ATTRIBUTES', { EFFECT_COLOR: mutedFg, EFFECT_TYPE: 3 }),
    attrXml('BAD_CHARACTER', { FOREGROUND: errorStripe, EFFECT_COLOR: errorStripe, EFFECT_TYPE: 2 }),

    // Diff
    attrXml('DIFF_INSERTED', { BACKGROUND: diffAddBg, ERROR_STRIPE_COLOR: hex(p.vcs.added) }),
    attrXml('DIFF_MODIFIED', { BACKGROUND: diffModBg, ERROR_STRIPE_COLOR: hex(p.vcs.modified) }),
    attrXml('DIFF_DELETED', { BACKGROUND: diffDelBg, ERROR_STRIPE_COLOR: hex(p.vcs.removed) }),
    attrXml('DIFF_CONFLICT', { BACKGROUND: findActive, ERROR_STRIPE_COLOR: errorStripe }),

    // Default language tokens (Ayu syntax palette)
    attrXml('DEFAULT_KEYWORD', { FOREGROUND: hex(p.syntax.keyword) }),
    attrXml('DEFAULT_STRING', { FOREGROUND: hex(p.syntax.string) }),
    attrXml('DEFAULT_VALID_STRING_ESCAPE', { FOREGROUND: hex(p.syntax.regexp) }),
    attrXml('DEFAULT_INVALID_STRING_ESCAPE', { FOREGROUND: errorStripe, EFFECT_COLOR: errorStripe, EFFECT_TYPE: 2 }),
    attrXml('DEFAULT_NUMBER', { FOREGROUND: hex(p.syntax.constant) }),
    attrXml('DEFAULT_CONSTANT', { FOREGROUND: hex(p.syntax.constant) }),
    attrXml('DEFAULT_FUNCTION_DECLARATION', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('DEFAULT_FUNCTION_CALL', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('DEFAULT_INSTANCE_METHOD', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('DEFAULT_STATIC_METHOD', { FOREGROUND: hex(p.syntax.func), FONT_TYPE: 2 }),
    attrXml('DEFAULT_CLASS_NAME', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('DEFAULT_INTERFACE_NAME', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('DEFAULT_CLASS_REFERENCE', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('DEFAULT_IDENTIFIER', { FOREGROUND: hex(fg) }),
    attrXml('DEFAULT_LOCAL_VARIABLE', { FOREGROUND: hex(fg) }),
    attrXml('DEFAULT_PARAMETER', { FOREGROUND: hex(fg) }),
    attrXml('DEFAULT_INSTANCE_FIELD', { FOREGROUND: hex(fg) }),
    attrXml('DEFAULT_STATIC_FIELD', { FOREGROUND: hex(p.syntax.constant), FONT_TYPE: 2 }),
    attrXml('DEFAULT_GLOBAL_VARIABLE', { FOREGROUND: hex(p.syntax.markup) }),
    attrXml('DEFAULT_LINE_COMMENT', { FOREGROUND: hex(p.syntax.comment), FONT_TYPE: 2 }),
    attrXml('DEFAULT_BLOCK_COMMENT', { FOREGROUND: hex(p.syntax.comment), FONT_TYPE: 2 }),
    attrXml('DEFAULT_DOC_COMMENT', { FOREGROUND: hex(p.syntax.comment), FONT_TYPE: 2 }),
    attrXml('DEFAULT_DOC_COMMENT_TAG', { FOREGROUND: hex(p.syntax.special), FONT_TYPE: 3 }),
    attrXml('DEFAULT_DOC_COMMENT_TAG_VALUE', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('DEFAULT_DOC_MARKUP', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('DEFAULT_OPERATION_SIGN', { FOREGROUND: hex(p.syntax.operator) }),
    attrXml('DEFAULT_BRACES', { FOREGROUND: punctFg }),
    attrXml('DEFAULT_BRACKETS', { FOREGROUND: punctFg }),
    attrXml('DEFAULT_PARENTHS', { FOREGROUND: punctFg }),
    attrXml('DEFAULT_COMMA', { FOREGROUND: punctFg }),
    attrXml('DEFAULT_SEMICOLON', { FOREGROUND: punctFg }),
    attrXml('DEFAULT_DOT', { FOREGROUND: punctFg }),
    attrXml('DEFAULT_TAG', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('DEFAULT_ATTRIBUTE', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('DEFAULT_ENTITY', { FOREGROUND: hex(p.syntax.constant) }),
    attrXml('DEFAULT_METADATA', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('DEFAULT_LABEL', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('DEFAULT_TEMPLATE_LANGUAGE_COLOR', { FOREGROUND: hex(p.syntax.regexp) }),
    attrXml('TYPE_PARAMETER_NAME_ATTRIBUTES', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('ANNOTATION_NAME_ATTRIBUTES', { FOREGROUND: hex(p.syntax.special) }),

    // Python
    attrXml('PY.KEYWORD', { FOREGROUND: hex(p.syntax.keyword) }),
    attrXml('PY.SELF_PARAMETER', { FOREGROUND: hex(p.syntax.markup), FONT_TYPE: 2 }),
    attrXml('PY.DECORATOR', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('PY.FUNC_DEFINITION', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('PY.CLASS_DEFINITION', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('PY.BUILTIN_NAME', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('PY.PREDEFINED_DEFINITION', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('PY.PREDEFINED_USAGE', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('PY.KEYWORD_ARGUMENT', { FOREGROUND: hex(p.syntax.special) }),

    // JS / TS
    attrXml('JS.KEYWORD', { FOREGROUND: hex(p.syntax.keyword) }),
    attrXml('JS.GLOBAL_FUNCTION', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('JS.INSTANCE_MEMBER_FUNCTION', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('JS.LOCAL_VARIABLE', { FOREGROUND: hex(fg) }),
    attrXml('JS.PARAMETER', { FOREGROUND: hex(fg) }),
    attrXml('TS.TYPE_PARAMETER', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('TS.INTERFACE', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('TS.TYPE_GUARD', { FOREGROUND: hex(p.syntax.keyword) }),

    // Java / Kotlin
    attrXml('JAVA_KEYWORD', { FOREGROUND: hex(p.syntax.keyword) }),
    attrXml('KOTLIN_KEYWORD', { FOREGROUND: hex(p.syntax.keyword) }),
    attrXml('KOTLIN_ANNOTATION', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('KOTLIN_NAMED_ARGUMENT', { FOREGROUND: hex(p.syntax.special) }),

    // Web / Data / Markdown
    attrXml('HTML_TAG_NAME', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('HTML_ATTRIBUTE_NAME', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('HTML_ATTRIBUTE_VALUE', { FOREGROUND: hex(p.syntax.string) }),
    attrXml('XML_TAG_NAME', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('XML_ATTRIBUTE_NAME', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('CSS.PROPERTY_NAME', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('CSS.TAG_NAME', { FOREGROUND: hex(p.syntax.keyword) }),
    attrXml('JSON.PROPERTY_KEY', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('YAML_SCALAR_KEY', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('MARKDOWN_HEADER_LEVEL_1', { FOREGROUND: hex(p.syntax.markup), FONT_TYPE: 1 }),
    attrXml('MARKDOWN_HEADER_LEVEL_2', { FOREGROUND: hex(p.syntax.markup), FONT_TYPE: 1 }),
    attrXml('MARKDOWN_HEADER_LEVEL_3', { FOREGROUND: hex(p.syntax.keyword), FONT_TYPE: 1 }),
    attrXml('MARKDOWN_CODE_SPAN', { FOREGROUND: hex(p.syntax.regexp) }),
    attrXml('MARKDOWN_LINK_TEXT', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('MARKDOWN_LINK_DESTINATION', { FOREGROUND: hex(p.syntax.string) }),

    // Terminal / Console ANSI
    attrXml('CONSOLE_NORMAL_OUTPUT', { FOREGROUND: hex(fg) }),
    attrXml('CONSOLE_USER_INPUT', { FOREGROUND: hex(p.syntax.string), FONT_TYPE: 2 }),
    attrXml('CONSOLE_SYSTEM_OUTPUT', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('CONSOLE_ERROR_OUTPUT', { FOREGROUND: errorStripe }),
    attrXml('CONSOLE_BLACK_OUTPUT', { FOREGROUND: hex(isDark ? p.ui.line : fg) }),
    attrXml('CONSOLE_RED_OUTPUT', { FOREGROUND: hex(p.syntax.markup) }),
    attrXml('CONSOLE_GREEN_OUTPUT', { FOREGROUND: hex(p.vcs.added) }),
    attrXml('CONSOLE_YELLOW_OUTPUT', { FOREGROUND: hex(p.syntax.func) }),
    attrXml('CONSOLE_BLUE_OUTPUT', { FOREGROUND: hex(p.vcs.modified) }),
    attrXml('CONSOLE_MAGENTA_OUTPUT', { FOREGROUND: hex(p.syntax.constant) }),
    attrXml('CONSOLE_CYAN_OUTPUT', { FOREGROUND: hex(p.syntax.regexp) }),
    attrXml('CONSOLE_GRAY_OUTPUT', { FOREGROUND: hex(p.ui.fg) }),
    attrXml('CONSOLE_DARKGRAY_OUTPUT', { FOREGROUND: hex(p.syntax.comment) }),
    attrXml('CONSOLE_RED_BRIGHT_OUTPUT', { FOREGROUND: hex(p.vcs.removed) }),
    attrXml('CONSOLE_GREEN_BRIGHT_OUTPUT', { FOREGROUND: hex(p.syntax.string) }),
    attrXml('CONSOLE_YELLOW_BRIGHT_OUTPUT', { FOREGROUND: hex(p.syntax.special) }),
    attrXml('CONSOLE_BLUE_BRIGHT_OUTPUT', { FOREGROUND: hex(p.syntax.entity) }),
    attrXml('CONSOLE_MAGENTA_BRIGHT_OUTPUT', { FOREGROUND: hex(p.syntax.constant) }),
    attrXml('CONSOLE_CYAN_BRIGHT_OUTPUT', { FOREGROUND: hex(p.syntax.tag) }),
    attrXml('CONSOLE_WHITE_OUTPUT', { FOREGROUND: hex(isDark ? fg : p.ui.fg) }),
  ].join('\n');

  return [
    `<scheme name="${name}" version="142" parent_scheme="${parentScheme}">`,
    `  <colors>`,
    colorsBlock,
    `  </colors>`,
    `  <attributes>`,
    attrs,
    `  </attributes>`,
    `</scheme>`,
    '',
  ].join('\n');
}

function packagePlugin() {
  fs.mkdirSync(outputDir, { recursive: true });
  const jarName = `${PLUGIN_NAME}-${PLUGIN_VERSION}.jar`;
  const zipName = `${PLUGIN_NAME}-${PLUGIN_VERSION}.zip`;
  const jarPath = path.join(outputDir, jarName);
  const zipPath = path.join(outputDir, zipName);
  const stageRoot = path.join(outputDir, '.stage');
  const stageLib = path.join(stageRoot, PLUGIN_NAME, 'lib');

  fs.rmSync(stageRoot, { recursive: true, force: true });
  fs.rmSync(jarPath, { force: true });
  fs.rmSync(zipPath, { force: true });

  // 1. Build standard plugin JAR from resources/
  execFileSync('jar', ['--create', '--file', jarPath, '-C', resourcesDir, '.'], {
    stdio: 'inherit',
  });

  // 2. Build standard Marketplace/Disk-install ZIP: <plugin>/lib/<plugin>-<version>.jar
  fs.mkdirSync(stageLib, { recursive: true });
  fs.copyFileSync(jarPath, path.join(stageLib, jarName));
  execFileSync('jar', ['--create', '--no-manifest', '--file', zipPath, '-C', stageRoot, PLUGIN_NAME], {
    stdio: 'inherit',
  });

  fs.rmSync(stageRoot, { recursive: true, force: true });
  return { jarPath, zipPath };
}

function main() {
  fs.mkdirSync(themesDir, { recursive: true });

  const variants = [
    { slug: 'claude-light', name: 'Claude Light', isDark: false, palette: light },
    { slug: 'claude-mirage', name: 'Claude Mirage', isDark: true, palette: mirage },
    { slug: 'claude-dark', name: 'Claude Dark', isDark: true, palette: dark },
  ];

  for (const v of variants) {
    const themeJsonFile = `${v.slug}.theme.json`;
    const schemeXmlFile = `${v.slug}.xml`;

    const themeJson = buildThemeJson({
      name: v.name,
      isDark: v.isDark,
      schemeFile: schemeXmlFile,
      palette: v.palette,
    });
    const schemeXml = buildEditorSchemeXml({
      name: v.name,
      isDark: v.isDark,
      palette: v.palette,
    });

    fs.writeFileSync(
      path.join(themesDir, themeJsonFile),
      JSON.stringify(themeJson, null, 2) + '\n',
      'utf8'
    );
    fs.writeFileSync(path.join(themesDir, schemeXmlFile), schemeXml, 'utf8');
    console.log(`Generated ${themeJsonFile} & ${schemeXmlFile}`);
  }

  const { jarPath, zipPath } = packagePlugin();
  const jarSize = (fs.statSync(jarPath).size / 1024).toFixed(2);
  const zipSize = (fs.statSync(zipPath).size / 1024).toFixed(2);
  console.log(`Packaged JAR: ${jarPath} (${jarSize} KB)`);
  console.log(`Packaged ZIP: ${zipPath} (${zipSize} KB)`);
}

main();
