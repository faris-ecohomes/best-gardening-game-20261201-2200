// Tiny sound effects, synthesised with WebAudio — no audio files, no
// network. Everything is guarded: with no user gesture yet the context
// stays suspended and the calls simply do nothing.

let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function unlockAudio() {
  const a = audio();
  if (a && a.state === 'suspended') a.resume().catch(() => {});
}

function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  const a = audio();
  if (!a) return;
  try {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, a.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(a.destination);
    osc.start(a.currentTime + when);
    osc.stop(a.currentTime + when + dur + 0.02);
  } catch {
    // Sound is garnish; a failure never breaks the game.
  }
}

export function playSfx(name) {
  if (name === 'plant') {
    tone(520, 0.09, 'triangle', 0.07);
    tone(660, 0.1, 'triangle', 0.06, 0.07);
  } else if (name === 'water') {
    tone(880, 0.08, 'sine', 0.05);
    tone(740, 0.08, 'sine', 0.05, 0.08);
    tone(620, 0.12, 'sine', 0.05, 0.16);
  } else if (name === 'harvest') {
    tone(523, 0.1, 'triangle', 0.08);
    tone(659, 0.1, 'triangle', 0.08, 0.08);
    tone(784, 0.16, 'triangle', 0.08, 0.16);
  } else if (name === 'buy-seed') {
    tone(980, 0.07, 'square', 0.04);
    tone(1240, 0.1, 'square', 0.04, 0.06);
  } else if (name === 'end-day') {
    tone(392, 0.12, 'sine', 0.06);
    tone(523, 0.18, 'sine', 0.06, 0.1);
  } else if (name === 'select-tool' || name === 'select-seed') {
    tone(700, 0.05, 'sine', 0.04);
  } else if (name === 'use-tool') {
    tone(440, 0.06, 'triangle', 0.05);
  }
}
