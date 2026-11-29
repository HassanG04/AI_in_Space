import { defaultPreferences } from './preferences.js';
import { createSoundscapePlayer, soundscapes } from './soundscape.js';
import { audioEvents, tones } from './tones.js';

const cooldown = 160;
const gainCeiling = 0.045;

export function createAudioEngine({
  getContext = () => globalThis.AudioContext ?? globalThis.webkitAudioContext,
  createElement = () => new Audio(),
  registry = soundscapes,
  now = () => performance.now(),
} = {}) {
  const ambient = createSoundscapePlayer(createElement);
  const listeners = new Set();
  let preferences = defaultPreferences;
  let context = null;
  let pending = null;
  let voice = null;
  let visible = true;
  let activated = false;
  let scope = null;
  let revision = 0;
  let lastTone = -Infinity;
  let status = 'waiting';

  function setStatus(next) {
    if (status === next) return;
    status = next;
    listeners.forEach((listener) => listener());
  }

  function stopVoice(stop = true) {
    if (!voice) return;
    const { oscillator, envelope } = voice;
    voice = null;
    oscillator.onended = null;
    if (stop) {
      try { oscillator.stop(); } catch { /* Already stopped or never started. */ }
    }
    oscillator.disconnect();
    envelope.disconnect();
  }

  function syncAmbient(retry = false) {
    const allowed = preferences.enabled && preferences.ambient && visible && activated;
    const asset = allowed && Object.hasOwn(registry, scope) ? registry[scope] : null;
    ambient.sync(asset, preferences.ambientVolume / 100, retry);
  }

  function handleContextState() {
    if (status !== 'ready' || context?.state === 'running') return;
    stopVoice();
    setStatus('waiting');
  }

  function unlock(force = false) {
    if (!visible || !preferences.enabled) return Promise.resolve(false);
    activated = true;
    syncAmbient(force);
    if (!preferences.effects || !preferences.effectsVolume || status === 'unsupported' ||
      (status === 'blocked' && !force)) return Promise.resolve(false);
    if (pending) return pending;
    try {
      if (!context) {
        const AudioContextClass = getContext();
        if (!AudioContextClass) {
          setStatus('unsupported');
          return Promise.resolve(false);
        }
        context = new AudioContextClass();
        context.addEventListener('statechange', handleContextState);
      }
      if (context.state === 'running') {
        setStatus('ready');
        return Promise.resolve(true);
      }
      const attemptRevision = revision;
      const resume = Promise.resolve(context.resume());
      const attempt = resume.then(
        () => revision === attemptRevision && context?.state === 'running',
        () => false,
      ).then((ready) => {
        if (pending === attempt) pending = null;
        if (revision === attemptRevision) setStatus(ready ? 'ready' : 'blocked');
        return ready;
      });
      pending = attempt;
      return attempt;
    } catch {
      setStatus('blocked');
      return Promise.resolve(false);
    }
  }

  function play(event) {
    if (!Object.hasOwn(tones, event) || !preferences.enabled || !preferences.effects ||
      !preferences.effectsVolume || !visible || !activated || status !== 'ready' || context?.state !== 'running') return false;
    const time = now();
    if (time - lastTone < cooldown || voice) return false;

    const [from, to, duration] = tones[event];
    let oscillator, envelope;
    try {
      oscillator = context.createOscillator();
      envelope = context.createGain();
      const start = context.currentTime;
      const end = start + duration;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.linearRampToValueAtTime(to, end);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(gainCeiling * preferences.effectsVolume / 100, start + 0.018);
      envelope.gain.linearRampToValueAtTime(0, end);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      voice = { oscillator, envelope };
      oscillator.onended = () => stopVoice(false);
      oscillator.start(start);
      oscillator.stop(end);
      lastTone = time;
      return true;
    } catch {
      if (voice) stopVoice();
      else {
        oscillator?.disconnect();
        envelope?.disconnect();
      }
      setStatus('blocked');
      return false;
    }
  }

  function deactivate() {
    revision++;
    pending = null;
    activated = false;
    lastTone = -Infinity;
    stopVoice();
    ambient.stop();
    if (status === 'ready') setStatus('waiting');
  }

  async function trigger(event, force) {
    const request = revision;
    return await unlock(force) && revision === request && play(event);
  }

  return {
    getStatus: () => status,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setPreferences(next) {
      const prior = preferences;
      preferences = next;
      if (prior.enabled && !next.enabled) deactivate();
      if (!next.effects || !next.effectsVolume) stopVoice();
      syncAmbient();
    },
    setVisible(next) {
      if (visible && !next) deactivate();
      visible = next;
    },
    setScope(next) {
      scope = next;
      syncAmbient();
    },
    activate: () => unlock(true),
    preview: (event) => trigger(event, true),
    navigate: () => trigger(audioEvents.navigation, false),
    select: () => trigger(audioEvents.selection, false),
    play,
    dispose() {
      deactivate();
      const closing = context;
      context = null;
      if (closing) {
        closing.removeEventListener('statechange', handleContextState);
        if (closing.state !== 'closed') {
          try { Promise.resolve(closing.close()).catch(() => {}); } catch { /* Optional audio. */ }
        }
      }
    },
  };
}
