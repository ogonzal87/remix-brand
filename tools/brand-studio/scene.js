'use strict';

// Codex writes numbers and roles, never code. Only the following properties are addressable.
const sceneLimits = {
  type: { size: [45, 110], weight: [150, 950], tracking: [-80, 200], leading: [70, 150], indent: [-60, 60] },
  art: { scale: [40, 180], angle: [-360, 360], x: [-50, 50], y: [-50, 50], width: [40, 180], height: [40, 180] },
  layer: { copies: [1, 80], dx: [-200, 200], dy: [-200, 200], turn: [-360, 360],
    taper: [1, 300], angle: [-360, 360], stroke: [0, 30], opacity: [0, 100] },
};
const scenePhotos = ['landscape', 'motion', 'building'];
const sceneKinds = ['box', 'oval', 'triangle', 'curve', 'initial', ...scenePhotos];
const within = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

function binding(target, count) {
  if (typeof target !== 'string' || !/^(type|art|[0-4])\.[a-z]+$/.test(target)) return;
  const [group, prop] = target.split('.');
  if (Number(group) >= count) return;
  const allowed = sceneLimits[Number.isInteger(+group) ? 'layer' : group];
  if (Object.hasOwn(allowed, prop)) return { group, prop, range: allowed[prop] };
}

function validScene(route) {
  const tuple = (v, n, lo, hi) => Array.isArray(v) && v.length === n && v.every(x => within(x, lo, hi));
  const box = v => tuple(v, 4, -150, 250) && v[2] > 0 && v[3] > 0;
  const slot = v => tuple(v, 3, 0, 100) && v[2] > 0;
  const swatch = n => within(n, 0, 4);
  const validProps = (obj, group) => Object.entries(sceneLimits[group])
    .every(([k, range]) => k === 'size' || within(obj[k], ...range));
  const { typography, layers, dials, frames } = route;
  if (!typography || !['sans','serif','italic','mixed','mono'].includes(typography.face) ||
      !['original','upper','lower'].includes(typography.casing) || !validProps(typography, 'type')) return false;
  if (!Array.isArray(frames) || frames.length !== formats.length ||
      !frames.every(f => f && swatch(f.background) && swatch(f.text) &&
        ['left','right','center'].includes(f.align) && tuple(f.art, 4, -150, 250) && f.art[2] >= 0 && f.art[3] >= 0 && slot(f.brand) && slot(f.detail) &&
        box(f.title) && tuple(f.title, 4, 0, 100))) return false;
  if (!Array.isArray(layers) || !within(layers.length, 1, 5) ||
      !layers.every(l => l && sceneKinds.includes(l.kind) && box(l.box) && swatch(l.start) &&
        swatch(l.end) && validProps(l, 'layer'))) return false;
  const targets = new Set();
  return Array.isArray(dials) && within(dials.length, 2, 4) && dials.every(dial =>
    dial && typeof dial.name === 'string' && dial.name.trim() && dial.name.length <= 32 &&
    typeof dial.hint === 'string' && dial.hint.trim() && dial.hint.length <= 240 &&
    within(dial.initial, 0, 100) && Array.isArray(dial.effects) && within(dial.effects.length, 1, 3) &&
    dial.effects.every(e => {
      const spec = e && binding(e.target, layers.length);
      if (!spec || targets.has(e.target) || !within(e.low, -360, 950) ||
          !within(e.high, -360, 950)) return false;
      targets.add(e.target);
      const [min, max] = spec.range;
      return Math.max(min, Math.min(max, e.low)) !== Math.max(min, Math.min(max, e.high));
    }));
}

// Discard invalid controls from a new model response without inventing settings or
// weakening validation of files a user imports. One bad reading needn't lose the rest.
function prepareStudy(result) {
  const directions = [];
  for (const route of result.directions) {
    const targets = new Set();
    const dials = [];
    for (const dial of route.dials) {
      const effects = [];
      for (const effect of dial.effects) {
        const { target, low, high } = effect;
        const spec = binding(target, route.layers.length);
        if (!spec || targets.has(target)) continue;
        const [min, max] = spec.range;
        const cap = v => Math.max(min, Math.min(max, v));
        if (cap(low) === cap(high)) continue;
        const layer = route.layers[spec.group];
        if (layer && scenePhotos.includes(layer.kind) && spec.prop === 'stroke') continue;
        effects.push({ target, low: cap(low), high: cap(high) });
        targets.add(target);
      }
      if (effects.length) dials.push({ ...dial, effects });
    }
    // A zero-sized art field is a valid typographic composition. The graphics stay hidden.
    const adjusted = { ...route, dials };
    if (validScene(adjusted)) directions.push(adjusted);
  }
  const study = { ...result, selected: 0, directions };
  if (!validStudy(study)) throw Error('No usable layouts and controls came back. Please retry.');
  return study;
}

// Resolve all controls from the untouched design so scrubbing never accumulates drift.
function resolveScene(route, values) {
  const type = { ...route.typography, size: 100 };
  const art = { scale: 100, angle: 0, x: 0, y: 0, width: 100, height: 100 };
  const layers = route.layers.map(layer => ({ ...layer }));
  route.dials.forEach((dial, i) => {
    for (const { target, low, high } of dial.effects) {
      const { group, prop, range: [min, max] } = binding(target, layers.length);
      const item = group === 'art' ? art : group === 'type' ? type : layers[+group];
      const value = Math.max(min, Math.min(max, low + (high - low) * values[i] / 100));
      item[prop] = prop === 'copies' ? Math.round(value) : value;
    }
  });
  return { type, art, layers };
}

function paintLayer(c, layer, d, shape, width, height) {
  const { kind, box, start, end, opacity, stroke, copies, dx, dy, angle, turn, taper } = layer;
  const [x, y, w, h] = box;
  const photo = scenePhotos.indexOf(kind);
  const ink = d.palette[start], finish = d.palette[end];
  const img = photo < 0 ? null : images.get(d.photos[photo] || SAMPLE.photos[photo]);
  c.save();
  c.globalAlpha = opacity / 100;
  for (let i = 0; i < copies; i++) {
    const t = copies === 1 ? 0 : i / (copies - 1);
    const scale = (1 + (taper / 100 - 1) * t) / 100;
    const a = w * width * scale, b = h * height * scale;
    c.save();
    c.translate((x + w / 2 + dx * t) * width / 100, (y + h / 2 + dy * t) * height / 100);
    c.rotate((angle + turn * t) * Math.PI / 180);
    c.translate(-a / 2, -b / 2);
    let color = blend(ink, finish, t);
    if (copies === 1 && start !== end) {
      color = c.createLinearGradient(0, 0, a, b);
      color.addColorStop(0, ink);
      color.addColorStop(1, finish);
    }
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = Math.max(0.25, stroke * width / 1000);
    c.lineJoin = 'round';
    if (img) {
      const ratio = Math.max(a / img.naturalWidth, b / img.naturalHeight);
      const u = a / ratio, v = b / ratio;
      c.drawImage(img, (img.naturalWidth - u) / 2, (img.naturalHeight - v) / 2, u, v, 0, 0, a, b);
      // A photographic layer can take the direction's palette as a duotone wash.
      c.globalAlpha *= 0.45;
      c.fillRect(0, 0, a, b);
    } else if (kind === 'initial') {
      c.font = '850 ' + b * 1.35 + 'px DM';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c[stroke ? 'strokeText' : 'fillText'](Array.from(d.study.brand)[0], a / 2, b * 0.54, a);
    } else {
      const path = new Path2D();
      if (kind === 'curve') path.addPath(shape, new DOMMatrix().scale(a / 100, b / 100));
      else if (kind === 'oval') path.ellipse(a / 2, b / 2, a / 2, b / 2, 0, 0, 2 * Math.PI);
      else if (kind === 'triangle') {
        path.moveTo(a / 2, 0);
        path.lineTo(a, b);
        path.lineTo(0, b);
        path.closePath();
      } else path.rect(0, 0, a, b);
      if (stroke) c.stroke(path);
      else c.fill(path);
    }
    c.restore();
  }
  c.restore();
}

function paintField(c, d, frame, route, scene, w, h) {
  const { art, layers } = scene;
  const [x, y, width, height] = frame.art;
  if (!width || !height) return;
  const a = width * w / 100, b = height * h / 100;
  c.save();
  c.translate(x * w / 100, y * h / 100);
  c.beginPath();
  c.rect(0, 0, a, b);
  c.clip();
  c.translate(a * (0.5 + art.x / 100), b * (0.5 + art.y / 100));
  c.rotate(art.angle * Math.PI / 180);
  c.scale(art.width * art.scale / 10000, art.height * art.scale / 10000);
  c.translate(-a / 2, -b / 2);
  const path = motifPath(route.shape);
  layers.forEach(layer => paintLayer(c, layer, d, path, a, b));
  c.restore();
}

function sceneFont(c, style, line, size) {
  const face = style.face === 'mixed' ? line ? 'italic' : 'sans' : style.face;
  const serif = face === 'italic' || face === 'serif';
  const family = serif ? 'SerifArt' : face === 'mono' ? 'monospace' : 'DM';
  c.font = (face === 'italic' ? 'italic ' : '') + (serif ? 400 : Math.round(style.weight)) +
    ' ' + size + 'px ' + family;
  c.letterSpacing = (style.tracking * size / 1000) + 'px';
  c.wordSpacing = Math.max(0, -style.tracking * size / 700) + 'px';
  return serif;
}

// Fit the pair together. An edit to one line should not give the two lines unrelated sizes.
function sceneTitle(c, text, frame, style, w, h) {
  const [x, y, width, height] = frame.title;
  const left = Math.min(96, Math.max(2, x)) * w / 100;
  const top = Math.min(96, Math.max(2, y)) * h / 100;
  const bw = Math.min(width * w / 100, w * 0.98 - left);
  const bh = Math.min(height * h / 100, h * 0.98 - top);
  const indent = style.indent * bw / 100;
  const lines = splitHeadline(style.casing === 'upper' ? text.toUpperCase() :
    style.casing === 'lower' ? text.toLowerCase() : text).filter(Boolean);
  const metrics = lines.map((line, i) => {
    sceneFont(c, style, i, 100);
    return c.measureText(line);
  });
  const rise = metrics[0].actualBoundingBoxAscent;
  const fall = metrics[metrics.length - 1].actualBoundingBoxDescent;
  const lineHeight = style.leading * (lines.length - 1) + rise + fall;
  const available = bw - Math.abs(indent);
  const fit = Math.min(bh / Math.max(1, lineHeight), ...metrics.map(m => available / Math.max(1, m.width)));
  const scale = fit * style.size / 100;
  const start = top + (bh - scale * lineHeight) / 2 + scale * rise;
  const origin = left + Math.max(0, -indent) + (frame.align === 'center' ? available / 2 :
    frame.align === 'right' ? available : 0);
  c.textAlign = frame.align;
  c.textBaseline = 'alphabetic';
  lines.forEach((line, i) => {
    const serif = sceneFont(c, style, i, scale * 100);
    const px = origin + i * indent, py = start + scale * i * style.leading;
    c.fillText(line, px, py);
    if (serif && style.weight > 300) {
      c.strokeStyle = c.fillStyle;
      c.lineJoin = 'round';
      c.lineWidth = (style.weight - 300) * 0.005 * scale;
      c.strokeText(line, px, py);
    }
  });
}

function sceneLabel(c, text, slot, align, brand, w, h) {
  const [x, center, width] = slot;
  const left = Math.min(95, Math.max(x, 2)) * w / 100;
  const room = Math.min(width * w / 100, w * 0.98 - left);
  const px = left + (align === 'left' ? 0 : align === 'center' ? room / 2 : room);
  const py = Math.max(4, Math.min(center, 96)) * h / 100;
  const size = Math.min(w, h) * (brand ? 0.056 : 0.039);
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.wordSpacing = '0px';
  c.letterSpacing = (brand ? -0.035 * size : 0) + 'px';
  const weight = brand ? '810 ' : '550 ';
  c.font = weight + size + 'px DM';
  const extent = c.measureText(text).width;
  if (extent > room) c.font = weight + size * room / extent + 'px DM';
  c.fillText(text, px, py, room);
}

// Model-authored fields may bleed under text. Ease back the art at a shared edge
// without moving the text when a user turns a dial or changes the headline.
function protectCopy(c, frame, w, h, color, photographic) {
  const [x, y, width, height] = frame.art;
  if (!width || !height) return;
  const [tx, ty, tw, th] = frame.title;
  const fades = [];
  if (photographic && ty < y + height && ty + th > y) {
    if (tx < x && tx + tw > x) fades.push([x, 0, tx + tw + 8, 0]);
    else if (tx + tw > x + width && tx < x + width) fades.push([x + width, 0, tx - 8, 0]);
  }
  for (const [left, center, size] of [frame.detail, frame.brand]) {
    if (left + size <= x || left >= x + width || center < y || center > y + height) continue;
    if (center > 76) fades.push([0, center + 2, 0, center - 15]);
    else if (center < 24) fades.push([0, center - 2, 0, center + 15]);
  }
  for (const [x0, y0, x1, y1] of fades) {
    const shade = c.createLinearGradient(w * x0 / 100, h * y0 / 100, w * x1 / 100, h * y1 / 100);
    shade.addColorStop(0, color + 'cb');
    shade.addColorStop(1, color + '00');
    c.fillStyle = shade;
    c.fillRect(x * w / 100, y * h / 100, width * w / 100, height * h / 100);
  }
}

function renderScene(c, d, id, w, h) {
  const route = d.study.directions[d.study.selected];
  const frame = route.frames[id], copy = d.study.copy[id];
  const scene = resolveScene(route, d.values);
  const bg = d.palette[frame.background], fg = d.palette[frame.text];
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  paintField(c, d, frame, route, scene, w, h);
  protectCopy(c, frame, w, h, bg, scene.layers.some(l => scenePhotos.includes(l.kind)));
  c.fillStyle = fg === bg ? (dark(bg) ? '#fff' : '#111') : fg;
  sceneTitle(c, copy.title, frame, scene.type, w, h);
  sceneLabel(c, d.study.brand, frame.brand, frame.align, true, w, h);
  sceneLabel(c, copy.detail, frame.detail, frame.align, false, w, h);
}

function controlsFor(d) {
  const dialSet = d.study?.directions[d.study.selected].dials;
  if (dialSet) return dialSet.map(dial => [dial.name, dial.hint]);
  return d.study ? studyKnobs : knobs;
}

function defaultLevels(route) {
  return route.dials ? route.dials.map(d => d.initial) : route.values.slice();
}
