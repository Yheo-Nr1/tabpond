// Project group colors: run with `node --test tests/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/renderer.js', import.meta.url), 'utf8');
const t = vm.runInNewContext(source, {
  window: {}, location: { href: 'http://127.0.0.1/' }, URL,
  localStorage: { getItem: () => null, setItem: () => {} },
})(null, { test: true });

test('the palette is the nine Chrome tab-group hues', () => {
  assert.deepEqual([...t.PROJECT_COLORS], ['grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan', 'orange']);
});

test('auto colors are stable, never grey, and use the full id', () => {
  const ids = Array.from({ length: 200 }, (_, i) => `remote-workspace:${'x'.repeat(400)}${i}`);
  const seen = new Set();
  for (const id of ids) {
    const c = t.hashProjectColor(id);
    assert.equal(c, t.hashProjectColor(id));
    assert.notEqual(c, 'grey');
    assert.ok(t.PROJECT_COLORS.includes(c));
    seen.add(c);
  }
  // Ids that differ only after 400 characters still spread across the palette.
  assert.ok(seen.size >= 6, `only ${seen.size} colors used`);
});

test('a chosen color wins; an unknown one falls back to the auto color', () => {
  assert.equal(t.projectColorFor('p1', { p1: 'grey' }), 'grey');
  assert.equal(t.projectColorFor('p1', { p1: 'magenta' }), t.hashProjectColor('p1'));
  assert.equal(t.projectColorFor('p1', {}), t.hashProjectColor('p1'));
  assert.equal(t.projectColorFor('p1', null), t.hashProjectColor('p1'));
});

test('stored colors drop bad keys and values', () => {
  assert.deepEqual({ ...t.restoreProjectColors('{"a":"red","b":"nope","":"blue","c":3}') }, { a: 'red' });
  assert.deepEqual({ ...t.restoreProjectColors('[1,2]') }, {});
  assert.deepEqual({ ...t.restoreProjectColors('not json') }, {});
  assert.deepEqual({ ...t.restoreProjectColors(null) }, {});
});

test('colorLuminance reads the color forms Chromium returns and skips transparent ones', () => {
  const near = (v, want) => assert.ok(Math.abs(v - want) < 0.02, `${v} vs ${want}`);
  near(t.colorLuminance('rgb(255, 255, 255)'), 1);
  near(t.colorLuminance('rgb(13 13 13)'), 0.05);
  near(t.colorLuminance('color(srgb 0.9 0.9 0.9)'), 0.9);
  near(t.colorLuminance('oklab(0.2 0.01 0)'), 0.2);
  near(t.colorLuminance('oklch(92% 0 0)'), 0.92);
  near(t.colorLuminance('lab(20 0 0)'), 0.2);
  assert.equal(t.colorLuminance('rgba(0, 0, 0, 0)'), null);
  assert.equal(t.colorLuminance('color(srgb 1 1 1 / 0.1)'), null);
  assert.equal(t.colorLuminance('transparent'), null);
  assert.equal(t.colorLuminance(undefined), null);
});
