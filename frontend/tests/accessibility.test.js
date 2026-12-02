import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ambientMotionKey, defaultPreferences, preferenceKey, readAmbientMotion, readPreferences, validatePreferences } from '../src/features/accessibility/preferences.js';
import { chartSeries } from '../src/features/accessibility/charts.js';

test('accessibility fields preserve their account contract and reject invalid values independently', () => {
  assert.deepEqual(validatePreferences(null), defaultPreferences);
  for (const text_scale of [100, 125, 150, 200]) {
    const values = { high_contrast: true, text_scale, reduced_motion: true, chart_palette: 'colorblind' };
    assert.deepEqual(validatePreferences({ ...values, email: 'unrelated' }), values);
  }
  assert.deepEqual(validatePreferences({ high_contrast: 'true', text_scale: '200', reduced_motion: true,
    chart_palette: 'other' }), { ...defaultPreferences, reduced_motion: true });
});

test('accessibility storage restores valid fields and recovers from malformed or unavailable storage', () => {
  const saved = readPreferences(() => ({ getItem(key) {
    assert.equal(key, preferenceKey);
    return '{"text_scale":200,"chart_palette":"monochrome"}';
  } }));
  assert.deepEqual(saved, { ...defaultPreferences, text_scale: 200, chart_palette: 'monochrome' });
  assert.deepEqual(readPreferences(() => ({ getItem: () => '{' })), defaultPreferences);
  assert.deepEqual(readPreferences(() => { throw new Error('Blocked'); }), defaultPreferences);
});

test('ambient motion reads a separate local preference and defaults to enabled', () => {
  const storage = (value) => () => ({ getItem(key) { assert.equal(key, ambientMotionKey); return value; } });
  assert.equal(readAmbientMotion(storage('paused')), false);
  for (const value of [null, 'enabled', 'invalid']) assert.equal(readAmbientMotion(storage(value)), true);
  assert.equal(readAmbientMotion(() => { throw new Error('Blocked'); }), true);
  assert.deepEqual(validatePreferences({ ambient_motion: false }), defaultPreferences);
});

test('chart series retain shape and pattern distinctions with any palette', () => {
  const choices = [0, 1, 2].map((i) => chartSeries((name) => name, i));
  assert.deepEqual(choices.map(({ symbol }) => symbol), ['circle', 'diamond', 'square']);
  assert.deepEqual(choices.map(({ pattern }) => pattern), ['', '/', 'x']);
  assert.deepEqual(choices.map(({ color }) => color), ['--chart-1', '--chart-2', '--chart-3']);
});
