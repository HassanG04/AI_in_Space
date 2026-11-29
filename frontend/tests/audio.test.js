import assert from 'node:assert/strict';
import test from 'node:test';
import { createAudioEngine } from '../src/features/audio/engine.js';
import { createNavigationHandler } from '../src/features/audio/navigation.js';
import { defaultPreferences, readPreferences, storageKey, validatePreferences, writePreferences } from '../src/features/audio/preferences.js';
import { soundscapeScope, soundscapes } from '../src/features/audio/soundscape.js';
import { audioEvents } from '../src/features/audio/tones.js';

const enabled = { ...defaultPreferences, enabled: true };
const asset = { src: '/approved-test-fixture.ogg', type: 'audio/ogg' };

function navigationClick(href, attributes = {}, tweaks = {}) {
  const location = new URL('https://nvip.example/research/assistant');
  const url = new URL(href, location);
  const values = { href, ...attributes };
  return {
    button: 0,
    currentTarget: {
      tagName: 'A', origin: url.origin, pathname: url.pathname, target: values.target,
      ownerDocument: { defaultView: { location } },
      hasAttribute: (name) => Object.hasOwn(values, name),
      getAttribute: (name) => values[name] ?? null,
    },
    ...tweaks,
  };
}

test('only primary activations of internal links to a different pathname play navigation audio', () => {
  let plays = 0;
  const handle = createNavigationHandler(() => { plays++; });
  for (const href of ['/research/assistant', '/research/assistant/', '#section', '?q=test', 'https://other.example/research']) {
    handle(navigationClick(href));
  }
  for (const attributes of [{ 'aria-disabled': 'true' }, { disabled: '' }, { download: '' }, { target: '_blank' }]) {
    handle(navigationClick('/research/literature', attributes));
  }
  for (const tweaks of [{ defaultPrevented: true }, { button: 1 }, { metaKey: true }, { ctrlKey: true },
    { shiftKey: true }, { altKey: true }, { currentTarget: { tagName: 'BUTTON' } }]) {
    handle(navigationClick('/research/literature', {}, tweaks));
  }
  assert.equal(plays, 0);
  handle(navigationClick('/research/literature', {}, { detail: 1 }));
  handle(navigationClick('/research', { target: '_self' }, { detail: 0 }));
  assert.equal(plays, 2);
});

test('nested handlers play at most once per native click while separate clicks remain eligible', () => {
  let plays = 0;
  const handle = createNavigationHandler(() => { plays++; });
  const nativeEvent = {};
  handle(navigationClick('/research', {}, { nativeEvent, defaultPrevented: true }));
  handle(navigationClick('/research', {}, { nativeEvent }));
  handle(navigationClick('/hub', {}, { nativeEvent }));
  assert.equal(plays, 1);
  handle(navigationClick('/hub', {}, { nativeEvent: {} }));
  assert.equal(plays, 2);
});

function mockAudio({ resume, mediaPlay, canPlay = 'probably', registry = soundscapes } = {}) {
  const calls = { contexts: [], oscillators: [], gains: [], media: [], resumes: 0 };
  let time = 1000;
  class AudioContextMock {
    state = 'suspended';
    currentTime = 2;
    destination = {};
    listeners = new Map();
    constructor() { calls.contexts.push(this); }
    addEventListener(name, handler) { this.listeners.set(name, handler); }
    removeEventListener(name) { this.listeners.delete(name); }
    resume() {
      calls.resumes++;
      if (resume) return resume(this);
      this.state = 'running';
      return Promise.resolve();
    }
    createOscillator() {
      const node = { frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, stops: [], started: false,
        connect() {}, disconnect() { this.disconnected = true; },
        start() { this.started = true; }, stop(at) { this.stops.push(at); } };
      calls.oscillators.push(node);
      return node;
    }
    createGain() {
      const ramps = [];
      const node = { ramps, gain: { setValueAtTime() {}, linearRampToValueAtTime: (...args) => ramps.push(args) },
        connect() {}, disconnect() { this.disconnected = true; } };
      calls.gains.push(node);
      return node;
    }
    close() { this.state = 'closed'; return Promise.resolve(); }
  }
  function createElement() {
    const listeners = new Map();
    const element = { listeners, canPlayType: () => canPlay,
      addEventListener: (...args) => listeners.set(...args),
      removeEventListener: (name) => listeners.delete(name),
      play() { this.played = true; return mediaPlay?.(); },
      pause() { this.paused = true; },
      removeAttribute(key) { delete this[key]; },
      load() { this.released = true; },
    };
    calls.media.push(element);
    return element;
  }
  const engine = createAudioEngine({ getContext: () => AudioContextMock, createElement, registry, now: () => time });
  return { engine, calls, advance: (amount) => { time += amount; } };
}

test('shared navigation and menu gestures obey master mute, effects preference, and volume', async () => {
  const { engine, calls } = mockAudio();
  const attempts = [];
  const handle = createNavigationHandler(() => attempts.push(engine.navigate()));
  for (const preferences of [defaultPreferences, { ...enabled, effects: false }, { ...enabled, effectsVolume: 0 }]) {
    engine.setPreferences(preferences);
    handle(navigationClick('/hub'));
    assert.equal(await attempts.at(-1), false);
    assert.equal(await engine.select(), false);
  }
  assert.equal(calls.contexts.length, 0);
  assert.equal(calls.oscillators.length, 0);
  engine.setPreferences(enabled);
  handle(navigationClick('/hub'));
  assert.equal(await attempts.at(-1), true);
  assert.equal(await engine.select(), false);
  assert.equal(calls.oscillators.length, 1);
  engine.dispose();
});

test('preferences default to silent and accept only validated, versioned browser-local preferences', () => {
  const data = new Map();
  const getStorage = () => ({ getItem: (key) => data.get(key), setItem: (...args) => data.set(...args) });
  assert.deepEqual(readPreferences(getStorage), { enabled: false, ambient: true, effects: true, ambientVolume: 20, effectsVolume: 30 });
  for (const value of ['bad JSON', '{"version":2,"preferences":{"enabled":true}}', 'null']) {
    data.set(storageKey, value);
    assert.deepEqual(readPreferences(getStorage), defaultPreferences);
  }
  assert.equal(writePreferences({ ...enabled, effects: false, effectsVolume: 0, ambientVolume: 101, account: 'discard' }, getStorage), true);
  assert.deepEqual(JSON.parse(data.get(storageKey)), { version: 1, preferences: { ...enabled, effects: false, effectsVolume: 0 } });
  assert.deepEqual(readPreferences(getStorage), { ...enabled, effects: false, effectsVolume: 0 });
  assert.deepEqual(validatePreferences({ enabled: 1, ambient: 'yes', effectsVolume: -1, ambientVolume: NaN }), defaultPreferences);
  assert.equal(readPreferences(() => { throw Error('unavailable'); }), defaultPreferences);
  assert.equal(writePreferences(enabled, () => ({ setItem() { throw Error('denied'); } })), false);
  assert.equal(writePreferences(enabled, () => undefined), false);
  writePreferences(defaultPreferences, getStorage);
  assert.deepEqual(readPreferences(getStorage), defaultPreferences);
});

test('initialization requires activation and empty soundscapes never allocate media', async () => {
  const { engine, calls } = mockAudio();
  engine.setScope(soundscapeScope('/research/assistant'));
  assert.equal(engine.getStatus(), 'waiting');
  assert.equal(await engine.navigate(), false);
  engine.setPreferences(enabled);
  assert.equal(engine.play(audioEvents.success), false);
  engine.setScope(soundscapeScope('/'));
  assert.equal(calls.contexts.length, 0);
  assert.equal(calls.media.length, 0);
  await Promise.all([engine.activate(), engine.activate()]);
  assert.equal(engine.getStatus(), 'ready');
  assert.equal(calls.contexts.length, 1);
  assert.equal(calls.resumes, 1);
  assert.equal(calls.oscillators.length, 0);
  assert.equal(await engine.navigate(), true);
  assert.equal(calls.oscillators.length, 1);
  assert.equal(calls.media.length, 0);
  assert.equal(soundscapeScope('/account'), null);
  engine.dispose();
  assert.equal(calls.contexts[0].state, 'closed');
  assert.equal(calls.contexts[0].listeners.size, 0);
});

test('a device suspension clears readiness until the next intentional gesture', async () => {
  const { engine, calls } = mockAudio();
  engine.setPreferences(enabled);
  assert.equal(await engine.preview(audioEvents.navigation), true);
  const [context] = calls.contexts;
  context.state = 'suspended';
  context.listeners.get('statechange')();
  assert.equal(engine.getStatus(), 'waiting');
  assert.equal(calls.oscillators[0].disconnected, true);
  assert.equal(engine.play(audioEvents.selection), false);
  await engine.activate();
  assert.equal(engine.getStatus(), 'ready');
  assert.equal(calls.contexts.length, 1);
  engine.dispose();
});

test('volume, readiness, rate limits, visibility and cleanup gate tones', async () => {
  const { engine, calls, advance } = mockAudio();
  const statuses = [];
  const unsubscribe = engine.subscribe(() => statuses.push(engine.getStatus()));
  engine.setPreferences(enabled);
  await engine.activate();
  assert.equal(engine.play('missingEvent'), false);
  assert.equal(engine.play(audioEvents.analysisComplete), true);
  const [first] = calls.oscillators;
  assert.equal(first.type, 'sine');
  assert.ok(Math.abs(calls.gains[0].ramps[0][0] - 0.0135) < 1e-10);
  assert.equal(calls.gains[0].ramps[1][0], 0);
  assert.equal(engine.play(audioEvents.navigation), false);
  first.onended();
  assert.equal(first.disconnected, true);
  assert.equal(calls.gains[0].disconnected, true);
  assert.equal(engine.play(audioEvents.navigation), false);
  advance(161);
  engine.setPreferences({ ...enabled, effectsVolume: 0 });
  assert.equal(engine.play(audioEvents.navigation), false);
  engine.setPreferences({ ...enabled, effectsVolume: 100 });
  assert.equal(engine.play(audioEvents.navigation), true);
  assert.equal(calls.gains[1].ramps[0][0], 0.045);
  engine.setVisible(false);
  assert.equal(calls.oscillators[1].onended, null);
  assert.equal(calls.oscillators[1].disconnected, true);
  assert.equal(await engine.preview(audioEvents.warning), false);
  engine.setVisible(true);
  assert.equal(engine.play(audioEvents.navigation), false);
  assert.equal(await engine.navigate(), true);
  assert.equal(calls.contexts.length, 1);
  engine.setPreferences(defaultPreferences);
  assert.equal(calls.oscillators[2].disconnected, true);
  assert.equal(engine.play(audioEvents.warning), false);
  unsubscribe();
  assert.deepEqual(statuses, ['ready', 'waiting', 'ready', 'waiting']);
  engine.dispose();
});

test('ambient and effects are independent and master mute stops both immediately', async () => {
  const { engine, calls } = mockAudio({ registry: { hub: asset } });
  engine.setScope('hub');
  engine.setPreferences({ ...defaultPreferences, ambientVolume: 64, effects: false });
  assert.equal(await engine.activate(), false);
  assert.equal(calls.media.length, 0);
  engine.setPreferences({ ...enabled, ambientVolume: 64, effects: false });
  assert.equal(calls.media.length, 0);
  await engine.activate();
  const [firstMedia] = calls.media;
  assert.equal(firstMedia.played, true);
  assert.equal(firstMedia.loop, true);
  assert.equal(firstMedia.volume, 0.64);
  assert.equal(calls.contexts.length, 0);
  engine.setPreferences({ ...enabled, ambientVolume: 45 });
  await engine.activate();
  await engine.preview(audioEvents.selection);
  assert.equal(firstMedia.volume, 0.45);
  assert.equal(calls.media.length, 1);
  engine.setPreferences({ ...enabled, ambient: false });
  assert.equal(firstMedia.released, true);
  assert.equal(firstMedia.listeners.size, 0);
  assert.equal(calls.oscillators[0].disconnected, undefined);
  engine.setPreferences(enabled);
  const secondMedia = calls.media[1];
  engine.setPreferences(defaultPreferences);
  assert.equal(secondMedia.paused, true);
  assert.equal(secondMedia.src, undefined);
  assert.equal(calls.oscillators[0].disconnected, true);
  engine.dispose();
});

test('unavailable APIs and blocked playback fail quietly and only explicit retry retries a blocked effect', async () => {
  const unavailable = createAudioEngine({ getContext: () => undefined });
  unavailable.setPreferences(enabled);
  assert.equal(await unavailable.navigate(), false);
  assert.equal(unavailable.getStatus(), 'unsupported');

  const broken = createAudioEngine({ getContext: () => class { constructor() { throw Error('device'); } } });
  broken.setPreferences(enabled);
  assert.equal(await broken.activate(), false);
  assert.equal(broken.getStatus(), 'blocked');

  const { engine, calls } = mockAudio({ resume: () => Promise.reject(Error('autoplay')) });
  engine.setPreferences(enabled);
  assert.equal(await engine.navigate(), false);
  assert.equal(await engine.navigate(), false);
  assert.equal(calls.resumes, 1);
  assert.equal(await engine.preview(audioEvents.navigation), false);
  assert.equal(calls.resumes, 2);
  assert.equal(calls.contexts.length, 1);
  assert.equal(calls.oscillators.length, 0);
  engine.dispose();
});

test('a pending activation cannot play after mute, visibility loss, or disposal', async () => {
  for (const interrupt of [(engine) => engine.setPreferences(defaultPreferences), (engine) => engine.setVisible(false),
    (engine) => engine.dispose()]) {
    let complete;
    const { engine, calls } = mockAudio({ resume: (context) => new Promise((resolve) => {
      complete = () => { if (context.state !== 'closed') context.state = 'running'; resolve(); };
    }) });
    engine.setPreferences(enabled);
    const preview = engine.preview(audioEvents.navigation);
    interrupt(engine);
    complete();
    assert.equal(await preview, false);
    assert.equal(calls.oscillators.length, 0);
    engine.dispose();
  }
});

test('ambient route replacement cleans up and media failure suppresses automatic retries', async () => {
  const other = { ...asset, src: '/second-test-fixture.ogg' };
  const { engine, calls } = mockAudio({ registry: { hub: asset, earth: other }, mediaPlay: () => Promise.reject(Error('blocked')) });
  engine.setScope('hub');
  engine.setPreferences(enabled);
  await engine.activate();
  assert.equal(calls.media[0].released, true);
  engine.setScope('hub');
  assert.equal(calls.media.length, 1);
  engine.setScope('earth');
  assert.equal(calls.media.length, 2);
  await engine.activate();
  assert.equal(calls.media[1].released, true);
  engine.dispose();

  const unsupported = mockAudio({ registry: { hub: asset }, canPlay: '' });
  unsupported.engine.setScope('hub');
  unsupported.engine.setPreferences(enabled);
  await unsupported.engine.activate();
  assert.equal(unsupported.calls.media[0].src, undefined);
  assert.equal(unsupported.calls.media[0].played, undefined);
  unsupported.engine.dispose();

  const routes = mockAudio({ registry: { hub: asset, earth: other } });
  routes.engine.setScope('hub');
  routes.engine.setPreferences(enabled);
  await routes.engine.activate();
  routes.engine.setScope('earth');
  assert.equal(routes.calls.media[0].released, true);
  assert.equal(routes.calls.media[1].src, other.src);
  routes.engine.setVisible(false);
  assert.equal(routes.calls.media[1].released, true);
  routes.engine.setVisible(true);
  assert.equal(routes.calls.media.length, 2);
  routes.engine.dispose();
});
