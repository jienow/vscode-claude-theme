class Color {
  constructor(r, g, b, a = 1) {
    this.r = Math.max(0, Math.min(255, Math.round(r)));
    this.g = Math.max(0, Math.min(255, Math.round(g)));
    this.b = Math.max(0, Math.min(255, Math.round(b)));
    this.a = Math.max(0, Math.min(1, a));
  }

  static fromHex(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1;
    return new Color(r, g, b, a);
  }

  alpha(ratio) {
    return new Color(this.r, this.g, this.b, this.a * ratio);
  }

  darken(ratio) {
    const f = Math.max(0, 1 - ratio);
    return new Color(this.r * f, this.g * f, this.b * f, this.a);
  }

  lighten(ratio) {
    return new Color(
      this.r + (255 - this.r) * ratio,
      this.g + (255 - this.g) * ratio,
      this.b + (255 - this.b) * ratio,
      this.a
    );
  }

  blend(bg) {
    const a = this.a;
    return new Color(
      this.r * a + bg.r * (1 - a),
      this.g * a + bg.g * (1 - a),
      this.b * a + bg.b * (1 - a),
      1
    );
  }

  hex() {
    const h = (n) => n.toString(16).padStart(2, '0');
    const base = `#${h(this.r)}${h(this.g)}${h(this.b)}`;
    if (this.a >= 0.996) return base;
    return `${base}${h(Math.round(this.a * 255))}`;
  }
}

const c = (hex) => Color.fromHex(hex);

export const light = {
  common: {
    accent: { tint: c('#C6613F'), on: c('#FAF9F5') },
    error: c('#C43E35'),
  },
  surface: {
    sunk: c('#EAE6DD'),
  },
  ui: {
    bg: c('#F4F2EC'),
    fg: c('#6E6A61'),
    line: c('#DFDBD0'),
    panel: { bg: c('#FAF9F5'), shadow: c('#24232020') },
    popup: { bg: c('#FFFFFF') },
    selection: { active: c('#D9775724'), normal: c('#D9775714') },
  },
  editor: {
    bg: c('#FAF9F5'),
    fg: c('#242320'),
    line: c('#F2EFE8'),
    indentGuide: { normal: c('#DFDBD088'), active: c('#C6613F66') },
    lineNumber: { normal: c('#A6A195'), active: c('#C6613F') },
    selection: { active: c('#D9775736'), inactive: c('#D977571E') },
    findMatch: { active: c('#D9775755'), inactive: c('#E3B77844') },
  },
  syntax: {
    tag: c('#55B4D4'),
    func: c('#EBA400'),
    entity: c('#22A4E6'),
    string: c('#86B300'),
    regexp: c('#4CBF99'),
    markup: c('#F07171'),
    keyword: c('#FA8532'),
    special: c('#E59645'),
    comment: c('#ADAEB1'),
    constant: c('#A37ACC'),
    operator: c('#F2A191'),
  },
  vcs: {
    added: c('#6CBF43'),
    modified: c('#478ACC'),
    removed: c('#FF7383'),
  },
};

export const mirage = {
  common: {
    accent: { tint: c('#D97757'), on: c('#1A1917') },
    error: c('#E06C65'),
  },
  surface: {
    sunk: c('#1E1D1B'),
  },
  ui: {
    bg: c('#22211F'),
    fg: c('#9A958A'),
    line: c('#353430'),
    panel: { bg: c('#2B2A27'), shadow: c('#141311AA') },
    popup: { bg: c('#2D2C28') },
    selection: { active: c('#D977572B'), normal: c('#D9775718') },
  },
  editor: {
    bg: c('#262624'),
    fg: c('#ECE9E2'),
    line: c('#2F2E2B'),
    indentGuide: { normal: c('#3D3B3688'), active: c('#D9775777') },
    lineNumber: { normal: c('#6E6A61'), active: c('#D97757') },
    selection: { active: c('#D9775740'), inactive: c('#D9775724') },
    findMatch: { active: c('#D9775766'), inactive: c('#E3B77838') },
  },
  syntax: {
    tag: c('#5CCFE6'),
    func: c('#FFCD66'),
    entity: c('#73D0FF'),
    string: c('#D5FF80'),
    regexp: c('#95E6CB'),
    markup: c('#F28779'),
    keyword: c('#FFA659'),
    special: c('#D9BE98'),
    comment: c('#6E7C8F'),
    constant: c('#DFBFFF'),
    operator: c('#F29E74'),
  },
  vcs: {
    added: c('#87D96C'),
    modified: c('#80BFFF'),
    removed: c('#F27983'),
  },
};

export const dark = {
  common: {
    accent: { tint: c('#D97757'), on: c('#151412') },
    error: c('#E06C65'),
  },
  surface: {
    sunk: c('#121110'),
  },
  ui: {
    bg: c('#161513'),
    fg: c('#8E897F'),
    line: c('#2A2824'),
    panel: { bg: c('#1F1E1C'), shadow: c('#0A0908CC') },
    popup: { bg: c('#242320') },
    selection: { active: c('#D977572B'), normal: c('#D9775716') },
  },
  editor: {
    bg: c('#1B1A18'),
    fg: c('#ECE9E2'),
    line: c('#242320'),
    indentGuide: { normal: c('#32302B88'), active: c('#D9775777') },
    lineNumber: { normal: c('#635F56'), active: c('#D97757') },
    selection: { active: c('#D9775740'), inactive: c('#D9775724') },
    findMatch: { active: c('#D9775766'), inactive: c('#E3B77833') },
  },
  syntax: {
    tag: c('#39BAE6'),
    func: c('#FFB454'),
    entity: c('#59C2FF'),
    string: c('#AAD94C'),
    regexp: c('#95E6CB'),
    markup: c('#F07178'),
    keyword: c('#FF8F40'),
    special: c('#E6C08A'),
    comment: c('#5A6673'),
    constant: c('#D2A6FF'),
    operator: c('#F29668'),
  },
  vcs: {
    added: c('#70BF56'),
    modified: c('#73B8FF'),
    removed: c('#F26D78'),
  },
};
