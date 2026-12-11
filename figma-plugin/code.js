figma.showUI(__html__, { width: 440, height: 360 });

const FONT_STYLE_BY_WEIGHT = { 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold' };
const INK = { r: 0.1, g: 0.1, b: 0.1 };
const MUTED = { r: 0.42, g: 0.42, b: 0.42 };
const PAGE_BG = { r: 0.97, g: 0.97, b: 0.98 };
const ACCENT = { r: 0.8, g: 0.85, b: 0.92 };

figma.ui.onmessage = async (msg) => {
  if (msg.type !== 'build') return;
  try {
    const pkg = JSON.parse(msg.text);
    if (pkg.format !== 'ux-lens-design') throw new Error('This is not a UX Lens design export.');
    const summary = await buildDesignSystem(pkg);
    figma.notify(summary);
    figma.ui.postMessage({ text: summary });
  } catch (err) {
    figma.ui.postMessage({ text: 'Could not build: ' + (err && err.message ? err.message : String(err)) });
  }
};

function toNumber(value) {
  const n = parseFloat(String(value));
  return isNaN(n) ? null : n;
}

function cleanName(name) {
  return String(name || '').replace(/\/+/g, '-').trim() || 'Unnamed';
}

function familyOf(primary) {
  return String(primary || 'Inter').split(',')[0].trim() || 'Inter';
}

function hexToRgb(hex) {
  let h = String(hex || '').trim().replace('#', '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

const loadedFonts = {};
async function loadFont(family, style) {
  const key = family + '/' + style;
  if (loadedFonts[key]) return loadedFonts[key];
  let font = { family, style };
  try {
    await figma.loadFontAsync(font);
  } catch (e) {
    font = { family: 'Inter', style: 'Regular' };
    await figma.loadFontAsync(font);
  }
  loadedFonts[key] = font;
  return font;
}

function frame(parent, name, opts) {
  const f = figma.createFrame();
  f.name = name;
  parent.appendChild(f);
  f.layoutMode = opts.layoutMode || 'VERTICAL';
  f.itemSpacing = opts.gap === undefined ? 16 : opts.gap;
  const pad = opts.pad || 0;
  f.paddingTop = pad;
  f.paddingBottom = pad;
  f.paddingLeft = pad;
  f.paddingRight = pad;
  f.fills = opts.fill ? [{ type: 'SOLID', color: opts.fill }] : [];
  f.resize(opts.width || 10, 10);
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = opts.width ? 'FIXED' : 'AUTO';
  return f;
}

function label(parent, chars, font, size, color, width) {
  const t = figma.createText();
  t.fontName = font;
  t.fontSize = size;
  t.fills = [{ type: 'SOLID', color: color || INK }];
  t.characters = String(chars || '');
  parent.appendChild(t);
  if (width) {
    t.textAutoResize = 'HEIGHT';
    t.resize(width, t.height);
  }
  return t;
}

function bindFill(node, rgb, variable) {
  let paint = { type: 'SOLID', color: rgb };
  try {
    paint = figma.variables.setBoundVariableForPaint(paint, 'color', variable);
  } catch (e) {
    // Fall back to a plain fill when variable binding isn't available.
  }
  node.fills = [paint];
}

function applyLineHeight(style, raw) {
  const text = String(raw || '').trim();
  const n = parseFloat(text);
  if (isNaN(n)) return;
  if (/px$/i.test(text) || n > 5) {
    style.lineHeight = { value: n, unit: 'PIXELS' };
  } else {
    style.lineHeight = { value: n * 100, unit: 'PERCENT' };
  }
}

async function buildDesignSystem(pkg) {
  const family = familyOf(pkg.typography && pkg.typography.fontFamily && pkg.typography.fontFamily.primary);
  const regular = await loadFont(family, 'Regular');
  const bold = await loadFont(family, 'Bold');
  const skipped = [];

  const page = figma.createPage();
  page.name = 'UX Lens: ' + (pkg.name || 'Design System');
  await figma.setCurrentPageAsync(page);

  const collection = figma.variables.createVariableCollection('UX Lens Tokens');
  const modeId = collection.defaultModeId;

  const colorGroups = [
    ['Primary', pkg.colors && pkg.colors.primary],
    ['Neutral', pkg.colors && pkg.colors.neutral],
    ['Semantic', pkg.colors && pkg.colors.semantic],
  ];
  const colors = [];
  for (const [group, list] of colorGroups) {
    for (const c of list || []) {
      const rgb = hexToRgb(c.hex);
      if (!rgb) {
        skipped.push(c.name);
        continue;
      }
      const variable = figma.variables.createVariable('Color/' + group + '/' + cleanName(c.name), collection, 'COLOR');
      variable.setValueForMode(modeId, { r: rgb.r, g: rgb.g, b: rgb.b, a: 1 });
      colors.push({ group, name: c.name, hex: c.hex, usage: c.usage, rgb, variable });
    }
  }

  const spacing = [];
  for (const s of (pkg.spacing && pkg.spacing.scale) || []) {
    const value = toNumber(s.value);
    if (value === null) {
      skipped.push(s.name);
      continue;
    }
    const variable = figma.variables.createVariable('Spacing/' + cleanName(s.name), collection, 'FLOAT');
    variable.setValueForMode(modeId, value);
    spacing.push({ name: s.name, value, usage: s.usage });
  }

  const textStyles = [];
  for (const s of (pkg.typography && pkg.typography.scales) || []) {
    const weight = parseInt(s.fontWeight, 10) || 400;
    const font = await loadFont(family, FONT_STYLE_BY_WEIGHT[weight] || 'Regular');
    const style = figma.createTextStyle();
    style.name = 'Typography/' + cleanName(s.name);
    style.fontName = font;
    const size = toNumber(s.fontSize);
    if (size !== null) style.fontSize = size;
    applyLineHeight(style, s.lineHeight);
    textStyles.push({ name: s.name, size, weight, usage: s.usage, style });
  }

  const root = frame(page, 'UX Lens Design System', { width: 1280, pad: 80, gap: 80, fill: PAGE_BG });

  const overview = frame(root, 'Overview', { width: 1120, gap: 16 });
  label(overview, 'Design System', bold, 40, INK, 1120);
  label(overview, pkg.overview || '', regular, 16, MUTED, 1120);

  if (colors.length > 0) {
    const section = frame(root, 'Colors', { width: 1120, gap: 24 });
    label(section, 'Colors', bold, 28, INK, 1120);
    const row = frame(section, 'Swatches', { layoutMode: 'HORIZONTAL', gap: 16 });
    for (const c of colors) {
      const card = frame(row, c.name, { width: 96, gap: 6 });
      const swatch = figma.createRectangle();
      swatch.name = 'Swatch';
      swatch.resize(96, 64);
      swatch.cornerRadius = 8;
      card.appendChild(swatch);
      bindFill(swatch, c.rgb, c.variable);
      label(card, c.name, bold, 12, INK, 96);
      label(card, c.hex, regular, 11, MUTED, 96);
      label(card, c.usage, regular, 10, MUTED, 96);
    }
  }

  if (textStyles.length > 0) {
    const section = frame(root, 'Typography', { width: 1120, gap: 24 });
    label(section, 'Typography', bold, 28, INK, 1120);
    for (const t of textStyles) {
      const row = frame(section, t.name, { width: 1120, gap: 4 });
      const sample = figma.createText();
      sample.fontName = regular;
      sample.characters = 'Aa Credit risk overview';
      sample.textStyleId = t.style.id;
      row.appendChild(sample);
      const meta = [t.name, t.size !== null ? t.size + 'px' : null, t.weight, t.usage].filter(Boolean).join(' · ');
      label(row, meta, regular, 11, MUTED, 1120);
    }
  }

  if (spacing.length > 0) {
    const section = frame(root, 'Spacing', { width: 1120, gap: 16 });
    label(section, 'Spacing', bold, 28, INK, 1120);
    for (const s of spacing) {
      const row = frame(section, s.name, { layoutMode: 'HORIZONTAL', gap: 16 });
      const bar = figma.createRectangle();
      bar.name = 'Spacing bar';
      bar.resize(Math.max(s.value, 1), 16);
      bar.fills = [{ type: 'SOLID', color: ACCENT }];
      row.appendChild(bar);
      label(row, s.name + ' · ' + s.value + 'px · ' + (s.usage || ''), regular, 12, MUTED);
    }
  }

  const components = pkg.components || [];
  if (components.length > 0) {
    const section = frame(root, 'Components', { width: 1120, gap: 24 });
    label(section, 'Components', bold, 28, INK, 1120);
    for (const c of components) {
      const card = frame(section, c.name, { width: 1120, pad: 24, gap: 8, fill: { r: 1, g: 1, b: 1 } });
      label(card, c.name, bold, 18, INK, 1072);
      label(card, c.description, regular, 14, MUTED, 1072);
      const variants = (c.variants || []).map((v) => v.name).join(', ');
      if (variants) label(card, 'Variants: ' + variants, regular, 13, INK, 1072);
      const states = (c.states || []).join(', ');
      if (states) label(card, 'States: ' + states, regular, 13, INK, 1072);
      if (c.accessibility) label(card, 'Accessibility: ' + c.accessibility, regular, 13, MUTED, 1072);
    }
  }

  if (pkg.rationale) {
    const section = frame(root, 'Rationale', { width: 1120, gap: 16 });
    label(section, 'Design Rationale', bold, 28, INK, 1120);
    if (pkg.rationale.colorChoices) label(section, 'Colors: ' + pkg.rationale.colorChoices, regular, 14, MUTED, 1120);
    if (pkg.rationale.typographyChoices) label(section, 'Typography: ' + pkg.rationale.typographyChoices, regular, 14, MUTED, 1120);
    if (pkg.rationale.spacingRationale) label(section, 'Spacing: ' + pkg.rationale.spacingRationale, regular, 14, MUTED, 1120);
  }

  figma.viewport.scrollAndZoomIntoView([root]);

  let summary = 'Created "' + page.name + '": ' + colors.length + ' colors, ' + spacing.length + ' spacing tokens, ' +
    textStyles.length + ' text styles, ' + components.length + ' components.';
  if (skipped.length > 0) summary += ' Skipped (invalid values): ' + skipped.join(', ') + '.';
  return summary;
}
