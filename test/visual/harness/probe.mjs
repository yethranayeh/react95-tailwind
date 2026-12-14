// The computed-style surface: one synchronous read per frame per stage, then a
// flattened record per case and a documented normalisation applied to both sides.
//
// The probe is a pure read: it calls getComputedStyle and getBoundingClientRect and
// nothing else. No DOM mutation, no forced style, no focus change, so reading the
// reference cannot move the reference numbers.
//
// Two things could hide a difference here, and both are written down in code:
// the layer flattening (react95 paints the bevel on ::before and the focus ring on
// ::after, the fork paints both on the element) and the normalisation rules.

// Every property read on each of the three layers (element, ::before, ::after).
// `top` and `left` are read but are not part of the flattened record: none of the
// documented element-level, bevel and focus key lists include them, so a difference
// there shows up on the pixel surface only. They stay in the raw read so a future
// layer rule has them. `borderRadius` is compared, on the bevel layer.
export const LAYER_PROPERTIES = [
  'display',
  'position',
  'boxSizing',
  'width',
  'height',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderRadius',
  'boxShadow',
  'outlineStyle',
  'outlineWidth',
  'outlineColor',
  'outlineOffset',
  'color',
  'backgroundColor',
  'backgroundImage',
  'backgroundSize',
  'backgroundPosition',
  'fontSize',
  'fontFamily',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'textShadow',
  'verticalAlign',
  'overflow',
  'cursor',
  'opacity',
  'textDecorationLine',
  'textTransform',
  'content',
  'top',
  'left',
];

// Element-level keys of the flattened record. This is the documented list from the
// design record (section 7): everything that describes the subject box itself.
export const ELEMENT_KEYS = [
  'display',
  'position',
  'boxSizing',
  'width',
  'height',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'fontSize',
  'fontFamily',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'textShadow',
  'textDecorationLine',
  'textTransform',
  'verticalAlign',
  'overflow',
  'cursor',
  'opacity',
  'color',
  'backgroundColor',
  'backgroundImage',
  'backgroundSize',
  'backgroundPosition',
];

// The bevel layer: react95 draws the Frame/Button borders, the radius and the shadow
// on ::before, so all of them are read from the same layer as the borders.
export const BEVEL_PROPERTIES = [
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderRadius',
  'boxShadow',
];

// The focus layer: react95 draws the focus ring as an outline on ::after.
export const FOCUS_PROPERTIES = ['outlineStyle', 'outlineWidth', 'outlineColor', 'outlineOffset'];

// `bevelLayer` and `focusLayer` record which layer the flattened values came from.
// They are recorded for debugging and NEVER compared: which layer a difference lives
// on is expected to differ between the two sides, and the pixel gate is what proves
// that moving a layer did not change what is painted.
export const UNCOMPARED_KEYS = new Set(['bevelLayer', 'focusLayer']);

const round2 = (value) => Math.round(value * 100) / 100;

const collapse = (text) => String(text ?? '').replaceAll(/\s+/g, ' ').trim();

// Read every case of the current stage in one round trip. The read happens in the
// subject's resting state: focusing is a state change, so it belongs to the pixel
// surface (which focuses each side exactly as capture.mjs does), not here.
export async function readProbes(frame, caseIds) {
  return frame.evaluate(
    ({ ids, properties }) => {
      const readLayer = (style) => {
        const values = {};
        for (const property of properties) {
          values[property] = style[property];
        }
        return values;
      };
      const records = {};
      for (const id of ids) {
        const cell = document.querySelector(`[data-case="${id}"]`);
        if (!cell) throw new Error(`no case cell for ${id}`);
        const element = cell.querySelector('[data-subject]');
        if (!element) throw new Error(`no subject element in ${id}`);
        const rect = element.getBoundingClientRect();
        const cellRect = cell.getBoundingClientRect();
        records[id] = {
          element: readLayer(getComputedStyle(element)),
          before: readLayer(getComputedStyle(element, '::before')),
          after: readLayer(getComputedStyle(element, '::after')),
          rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
          cellRect: { x: cellRect.x, y: cellRect.y, width: cellRect.width, height: cellRect.height },
          text: (element.textContent ?? '').replaceAll(/\s+/g, ' ').trim(),
          focusVisible: element.matches(':focus-visible'),
        };
      }
      return records;
    },
    { ids: caseIds, properties: LAYER_PROPERTIES }
  );
}

// Flatten the three layers into one record per case.
//
// Bevel: the element wins when its own top border is painted (`border-top-width` is
// not `0px`), otherwise ::before does. That is what makes the fork (borders on the
// element) and react95 (borders on ::before) comparable without reporting every
// button as different.
//
// Focus: the element wins when its own outline is painted (`outline-style` is not
// `none`), otherwise ::after does.
//
// `bevelLayer` and `focusLayer` record which layer was used, for debugging. They are
// deliberately NOT compared: they are expected to differ between the two sides, and
// the pixel gate is what proves the layer move did not change what is painted.
export function flattenProbe(raw, cellRect = raw.cellRect) {
  const bevelLayer = raw.element.borderTopWidth !== '0px' ? 'element' : '::before';
  const bevel = bevelLayer === 'element' ? raw.element : raw.before;
  const focusLayer = raw.element.outlineStyle !== 'none' ? 'element' : '::after';
  const focus = focusLayer === 'element' ? raw.element : raw.after;

  const record = {};
  for (const key of ELEMENT_KEYS) {
    record[key] = raw.element[key];
  }
  for (const key of BEVEL_PROPERTIES) {
    record[`bevel.${key}`] = bevel[key];
  }
  for (const key of FOCUS_PROPERTIES) {
    record[`focus.${key}`] = focus[key];
  }
  record.text = raw.text;

  // Geometry is relative to the case cell, so the two documents' absolute page
  // offsets do not enter the comparison. A cell padding of 16 yields x = 16 at the
  // content origin. Rounded to 2 decimals: a sub-0.01px difference is below the
  // pixel gate's resolution and would otherwise be float noise.
  record['geometry.width'] = round2(raw.rect.width);
  record['geometry.height'] = round2(raw.rect.height);
  record['geometry.x'] = round2(raw.rect.x - cellRect.x);
  record['geometry.y'] = round2(raw.rect.y - cellRect.y);

  record.bevelLayer = bevelLayer;
  record.focusLayer = focusLayer;
  return record;
}

// The flattened, normalised record of every case in one raw read: the fold the check
// compares on and the self-test compares between two sessions. One code path, so a
// record the self-test approves is the record the gate judges.
export function flattenProbes(rawRecords, caseIds) {
  const flat = {};
  for (const id of caseIds) flat[id] = normalise(flattenProbe(rawRecords[id]));
  return flat;
}

// ---------------------------------------------------------------------------
// Normalisation. Applied to BOTH sides before comparison. Each rule could hide a
// difference, so each one is named in the report legend as well.

// Colour-valued keys, where `transparent` and `rgba(0, 0, 0, 0)` are the same colour
// written two ways. What this could hide: a colour that only *looks* equivalent
// because the spelling differs -- the pixel gate is what catches real paint changes.
const COLOUR_KEYS = new Set([
  'color',
  'backgroundColor',
  'textShadow',
  'boxShadow',
  'focus.outlineColor',
  'bevel.borderTopColor',
  'bevel.borderRightColor',
  'bevel.borderBottomColor',
  'bevel.borderLeftColor',
]);

// Keys compared as an unordered set of top-level layers. What this could hide: a
// paint-order difference between overlapping layers.
const UNORDERED_LAYER_KEYS = new Set(['boxShadow', 'backgroundImage']);

// Keys where `none` and the empty string are the same "paints nothing". What this
// could hide: a value one side spells `none` and the other leaves unset while
// computing to something else.
const NONE_IS_EMPTY_KEYS = new Set(['boxShadow', 'backgroundImage', 'content', 'textDecorationLine']);

// Split on top-level commas only: colours and gradients contain commas inside
// parentheses (`rgba(0, 0, 0, 0)`, `linear-gradient(...)`), and splitting those would
// turn one layer into several.
export function splitLayers(value) {
  const layers = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (const character of value) {
    if (quote) {
      current += character;
      if (character === quote) quote = null;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      current += character;
      continue;
    }
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === ',' && depth === 0) {
      layers.push(current);
      current = '';
      continue;
    }
    current += character;
  }
  layers.push(current);
  return layers.map((layer) => layer.trim()).filter((layer) => layer.length > 0);
}

// Sorted so that `a, b` and `b, a` compare equal; deterministic order so the report
// and the exception file are stable across runs.
export function sortLayerValue(value) {
  const layers = splitLayers(value);
  layers.sort();
  return layers.join(', ');
}

function normaliseValue(key, value) {
  // Geometry values are numbers, not strings: leave them alone.
  if (typeof value !== 'string') return value;

  // 1. Collapse whitespace runs to one space and trim. What this could hide: a real
  // text-layout difference, not only the markup's whitespace difference.
  let result = value.replaceAll(/\s+/g, ' ').trim();

  // 2. transparent === rgba(0, 0, 0, 0) for colour-valued keys.
  if (COLOUR_KEYS.has(key)) {
    result = result.replaceAll(/\btransparent\b/g, 'rgba(0, 0, 0, 0)');
  }

  // 3. box-shadow and background-image are unordered sets of top-level layers.
  if (UNORDERED_LAYER_KEYS.has(key)) {
    result = sortLayerValue(result);
  }

  // 4. none === '' for the "paints nothing" keys.
  if (NONE_IS_EMPTY_KEYS.has(key) && result === 'none') {
    result = '';
  }

  // fontFamily: lowercase and strip single/double quotes, so `'ms_sans_serif', sans-serif`
  // and `ms_sans_serif, sans-serif` are the same family list. What this could hide: a
  // quoted family name that is not the same family -- the font assertion in the
  // capture rig is what keeps the faces honest.
  if (key === 'fontFamily') {
    result = result.replaceAll(/["']/g, '').toLowerCase();
  }

  // Numeric strings (px values) are left as-is and compared as strings.
  return result;
}

// The four keys that describe the focus ring. They are all read from the same layer
// (see flattenProbe), so they are normalised together.
const FOCUS_KEYS = ['focus.outlineStyle', 'focus.outlineWidth', 'focus.outlineColor', 'focus.outlineOffset'];

// An outline with `outline-style: none` paints nothing, so its width, colour and
// offset cannot matter: they are computed values with no paint behind them.
// `outline-color` defaults to `currentColor`, which is why leaving it compared makes
// every case differ whenever the text colour differs -- noise that buries the cases
// where the ring itself really differs. So when the chosen layer's style is `none`,
// all four focus keys normalise to `none`. What this could hide: an outline that one
// side disables while the other paints it -- impossible here, because `outline-style`
// is one of the four keys, so the two sides only collapse when both paint nothing.
const OUTLINE_NONE = 'none';

// The same argument for the bevel's four sides: a border with `0px` width paints
// nothing, so its style and colour are computed values with no paint behind them. When
// all four `bevel.border*Width` values are `0px`, the four styles normalise to `none`
// and the four colours to `rgba(0, 0, 0, 0)`. The widths stay compared, so a border that
// starts painting still fails on `bevel.border*Width`, and a painted border still fails on
// its style and colour, because then not every width is `0px` and this rule does not run.
//
// What it exists for: the fork ships Tailwind's preflight, `border: 0 solid` on every
// element and pseudo-element, while the reference's own reset lists elements only. A
// subject with no bevel of its own is read on `::before`, which is `border-style: none` in
// the reference (the initial value) and `solid` in the fork -- a difference between the two
// resets, not between the two components, and unpaintable either way.
const BEVEL_SIDES = ['Top', 'Right', 'Bottom', 'Left'];
const BEVEL_WIDTH_KEYS = BEVEL_SIDES.map((side) => `bevel.border${side}Width`);
const BEVEL_STYLE_KEYS = BEVEL_SIDES.map((side) => `bevel.border${side}Style`);
const BEVEL_COLOUR_KEYS = BEVEL_SIDES.map((side) => `bevel.border${side}Color`);
const ZERO_WIDTH = '0px';
const NO_PAINT_STYLE = 'none';
const NO_PAINT_COLOUR = 'rgba(0, 0, 0, 0)';

export function normalise(record) {
  const normalised = {};
  for (const key of Object.keys(record).sort()) {
    normalised[key] = normaliseValue(key, record[key]);
  }

  // Applied to the flattened, already chosen focus layer: both sides collapse only
  // when each side's own focus layer paints no outline.
  if (normalised['focus.outlineStyle'] === OUTLINE_NONE) {
    for (const key of FOCUS_KEYS) {
      normalised[key] = OUTLINE_NONE;
    }
  }

  // Applied to the flattened, already chosen bevel layer, and only when all four widths
  // are zero: one painted side keeps the whole border compared.
  if (BEVEL_WIDTH_KEYS.every((key) => normalised[key] === ZERO_WIDTH)) {
    for (const key of BEVEL_STYLE_KEYS) {
      normalised[key] = NO_PAINT_STYLE;
    }
    for (const key of BEVEL_COLOUR_KEYS) {
      normalised[key] = NO_PAINT_COLOUR;
    }
  }

  return normalised;
}
