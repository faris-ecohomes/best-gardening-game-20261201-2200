// Garden rules: tilling, planting, watering, harvesting, and the day
// turning over. Every rule reads from config and writes to state only.

import { CROPS, GRID_COLS, GRID_ROWS, SEASON_LENGTH, SEASONS_PER_YEAR } from './config.js';
import { cropInSeason, seasonName, weatherForDay } from './state.js';

export function tillPlot(state, col, row) {
  const p = state.plots[row][col];
  if (p.tilled || p.crop) return 'That plot is already worked.';
  p.tilled = true;
  return 'Soil tilled — ready for seeds.';
}

export function plantSeed(state, col, row, cropId) {
  const p = state.plots[row][col];
  const crop = CROPS[cropId];
  if (!p.tilled) return 'Till the grass first with the hoe.';
  if (p.crop) return 'Something already grows here.';
  if ((state.seeds[cropId] ?? 0) <= 0) return `No ${crop.name} seeds left — buy more below.`;
  state.seeds[cropId] -= 1;
  p.crop = cropId;
  p.progress = 0;
  p.ready = false;
  state.plantedCount += 1;
  const season = seasonName(state.dayIndex);
  if (!cropInSeason(cropId, season.toLowerCase())) {
    return `${crop.name} planted — it grows slowly out of season. Water it daily!`;
  }
  return `${crop.name} planted. Water it so it can grow!`;
}

export function waterPlot(state, col, row) {
  const p = state.plots[row][col];
  if (!p.tilled) return 'Water only works on tilled soil.';
  if (p.watered) return 'Already watered today.';
  p.watered = true;
  state.wateredCount += 1;
  return p.crop ? `Watered the ${CROPS[p.crop].name}.` : 'Soil watered and dark.';
}

export function harvestPlot(state, col, row) {
  const p = state.plots[row][col];
  if (!p.crop) return 'Nothing to pick here.';
  if (!p.ready) return `The ${CROPS[p.crop].name} is not ripe yet — give it water and time.`;
  const crop = CROPS[p.crop];
  state.coins += crop.sellPrice;
  state.score += crop.sellPrice + 10;
  state.earnedCoins += crop.sellPrice;
  state.harvestedCount += 1;
  state.basket[p.crop] = (state.basket[p.crop] ?? 0) + 1;
  p.crop = null;
  p.progress = 0;
  p.ready = false;
  p.watered = false; // the bed stays tilled but dries out after picking
  return `Harvested ${crop.name} — sold for ${crop.sellPrice} coins!`;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedPrice) return `Not enough coins for ${crop.name} seeds (${crop.seedPrice}).`;
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`;
}

export function applyTool(state, col, row) {
  const sel = state.selected;
  if (sel.kind === 'seed') return plantSeed(state, col, row, sel.id);
  if (sel.id === 'hoe') return tillPlot(state, col, row);
  if (sel.id === 'can') return waterPlot(state, col, row);
  if (sel.id === 'hand') return harvestPlot(state, col, row);
  return '';
}

// One day passes: watered crops grow, water dries, the calendar moves on.
// Rain waters every tilled bed for free — the forecast is worth checking.
export function endDay(state) {
  let grew = 0;
  let ripened = 0;
  let thirsty = 0;
  const seasonId = seasonName(state.dayIndex).toLowerCase();
  const rained = weatherForDay(state.dayIndex, state.seed) === 'rain';
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const p = state.plots[r][c];
      if (!p.crop || p.ready) {
        if (p.crop && !p.ready) thirsty += p.watered || rained ? 0 : 1;
        p.watered = false;
        continue;
      }
      if (p.watered || rained) {
        const rate = cropInSeason(p.crop, seasonId) ? 1 : 0.5;
        p.progress += rate;
        grew += 1;
        if (p.progress >= CROPS[p.crop].growDays) {
          p.ready = true;
          p.progress = CROPS[p.crop].growDays;
          ripened += 1;
        }
      } else {
        thirsty += 1;
      }
      p.watered = false;
    }
  }
  const wasLastDayOfYear = state.dayIndex === SEASON_LENGTH * SEASONS_PER_YEAR - 1;
  state.dayIndex += 1;
  if (wasLastDayOfYear) {
    state.dayIndex = 0;
    state.year += 1;
  }
  const season = seasonName(state.dayIndex);
  const dayIn = (state.dayIndex % SEASON_LENGTH) + 1;
  state.daySummary = { grew, ripened, thirsty };
  checkGoals(state);
  let msg = `Day ${dayIn} of ${season}, year ${state.year}. ${grew} crop${grew === 1 ? '' : 's'} grew`;
  if (ripened > 0) msg += `, ${ripened} ripened`;
  if (thirsty > 0) msg += `, ${thirsty} thirsty (unwatered)`;
  msg += '.';
  if (rained) msg += ' Rain watered every bed today.';
  if (dayIn === 1) msg += ` A new season begins — check what grows best in ${season}!`;
  return msg;
}

export function checkGoals(state) {
  for (const goal of state.goals) {
    if (!goal.done && goal.check(state)) {
      goal.done = true;
      state.coins += 25;
      state.score += 50;
      state.toast = `Goal complete: "${goal.text}" — bonus 25 coins!`;
    }
  }
}

export function countRipe(state) {
  let n = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (state.plots[r][c].ready) n += 1;
    }
  }
  return n;
}

export function inBounds(col, row) {
  return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
}
