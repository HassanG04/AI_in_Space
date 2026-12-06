import assert from 'node:assert/strict';
import test from 'node:test';
import { pickPreferredVoice, prepareSpokenAnswer, splitSpeechChunks } from '../src/pages/research/assistant/useCompanionSpeech.js';

test('prepareSpokenAnswer formats grounded answers cleanly for speech synthesis', () => {
  assert.equal(
    prepareSpokenAnswer({
      status: 'answered',
      answer: 'An **exoplanet** orbits a star outside our solar system [P-12]. See https://science.nasa.gov/exoplanets/',
    }),
    'An exoplanet orbits a star outside our solar system . See',
  );
  assert.equal(
    prepareSpokenAnswer({
      status: 'insufficient_evidence',
      answer: 'The curated corpus does not cover this measurement.',
    }),
    'Insufficient evidence was found in the curated reference collection. The curated corpus does not cover this measurement.',
  );
  assert.equal(prepareSpokenAnswer(null), '');
});

test('splitSpeechChunks breaks long responses on sentence boundaries without dropping words', () => {
  const text = 'Kepler monitored over 150,000 stars continuously. TESS surveys nearly the entire sky in sectors. Together they reveal thousands of candidate transits across diverse stellar hosts.';
  const chunks = splitSpeechChunks(text, 95);
  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((chunk) => chunk.length <= 95));
  assert.equal(chunks.join(' '), text);
});

test('pickPreferredVoice prioritizes natural English voices safely', () => {
  const voices = [
    { name: 'French Default', lang: 'fr-FR', localService: true },
    { name: 'Basic English', lang: 'en-US', localService: true },
    { name: 'Microsoft Aria Online (Natural)', lang: 'en-US', localService: false },
  ];
  assert.equal(pickPreferredVoice(voices).name, 'Basic English');
  assert.equal(pickPreferredVoice(voices.slice(2)), null);
  assert.equal(pickPreferredVoice([{ name: 'Unknown', lang: 'en-US' }]), null);
  assert.equal(pickPreferredVoice([]), null);
});

