import { useCallback, useEffect, useRef, useState } from 'react';

import { useNarrator } from '../../../features/accessibility/useNarrator.js';
export const VOICE_KEY = 'nvip.ask.voice';
const MAX_BACKEND_TEXT = 1450;
const BACKEND_GAIN_BOOST = 0.55;
const SPEECH_VOLUME_CAP = 0.45;
const VOICE_LOUDNESS_ORDER = [
  /\bsusan\b/i,
  /\bhazel\b/i,
  /\bdavid\b/i,
  /\bsamantha\b/i,
  /\bdaniel\b/i,
  /\bkaren\b/i,
  /\bmoira\b/i,
  /\bmark\b/i,
];

export function resolveSpeechVolume(preferences) {
  if (!preferences?.enabled) return 0;
  const raw = Number.isFinite(preferences.speechVolume) ? preferences.speechVolume : 100;
  return Math.min(SPEECH_VOLUME_CAP, Math.max(0, (raw / 100) * SPEECH_VOLUME_CAP));
}

export function prepareSpokenAnswer(reply, language = 'en') {
  if (!reply || typeof reply.answer !== 'string') return '';
  const raw = reply.status === 'insufficient_evidence'
    ? (language === 'ar' ? 'لا تتوفر أدلة كافية. ' : 'Insufficient evidence was found in the curated reference collection. ') + reply.answer
    : reply.answer;
  return raw
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[[^\]]{1,40}\]/g, '')
    .replace(/[`*_#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitSpeechChunks(text, maxLength = 220) {
  const clean = String(text ?? '').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?؟]+(?:[.!?؟]+|$)/g) ?? [clean];
  const chunks = [];
  let buffer = '';
  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (buffer && buffer.length + 1 + sentence.length > maxLength) {
      chunks.push(buffer);
      buffer = sentence;
    } else if (!buffer && sentence.length > maxLength) {
      const words = sentence.split(/\s+/);
      let part = '';
      for (const word of words) {
        if (part && part.length + 1 + word.length > maxLength) {
          chunks.push(part);
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) buffer = part;
    } else {
      buffer = buffer ? `${buffer} ${sentence}` : sentence;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

export function pickPreferredVoice(voices, preferredUri = '', language = 'en') {
  if (!Array.isArray(voices) || !voices.length) return null;
  const local = voices.filter((voice) => voice.localService === true && (voice.lang || '').toLowerCase().split(/[-_]/)[0] === language);
  if (!local.length) return null;
  if (preferredUri) {
    const chosen = local.find((voice) => (voice.voiceURI || voice.name) === preferredUri);
    if (chosen) return chosen;
  }
  const pool = local;
  const neural = pool.find((v) => /natural|neural/i.test(v.name || ''));
  if (neural) return neural;
  for (const hint of VOICE_LOUDNESS_ORDER) {
    const match = pool.find((v) => hint.test(v.name || ''));
    if (match) return match;
  }
  return pool.find((v) => !/\bgeorge\b|\bzira\b/i.test(v.name || '')) || pool[0];
}

function readStorage(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage unavailable. */
  }
}

function listLocalVoices(language) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const voices = window.speechSynthesis.getVoices().filter(voice =>
      voice.localService === true && (voice.lang || '').toLowerCase().split(/[-_]/)[0] === language);
    const unique = new Map();
    for (const voice of voices) {
      const id = voice.voiceURI || voice.name;
      if (id && !unique.has(id)) unique.set(id, voice);
    }
    return [...unique.values()];
  } catch {
    return [];
  }
}

function truncateForBackend(text) {
  if (text.length <= MAX_BACKEND_TEXT) return text;
  const slice = text.slice(0, MAX_BACKEND_TEXT);
  const sentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  return sentenceEnd > 240 ? slice.slice(0, sentenceEnd + 1).trim() : slice.trim();
}

export function shouldFallbackAfterFetchError(isCurrentRequest, timedOut, aborted) {
  return Boolean(isCurrentRequest && (timedOut || !aborted));
}

export function useCompanionSpeech({ audio, language = 'en', localOnly = false }) {
  const browserSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';
  const webAudioClass = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  const supported = browserSpeechSupported || typeof webAudioClass === 'function';

  const [status, setStatus] = useState('idle');
  const [speechLevel, setSpeechLevel] = useState(0);
  const [activeTurnId, setActiveTurnId] = useState(null);
  const [autoRead, saveAutoRead] = useNarrator();
  const [voices, setVoices] = useState(() => listLocalVoices(language));
  const voiceKey = language === 'en' ? VOICE_KEY : VOICE_KEY + '.' + language;
  const [rate, setRateState] = useState(() => {
    const saved = Number(readStorage('nvip.ask.rate', '0.98'));
    return Number.isFinite(saved) ? Math.max(.65, Math.min(1.35, saved)) : .98;
  });
  const rateRef = useRef(rate);
  const setRate = useCallback((value) => {
    const next = Math.max(.65, Math.min(1.35, Number(value)));
    if (!Number.isFinite(next)) return;
    rateRef.current = next;
    setRateState(next);
    writeStorage('nvip.ask.rate', String(next));
  }, []);
  const [voiceState, setVoiceState] = useState(() => ({ key: voiceKey, value: readStorage(voiceKey, '') }));
  const selectedVoiceUri = voiceState.key === voiceKey ? voiceState.value : readStorage(voiceKey, '');
  const [errorMessage, setErrorMessage] = useState('');

  const narrationOwnerRef = useRef(Symbol('companion-speech'));
  const current = useRef(null);
  const audioRef = useRef(audio);
  const autoReadRef = useRef(autoRead);
  const selectedVoiceRef = useRef(selectedVoiceUri);
  const backendAvailableRef = useRef(true);
  const synthContextRef = useRef(null);

  useEffect(() => { audioRef.current = audio; }, [audio]);
  useEffect(() => { selectedVoiceRef.current = selectedVoiceUri; }, [selectedVoiceUri]);
  useEffect(() => { autoReadRef.current = autoRead; }, [autoRead]);

  useEffect(() => {
    if (!browserSpeechSupported) return undefined;
    const syncVoices = () => setVoices(listLocalVoices(language));
    syncVoices();
    const synth = window.speechSynthesis;
    if ('onvoiceschanged' in synth) {
      synth.addEventListener?.('voiceschanged', syncVoices);
      return () => synth.removeEventListener?.('voiceschanged', syncVoices);
    }
    return undefined;
  }, [browserSpeechSupported, language]);

  const teardownBackendNodes = useCallback((request) => {
    if (!request) return;
    if (request.meterFrame) cancelAnimationFrame(request.meterFrame);
    request.meterFrame = 0;
    if (request.source) {
      request.source.onended = null;
      try { request.source.stop(); } catch { /* Already stopped. */ }
      try { request.source.disconnect(); } catch { /* Disconnected. */ }
      request.source = null;
    }
    if (request.nodes) {
      request.nodes.forEach((node) => { try { node.disconnect(); } catch { /* Ignore. */ } });
      request.nodes = null;
    }
  }, []);

  const release = useCallback(() => {
    const request = current.current;
    current.current = null;
    if (request) {
      clearTimeout(request.timer);
      request.abortController?.abort();
      teardownBackendNodes(request);
      if (request.utterance) {
        try { window.speechSynthesis.cancel(); } catch { /* Already stopped. */ }
      }
    }
    audioRef.current.stopNarration(narrationOwnerRef.current);
    return request;
  }, [teardownBackendNodes]);

  const stop = useCallback(() => {
    release();
    setStatus('idle');
    setSpeechLevel(0);
    setActiveTurnId(null);
    setErrorMessage('');
  }, [release]);

  const setAutoRead = useCallback((enabled) => {
    autoReadRef.current = enabled;
    saveAutoRead(enabled);
    if (!enabled) stop();
  }, [saveAutoRead, stop]);

  const setSelectedVoiceUri = useCallback((uri) => {
    selectedVoiceRef.current = uri;
    setVoiceState({ key: voiceKey, value: uri });
    writeStorage(voiceKey, uri);
  }, [voiceKey]);

  const playBackendBuffer = useCallback(async (request) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (typeof AudioCtx !== 'function' || !request.buffer) return false;
    try {
      let ctx = synthContextRef.current;
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioCtx();
        synthContextRef.current = ctx;
      }
      if (ctx.state === 'suspended') {
        await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 600))]);
      }
      if (ctx.state !== 'running' || current.current !== request) return false;

      const source = ctx.createBufferSource();
      source.buffer = request.buffer;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-20, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(BACKEND_GAIN_BOOST * resolveSpeechVolume(audioRef.current.preferences), ctx.currentTime);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const sampleBuf = new Uint8Array(analyser.fftSize);

      source.connect(compressor);
      compressor.connect(gainNode);
      gainNode.connect(analyser);
      analyser.connect(ctx.destination);

      request.source = source;
      request.gainNode = gainNode;
      request.nodes = [source, compressor, gainNode, analyser];
      request.startedAt = ctx.currentTime;
      request.ctx = ctx;

      let lastMeterUpdate = 0;
      let lastMeterLevel = 0.35;
      const tickMeter = (now) => {
        if (current.current !== request || request.source !== source) return;
        if (now - lastMeterUpdate >= 66) {
          lastMeterUpdate = now;
          analyser.getByteTimeDomainData(sampleBuf);
          let sq = 0;
          for (let i = 0; i < sampleBuf.length; i++) {
            const norm = (sampleBuf[i] - 128) / 128;
            sq += norm * norm;
          }
          const rms = Math.sqrt(sq / sampleBuf.length);
          const nextLevel = Math.round(Math.min(0.95, Math.max(0.24, rms * 3.4)) * 25) / 25;
          if (Math.abs(nextLevel - lastMeterLevel) >= 0.03) {
            lastMeterLevel = nextLevel;
            setSpeechLevel(nextLevel);
          }
        }
        request.meterFrame = requestAnimationFrame(tickMeter);
      };

      source.onended = () => {
        if (current.current !== request || request.source !== source) return;
        release();
        setSpeechLevel(0);
        setStatus('ended');
      };

      const startOffset = Math.min(request.offset || 0, Math.max(0, request.buffer.duration - 0.05));
      source.start(0, startOffset);
      setStatus('speaking');
      setSpeechLevel(0.35);
      request.meterFrame = requestAnimationFrame(tickMeter);
      return true;
    } catch {
      teardownBackendNodes(request);
      return false;
    }
  }, [release, teardownBackendNodes]);

  const startWebSpeech = useCallback((position) => {
    const engine = audioRef.current;
    const volume = resolveSpeechVolume(engine.preferences);
    let voice;
    try {
      voice = browserSpeechSupported && pickPreferredVoice(window.speechSynthesis.getVoices(), selectedVoiceRef.current, language);
    } catch { /* Voice discovery disabled. */ }

    const missing = !voice
      ? 'No on-device speech voice is available. You can still read the answer and citations.'
      : !engine.preferences.enabled || !volume
        ? 'Enable NVIP sound and raise companion voice volume to hear spoken answers.'
        : '';

    if (missing) {
      release();
      setActiveTurnId(position.turnId);
      setStatus('error');
      setSpeechLevel(0);
      setErrorMessage(missing);
      return false;
    }

    const request = {
      ...position,
      mode: 'webSpeech',
      volume,
      utterance: null,
      timer: null,
      paused: false,
    };
    current.current = request;

    function fail() {
      if (current.current !== request) return;
      release();
      setSpeechLevel(0);
      setStatus('error');
      setErrorMessage('Speech playback stopped. Try listening again.');
    }

    function speakChunk() {
      if (request.index >= request.chunks.length) {
        release();
        setSpeechLevel(0);
        setStatus('ended');
        return;
      }
      let utterance;
      try {
        utterance = new window.SpeechSynthesisUtterance(request.chunks[request.index]);
      } catch {
        fail();
        return;
      }
      request.utterance = utterance;
      utterance.voice = voice;
      utterance.volume = volume;
      utterance.lang = voice.lang;
      utterance.rate = rateRef.current;
      setStatus('starting');
      setSpeechLevel(0);
      const isCurrent = () => current.current === request && request.utterance === utterance;
      utterance.onstart = () => {
        if (!isCurrent()) return;
        clearTimeout(request.timer);
        setStatus('speaking');
        setSpeechLevel(0.38);
      };
      utterance.onboundary = () => {
        if (!isCurrent()) return;
        setSpeechLevel(0.84);
        clearTimeout(request.timer);
        request.timer = setTimeout(() => {
          if (isCurrent()) setSpeechLevel(0.28);
        }, 130);
      };
      utterance.onend = () => {
        if (!isCurrent()) return;
        clearTimeout(request.timer);
        request.utterance = null;
        request.index++;
        speakChunk();
      };
      utterance.onerror = () => { if (isCurrent()) fail(); };
      request.timer = setTimeout(fail, 5000);
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume?.();
        window.speechSynthesis.speak(utterance);
      } catch { fail(); }
    }

    speakChunk();
    return true;
  }, [browserSpeechSupported, release, language]);

  const prepareContext = useCallback(() => {
    if (typeof webAudioClass === 'function') {
      // Create and resume the speech AudioContext synchronously during the user gesture
      // so browsers do not reject playback after the async synthesis request finishes.
      try {
        let ctx = synthContextRef.current;
        if (!ctx || ctx.state === 'closed') {
          ctx = new webAudioClass();
          synthContextRef.current = ctx;
        }
        if (ctx.state === 'suspended') {
          void Promise.resolve(ctx.resume()).catch(() => {});
        }
      } catch { /* Handled during playback or Web Speech fallback. */ }
    }
  }, [webAudioClass]);

  // Unlock within the submit gesture before awaiting an assistant response.
  const prepareAnswer = useCallback(() => {
    stop();
    if (autoReadRef.current && !localOnly && language === 'en' && backendAvailableRef.current &&
      resolveSpeechVolume(audioRef.current.preferences)) prepareContext();
  }, [stop, localOnly, language, prepareContext]);

  const start = useCallback((position) => {
    release();
    setSpeechLevel(0);
    const engine = audioRef.current;
    const volume = resolveSpeechVolume(engine.preferences);

    if (!engine.preferences.enabled || !volume) {
      setActiveTurnId(position.turnId);
      setStatus('error');
      setErrorMessage('Enable NVIP sound and raise companion voice volume to hear spoken answers.');
      return false;
    }

    if (!engine.startNarration(narrationOwnerRef.current, stop, undefined, { silenceAmbient: true })) {
      setActiveTurnId(position.turnId);
      setStatus('error');
      setErrorMessage('Speech is unavailable while another audio activity is playing.');
      return false;
    }

    setActiveTurnId(position.turnId);
    setErrorMessage('');

    const useBackend = Boolean(position.buffer) || (!localOnly && language === 'en' && backendAvailableRef.current &&
      typeof webAudioClass === 'function' && typeof fetch === 'function' && Boolean(position.fullText));

    if (useBackend) prepareContext();

    if (position.buffer) {
      const request = { ...position, mode: 'backend', volume, paused: false };
      current.current = request;
      setStatus('starting');
      void playBackendBuffer(request).then((ok) => {
        if (!ok && current.current === request) startWebSpeech(position);
      });
      return true;
    }

    if (!useBackend) {
      return startWebSpeech(position);
    }

    const abortController = new AbortController();
    let timedOut = false;
    const request = {
      ...position,
      mode: 'backend',
      volume,
      paused: false,
      offset: 0,
      buffer: null,
      abortController,
    };
    current.current = request;
    setStatus('starting');

    const timer = setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, 6000);
    request.timer = timer;

    void (async () => {
      try {
        const response = await fetch('/api/research/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-NVIP-Request': '1' },
          body: JSON.stringify({ text: truncateForBackend(position.fullText) }),
          signal: abortController.signal,
        });
        if (current.current !== request) return;
        if (!response.ok) {
          clearTimeout(timer);
          if ([404, 501, 503].includes(response.status)) backendAvailableRef.current = false;
          startWebSpeech(position);
          return;
        }
        const wavBytes = await response.arrayBuffer();
        clearTimeout(timer);
        if (current.current !== request) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        let ctx = synthContextRef.current;
        if (!ctx || ctx.state === 'closed') {
          ctx = new AudioCtx();
          synthContextRef.current = ctx;
        }
        request.buffer = await ctx.decodeAudioData(wavBytes);
        if (current.current !== request) return;
        const ok = await playBackendBuffer(request);
        if (!ok && current.current === request) startWebSpeech(position);
      } catch {
        clearTimeout(timer);
        if (shouldFallbackAfterFetchError(current.current === request, timedOut, abortController.signal.aborted)) {
          startWebSpeech(position);
        } else if (current.current === request) {
          stop();
        }
      }
    })();

    return true;
  }, [playBackendBuffer, release, startWebSpeech, stop, webAudioClass, localOnly, language, prepareContext]);

  const speak = useCallback((turnId, reply) => {
    const fullText = prepareSpokenAnswer(reply, language);
    const chunks = splitSpeechChunks(fullText);
    return chunks.length > 0 && start({ turnId, fullText, chunks, index: 0, offset: 0 });
  }, [start, language]);

  const autoSpeak = useCallback((turnId, reply) => {
    if (supported && autoReadRef.current && resolveSpeechVolume(audioRef.current.preferences)) speak(turnId, reply);
  }, [speak, supported]);

  const pause = useCallback(() => {
    const active = current.current;
    if (!active) return;
    const savedOffset = active.mode === 'backend' && active.ctx && active.startedAt != null
      ? Math.max(0, (active.offset || 0) + (active.ctx.currentTime - active.startedAt))
      : 0;
    const position = release();
    if (!position) return;
    current.current = {
      turnId: position.turnId,
      fullText: position.fullText,
      chunks: position.chunks,
      index: position.index,
      buffer: position.buffer,
      offset: savedOffset,
      paused: true,
    };
    setSpeechLevel(0);
    setStatus('paused');
  }, [release]);

  const resume = useCallback(() => {
    if (current.current?.paused) start(current.current);
  }, [start]);

  useEffect(() => {
    const request = current.current;
    if (!request) return;
    const nextVolume = resolveSpeechVolume(audio.preferences);
    if (request.mode === 'backend' && nextVolume > 0) {
      request.volume = nextVolume;
      if (request.gainNode && request.ctx) {
        request.gainNode.gain.setValueAtTime(BACKEND_GAIN_BOOST * nextVolume, request.ctx.currentTime);
      }
      return;
    }
    if (nextVolume > 0 && (request.paused || request.volume === nextVolume)) return;
    const timer = setTimeout(() => {
      if (current.current !== request) return;
      if (!nextVolume) stop();
      else start(request);
    }, 0);
    return () => clearTimeout(timer);
  }, [audio.preferences, start, stop]);

  useEffect(() => {
    function hide() { if (document.hidden && current.current) stop(); }
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      release();
      const ctx = synthContextRef.current;
      synthContextRef.current = null;
      if (ctx && ctx.state !== 'closed') {
        try { Promise.resolve(ctx.close()).catch(() => {}); } catch { /* Cleanup. */ }
      }
    };
  }, [release, stop]);

  const activeVoice = pickPreferredVoice(voices, selectedVoiceUri, language);

  return {
    supported,
    status,
    speechLevel,
    activeTurnId,
    autoRead,
    setAutoRead,
    voices,
    rate, setRate,
    selectedVoiceUri: activeVoice ? (activeVoice.voiceURI || activeVoice.name) : selectedVoiceUri,
    setSelectedVoiceUri,
    errorMessage,
    speak,
    autoSpeak,
    prepareAnswer,
    pause,
    resume,
    stop,
  };
}
