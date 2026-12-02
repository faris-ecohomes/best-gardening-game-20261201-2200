// Input: mouse clicks and keyboard shortcuts. Hit-testing reuses the
// layout rectangles from config so a click always lands where the drawing
// shows the button, card or plot.

import {
  GRID_COLS, GRID_ROWS, TOOLS, CROP_ORDER, GARDEN, END_DAY_BTN,
  plotRect, toolRect, seedCardRect,
} from './config.js';
import { applyTool, buySeed, endDay } from './garden.js';

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function plotAt(p) {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (inside(p, plotRect(c, r))) return { col: c, row: r };
    }
  }
  return null;
}

export function attachInput(canvas, state, hooks) {
  const { onAction, onEndDay } = hooks;

  function say(msg) {
    state.toast = msg;
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(canvas, event);
    state.mouse = p;
    state.hover = plotAt(p);
  });

  canvas.addEventListener('mouseleave', () => {
    state.hover = null;
    state.mouse = { x: -1, y: -1 };
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPos(canvas, event);

    if (inside(p, END_DAY_BTN)) {
      say(endDay(state));
      onEndDay('end-day');
      return;
    }

    for (let i = 0; i < TOOLS.length; i++) {
      if (inside(p, toolRect(i))) {
        state.selected = { kind: 'tool', id: TOOLS[i].id };
        say(`${TOOLS[i].name} in hand — ${TOOLS[i].blurb.toLowerCase()}.`);
        onAction('select-tool');
        return;
      }
    }

    for (let i = 0; i < CROP_ORDER.length; i++) {
      const r = seedCardRect(i);
      if (!inside(p, r)) continue;
      const buy = { x: r.x + r.w - 52, y: r.y + 46, w: 42, h: 22 };
      if (inside(p, buy)) {
        say(buySeed(state, CROP_ORDER[i]));
        onAction('buy-seed');
      } else {
        state.selected = { kind: 'seed', id: CROP_ORDER[i] };
        say(`${CROP_ORDER[i]} seeds in hand — click a tilled plot to plant.`);
        onAction('select-seed');
      }
      return;
    }

    const plot = plotAt(p);
    if (plot) {
      const msg = applyTool(state, plot.col, plot.row);
      say(msg);
      onAction('use-tool');
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      say(endDay(state));
      onEndDay('end-day');
      return;
    }
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '3') {
      const tool = TOOLS[Number(key) - 1];
      state.selected = { kind: 'tool', id: tool.id };
      say(`${tool.name} in hand.`);
      onAction('select-tool');
    } else if (key >= '4' && key <= '9') {
      const cropId = CROP_ORDER[Number(key) - 4];
      if (cropId) {
        state.selected = { kind: 'seed', id: cropId };
        say(`${cropId} seeds in hand — click a tilled plot to plant.`);
        onAction('select-seed');
      }
    } else if (key === 'h') {
      state.selected = { kind: 'tool', id: 'hand' };
      say('Harvest Hand in hand.');
      onAction('select-tool');
    } else if (key === 'escape') {
      state.selected = { kind: 'tool', id: 'can' };
      say('Watering Can in hand.');
      onAction('select-tool');
    }
  });
}
