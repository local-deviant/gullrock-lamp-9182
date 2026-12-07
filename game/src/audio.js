// Sound, all synthesised with WebAudio: wind, clicks, chimes, a gull's squawk and the
// win arpeggio. No audio files, no network. The context starts on the first user
// gesture (browsers require it); in shot mode it is never started at all.
import { createRandom } from './random.js';

/** Fresh audio state; nothing sounds until `ensure` runs on a gesture. */
export function createAudio(seed) {
  return {
    seed,
    context: null,
    master: null,
    wind: null,
    muted: false,
    started: false,
  };
}

/** Create the AudioContext and the looping wind. Safe to call repeatedly; no-ops offline. */
export function ensureAudio(audio) {
  if (audio.started || typeof window === 'undefined') return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    const context = new Context();
    audio.context = context;
    audio.master = context.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.5;
    audio.master.connect(context.destination);
    audio.wind = startWind(context, audio.master, audio.seed);
    audio.started = true;
  } catch {
    audio.context = null;
  }
}

/** Filtered noise, looped: the storm wind outside the lamp room. */
function startWind(context, master, seed) {
  const length = context.sampleRate * 2;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  const next = createRandom(seed + 7);
  for (let i = 0; i < length; i += 1) data[i] = next() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = context.createGain();
  gain.gain.value = 0.05;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
  return { source, gain };
}

/** Mute or unmute everything (the M key). */
export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master !== null && audio.context !== null) {
    audio.master.gain.setTargetAtTime(muted ? 0 : 0.5, audio.context.currentTime, 0.05);
  }
}

/** One short tone: frequency, duration, waveform, volume. */
function tone(audio, frequency, duration, type, volume, when) {
  if (audio.context === null || audio.master === null) return;
  try {
    const context = audio.context;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const gain = context.createGain();
    const start = context.currentTime + (when === undefined ? 0 : when);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  } catch {
    // A sound that cannot play is skipped, never a crash.
  }
}

/** Play one named cue. Unknown names are silent. */
export function playSound(audio, name) {
  if (audio.context === null || name === null || name === undefined) return;
  if (name === 'click') tone(audio, 660, 0.07, 'triangle', 0.12);
  else if (name === 'pickup') {
    tone(audio, 523, 0.12, 'sine', 0.16);
    tone(audio, 784, 0.16, 'sine', 0.14, 0.08);
  } else if (name === 'page') tone(audio, 300, 0.1, 'triangle', 0.08);
  else if (name === 'pour') {
    tone(audio, 220, 0.25, 'sine', 0.1);
    tone(audio, 180, 0.3, 'sine', 0.08, 0.12);
  } else if (name === 'locked') {
    tone(audio, 140, 0.12, 'square', 0.08);
    tone(audio, 110, 0.14, 'square', 0.08, 0.1);
  } else if (name === 'shutter') {
    tone(audio, 180, 0.15, 'triangle', 0.12);
    tone(audio, 120, 0.2, 'triangle', 0.1, 0.1);
  } else if (name === 'spark') {
    tone(audio, 1800, 0.05, 'square', 0.05);
    tone(audio, 2400, 0.04, 'square', 0.04, 0.05);
  } else if (name === 'squawk') {
    tone(audio, 900, 0.12, 'sawtooth', 0.1);
    tone(audio, 700, 0.16, 'sawtooth', 0.1, 0.1);
  } else if (name === 'win') {
    const notes = [523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i += 1) tone(audio, notes[i], 0.4, 'sine', 0.16, i * 0.14);
  }
}
