// Starlight Survey: every tuning number, colour and planet in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 460,
  maxSpeed: 330,
  drag: 0.55,
  invulnerable: 2,
};

export const FUEL = {
  max: 120,
  thrustDrain: 6,
  idleDrain: 0.4,
  stationRefill: 35,
  crystalBonus: 6,
};

export const HULL_MAX = 3;

export const STATION = { x: 150, y: 360, radius: 46, dockRadius: 132 };

/** Planets worth reaching: name, place, size, colour, survey value and what the log records. */
export const PLANETS = [
  { name: 'Kepler-442b', x: 420, y: 170, radius: 52, color: '#4fa8e0', ring: false, value: 120, fact: 'Liquid water ocean' },
  { name: 'Vera Prime', x: 760, y: 130, radius: 44, color: '#e0a34f', ring: true, value: 100, fact: 'Methane lakes' },
  { name: 'Thalassa', x: 1080, y: 240, radius: 58, color: '#3fb8a6', ring: false, value: 140, fact: 'Ancient riverbeds' },
  { name: 'Ember-9', x: 980, y: 560, radius: 40, color: '#e05f4f', ring: false, value: 110, fact: 'Volcanic vents' },
  { name: 'Nocturne', x: 560, y: 580, radius: 48, color: '#8f7fe0', ring: true, value: 130, fact: 'Subsurface ice' },
  { name: 'Aurora Minor', x: 300, y: 470, radius: 36, color: '#7fd0e0', ring: false, value: 90, fact: 'Aurora storms' },
];

/** How close the ship must be to scan, and how fast a scan fills (per second). */
export const SCAN = { reach: 66, rate: 0.5 };

export const ASTEROIDS = { count: 10, minRadius: 14, maxRadius: 30, minSpeed: 18, maxSpeed: 45 };

export const CRYSTALS = { count: 8, radius: 11, data: 25 };

export const PALETTE = {
  backdrop: '#04060f',
  nebulaA: '#2a1b4d',
  nebulaB: '#0d3a44',
  panel: 'rgba(10, 18, 34, 0.82)',
  panelEdge: '#2c4a6b',
  text: '#eef4fb',
  muted: '#93a7bd',
  accent: '#58d6ff',
  amber: '#ffc857',
  green: '#5fe08a',
  red: '#ff6b5e',
  ship: '#dfe9f5',
  flame: '#ffb347',
  crystal: '#5ef2e0',
  asteroid: '#8d97a8',
  station: '#c8d6e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-survey.best';
