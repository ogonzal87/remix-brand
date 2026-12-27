'use strict';
// A study is data. This renderer is also used for imported files, comparisons and exports.
const studyKnobs = [
  knobs[0], knobs[1],
  ['Density', 'Number of repeated shapes'],
  ['Opening', 'Space between the center and the surrounding shapes'],
];

function validStudy(study) {
  const words = (s, n) => typeof s === 'string' && s.trim().length > 0 && s.length <= n;
  const list = (a, n, test) => Array.isArray(a) && a.length === n && a.every(test);
  const level = (n) => Number.isInteger(n) && n >= 0 && n <= 100;
  return study && words(study.brand, 36) && Array.isArray(study.directions) &&
    within(study.directions.length, 1, 3) && within(study.selected, 0, study.directions.length - 1) &&
    list(study.copy, 7, (row) => row && words(row.title, 100) && words(row.detail, 140)) &&
    study.directions.every((r) =>
      r && words(r.name, 65) && words(r.observed, 350) && words(r.rule, 350) &&
      (r.frames === undefined && r.dials === undefined
        ? [0, 1, 2].includes(r.style) && ['orbit', 'echo', 'sweep'].includes(r.layout) &&
          ['solid', 'outline'].includes(r.finish) && Number.isInteger(r.angle) && Math.abs(r.angle) <= 90 &&
          list(r.values, 4, level)
        : validScene(r)) &&
      list(r.palette, 5, (col) => typeof col === 'string' && /^#[0-9a-f]{6}$/i.test(col)) &&
      list(r.shape, 12, (point) => list(point, 2, level)));
}

function variation(d, selected) {
  const route = d.study.directions[selected];
  return { ...d, study: { ...d.study, selected }, style: route.style ?? 0,
    palette: route.palette.slice(), values: defaultLevels(route) };
}

function motifPath(shape) {
  const path = new Path2D();
  path.moveTo(...shape[0]);
  for (let i = 1; i < 12; i += 3)
    path.bezierCurveTo(...shape[i], ...shape[i + 1], ...shape[(i + 2) % 12]);
  path.closePath();
  return path;
}

// Direction buttons show only the motif, so cropped headlines never compete with it.
function routeSwatch(canvas, d) {
  const [ink, paper, accent, mid] = d.palette;
  canvas.width = canvas.height = 180;
  const c = canvas.getContext('2d');
  const front = dark(accent) ? paper : ink;
  c.fillStyle = accent;
  c.fillRect(0, 0, 180, 180);
  drawMotif(c, d, 90, 90, 73, front, blend(front, mid, 0.7));
}

// One reference-derived shape. Repeat it around a gap, nest it, or offset it along a curve.
function drawMotif(c, d, x, y, r, from, to, phase = 0, ratio = 1) {
  const route = d.study.directions[d.study.selected];
  const path = motifPath(route.shape);
  const [, weight, density, space] = d.values.map(v => v / 100);
  const solid = route.finish === 'solid';
  const count = Math.round(6 + (solid ? 23 : 41) * density);
  c.save();
  c.translate(x, y);
  c.scale(r * ratio, r);
  c.rotate(route.angle * Math.PI / 180 + phase);
  c.lineJoin = 'round';
  if (route.layout === 'echo' && solid) {
    // Clip through every layer so the opening reveals the actual photo or paper below.
    const opening = new Path2D();
    opening.rect(-3, -3, 6, 6);
    const inner = (0.06 + space * 0.65) * 0.018;
    opening.addPath(path, new DOMMatrix().rotate(0.68 * 180 / Math.PI)
      .scale(inner).translate(-50, -50));
    c.clip(opening, 'evenodd');
  }
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    c.save();
    let sx, sy;
    if (route.layout === 'orbit') {
      const gap = 0.03 + space * 0.63;
      sx = 1 - gap;
      sy = (0.45 + weight * 0.22) * (1 - space * 0.45);
      c.rotate(i * Math.PI * 2 / count);
      c.translate(gap + sx / 2, 0);
      c.rotate(0.31);
    } else if (route.layout === 'echo') {
      sx = sy = 2 * (1 - t * (0.94 - space * 0.65));
      c.rotate(t * 0.68);
    } else {
      sx = 0.57 - space * 0.34;
      sy = 1.22 - space * 0.38;
      c.translate((t - 0.5) * (1.4 + space * 0.4), Math.cos(t * 5 + 0.45) * 0.28);
      c.rotate((t - 0.5) * 1.18);
    }
    c.scale(sx / 100, sy / 100);
    c.translate(-50, -50);
    const mix = route.layout === 'echo' ? t : (1 - Math.cos(t * Math.PI * 2)) / 2;
    c.strokeStyle = c.fillStyle = blend(from, to, mix);
    if (solid) c.fill(path);
    else {
      c.lineWidth = (0.55 + weight * 1.35) * 100 / (r * Math.sqrt(sx * sy));
      c.stroke(path);
    }
    c.restore();
  }
  c.restore();
}

function splitHeadline(str) {
  const parts = str.trim().split(/\n+/);
  if (parts.length > 1) return [parts[0].trim(), parts.slice(1).join(' ').trim()];
  const words = parts[0].split(/\s+/);
  if (words.length < 2) return [words[0], ''];
  let best = 1;
  for (let i = 2; i < words.length; i++) {
    if (Math.abs(words.slice(0, i).join(' ').length - str.length / 2) <
        Math.abs(words.slice(0, best).join(' ').length - str.length / 2)) best = i;
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

function compose(c, d, id, w, h, { box, txt, photo, arrow, head, highlight, scale }) {
  const [ink, paper, accent, mid, tint] = d.palette;
  const { title, detail } = d.study.copy[id];
  const rot = (id % 3) * 0.19;
  const fill = (color) => box(0, 0, w, h, color);
  const front = dark(accent) ? paper : ink;
  const light = dark(accent) ? tint : accent;
  const label = (s, x, y, width, color, align = 'left') =>
    txt(s, x, y, 15, color, 'body', align, width, 570);
  function mark(x, y, color) {
    const path = motifPath(d.study.directions[d.study.selected].shape);
    c.save();
    c.translate(x + 11, y + 11);
    c.fillStyle = color;
    c.scale(0.145, 0.145);
    for (let i = 0; i < 5; i++) {
      c.rotate(Math.PI * 2 / 5);
      c.save();
      c.translate(-56, -92);
      c.fill(path);
      c.restore();
    }
    c.restore();
    txt(d.study.brand, x + 29, y + 19, 22, color, 'body', 'left',
      id === 2 ? 113 : w * 0.44, 775, -0.04);
  }
  function headline(x, center, max, size, color, second = color, align = 'left') {
    const [first, last] = splitHeadline(title);
    // Fit both lines together so an unexpected word doesn't destroy the hierarchy.
    const width = max * Math.min(1, 0.74 + d.values[0] * 0.0038);
    let fitted = size * scale;
    for (const [line, type] of [[first, head], [last, highlight]]) {
      c.font = (type === 'sans' ? Math.round(280 + d.values[1] * 5.75) + ' 100px DM' :
        (type === 'italic' ? 'italic ' : '') + '100px SerifArt');
      fitted = Math.min(fitted, 100 * width / Math.max(1, c.measureText(line).width));
    }
    const y = center + fitted * (last ? -0.13 : 0.34);
    txt(first, x, y, fitted / scale, color, head, align, max);
    if (last) txt(last, x, y + fitted * 0.95, fitted / scale, second, highlight, align, max);
  }
  function motif(x, y, radius, a, b, aspect = 1) {
    // Protect the copy when an unusual silhouette or a large rotation goes past the field.
    const fields = [
      [418, 0, w - 418, h], [0, 170, w, 221], [0, 0, w, 229],
      [0, 50, w, 196], [385, 0, w - 385, h], [0, 225, w, h - 225], [563, 0, w - 563, h],
    ];
    c.save();
    c.beginPath();
    c.rect(...fields[id]);
    if (id === 2) c.rect(0, 0, 172, 50);
    c.clip('evenodd');
    drawMotif(c, d, x, y, radius, a, b, rot, aspect);
    c.restore();
  }
  if (id === 0) {
    fill(ink);
    // The right half is a photographic field with a cropped instance of the mark.
    photo(0, w * 0.53, 0, w * 0.47, h, 0.46);
    motif(611, 237, 181, light, paper);
    mark(30, 24, paper);
    arrow(w - 51, 24, 19, paper);
    headline(29, h * 0.48, 366, 82, paper, light);
    label(detail, 32, h - 40, 350, paper);
    box(32, h - 73, 31, 3, light);
  } else if (id === 1) {
    fill(accent);
    mark(19, 17, front);
    arrow(w - 38, 20, 16, front);
    headline(18, 105, w - 36, 48, front);
    motif(w / 2, 280, 102, front, blend(front, mid, 0.7));
    box(19, h - 51, w - 38, 1, front);
    label(detail, 19, h - 21, w - 38, front);
  } else if (id === 2) {
    fill(ink);
    photo(1, 0, 0, w, h, 0.72);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ink + '99');
    g.addColorStop(0.38, ink + '00');
    g.addColorStop(1, ink);
    box(0, 0, w, h, g);
    motif(301, 91, 131, light, paper);
    mark(20, 18, paper);
    headline(19, 308, w - 39, 65, paper);
    label(detail, 22, h - 23, w - 74, paper);
    arrow(w - 41, h - 38, 16, paper);
  } else if (id === 3) {
    fill(ink);
    const g = c.createRadialGradient(200, 139, 0, 200, 139, 210);
    g.addColorStop(0, mid + 'bd');
    g.addColorStop(1, ink + '00');
    box(0, 0, w, h, g);
    motif(200, 148, 93, paper, light);
    mark(20, 17, paper);
    headline(200, 305, 358, 44, paper, light, 'center');
    label(detail, 200, 378, 352, paper, 'center');
  } else if (id === 4) {
    fill(paper);
    photo(2, 385, 0, w - 385, h);
    box(385, 0, w - 385, h, ink + '54');
    motif(553, h * 0.52, 140, paper, light);
    mark(26, 22, ink);
    headline(24, 194, 337, 72, ink);
    label(detail, 27, h - 29, 330, ink);
  } else if (id === 5) {
    fill(tint);
    motif(204, 369, 136, ink, mid, 1.62);
    mark(21, 18, ink);
    arrow(w - 40, 20, 17, ink);
    headline(18, 115, w - 37, 55, ink);
    label(detail, 22, 207, w - 44, ink);
  } else {
    fill(paper);
    box(563, 0, 437, h, accent);
    motif(790, 184, 183, front, blend(front, mid, 0.6));
    mark(30, 23, ink);
    headline(28, 181, 499, 89, ink);
    label(detail, 32, 341, 494, ink);
  }
}
