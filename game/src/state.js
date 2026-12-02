// Game state: what a garden is, how a fresh one starts, and the four
// scripted demo gardens the screenshots are taken from (?shot=cover|plant|
// harvest|winter). Demo gardens are fixed states the game itself draws —
// no screenshot is ever drawn by anything but the game's own renderer.

import { CROPS, CROP_ORDER, GRID_COLS, GRID_ROWS, SEASON_LENGTH } from './config.js';

export function blankPlot() {
  return { tilled: false, watered: false, crop: null, progress: 0, ready: false };
}

export function newState(seed = 20261201) {
  const plots = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) row.push(blankPlot());
    plots.push(row);
  }
  return {
    seed,
    dayIndex: 0, // 0-based day of the year (0..39); season = dayIndex / 10
    year: 1,
    coins: 120,
    score: 0,
    harvestedCount: 0,
    earnedCoins: 0,
    plantedCount: 0,
    wateredCount: 0,
    selected: { kind: 'tool', id: 'can' },
    seeds: { carrot: 5, lettuce: 3, strawberry: 2, tomato: 2, sunflower: 1, pumpkin: 1 },
    basket: { carrot: 0, lettuce: 0, strawberry: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    plots,
    goals: [
      { id: 'plant6', text: 'Plant 6 seeds', done: false, check: (s) => s.plantedCount >= 6 },
      { id: 'harvest10', text: 'Harvest 10 crops', done: false, check: (s) => s.harvestedCount >= 10 },
      { id: 'earn250', text: 'Earn 250 coins from harvests', done: false, check: (s) => s.earnedCoins >= 250 },
      { id: 'pumpkin', text: 'Grow a ripe pumpkin', done: false, check: (s) => s.basket.pumpkin >= 1 },
    ],
    toast: 'Welcome to Sunnypatch Hollow! Till soil with the hoe, plant seeds, water them, harvest when ripe.',
    toastUntil: 0,
    daySummary: null,
    hover: null,
    mouse: { x: -1, y: -1 },
  };
}

function setPlot(state, col, row, cropId, progress, tilled = true, watered = true) {
  const p = state.plots[row][col];
  p.tilled = tilled;
  p.watered = watered;
  p.crop = cropId;
  p.progress = progress;
  p.ready = cropId ? progress >= CROPS[cropId].growDays : false;
}

function fillRow(state, row, plan) {
  // plan: array of [cropId, progress] per column, or null for an empty plot.
  plan.forEach((cell, col) => {
    if (!cell) return;
    setPlot(state, col, row, cell[0], cell[1]);
  });
}

// The cover shot: summer, beds full of crops at every stage at once, the
// watering can in the gardener's hand, a stocked seed pouch and basket,
// and the season calendar showing summer day 6.
export function demoCover(state) {
  state.dayIndex = 1 * SEASON_LENGTH + 5; // summer, day 6
  state.coins = 342;
  state.score = 1280;
  state.harvestedCount = 14;
  state.earnedCoins = 268;
  state.plantedCount = 22;
  state.selected = { kind: 'tool', id: 'can' };
  state.seeds = { carrot: 4, lettuce: 2, strawberry: 3, tomato: 5, sunflower: 2, pumpkin: 1 };
  state.basket = { carrot: 5, lettuce: 3, strawberry: 2, tomato: 3, sunflower: 1, pumpkin: 0 };
  fillRow(state, 0, [['carrot', 0], ['carrot', 1], ['lettuce', 0], ['lettuce', 2], ['strawberry', 1], ['strawberry', 3], ['tomato', 2], ['tomato', 3]]);
  fillRow(state, 1, [['tomato', 0], ['tomato', 1], ['sunflower', 1], ['sunflower', 2], ['sunflower', 4], ['lettuce', 1], ['carrot', 2], ['carrot', 2]]);
  fillRow(state, 2, [['strawberry', 0], ['strawberry', 2], ['tomato', 3], ['tomato', 1], ['sunflower', 3], ['carrot', 1], ['lettuce', 2], ['lettuce', 0]]);
  fillRow(state, 3, [['carrot', 2], ['lettuce', 2], ['strawberry', 3], ['tomato', 3], ['sunflower', 2], ['sunflower', 4], ['tomato', 0], ['carrot', 0]]);
  fillRow(state, 4, [['lettuce', 1], ['carrot', 1], null, null, ['strawberry', 1], ['tomato', 2], null, ['sunflower', 1]]);
  // Two freshly tilled, unwatered plots and one bare patch for contrast.
  state.plots[4][2].tilled = true; state.plots[4][2].watered = false;
  state.plots[4][3].tilled = true; state.plots[4][3].watered = false;
  state.plots[4][6].tilled = true; state.plots[4][6].watered = true;
  state.goals[0].done = true;
  state.goals[1].done = true;
  state.toast = 'Summer day 6 — tomatoes and sunflowers ripening! Water the dry beds, then harvest.';
  return state;
}

// Planting shot, restaged as a RICH late-spring garden — never a fresh
// start: day 9 of spring, beds nearly full at every growth stage, the
// first harvests already in the basket, one goal checked off, and
// strawberries ripening. Score, coins and harvest counts all show progress.
export function demoPlant(state) {
  state.dayIndex = 8; // spring, day 9
  state.coins = 218;
  state.score = 640;
  state.harvestedCount = 6;
  state.earnedCoins = 132;
  state.plantedCount = 18;
  state.selected = { kind: 'seed', id: 'strawberry' };
  state.seeds = { carrot: 3, lettuce: 2, strawberry: 4, tomato: 2, sunflower: 1, pumpkin: 1 };
  state.basket = { carrot: 3, lettuce: 2, strawberry: 1, tomato: 0, sunflower: 0, pumpkin: 0 };
  fillRow(state, 0, [['carrot', 2], ['carrot', 1], ['lettuce', 2], ['lettuce', 2], ['strawberry', 2], ['strawberry', 3], ['tomato', 1], ['tomato', 0]]);
  fillRow(state, 1, [['strawberry', 3], ['strawberry', 1], ['lettuce', 1], ['carrot', 2], ['tomato', 2], ['tomato', 0], ['lettuce', 0], ['carrot', 0]]);
  fillRow(state, 2, [['carrot', 1], ['lettuce', 2], ['strawberry', 3], ['tomato', 1], null, null, ['carrot', 2], ['lettuce', 1]]);
  fillRow(state, 3, [['lettuce', 1], ['carrot', 0], null, null, ['strawberry', 1], ['tomato', 0], null, null]);
  state.plots[2][4].tilled = true; state.plots[2][4].watered = false;
  state.plots[2][5].tilled = true; state.plots[2][5].watered = true;
  state.plots[3][2].tilled = true; state.plots[3][2].watered = false;
  state.plots[3][3].tilled = true; state.plots[3][3].watered = false;
  state.plots[3][6].tilled = true; state.plots[3][6].watered = true;
  state.plots[3][7].tilled = true; state.plots[3][7].watered = false;
  state.goals[0].done = true;
  state.toast = 'Spring day 9 — strawberries ripening! Harvest the ripe ones, then replant.';
  return state;
}

// Harvest shot: autumn, pumpkins and tomatoes ripe, basket full, coins high.
export function demoHarvest(state) {
  state.dayIndex = 2 * SEASON_LENGTH + 3; // autumn, day 4
  state.coins = 486;
  state.score = 2410;
  state.harvestedCount = 27;
  state.earnedCoins = 412;
  state.plantedCount = 38;
  state.selected = { kind: 'tool', id: 'hand' };
  state.seeds = { carrot: 2, lettuce: 1, strawberry: 1, tomato: 2, sunflower: 3, pumpkin: 2 };
  state.basket = { carrot: 8, lettuce: 5, strawberry: 4, tomato: 6, sunflower: 3, pumpkin: 1 };
  fillRow(state, 0, [['pumpkin', 5], ['pumpkin', 5], ['pumpkin', 4], ['sunflower', 4], ['sunflower', 4], ['tomato', 3], ['tomato', 3], ['tomato', 2]]);
  fillRow(state, 1, [['pumpkin', 5], ['pumpkin', 3], ['sunflower', 4], ['sunflower', 2], ['tomato', 3], ['tomato', 3], ['lettuce', 2], ['carrot', 2]]);
  fillRow(state, 2, [['pumpkin', 4], ['pumpkin', 5], ['tomato', 3], ['sunflower', 4], ['sunflower', 4], ['tomato', 2], ['carrot', 2], ['carrot', 1]]);
  fillRow(state, 3, [['sunflower', 4], ['pumpkin', 5], ['tomato', 3], ['tomato', 3], ['lettuce', 2], ['lettuce', 2], ['carrot', 2], null]);
  fillRow(state, 4, [['pumpkin', 2], ['sunflower', 3], ['tomato', 1], null, null, ['carrot', 0], ['lettuce', 0], null]);
  state.plots[4][3].tilled = true; state.plots[4][3].watered = false;
  state.plots[4][4].tilled = true; state.plots[4][4].watered = false;
  state.goals[0].done = true;
  state.goals[1].done = true;
  state.goals[2].done = true;
  state.goals[3].done = true;
  state.toast = 'Autumn day 4 — pumpkins are ripe! Harvest them with the hand for 90 coins each.';
  return state;
}

// Winter shot: the year turns, snow dusts the beds, calendar shows winter.
export function demoWinter(state) {
  state.dayIndex = 3 * SEASON_LENGTH + 0; // winter, day 1
  state.year = 1;
  state.coins = 512;
  state.score = 2980;
  state.harvestedCount = 31;
  state.earnedCoins = 468;
  state.plantedCount = 41;
  state.selected = { kind: 'tool', id: 'hoe' };
  state.seeds = { carrot: 3, lettuce: 2, strawberry: 1, tomato: 1, sunflower: 2, pumpkin: 1 };
  state.basket = { carrot: 9, lettuce: 6, strawberry: 5, tomato: 7, sunflower: 4, pumpkin: 2 };
  fillRow(state, 0, [['carrot', 1], ['lettuce', 1], null, null, null, null, ['sunflower', 2], ['sunflower', 3]]);
  fillRow(state, 1, [null, null, null, null, ['tomato', 1], ['tomato', 2], null, null]);
  state.plots[0][2].tilled = true; state.plots[0][2].watered = false;
  state.plots[0][3].tilled = true; state.plots[0][3].watered = false;
  state.plots[1][0].tilled = true; state.plots[1][0].watered = false;
  state.plots[1][1].tilled = true; state.plots[1][1].watered = true;
  state.goals.forEach((g) => { g.done = true; });
  state.toast = 'Winter day 1 — the garden rests. Plan spring: carrots and lettuce love a cold start.';
  return state;
}

export const DEMOS = { cover: demoCover, plant: demoPlant, harvest: demoHarvest, winter: demoWinter };

export function applyDemo(state, name) {
  const fn = DEMOS[name];
  if (fn) return fn(state);
  return state;
}

// Weather is deterministic per (seed, day): roughly a quarter of days rain,
// which waters every tilled bed for free. The forecast is a real system
// the player plans around, and it shows in the top bar.
export function weatherForDay(dayIndex, seed) {
  let h = (seed ^ Math.imul(dayIndex + 1, 2654435761)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  const r = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  if (r < 0.25) return 'rain';
  if (r < 0.4) return 'cloud';
  return 'sun';
}

export function weatherLabel(w) {
  return w === 'rain' ? 'Rain' : w === 'cloud' ? 'Cloudy' : 'Sunny';
}

export function cropStage(cropId, progress) {
  const grow = CROPS[cropId].growDays;
  if (progress <= 0) return 0;
  if (progress >= grow) return 3;
  if (progress >= grow * 0.55) return 2;
  return 1;
}

export function cropInSeason(cropId, seasonId) {
  return CROPS[cropId].seasons.includes(seasonId);
}

export function seasonName(dayIndex) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor(dayIndex / SEASON_LENGTH) % 4];
}

export { CROP_ORDER };
