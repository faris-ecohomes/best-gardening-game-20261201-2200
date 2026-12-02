// Sunnypatch Hollow — boot and game loop.
// The page reads ?shot=<cover|plant|harvest|winter> to open a scripted
// garden (the states the screenshots are taken from) and ?seed=<n> to fix
// the random drift. In a demo shot the animation clock is frozen so the
// render is identical every time it is opened.

import { CANVAS_W, CANVAS_H } from './config.js';
import { newState, applyDemo } from './state.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { playSfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261201') || 20261201;
const shot = params.get('shot') || '';

// A scripted garden fills the whole window: the page furniture (title
// line and help text) is hidden so the screenshot is pure game.
if (shot) {
  document.getElementById('shot-label').style.display = 'none';
  document.querySelector('.help').style.display = 'none';
}

const state = newState(seed);
if (shot) applyDemo(state, shot);

// Demo shots freeze the clock: pollen, sparkles and snow sit in one place.
const frozenTime = 1200;
let startTime = performance.now();

function frame(now) {
  const t = shot ? frozenTime : now - startTime;
  draw(state, ctx, t);
  requestAnimationFrame(frame);
}

attachInput(canvas, state, {
  onAction: (name) => {
    unlockAudio();
    playSfx(name);
  },
  onEndDay: () => {
    unlockAudio();
    playSfx('end-day');
  },
});

document.getElementById('shot-label').textContent = shot
  ? `Sunnypatch Hollow — ${shot} garden`
  : 'Sunnypatch Hollow';

requestAnimationFrame(frame);
