'use strict';
// Offline checks of the exact validation and dial math used by the browser.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const folder = path.join(__dirname, '..', 'tools', 'brand-studio');
const read = name => fs.readFileSync(path.join(folder, name), 'utf8');
const sandbox = vm.createContext({ formats: Array(7), knobs: Array(4) });
for (const file of ['composition.js', 'scene.js']) {
  vm.runInContext(read(file), sandbox, { filename: file });
}
const { validStudy, validScene, controlsFor, resolveScene, variation } = sandbox;
const studies = JSON.parse(read('examples.json')).map(study => ({ ...study, selected: 0 }));

test('every example has seven frames and its own functional controls', () => {
  for (const study of studies) {
    assert.ok(validStudy(study));
    for (const [i, route] of study.directions.entries()) {
      const draft = variation({ study }, i);
      assert.equal(route.frames.length, 7);
      assert.deepEqual(controlsFor(draft).map(c => c[0]), route.dials.map(d => d.name));
      assert.deepEqual(draft.values, route.dials.map(d => d.initial));
      const before = JSON.stringify(route);
      for (let n = 0; n < draft.values.length; n++) {
        const extremes = [0, 100].map(value => {
          const input = draft.values.slice();
          input[n] = value;
          return resolveScene(route, input);
        });
        assert.notDeepEqual(...extremes, route.dials[n].name);
      }
      assert.equal(JSON.stringify(route), before);
    }
  }
});

test('linked controls change distinct layer properties without modifying the route', () => {
  const clay = studies[0].directions[0];
  const low = resolveScene(clay, [0, 50, 50]);
  const high = resolveScene(clay, [100, 50, 50]);
  assert.equal(low.layers[3].opacity, 30);
  assert.equal(high.layers[3].opacity, 100);
  assert.equal(low.layers[4].opacity, 20);
  assert.equal(high.layers[4].opacity, 94);
  assert.deepEqual(low.type, high.type);
  assert.equal(clay.layers[3].opacity, 65);
});

test('two dials, inverted ranges and individual typography controls work', () => {
  const route = structuredClone(studies[1].directions[1]);
  route.dials = route.dials.slice(1, 3);
  assert.ok(validScene(route));
  const changed = resolveScene(route, [100, 0]);
  assert.equal(changed.layers[0].turn, -20);
  assert.equal(changed.type.indent, 0);
});

test('reject stale targets, out-of-bounds copies, duplicate and inert controls', () => {
  for (const mutate of [
    r => r.dials[0].effects[0].target = '4.dx',
    r => r.layers[0].copies = 500,
    r => r.dials[0].effects[0].target = 'art.constructor',
    r => r.dials[0].effects[0].target = '0.turn',
    r => r.dials[0].effects[0].high = r.dials[0].effects[0].low,
    r => r.frames.pop(),
    r => r.frames[1].title[2] = 0,
  ]) {
    const route = structuredClone(studies[1].directions[1]);
    mutate(route);
    assert.equal(validScene(route), false);
  }
});

test('legacy directions and values survive the renderer change', () => {
  const old = { ...studies[0], directions: studies[0].directions.map(
    ({ name, observed, rule, shape, palette }, style) => ({
      name, observed, rule, shape, palette, style, angle: 12,
      finish: 'outline', layout: 'echo', values: [25, 50, 90, 10],
    })) };
  assert.ok(validStudy(old));
  const d = variation({ study: old }, 2);
  assert.equal(d.style, 2);
  assert.equal(controlsFor(d).length, 4);
  assert.deepEqual(d.values, [25, 50, 90, 10]);
});

test('a bad layer binding cannot discard the other generated readings', () => {
  const study = structuredClone(studies[0]);
  study.directions[0].dials.forEach(d => d.effects = [{ target: 'bad', low: 0, high: 1 }]);
  const remaining = sandbox.prepareStudy(study);
  assert.equal(remaining.directions.length, 2);
  assert.ok(validStudy(remaining));
  assert.equal(validStudy({ ...remaining, selected: 2 }), false);
});

test('a redundant effect is removed, leaving its other generated controls intact', () => {
  const study = structuredClone(studies[0]);
  study.directions[0].dials[0].effects[0].high = 30;
  const normalized = sandbox.prepareStudy(study);
  assert.equal(normalized.directions[0].dials[0].effects.length, 2);
  assert.equal(normalized.directions.length, 3);
});
