import { useCallback, useEffect, useRef, useState } from 'react';

const AUTO_READ_KEY = 'nvip.ask.autoread';

export function prepareSpokenAnswer(reply) {
  if (!reply || typeof reply.answer !== 'string') return '';
  const raw = reply.status === 'insufficient_evidence'
    ? `Insufficient evidence was found in the curated reference collection. ${reply.answer}`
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
  const sentences = clean.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [clean];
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

export function pickPreferredVoice(voices) {
  if (!Array.isArray(voices) || !voices.length) return null;
  const local = voices.filter((voice) => voice.localService === true);
  if (!local.length) return null;
  const english = local.filter((voice) => /^en([-_]|$)/i.test(voice.lang || ''));
  const pool = english.length ? english : local;
  return (
    pool.find((v) => /natural|neural/i.test(v.name || '')) ||
    pool.find((v) => /google|microsoft|samantha|daniel|aria|jenny|guy/i.test(v.name || '')) ||
    pool[0]
  );
}

function readAutoPreference() {
  try {
    return localStorage.getItem(AUTO_READ_KEY) === 'true';
  } catch {
    return false;
  }
}

export function useCompanionSpeech({ audio }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';
  const [status, setStatus] = useState('idle');
  const [speechLevel, setSpeechLevel] = useState(0);
  const [activeTurnId, setActiveTurnId] = useState(null);
  const [autoRead, setAutoReadState] = useState(readAutoPreference);
  const [errorMessage, setErrorMessage] = useState('');
  const current = useRef(null);
  const audioRef = useRef(audio);
  const autoReadRef = useRef(autoRead);

  useEffect(() => { audioRef.current = audio; }, [audio]);

  const release = useCallback(() => {
    const request = current.current;
    current.current = null;
    if (request) {
      clearTimeout(request.timer);
      if (request.utterance) {
        try { window.speechSynthesis.cancel(); } catch { /* The browser may already have stopped. */ }
      }
      audioRef.current.stopNarration('ask-nvip-speech');
    }
    return request;
  }, []);

  const stop = useCallback(() => {
    release();
    setStatus('idle');
    setSpeechLevel(0);
    setActiveTurnId(null);
    setErrorMessage('');
  }, [release]);

  const setAutoRead = useCallback((enabled) => {
    autoReadRef.current = enabled;
    setAutoReadState(enabled);
    try { localStorage.setItem(AUTO_READ_KEY, String(enabled)); } catch { /* Storage unavailable. */ }
  }, []);

  const start = useCallback((position) => {
    release();
    setSpeechLevel(0);
    const engine = audioRef.current;
    let voice;
    try {
      voice = supported && pickPreferredVoice(window.speechSynthesis.getVoices());
    } catch { /* Voice discovery can be disabled by the browser. */ }
    const volume = engine.preferences.effectsVolume / 100;
    const missing = !voice ? 'No on-device speech voice is available. You can still read the answer and citations.'
      : !engine.preferences.enabled || !volume ? 'Enable NVIP sound and raise effects volume to hear spoken answers.'
      : '';
    if (missing || !engine.startNarration('ask-nvip-speech', stop)) {
      setActiveTurnId(position.turnId);
      setStatus('error');
      setErrorMessage(missing || 'Speech is unavailable while another audio activity is playing.');
      return false;
    }

    const request = { ...position, volume, utterance: null, timer: null, paused: false };
    current.current = request;
    setActiveTurnId(position.turnId);
    setErrorMessage('');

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
      utterance.rate = .98;
      setStatus('starting');
      setSpeechLevel(0);
      const isCurrent = () => current.current === request && request.utterance === utterance;
      utterance.onstart = () => {
        if (!isCurrent()) return;
        clearTimeout(request.timer);
        setStatus('speaking');
        setSpeechLevel(.38);
      };
      utterance.onboundary = () => {
        if (!isCurrent()) return;
        setSpeechLevel(.84);
        clearTimeout(request.timer);
        request.timer = setTimeout(() => {
          if (isCurrent()) setSpeechLevel(.28);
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
      try { window.speechSynthesis.speak(utterance); } catch { fail(); }
    }

    speakChunk();
    return true;
  }, [release, stop, supported]);

  const speak = useCallback((turnId, reply) => {
    const chunks = splitSpeechChunks(prepareSpokenAnswer(reply));
    return chunks.length > 0 && start({ turnId, chunks, index: 0 });
  }, [start]);

  const autoSpeak = useCallback((turnId, reply) => {
    if (supported && autoReadRef.current && audioRef.current.preferences.enabled) speak(turnId, reply);
  }, [speak, supported]);

  const pause = useCallback(() => {
    const position = release();
    if (!position) return;
    current.current = { turnId: position.turnId, chunks: position.chunks, index: position.index, paused: true };
    setSpeechLevel(0);
    setStatus('paused');
  }, [release]);

  const resume = useCallback(() => {
    if (current.current?.paused) start(current.current);
  }, [start]);

  useEffect(() => {
    const request = current.current;
    if (!request) return;
    const { enabled, effectsVolume } = audio.preferences;
    if (enabled && effectsVolume && (request.paused || request.volume === effectsVolume / 100)) return;
    // Browsers apply volume when an utterance starts. Restart the current chunk at the new volume.
    const timer = setTimeout(() => {
      if (current.current !== request) return;
      if (!enabled || !effectsVolume) stop();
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
    };
  }, [release, stop]);

  return { supported, status, speechLevel, activeTurnId, autoRead, setAutoRead, errorMessage,
    speak, autoSpeak, pause, resume, stop };
}

