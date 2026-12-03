// sound.js — every sound in the game, synthesized with WebAudio.
// No audio files, no network: one oscillator per blip, shaped by a gain
// envelope. The context is created lazily on the first user gesture, as
// browser autoplay rules require. M toggles mute.

let context = null;
let muted = false;

function audioContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function blip(type, fromHz, toHz, seconds, volume = 0.12) {
  if (muted) return; // never spin up the context just to stay silent
  const ac = audioContext();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromHz, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(toHz, 1), t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds);
}

/** A link landed: a warm two-note rise, higher as the combo climbs. */
export function soundAccept(combo) {
  const lift = Math.min(combo, 5) * 40;
  blip('sine', 520 + lift, 780 + lift, 0.1, 0.12);
  setTimeout(() => blip('sine', 780 + lift, 1040 + lift, 0.12, 0.1), 55);
}

/** A jackpot tail: a bright little arpeggio. */
export function soundJackpot() {
  blip('triangle', 880, 880, 0.08, 0.12);
  setTimeout(() => blip('triangle', 1108, 1108, 0.08, 0.12), 70);
  setTimeout(() => blip('triangle', 1318, 1318, 0.14, 0.12), 140);
}

/** An entry was rejected: a low, soft thud — informative, not punishing. */
export function soundReject() {
  blip('sawtooth', 220, 110, 0.14, 0.06);
}

/** The fuse ran out and the combo reset: a falling sigh. */
export function soundFuseOut() {
  blip('sine', 660, 330, 0.22, 0.08);
}

/** The round clock hit zero: a calm closing chord. */
export function soundRoundEnd() {
  blip('sine', 523, 523, 0.16, 0.1);
  setTimeout(() => blip('sine', 659, 659, 0.16, 0.1), 120);
  setTimeout(() => blip('sine', 784, 784, 0.3, 0.1), 240);
}

/** Toggle mute (M key). Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
