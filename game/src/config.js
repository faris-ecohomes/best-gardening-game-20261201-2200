// Sunnypatch Hollow — static configuration: crops, seasons, tools and layout.
// Every number the game uses lives here so the other files only describe behaviour.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const GRID_COLS = 8;
export const GRID_ROWS = 5;
export const SEASON_LENGTH = 10; // days in each season
export const SEASONS_PER_YEAR = 4;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#69a844', soft: '#e8f6dc', accent: '#8fce62', sky: '#bfe6a8' },
  { id: 'summer', name: 'Summer', color: '#d99a06', soft: '#fdf3cf', accent: '#f6c945', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#c25e1e', soft: '#fdeeda', accent: '#eda15c', sky: '#f6c89a' },
  { id: 'winter', name: 'Winter', color: '#4a7ea6', soft: '#e3f0f8', accent: '#9cc3de', sky: '#cfe4f2' },
];

// A crop: which seasons it loves, how many watered days it needs to ripen,
// what a seed costs and what a ripe harvest sells for.
export const CROPS = {
  carrot: {
    id: 'carrot', name: 'Carrot', seasons: ['spring'], growDays: 2,
    seedPrice: 8, sellPrice: 22, leaf: '#4e9a3d', fruit: '#e8862e', stem: '#5da83c',
    blurb: 'Quick grower',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', seasons: ['spring', 'summer'], growDays: 2,
    seedPrice: 10, sellPrice: 26, leaf: '#7cc24a', fruit: '#a5d977', stem: '#6db33f',
    blurb: 'Leafy & light',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', seasons: ['spring', 'summer'], growDays: 3,
    seedPrice: 18, sellPrice: 45, leaf: '#3f8f3a', fruit: '#e83a4e', stem: '#4e9a3d',
    blurb: 'Sweet berries',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', seasons: ['summer'], growDays: 3,
    seedPrice: 15, sellPrice: 40, leaf: '#3e7d32', fruit: '#e23b2e', stem: '#4e8a2f',
    blurb: 'Sun-ripened',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', seasons: ['summer', 'autumn'], growDays: 4,
    seedPrice: 20, sellPrice: 55, leaf: '#4e9a3d', fruit: '#f6c945', stem: '#5d8a2f',
    blurb: 'Tall & bright',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', seasons: ['autumn'], growDays: 5,
    seedPrice: 30, sellPrice: 90, leaf: '#3f7d33', fruit: '#ef7d1a', stem: '#4e8a2f',
    blurb: 'Autumn star',
  },
};
export const CROP_ORDER = ['carrot', 'lettuce', 'strawberry', 'tomato', 'sunflower', 'pumpkin'];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', blurb: 'Till the grass' },
  { id: 'can', name: 'Water Can', key: '2', blurb: 'Water the soil' },
  { id: 'hand', name: 'Harvest', key: '3', blurb: 'Pick the ripe' },
];

// ---- layout (shared by render and input so hit zones always match the drawing) ----
export const TOP_H = 64;
export const GARDEN = { x: 20, y: 84, cell: 100, gap: 6 };
export const SIDEBAR = { x: 884, y: 84, w: 376 };
export const BOTTOM = { y: 620, h: 92 };

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.cell + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.cell + GARDEN.gap),
    w: GARDEN.cell,
    h: GARDEN.cell,
  };
}

export function toolRect(index) {
  const w = 118;
  return { x: SIDEBAR.x + index * (w + 8), y: SIDEBAR.y, w, h: 62 };
}

export function seedCardRect(index) {
  const cols = 3;
  const w = 120;
  const h = 78;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return { x: SIDEBAR.x + col * (w + 8), y: 184 + row * (h + 8), w, h };
}

export const PANELS = {
  tools: { x: SIDEBAR.x, y: SIDEBAR.y - 22, w: SIDEBAR.w, h: 92 },
  seeds: { x: SIDEBAR.x, y: 162, w: SIDEBAR.w, h: 194 },
  basket: { x: SIDEBAR.x, y: 364, w: SIDEBAR.w, h: 114 },
  calendar: { x: SIDEBAR.x, y: 486, w: SIDEBAR.w, h: 122 },
  goals: { x: SIDEBAR.x, y: 616, w: SIDEBAR.w, h: 96 },
};

export const END_DAY_BTN = { x: 1120, y: 12, w: 140, h: 40 };
export const SEED_HINT = { x: SIDEBAR.x, y: 352, w: SIDEBAR.w, h: 14 };

export function seasonOfDay(dayIndex) {
  // dayIndex is 0-based across the year (0..39).
  return SEASONS[Math.floor(dayIndex / SEASON_LENGTH) % SEASONS_PER_YEAR];
}

export function dayInSeason(dayIndex) {
  return (dayIndex % SEASON_LENGTH) + 1;
}

export function seasonIndexOf(dayIndex) {
  return Math.floor(dayIndex / SEASON_LENGTH) % SEASONS_PER_YEAR;
}
