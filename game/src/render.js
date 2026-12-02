// Renderer: everything the player sees, drawn on one canvas — sky, beds,
// crops at every growth stage, the gardener holding the current tool, and
// the sidebar with tools, seed pouch, harvest basket, season calendar and
// goals. No images, no fonts from the network: only canvas shapes and
// system fonts, so the game renders identically anywhere.

import {
  CANVAS_W, CANVAS_H, GRID_COLS, GRID_ROWS, SEASON_LENGTH, SEASONS,
  CROPS, CROP_ORDER, TOOLS, GARDEN, SIDEBAR, BOTTOM, END_DAY_BTN,
  PANELS, SEED_HINT, plotRect, toolRect, seedCardRect,
  seasonIndexOf, dayInSeason,
} from './config.js';
import { cropStage, weatherForDay, weatherLabel } from './state.js';
import { countRipe } from './garden.js';
import { makeRng } from './rng.js';

const FONT = `'Trebuchet MS', Verdana, 'DejaVu Sans', sans-serif`;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// ---- plants: one recognisable silhouette per crop, per growth stage ----
function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSprout(ctx, cx, baseY, s, leaf) {
  ctx.strokeStyle = '#4e8a2f';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 2 * s, baseY - 12 * s, cx, baseY - 18 * s);
  ctx.stroke();
  drawLeaf(ctx, cx, baseY - 14 * s, 16 * s, -0.7, leaf);
  drawLeaf(ctx, cx, baseY - 14 * s, 16 * s, -2.4, leaf);
}

function drawPlant(ctx, crop, stage, cx, cy, s, t) {
  const baseY = cy + 34 * s;
  if (stage === 0) {
    // Seeds just sown: three dots on a little mound.
    ctx.fillStyle = '#8a6a45';
    ellipse(ctx, cx, baseY - 2 * s, 20 * s, 5 * s);
    ctx.fillStyle = '#6d4c2f';
    circle(ctx, cx - 10 * s, baseY - 4 * s, 3 * s);
    circle(ctx, cx, baseY - 6 * s, 3 * s);
    circle(ctx, cx + 10 * s, baseY - 4 * s, 3 * s);
    return;
  }
  if (stage === 1) {
    drawSprout(ctx, cx, baseY, s, crop.leaf);
    drawSprout(ctx, cx + 12 * s, baseY, 0.8 * s, crop.leaf);
    drawSprout(ctx, cx - 12 * s, baseY, 0.8 * s, crop.leaf);
    return;
  }
  // Stages 2 (growing) and 3 (mature): a full plant, fruit only when ripe.
  const ripe = stage === 3;
  const g = ripe ? 1 : 0.72; // growing plants are smaller and fruitless
  if (crop.id === 'carrot') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3 * s;
    for (const dx of [-14, -5, 4, 13]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s * g, baseY);
      ctx.quadraticCurveTo(cx + (dx + 4) * s * g, baseY - 22 * s * g, cx + (dx + 8) * s * g, baseY - 30 * s * g);
      ctx.stroke();
    }
    drawLeaf(ctx, cx - 6 * s, baseY - 22 * s * g, 18 * s * g, -0.9, crop.leaf);
    drawLeaf(ctx, cx + 6 * s, baseY - 22 * s * g, 18 * s * g, -2.2, crop.leaf);
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx - 8 * s, baseY - 4 * s, 9 * s, 7 * s);
      ellipse(ctx, cx + 9 * s, baseY - 4 * s, 9 * s, 7 * s);
    }
  } else if (crop.id === 'lettuce') {
    for (const [dx, dy, r] of [[-12, -8, 13], [10, -10, 14], [0, -16, 15], [-4, -4, 12], [8, -4, 11]]) {
      ctx.fillStyle = dx % 2 === 0 ? crop.leaf : crop.fruit;
      circle(ctx, cx + dx * s * g, baseY + dy * s * g, r * s * g);
    }
  } else if (crop.id === 'strawberry') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 6 * s, baseY - 16 * s, cx - 2 * s, baseY - 24 * s * g);
    ctx.stroke();
    drawLeaf(ctx, cx, baseY - 16 * s * g, 20 * s * g, -0.8, crop.leaf);
    drawLeaf(ctx, cx, baseY - 16 * s * g, 20 * s * g, -2.3, crop.leaf);
    drawLeaf(ctx, cx, baseY - 10 * s * g, 18 * s * g, -1.57, crop.leaf);
    if (ripe) {
      for (const [dx, dy] of [[-12, -6], [10, -10], [2, -2]]) {
        ctx.fillStyle = crop.fruit;
        circle(ctx, cx + dx * s, baseY + dy * s, 6.5 * s);
        ctx.fillStyle = '#ffd9de';
        circle(ctx, cx + dx * s - 2 * s, baseY + dy * s - 2 * s, 1.8 * s);
      }
    }
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 8 * s, baseY - 20 * s, cx - 2 * s, baseY - 34 * s * g);
    ctx.quadraticCurveTo(cx + 6 * s, baseY - 26 * s, cx + 2 * s, baseY - 14 * s * g);
    ctx.stroke();
    drawLeaf(ctx, cx - 4 * s, baseY - 18 * s * g, 18 * s * g, -0.9, crop.leaf);
    drawLeaf(ctx, cx + 4 * s, baseY - 24 * s * g, 18 * s * g, -2.2, crop.leaf);
    drawLeaf(ctx, cx, baseY - 30 * s * g, 16 * s * g, -1.57, crop.leaf);
    if (ripe) {
      for (const [dx, dy] of [[-14, -8], [12, -16], [4, -4]]) {
        ctx.fillStyle = crop.fruit;
        circle(ctx, cx + dx * s, baseY + dy * s, 8 * s);
        ctx.fillStyle = '#ff8a7a';
        circle(ctx, cx + dx * s - 2.5 * s, baseY + dy * s - 2.5 * s, 2.5 * s);
      }
    }
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 4 * s, baseY - 26 * s, cx, baseY - 46 * s * g);
    ctx.stroke();
    drawLeaf(ctx, cx, baseY - 18 * s * g, 20 * s * g, -0.8, crop.leaf);
    drawLeaf(ctx, cx, baseY - 26 * s * g, 18 * s * g, -2.4, crop.leaf);
    const hy = baseY - 48 * s * g;
    const headR = (ripe ? 15 : 10) * s;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * (headR + 4 * s), hy + Math.sin(a) * (headR + 4 * s), 6 * s, 3.5 * s);
    }
    ctx.fillStyle = '#7a4a1f';
    circle(ctx, cx, hy, headR);
    if (ripe) {
      ctx.fillStyle = '#a8763e';
      circle(ctx, cx - 4 * s, hy - 3 * s, 2 * s);
      circle(ctx, cx + 5 * s, hy + 2 * s, 2 * s);
      circle(ctx, cx, hy + 5 * s, 2 * s);
    }
  } else if (crop.id === 'pumpkin') {
    drawLeaf(ctx, cx - 10 * s, baseY - 8 * s * g, 24 * s * g, -0.6, crop.leaf);
    drawLeaf(ctx, cx + 12 * s, baseY - 10 * s * g, 24 * s * g, -2.5, crop.leaf);
    drawLeaf(ctx, cx, baseY - 16 * s * g, 22 * s * g, -1.57, crop.leaf);
    if (ripe) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, cx, baseY - 6 * s, 20 * s, 15 * s);
      ctx.strokeStyle = '#c25e1e';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(cx - 8 * s, baseY - 18 * s);
      ctx.quadraticCurveTo(cx - 10 * s, baseY - 6 * s, cx - 8 * s, baseY + 6 * s);
      ctx.moveTo(cx + 8 * s, baseY - 18 * s);
      ctx.quadraticCurveTo(cx + 10 * s, baseY - 6 * s, cx + 8 * s, baseY + 6 * s);
      ctx.stroke();
      ctx.strokeStyle = crop.stem;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 20 * s);
      ctx.quadraticCurveTo(cx + 2 * s, baseY - 28 * s, cx + 8 * s, baseY - 28 * s);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#7fae4e';
      ellipse(ctx, cx, baseY - 4 * s, 10 * s * g, 8 * s * g);
    }
  }
  if (ripe) {
    // A gentle sparkle says "ready to pick".
    const tw = 0.5 + 0.5 * Math.sin(t / 300 + cx);
    ctx.fillStyle = `rgba(255, 236, 120, ${0.55 + 0.45 * tw})`;
    star(ctx, cx + 26 * s, baseY - 34 * s, 5 * s);
    star(ctx, cx - 28 * s, baseY - 26 * s, 4 * s);
  }
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.4;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

// ---- tool icons, shared by the tool buttons and the gardener's hand ----
export function drawToolIcon(ctx, toolId, x, y, s, color = '#5b4636') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  if (toolId === 'hoe') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(8, -10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -10);
    ctx.lineTo(16, -2);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'can') {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(10, -6);
    ctx.lineTo(8, 10);
    ctx.lineTo(-8, 10);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(18, -10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.quadraticCurveTo(-14, -14, -6, -14);
    ctx.stroke();
    ctx.fillStyle = '#4a90d9';
    circle(ctx, -14, -14, 2);
    circle(ctx, -10, -18, 2);
  } else {
    // Harvest hand: a friendly open palm.
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.quadraticCurveTo(-12, 2, -10, -4);
    ctx.lineTo(-6, -12);
    ctx.lineTo(-2, -4);
    ctx.lineTo(2, -13);
    ctx.lineTo(6, -4);
    ctx.lineTo(10, -11);
    ctx.lineTo(12, -2);
    ctx.quadraticCurveTo(13, 8, 8, 12);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f6c945';
  circle(ctx, x, y, r);
  ctx.strokeStyle = '#c9961a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9961a';
  ctx.font = `bold ${Math.round(r * 1.1)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 0.5);
}

// ---- the gardener, standing at the foot of the beds holding the tool ----
function drawGardener(ctx, state, x, y, s) {
  const sel = state.selected;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(ctx, x, y + 2 * s, 34 * s, 7 * s);
  // Legs and boots.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(x - 14 * s, y - 26 * s, 11 * s, 26 * s);
  ctx.fillRect(x + 3 * s, y - 26 * s, 11 * s, 26 * s);
  // Apron body.
  ctx.fillStyle = '#4e9a3d';
  roundRect(ctx, x - 18 * s, y - 62 * s, 36 * s, 40 * s, 8 * s);
  ctx.fill();
  ctx.fillStyle = '#6db33f';
  ctx.fillRect(x - 18 * s, y - 62 * s, 36 * s, 8 * s);
  // Arms reaching to the tool.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y - 52 * s);
  ctx.lineTo(x + 22 * s, y - 34 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 14 * s, y - 52 * s);
  ctx.lineTo(x + 24 * s, y - 40 * s);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  circle(ctx, x, y - 72 * s, 13 * s);
  ctx.fillStyle = '#f6d878';
  ellipse(ctx, x, y - 80 * s, 22 * s, 6 * s);
  ctx.fillStyle = '#eec95c';
  ctx.beginPath();
  ctx.arc(x, y - 81 * s, 12 * s, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c9961a';
  ctx.fillRect(x - 12 * s, y - 84 * s, 24 * s, 3 * s);
  // Eyes and smile.
  ctx.fillStyle = '#3a2a1a';
  circle(ctx, x - 5 * s, y - 73 * s, 1.6 * s);
  circle(ctx, x + 5 * s, y - 73 * s, 1.6 * s);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.arc(x, y - 69 * s, 4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // The tool in hand.
  const tx = x + 30 * s;
  const ty = y - 32 * s;
  if (sel.kind === 'tool' && sel.id === 'can') {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(1.4 * s, 1.4 * s);
    ctx.fillStyle = '#4a90d9';
    ctx.strokeStyle = '#2f6db0';
    ctx.lineWidth = 2;
    roundRect(ctx, -14, -10, 26, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(26, -16);
    ctx.lineTo(30, -12);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.quadraticCurveTo(-22, -18, -12, -20);
    ctx.stroke();
    ctx.restore();
    // Droplets falling from the spout.
    ctx.fillStyle = '#7db8e8';
    circle(ctx, tx + 34 * s, ty - 6 * s, 3 * s);
    circle(ctx, tx + 30 * s, ty + 4 * s, 2.5 * s);
    circle(ctx, tx + 38 * s, ty + 8 * s, 2 * s);
  } else if (sel.kind === 'tool' && sel.id === 'hoe') {
    drawToolIcon(ctx, 'hoe', tx, ty, 1.6 * s, '#5b4636');
  } else if (sel.kind === 'tool' && sel.id === 'hand') {
    ctx.fillStyle = '#d9a05b';
    roundRect(ctx, tx - 12 * s, ty - 8 * s, 26 * s, 18 * s, 4 * s);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    circle(ctx, tx - 4 * s, ty - 12 * s, 5 * s);
    circle(ctx, tx + 6 * s, ty - 10 * s, 5 * s);
  } else if (sel.kind === 'seed') {
    const crop = CROPS[sel.id];
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2 * s;
    roundRect(ctx, tx - 13 * s, ty - 14 * s, 26 * s, 30 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    drawSprout(ctx, tx, ty + 8 * s, 0.9 * s, crop.leaf);
  }
  // Label under the gardener naming what is in hand.
  const label = sel.kind === 'seed' ? `${CROPS[sel.id].name} seeds` : TOOLS.find((t) => t.id === sel.id).name;
  text(ctx, `In hand: ${label}`, 10, y + 18 * s, 12, '#5b4636', 'bold', 'left');
}

// ---- panels ----
function panel(ctx, rect, title) {
  ctx.fillStyle = 'rgba(255, 251, 240, 0.96)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (title) text(ctx, title, rect.x + 12, rect.y + 18, 13, '#7a5c2e', 'bold');
}

export function draw(state, ctx, t) {
  const seasonIdx = seasonIndexOf(state.dayIndex);
  const season = SEASONS[seasonIdx];
  const winter = season.id === 'winter';

  // Sky and hills.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, winter ? '#cfe4f2' : season.sky);
  sky.addColorStop(0.55, winter ? '#e8f2f8' : '#fdf6d8');
  sky.addColorStop(1, '#f7ecd2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Sun and clouds (seeded, so they sit still between renders).
  const rng = makeRng(state.seed);
  ctx.fillStyle = winter ? '#f2e6b8' : '#ffd94d';
  circle(ctx, 1160, 52, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = 120 + rng() * 900;
    const cy = 30 + rng() * 40;
    ellipse(ctx, cx, cy, 42, 14);
    ellipse(ctx, cx + 26, cy + 4, 30, 11);
  }
  // Rolling hills.
  ctx.fillStyle = winter ? '#dfe9d8' : '#a5d977';
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(320, 90, 640, 140);
  ctx.quadraticCurveTo(960, 185, CANVAS_W, 130);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.lineTo(0, CANVAS_H);
  ctx.closePath();
  ctx.fill();

  // Grass lawn the beds sit on.
  ctx.fillStyle = winter ? '#e8eef2' : '#8fce62';
  roundRect(ctx, 8, GARDEN.y - 12, 856, 548, 16);
  ctx.fill();
  if (winter) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    roundRect(ctx, 8, GARDEN.y - 12, 856, 548, 16);
    ctx.fill();
  }

  drawTopBar(state, ctx, season);
  drawGarden(state, ctx, season, t);
  drawSidebar(state, ctx, season, t);
  drawBottomStrip(state, ctx, t);

  // Drifting pollen / snow, fixed in demo shots by the frozen clock.
  const prng = makeRng(state.seed + 77);
  for (let i = 0; i < 26; i++) {
    const px = prng() * CANVAS_W;
    const py = prng() * 600;
    const drift = winter ? 0 : Math.sin(t / 900 + i) * 8;
    ctx.fillStyle = winter ? 'rgba(255,255,255,0.9)' : 'rgba(255,244,170,0.75)';
    circle(ctx, px + drift, py + (winter ? (t / 40 + i * 37) % 640 : 0), winter ? 2.5 : 2);
  }

  // Hover outline on the plot under the mouse.
  if (state.hover) {
    const r = plotRect(state.hover.col, state.hover.row);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
}

function drawTopBar(state, ctx, season) {
  ctx.fillStyle = 'rgba(122, 92, 46, 0.92)';
  roundRect(ctx, 8, 8, CANVAS_W - 16, 48, 12);
  ctx.fill();
  // Sunflower mark beside the title.
  ctx.save();
  ctx.translate(34, 32);
  ctx.fillStyle = '#f6c945';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ellipse(ctx, Math.cos(a) * 9, Math.sin(a) * 9, 5, 2.6);
  }
  ctx.fillStyle = '#7a4a1f';
  circle(ctx, 0, 0, 6);
  ctx.restore();
  text(ctx, 'Sunnypatch Hollow', 52, 38, 24, '#fff8e6', 'bold');
  const todayW = weatherLabel(weatherForDay(state.dayIndex, state.seed));
  const tomorrowW = weatherLabel(weatherForDay(state.dayIndex + 1, state.seed));
  text(ctx, `Today ${todayW} · Tomorrow ${tomorrowW}`, 320, 38, 13, '#e8d9b8', 'normal');

  drawCoin(ctx, 560, 32, 12);
  text(ctx, `${state.coins}`, 578, 38, 20, '#fff8e6', 'bold');
  text(ctx, `Score ${state.score}`, 660, 38, 16, '#ffe9a8', 'bold');

  const day = dayInSeason(state.dayIndex);
  text(ctx, `${season.name} · Day ${day} of ${SEASON_LENGTH} · Year ${state.year}`, 800, 38, 16, '#fff8e6', 'bold');

  // End Day button.
  const b = END_DAY_BTN;
  ctx.fillStyle = '#5da83c';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#3f7d33';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'End Day  (Space)', b.x + b.w / 2, b.y + 26, 15, '#ffffff', 'bold', 'center');
}

function drawGarden(state, ctx, season, t) {
  const winter = season.id === 'winter';
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const p = state.plots[r][c];
      const rect = plotRect(c, r);
      // The bed itself.
      if (!p.tilled) {
        ctx.fillStyle = winter ? '#cfd8c8' : '#7cc24a';
        roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
        ctx.fill();
        // Grass tufts.
        ctx.strokeStyle = winter ? '#b9c4ae' : '#5da83c';
        ctx.lineWidth = 2;
        for (const [dx, dy] of [[20, 24], [55, 70], [78, 30], [35, 78]]) {
          ctx.beginPath();
          ctx.moveTo(rect.x + dx, rect.y + dy);
          ctx.lineTo(rect.x + dx - 4, rect.y + dy - 10);
          ctx.moveTo(rect.x + dx, rect.y + dy);
          ctx.lineTo(rect.x + dx + 4, rect.y + dy - 10);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = p.watered ? '#6d4c2f' : '#a97c50';
        roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
        ctx.fill();
        // Furrows.
        ctx.strokeStyle = p.watered ? '#54371f' : '#8a6a45';
        ctx.lineWidth = 3;
        for (let i = 1; i <= 3; i++) {
          const y = rect.y + (i * rect.h) / 4;
          ctx.beginPath();
          ctx.moveTo(rect.x + 8, y);
          ctx.lineTo(rect.x + rect.w - 8, y);
          ctx.stroke();
        }
        if (p.watered) {
          ctx.fillStyle = 'rgba(125, 184, 232, 0.9)';
          circle(ctx, rect.x + 18, rect.y + 16, 3);
          circle(ctx, rect.x + 82, rect.y + 22, 2.5);
          circle(ctx, rect.x + 70, rect.y + 84, 3);
        }
        if (winter) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          roundRect(ctx, rect.x, rect.y, rect.w, 14, 7);
          ctx.fill();
        }
      }
      if (p.crop) {
        const crop = CROPS[p.crop];
        const stage = cropStage(p.crop, p.progress);
        drawPlant(ctx, crop, stage, rect.x + rect.w / 2, rect.y + rect.h / 2 - 6, 1, t);
        if (p.ready) {
          ctx.font = `bold 11px ${FONT}`;
          const w = ctx.measureText('READY').width + 12;
          ctx.fillStyle = 'rgba(63, 125, 51, 0.85)';
          roundRect(ctx, rect.x + rect.w / 2 - w / 2, rect.y + 78, w, 17, 8);
          ctx.fill();
          text(ctx, 'READY', rect.x + rect.w / 2, rect.y + 91, 11, '#fff8e6', 'bold', 'center');
        }
      }
    }
  }
  // Fence along the top of the lawn.
  ctx.fillStyle = '#b98a56';
  for (let x = 20; x < 860; x += 42) {
    ctx.fillRect(x, GARDEN.y - 22, 6, 14);
  }
  ctx.fillRect(14, GARDEN.y - 18, 850, 4);
}

function drawSidebar(state, ctx, season, t) {
  // Tools.
  panel(ctx, PANELS.tools, 'Tools  (keys 1-3)');
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = state.selected.kind === 'tool' && state.selected.id === tool.id;
    ctx.fillStyle = selected ? '#dff0c8' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#5da83c' : '#d9c9a8';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawToolIcon(ctx, tool.id, r.x + 26, r.y + 24, 1.1);
    text(ctx, tool.name, r.x + 50, r.y + 22, 12, '#5b4636', 'bold');
    text(ctx, tool.blurb, r.x + 50, r.y + 40, 9, '#8a7a5c', 'normal');
    ctx.fillStyle = '#7a5c2e';
    circle(ctx, r.x + r.w - 12, r.y + r.h - 12, 9);
    text(ctx, tool.key, r.x + r.w - 12, r.y + r.h - 8, 11, '#fff8e6', 'bold', 'center');
  });

  // Seeds.
  panel(ctx, PANELS.seeds, 'Seed Pouch  (click a card to plant it)');
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const r = seedCardRect(i);
    const selected = state.selected.kind === 'seed' && state.selected.id === cropId;
    const count = state.seeds[cropId] ?? 0;
    ctx.fillStyle = selected ? '#dff0c8' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#5da83c' : '#d9c9a8';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    // Mini plant sketch on the card.
    drawPlant(ctx, crop, 3, r.x + 24, r.y + 26, 0.42, t);
    text(ctx, crop.name, r.x + 44, r.y + 20, 12, '#5b4636', 'bold');
    text(ctx, crop.blurb, r.x + 44, r.y + 35, 9.5, '#8a7a5c', 'normal');
    text(ctx, `x${count} seeds`, r.x + 12, r.y + 58, 11, count > 0 ? '#5b4636' : '#c25e1e', 'bold');
    // Buy button.
    const buy = { x: r.x + r.w - 52, y: r.y + 46, w: 42, h: 22 };
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#f6c945' : '#e0d6c0';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `+1  ${crop.seedPrice}c`, buy.x + buy.w / 2, buy.y + 15, 10, '#5b4636', 'bold', 'center');
    if (selected) {
      ctx.fillStyle = '#5da83c';
      roundRect(ctx, r.x + r.w - 38, r.y - 6, 34, 14, 7);
      ctx.fill();
      text(ctx, 'IN USE', r.x + r.w - 21, r.y + 4, 8, '#ffffff', 'bold', 'center');
    }
  });
  ctx.fillStyle = '#8a7a5c';
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Tip: seeds cost coins — harvests earn them back.', SEED_HINT.x, SEED_HINT.y + 10);

  // Harvest basket.
  panel(ctx, PANELS.basket, 'Harvest Basket');
  const ripe = countRipe(state);
  text(ctx, `Ripe now: ${ripe} crop${ripe === 1 ? '' : 's'}   ·   Earned: ${state.earnedCoins} coins`, PANELS.basket.x + 12, PANELS.basket.y + 38, 12, '#5b4636', 'bold');
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = PANELS.basket.x + 12 + col * 122;
    const y = PANELS.basket.y + 62 + row * 22;
    ctx.fillStyle = crop.fruit;
    circle(ctx, x + 6, y - 4, 6);
    text(ctx, `${crop.name}: ${state.basket[cropId] ?? 0}`, x + 16, y, 12, '#5b4636', 'normal');
  });

  // Season calendar.
  panel(ctx, PANELS.calendar, 'Season Calendar');
  const cellW = 26;
  const cellH = 19;
  const labelW = 66;
  const gridX = PANELS.calendar.x + 12 + labelW;
  const gridY = PANELS.calendar.y + 28;
  SEASONS.forEach((s, si) => {
    const y = gridY + si * (cellH + 3);
    text(ctx, s.name, PANELS.calendar.x + 12, y + 15, 12, s.color, 'bold');
    for (let d = 0; d < SEASON_LENGTH; d++) {
      const x = gridX + d * (cellW + 3);
      const globalDay = si * SEASON_LENGTH + d;
      const isCurrent = globalDay === state.dayIndex;
      const isPast = globalDay < state.dayIndex;
      ctx.fillStyle = isCurrent ? '#f6c945' : isPast ? s.soft : '#ffffff';
      roundRect(ctx, x, y, cellW, cellH, 5);
      ctx.fill();
      ctx.strokeStyle = isCurrent ? '#c9961a' : '#d9c9a8';
      ctx.lineWidth = isCurrent ? 2.5 : 1;
      ctx.stroke();
      text(ctx, `${d + 1}`, x + cellW / 2, y + 14, 11, isCurrent ? '#5b4636' : '#8a7a5c', isCurrent ? 'bold' : 'normal', 'center');
      if (isPast) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 11);
        ctx.lineTo(x + 12, y + 15);
        ctx.lineTo(x + 19, y + 6);
        ctx.stroke();
      }
    }
  });
  // The current day is the gold cell; the top bar already names the
  // season, day and year, so no label is needed under the grid.

  // Goals.
  panel(ctx, PANELS.goals, 'Garden Goals  (+25 coins each)');
  state.goals.forEach((goal, i) => {
    const y = PANELS.goals.y + 40 + i * 20;
    ctx.fillStyle = goal.done ? '#5da83c' : '#ffffff';
    roundRect(ctx, PANELS.goals.x + 12, y - 11, 14, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#5da83c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (goal.done) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(PANELS.goals.x + 15, y - 4);
      ctx.lineTo(PANELS.goals.x + 18, y - 1);
      ctx.lineTo(PANELS.goals.x + 23, y - 8);
      ctx.stroke();
    }
    ctx.fillStyle = goal.done ? '#8a9a7a' : '#5b4636';
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(goal.text, PANELS.goals.x + 32, y + 1);
    if (goal.done) {
      const w = ctx.measureText(goal.text).width;
      ctx.strokeStyle = '#8a9a7a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PANELS.goals.x + 32, y - 3);
      ctx.lineTo(PANELS.goals.x + 32 + w, y - 3);
      ctx.stroke();
    }
  });
}

function drawBottomStrip(state, ctx, t) {
  // Path the gardener stands on.
  ctx.fillStyle = '#e8d9b8';
  roundRect(ctx, 8, BOTTOM.y, 856, BOTTOM.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawGardener(ctx, state, 84, BOTTOM.y + 66, 1);

  // Toast: the game's running message.
  const msg = state.toast;
  ctx.font = `13px ${FONT}`;
  const maxW = 620;
  const tw = Math.min(ctx.measureText(msg).width + 28, maxW);
  ctx.fillStyle = 'rgba(255, 251, 240, 0.95)';
  roundRect(ctx, 170, BOTTOM.y + 14, tw, 30, 15);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a8';
  ctx.stroke();
  text(ctx, msg.length > 88 ? msg.slice(0, 85) + '…' : msg, 184, BOTTOM.y + 33, 13, '#5b4636', 'normal');

  // Controls hint.
  text(ctx, 'Click a bed to use the tool in hand.', 210, BOTTOM.y + 62, 12, '#8a7a5c', 'normal');
  text(ctx, 'Keys: 1 Hoe · 2 Can · 3 Hand · 4-9 Seeds · Space End Day', 210, BOTTOM.y + 80, 12, '#8a7a5c', 'normal');

  // Day summary, if the last End Day produced one.
  if (state.daySummary) {
    const s = state.daySummary;
    text(ctx, `Yesterday: ${s.grew} grew · ${s.ripened} ripened · ${s.thirsty} thirsty`, 560, BOTTOM.y + 62, 12, '#7a5c2e', 'bold');
  }
}
