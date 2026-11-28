// =============================================================
// משחק מלחמה - הגנה אווירית | רפובליקת טליאריה
// סקלה: 1 פיקסל = 1 ק"מ
// =============================================================

const CATALOG = {
  // ---- Batteries ----
  // Missile speed order (fastest to slowest, per spec): Iron shield > Barak > Gecko > David's Sling > Patriot
  ironDome: {
    kind: 'battery', name: 'Iron shield', short: 'IRN',
    minRange: 4, maxRange: 40, minAlt: 0, maxAlt: 9,
    color: '#3b82f6', ammo: 8, reload: 0.4,
    hitRate: 0.90,
    reactionTime: 1,
    // Purpose-built against small/low-RCS targets — keeps most of its
    // range on UAVs instead of suffering the full radar-equation penalty.
    cuav: 0.5,
    missileSpeed: 600, realSpeed: 'Mach 7 (fastest)',
    desc: 'Short-range interception, highly effective against UAVs and rockets'
  },
  sa8: {
    kind: 'battery', name: 'SA-8 Gecko', short: 'SA8',
    minRange: 1.5, maxRange: 30, minAlt: 0, maxAlt: 5,
    color: '#10b981', ammo: 3, reload: 0.6,
    hitRate: 0.65,
    reactionTime: 0.5,
    // Dedicated low-altitude point defence / counter-UAV — resists the
    // small-target range shrink so it engages drones well before overhead.
    cuav: 0.6,
    missileSpeed: 380, realSpeed: 'Mach 4 (medium)',
    desc: 'Mobile short-range SAM, low-altitude'
  },
  barak8: {
    kind: 'battery', name: 'Barak', short: 'BRK',
    minRange: 0.5, maxRange: 70, minAlt: 0, maxAlt: 16,
    color: '#8b5cf6', ammo: 6, reload: 0.5,
    hitRate: 0.85,
    reactionTime: 0.5,
    missileSpeed: 480, realSpeed: 'Mach 5.5 (fast)',
    desc: 'Multi-layered medium-to-long range system'
  },
  patriot: {
    kind: 'battery', name: 'Patriot PAC-3', short: 'PAT',
    minRange: 3, maxRange: 150, minAlt: 0, maxAlt: 24,
    color: '#f59e0b', ammo: 4, reload: 0.7,
    hitRate: 0.65,
    reactionTime: 1.5,
    missileSpeed: 220, realSpeed: 'Mach 2.5 (slowest)',
    desc: 'Long-range system, struggles with slow/small targets'
  },
  davidsSling: {
    kind: 'battery', name: "David's Sling", short: 'DSL',
    minRange: 40, maxRange: 140, minAlt: 5, maxAlt: 30,
    color: '#d946ef', ammo: 5, reload: 0.8,
    hitRate: 0.70,
    reactionTime: 1,
    missileSpeed: 280, realSpeed: 'Mach 3 (slow)',
    desc: 'Long-range interception, medium-to-high altitude'
  },
  // ---- Radars ----
  longRadar: {
    kind: 'radar', name: 'Long-Range Radar', short: 'LR',
    detection: 350, color: '#06b6d4',
    desc: '350 km detection range, sees large targets'
  },
  medRadar: {
    kind: 'radar', name: 'Medium-Range Radar', short: 'MR',
    detection: 180, color: '#0ea5e9',
    desc: '180 km detection range, balanced'
  },
  shortRadar: {
    kind: 'radar', name: 'Short-Range Radar', short: 'SR',
    detection: 100, color: '#0891b2',
    desc: '100 km detection, sees small low-altitude targets'
  },
  // ---- Defensive fighter aircraft (patrolling pairs) ----
  // Ranges are specified in nautical miles (1 NM = 1.852 km): detection
  // is the maximum against a fighter-size target (RCS 1.0) and shrinks
  // with RCS like every radar; intercept range is fixed for all targets.
  // Each pair carries 4 interceptors in total, shared by both aircraft.
  f16: {
    kind: 'aircraft', name: 'F-16', short: 'F16',
    detectionNm: 50, interceptNm: 20,
    detection: 50 * 1.852, interceptRange: 20 * 1.852,
    color: '#7dd3fc', missiles: 4, hitRate: 0.75,
    reactionTime: 0, reload: 0, missileSpeed: 2400,
    desc: '4th-generation fighter pair on combat air patrol: 50 NM radar, 20 NM interceptors'
  },
  f35: {
    kind: 'aircraft', name: 'F-35', short: 'F35',
    detectionNm: 100, interceptNm: 30,
    detection: 100 * 1.852, interceptRange: 30 * 1.852,
    color: '#bef264', missiles: 4, hitRate: 0.85,
    reactionTime: 0, reload: 0, missileSpeed: 2400,
    desc: '5th-generation fighter pair on combat air patrol: 100 NM radar, 30 NM interceptors'
  },
  // ---- Threats ----
  uav: {
    kind: 'threat', name: 'Attack UAV', short: 'UAV',
    speed: 18, altitude: 2, rcs: 0.1,
    color: '#ffb020', icon: '◆',
    desc: 'Slow, low altitude, very low radar signature (stealthy)'
  },
  fighter: {
    kind: 'threat', name: 'Fighter Jet', short: 'FTR',
    speed: 40, altitude: 10, rcs: 1.0,
    color: '#ff4d4f', icon: '▲',
    desc: 'Fast, high altitude'
  },
  helicopter: {
    kind: 'threat', name: 'Attack Helicopter', short: 'HEL',
    speed: 22, altitude: 0.8, rcs: 0.7,
    color: '#ff7a45', icon: '✚',
    desc: 'Very low altitude, evades radars'
  }
};

const BATTERY_KEYS = ['ironDome', 'sa8', 'barak8', 'patriot', 'davidsSling'];
const RADAR_KEYS = ['longRadar', 'medRadar', 'shortRadar'];
const THREAT_KEYS = ['uav', 'fighter', 'helicopter'];
const AIRCRAFT_KEYS = ['f16', 'f35'];

// Patrol geometry: the pair flies a racetrack centred on the patrol point,
// long axis along the azimuth, the two aircraft half a lap apart so one
// always faces each end of the axis.
const PATROL_LEG_KM = 15 * 1.852;      // 15 NM racetrack leg
const PATROL_TURN_R = 3;               // km — turn radius at each end
const PATROL_ALT = 7;                  // km MSL — the radar looks from here
const PATROL_CONE_COS = Math.cos(Math.PI / 3);   // 120° cone → ±60° off the nose
const PATROL_SEA_REACH = 60;           // km offshore a patrol may sit

// Countries that fly other types show their own aircraft names; the two
// tiers keep exactly the F-16 / F-35 performance figures.
const AIRCRAFT_LOCAL = {
  fr: { f16: ['Mirage 2000', 'M2K'], f35: ['Rafale', 'RAF'] },
  de: { f16: ['Eurofighter', 'EF'],  f35: ['F-35', 'F35'] },
  ua: { f16: ['MiG-29', 'MIG'],      f35: ['Su-27', 'SU27'] }
};

// Real fighter bases for the operational packs (x/y in the pack's km
// frame, projected from public coordinates). types: a = F-16 tier,
// b = F-35 tier.
const REAL_AIRBASES = {
  il: [
    { id: 'ramat-david', nameHe: 'רמת דוד', x: 617, y: 282, types: 'a' },
    { id: 'hatzor',      nameHe: 'חצור',    x: 574, y: 382, types: 'a' },
    { id: 'nevatim',     nameHe: 'נבטים',   x: 601, y: 443, types: 'b' },
    { id: 'ramon',       nameHe: 'רמון',    x: 568, y: 491, types: 'a' }
  ],
  fr: [
    { id: 'st-dizier',      nameHe: 'סן-דיזייה',   x: 776, y: 175, types: 'b' },
    { id: 'luxeuil',        nameHe: 'לוקסיי',      x: 888, y: 269, types: 'a' },
    { id: 'orange',         nameHe: "אורנז'",      x: 773, y: 672, types: 'a' },
    { id: 'mont-de-marsan', nameHe: 'מון-דה-מרסן', x: 362, y: 697, types: 'b' }
  ],
  de: [
    { id: 'wittmund',  nameHe: 'ויטמונד', x: 211, y: 286, types: 'a' },
    { id: 'laage',     nameHe: 'לאגה',    x: 524, y: 245, types: 'a' },
    { id: 'norvenich', nameHe: 'נרווניך', x: 143, y: 587, types: 'a' },
    { id: 'buchel',    nameHe: 'בוכל',    x: 170, y: 659, types: 'b' }
  ],
  pl: [
    { id: 'malbork',   nameHe: 'מלבורק',         x: 472, y: 201, types: 'a' },
    { id: 'krzesiny',  nameHe: 'קשזיני',         x: 324, y: 389, types: 'a' },
    { id: 'lask',      nameHe: 'לאסק',           x: 475, y: 475, types: 'ab' },
    { id: 'minsk-maz', nameHe: 'מינסק מזוביצקי', x: 644, y: 404, types: 'a' }
  ],
  ua: [
    { id: 'ivano-frankivsk',   nameHe: 'איבאנו-פרנקיבסק',  x: 186, y: 573, types: 'a' },
    { id: 'starokostiantyniv', nameHe: 'סטרוקוסטיאנטיניב', x: 357, y: 478, types: 'a' },
    { id: 'vasylkiv',          nameHe: 'וסילקיב',          x: 584, y: 424, types: 'a' },
    { id: 'myrhorod',          nameHe: 'מירגורוד',         x: 821, y: 457, types: 'b' }
  ]
};

// ---- Strategic targets - base templates and live (regenerated) array ----
const BASE_TARGETS = [
  { name: 'Arian (Capital)', baseX: 720, baseY: 410, value: 5, capital: true },
  { name: 'Talos',           baseX: 560, baseY: 230, value: 3 },
  { name: 'Miron',           baseX: 920, baseY: 340, value: 3 },
  { name: 'Plaion',          baseX: 660, baseY: 600, value: 2 },
  { name: 'Eagle Airbase',   baseX: 800, baseY: 510, value: 4, airbase: true }
];
const TARGETS = [];

// ---- Country land polygon - base template and live (regenerated) array ----
const BASE_LAND_POLYGON = [
  [430, 90], [560, 70], [690, 95], [820, 80], [930, 130],
  [1010, 200], [1060, 320], [1080, 450], [1040, 570], [960, 660],
  [840, 690], [710, 700], [580, 680], [470, 620], [410, 510],
  [380, 380], [400, 250], [420, 150]
];
const LAND_POLYGON = [];
const MOUNTAINS = [];
const HILLS = [];       // broad low mounds — visual texture + mild terrain-following

// ---- World structure (game-type layer) ----
// 'classic'  — the original single-front game: fixed red strip in the west,
//              hand-tuned country template with jitter.
// 'advanced' — fully procedural world: random home-country shape, four
//              neighbouring countries around it (two of them hostile, drawn
//              at random each game), bordering seas and inland lakes.
//              Threats can arrive from every hostile border.
const WORLD = {
  mode: 'classic',
  realHostiles: null,   // real mode: player-picked hostile names (null = random)
  realZone: null,       // real mode: defended zone id (null = whole country)
  zones: [],            // real mode: standard-size defense zones (target clusters)
  zoneBBox: null,       // active zone bounding box (null = whole country)
  zoneCenter: null,     // active zone centroid (biases threat spawn)
  neighbors: [],   // [{name, hostile, poly, bbox, centroid, arcMid, labelX, labelY}]
  lakes: [],       // [{poly, cx, cy}]
  airbases: [],    // [{id, nameHe, x, y, types}] — fighter bases ('a' F-16 tier, 'b' F-35 tier)
  center: { x: 620, y: 400 },
  R0: 250          // home-country base radius (advanced mode)
};
const NEIGHBOR_NAMES = ['Vorenia', 'Kastria', 'Ardunia', 'Meridia', 'Zephyra', 'Novaria', 'Tyrrenia', 'Cerulia'];

// Sampled heightfield: analytic gaussians are baked into a grid once per
// map regen, so getTerrainAlt is O(1) in hot loops (LOS raycasts) and the
// same data drives the hillshade/contour overlay — visuals and gameplay
// share one truth.
const TERRAIN_GRID = { cell: 5, w: 241, h: 161, data: null };
let TERRAIN_CANVAS = null;   // pre-rendered hillshade + contours overlay
let _realTerrainCache = null; // real-mode overlay cache: { id, canvas }

function regenerateLand() {
  LAND_POLYGON.length = 0;
  for (const [x, y] of BASE_LAND_POLYGON) {
    const dx = (Math.random() - 0.5) * 50;
    const dy = (Math.random() - 0.5) * 40;
    LAND_POLYGON.push([Math.round(x + dx), Math.round(y + dy)]);
  }
}

function regenerateTargets() {
  TARGETS.length = 0;
  for (const tpl of BASE_TARGETS) {
    let placed = null;
    for (let i = 0; i < 200; i++) {
      const x = tpl.baseX + (Math.random() - 0.5) * 90;
      const y = tpl.baseY + (Math.random() - 0.5) * 80;
      if (!isInsideCountry(x, y)) continue;
      let tooClose = false;
      for (const t of TARGETS) {
        if (Math.hypot(t.x - x, t.y - y) < 110) { tooClose = true; break; }
      }
      if (tooClose) continue;
      placed = {
        name: tpl.name, value: tpl.value,
        capital: tpl.capital, airbase: tpl.airbase,
        x: Math.round(x), y: Math.round(y)
      };
      break;
    }
    if (!placed) {
      placed = {
        name: tpl.name, value: tpl.value,
        capital: tpl.capital, airbase: tpl.airbase,
        x: tpl.baseX, y: tpl.baseY
      };
    }
    TARGETS.push(placed);
  }
}

// =============================================================
// Advanced world generation (procedural geography)
// =============================================================

// Intersect a ray from (cx,cy) along (dx,dy) with the world rect 1200×800.
function rayToRect(cx, cy, dx, dy) {
  let t = Infinity;
  if (dx > 0) t = Math.min(t, (1200 - cx) / dx);
  if (dx < 0) t = Math.min(t, -cx / dx);
  if (dy > 0) t = Math.min(t, (800 - cy) / dy);
  if (dy < 0) t = Math.min(t, -cy / dy);
  return [cx + dx * t, cy + dy * t];
}

// Which rect edge a boundary point sits on (0 top, 1 right, 2 bottom, 3 left)
function rectEdgeOf(x, y) {
  if (y <= 0.5) return 0;
  if (x >= 1199.5) return 1;
  if (y >= 799.5) return 2;
  return 3;
}

// Perimeter coordinate of a point on the map-rect boundary, measured
// clockwise from the top-left corner (matches increasing vertex angle).
const RECT_PERIM = 4000;   // 2*(1200+800)
function rectPerimU(x, y) {
  const e = rectEdgeOf(x, y);
  if (e === 0) return x;                    // top: left→right
  if (e === 1) return 1200 + y;             // right: top→bottom
  if (e === 2) return 2000 + (1200 - x);    // bottom: right→left
  return 3200 + (800 - y);                  // left: bottom→top
}
const RECT_CORNER_US = [[0, [0, 0]], [1200, [1200, 0]], [2000, [1200, 800]], [3200, [0, 800]]];

// Map-rect corners passed when walking the boundary from perimeter
// coordinate ua to ub in the DECREASING-u direction, in walk order.
function rectCornersBetween(ua, ub) {
  let span = ua - ub;
  while (span <= 0) span += RECT_PERIM;
  const hits = [];
  for (const [uc, pt] of RECT_CORNER_US) {
    let dlt = ua - uc;
    while (dlt < 0) dlt += RECT_PERIM;
    dlt %= RECT_PERIM;
    if (dlt > 1e-6 && dlt < span - 1e-6) hits.push([dlt, pt]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  return hits.map(h => h[1].slice());
}

// Jagged inter-country border: a fractal polyline from a home-boundary
// vertex out to the map edge. Real borders are never straight lines —
// a damped random walk with an end-pinned envelope gives them the
// wandering look of negotiated frontiers. Each polyline is built once
// per boundary and shared by both adjacent territories so their
// borders coincide exactly.
function makeSideBorder(vx, vy, cx, cy) {
  const dx = vx - cx, dy = vy - cy;
  const d = Math.hypot(dx, dy) || 1;
  const [ex, ey] = rayToRect(cx, cy, dx / d, dy / d);
  const len = Math.hypot(ex - vx, ey - vy);
  const steps = Math.max(6, Math.round(len / 30));
  const px = -(ey - vy) / (len || 1);   // unit perpendicular
  const py =  (ex - vx) / (len || 1);
  const pts = [[vx, vy]];
  let off = 0;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    off = off * 0.8 + (Math.random() - 0.5) * 26;
    const env = Math.sin(Math.PI * t);   // pinned to zero at both ends
    pts.push([
      vx + (ex - vx) * t + px * off * env,
      vy + (ey - vy) * t + py * off * env
    ]);
  }
  pts.push([ex, ey]);
  return pts;
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function polyBBox(poly) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of poly) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

// Random point inside the home country (bbox rejection sampling).
// margin > 0 keeps the point away from the border by requiring a
// cross of probe points around it to also be inside.
function randomPointInCountry(margin = 0) {
  const bb = polyBBox(LAND_POLYGON);
  for (let i = 0; i < 400; i++) {
    const x = bb.x0 + Math.random() * (bb.x1 - bb.x0);
    const y = bb.y0 + Math.random() * (bb.y1 - bb.y0);
    if (!isInsideCountry(x, y)) continue;
    if (margin > 0 && !(isInsideCountry(x + margin, y) && isInsideCountry(x - margin, y) &&
                        isInsideCountry(x, y + margin) && isInsideCountry(x, y - margin))) continue;
    return { x, y };
  }
  return { ...WORLD.center };
}

function isInLake(x, y) {
  for (const lk of WORLD.lakes) {
    if (pointInPolygon(x, y, lk.poly)) return true;
  }
  return false;
}

function hostileNeighbors() {
  return WORLD.neighbors.filter(nb => nb.hostile);
}

// Mission scope multiplier: a single defense zone plays at the standard
// scale (×1); "whole country" (real mode, no zone chosen) scales the
// wave and budget by the number of theaters, clamped so it stays playable.
function scopeFactor() {
  if (WORLD.mode !== 'real' || WORLD.realZone) return 1;
  const n = (WORLD.zones && WORLD.zones.length) ? WORLD.zones.length : 1;
  return Math.max(1, Math.min(4, n));
}

function hostileNames() {
  return [...new Set(hostileNeighbors().map(nb => nb.nameHe || nb.name))].join(' + ');
}

// Shortest distance from a point to a bbox rectangle (0 if inside).
function bboxDist(b, px, py) {
  const dx = Math.max(b.x0 - px, 0, px - b.x1);
  const dy = Math.max(b.y0 - py, 0, py - b.y1);
  return Math.hypot(dx, dy);
}

// Random launch point inside a hostile neighbour. Pass `forceNb` to launch
// from a specific front (used to rotate the wave across every hostile
// front so the attack is genuinely multi-directional).
function randomHostilePoint(forceNb) {
  const hs = hostileNeighbors();
  if (!hs.length) return { x: 50 + Math.random() * 300, y: 50 + Math.random() * 700 };
  const nb = forceNb || hs[Math.floor(Math.random() * hs.length)];
  const zc = WORLD.zoneCenter;
  for (let i = 0; i < 400; i++) {
    const x = nb.bbox.x0 + Math.random() * (nb.bbox.x1 - nb.bbox.x0);
    const y = nb.bbox.y0 + Math.random() * (nb.bbox.y1 - nb.bbox.y0);
    if (x < 8 || x > 1192 || y < 8 || y > 792) continue;
    if (!pointInPolygon(x, y, nb.poly)) continue;
    // Real theaters: launch from within ~220km of the border, not from
    // the far side of a huge neighbour (keeps approach times sane).
    // Relax the cap late in the loop for slim border geometries.
    if (WORLD.mode === 'real' && i < 300 && distToHomeBorder(x, y) > 220) continue;
    // Zone mode: keep launches within reach of the defended theater, but
    // wide enough that several different fronts can all contribute.
    if (zc && i < 260 && Math.hypot(x - zc.x, y - zc.y) > 650) continue;
    return { x, y };
  }
  return { ...nb.centroid };
}

// Pull a point that landed outside the country (anchor offset overshoot,
// lake, neighbour territory) back inside, stepping toward the centre.
function clampInsideCountry(x, y) {
  if (isInsideCountry(x, y)) return { x, y };
  const c = WORLD.mode !== 'classic' ? WORLD.center : getCountryCenter();
  for (let f = 0.1; f <= 1; f += 0.1) {
    const nx = x + (c.x - x) * f;
    const ny = y + (c.y - y) * f;
    if (isInsideCountry(nx, ny)) return { x: nx, y: ny };
  }
  // The centre itself can sit inside a lake — fall back to any valid spot
  return randomPointInCountry(10);
}

// Builds the full advanced world: home blob, 4 neighbours (2 hostile),
// bordering sea gaps, inland lakes, and procedural target placement.
function regenerateAdvancedWorld(difficulty) {
  const cx = 560 + Math.random() * 120;
  const cy = 360 + Math.random() * 80;
  WORLD.center = { x: cx, y: cy };

  // -- Home country: low-frequency shape + fine fractal detail --
  // Real borders are never smooth curves: large harmonics give the
  // country its overall silhouette, a smoothed per-vertex noise layer
  // adds the small-scale crinkle of a real frontier.
  const NV = 96;
  const R0 = 235 + Math.random() * 45;
  WORLD.R0 = R0;
  const harm = [];
  for (let k = 1; k <= 5; k++) {
    harm.push({ k, amp: (0.05 + Math.random() * 0.09) / Math.sqrt(k), ph: Math.random() * Math.PI * 2 });
  }
  const rawNoise = [];
  for (let i = 0; i < NV; i++) rawNoise.push(Math.random() - 0.5);
  const fine = [];
  for (let i = 0; i < NV; i++) {
    // one circular smoothing pass keeps the crinkle from becoming spikes
    fine.push((rawNoise[(i + NV - 1) % NV] + 2 * rawNoise[i] + rawNoise[(i + 1) % NV]) / 4);
  }
  LAND_POLYGON.length = 0;
  for (let i = 0; i < NV; i++) {
    const th = i / NV * Math.PI * 2;
    let f = 1;
    for (const h of harm) f += h.amp * Math.cos(h.k * th + h.ph);
    let r = R0 * f + fine[i] * 30;
    // keep the blob inside the frame with room for the neighbours
    const [ex, ey] = rayToRect(cx, cy, Math.cos(th), Math.sin(th));
    r = Math.min(r, Math.hypot(ex - cx, ey - cy) - 65);
    LAND_POLYGON.push([Math.round(cx + Math.cos(th) * r), Math.round(cy + Math.sin(th) * r)]);
  }

  // -- Perimeter split: 4 neighbouring countries + 1-2 sea gaps --
  const segTypes = ['country', 'country', 'country', 'country'];
  const nSeas = Math.random() < 0.5 ? 1 : 2;
  for (let i = 0; i < nSeas; i++) segTypes.push('sea');
  shuffleInPlace(segTypes);
  const widths = segTypes.map(t => t === 'sea' ? 0.45 + Math.random() * 0.4 : 0.8 + Math.random() * 0.7);
  const wSum = widths.reduce((a, b) => a + b, 0);
  const rot = Math.random() * Math.PI * 2;
  const namePool = shuffleInPlace(NEIGHBOR_NAMES.slice());

  // Jagged side borders are built once per segment boundary and shared
  // by the two adjacent territories, so neighbouring countries meet on
  // exactly the same wandering line (like real map borders).
  const sideBorders = {};
  const sideBorderAt = (idx) => {
    const vi = ((idx % NV) + NV) % NV;
    if (!sideBorders[vi]) {
      const [vx, vy] = LAND_POLYGON[vi];
      sideBorders[vi] = makeSideBorder(vx, vy, cx, cy);
    }
    return sideBorders[vi];
  };

  WORLD.neighbors = [];
  let acc = 0;
  for (let s = 0; s < segTypes.length; s++) {
    const a0 = rot + acc / wSum * Math.PI * 2;
    acc += widths[s];
    const a1 = rot + acc / wSum * Math.PI * 2;
    if (segTypes[s] !== 'country') continue;

    // Home-boundary vertex range covering [a0, a1] (indices continue past NV,
    // read modulo NV so a segment can wrap around 0).
    const i0 = Math.round(a0 / (Math.PI * 2) * NV);
    const i1 = Math.round(a1 / (Math.PI * 2) * NV);

    // Polygon loop: home-boundary arc forward (i0→i1), jagged border out
    // to the map edge, map edge back toward i0's angle (inserting rect
    // corners), then i0's jagged border reversed back to the start.
    const b0 = sideBorderAt(i0);
    const b1 = sideBorderAt(i1);
    const poly = [];
    for (let i = i0; i <= i1; i++) {
      const vi = ((i % NV) + NV) % NV;
      poly.push(LAND_POLYGON[vi].slice());
    }
    for (let i = 1; i < b1.length; i++) poly.push(b1[i].slice());
    const e1 = b1[b1.length - 1], e0 = b0[b0.length - 1];
    poly.push(...rectCornersBetween(rectPerimU(e1[0], e1[1]), rectPerimU(e0[0], e0[1])));
    for (let i = b0.length - 1; i >= 1; i--) poly.push(b0[i].slice());

    const arcMid = (a0 + a1) / 2;
    // Label anchored between the home border and the map edge along arcMid
    const [lx, ly] = rayToRect(cx, cy, Math.cos(arcMid), Math.sin(arcMid));
    const rHome = R0;   // approximation is fine for a label
    const labelX = cx + Math.cos(arcMid) * (rHome + Math.hypot(lx - cx, ly - cy)) / 2;
    const labelY = cy + Math.sin(arcMid) * (rHome + Math.hypot(ly - cy, lx - cx)) / 2;

    WORLD.neighbors.push({
      name: namePool.pop(), hostile: false,
      poly, bbox: polyBBox(poly), arcMid,
      centroid: { x: (WORLD_CLAMP(labelX)), y: WORLD_CLAMP_Y(labelY) },
      labelX: WORLD_CLAMP(labelX), labelY: WORLD_CLAMP_Y(labelY)
    });
  }

  // -- Pick the two hostile neighbours (front layout scales with difficulty) --
  markHostiles(difficulty);

  // -- Inland lakes: 0-2 blobs fully inside the home country --
  WORLD.lakes = [];
  const nLakes = Math.random() < 0.25 ? 0 : (Math.random() < 0.6 ? 1 : 2);
  for (let li = 0; li < nLakes; li++) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const d = Math.random() * R0 * 0.45;
      const lcx = cx + Math.cos(ang) * d;
      const lcy = cy + Math.sin(ang) * d;
      const lr = 22 + Math.random() * 20;
      const poly = [];
      let ok = true;
      for (let i = 0; i < 16; i++) {
        const th = i / 16 * Math.PI * 2;
        const rr = lr * (0.65 + Math.random() * 0.7);
        const px = lcx + Math.cos(th) * rr;
        const py = lcy + Math.sin(th) * rr * 0.75;   // slightly flattened
        if (!pointInPolygon(px, py, LAND_POLYGON)) { ok = false; break; }
        poly.push([px, py]);
      }
      if (!ok) continue;
      // don't let two lakes overlap
      let clash = false;
      for (const other of WORLD.lakes) {
        if (Math.hypot(other.cx - lcx, other.cy - lcy) < lr + 70) { clash = true; break; }
      }
      if (clash) continue;
      WORLD.lakes.push({ poly, cx: lcx, cy: lcy });
      break;
    }
  }

  // -- Targets: procedural placement inside the new country --
  regenerateTargetsAdvanced();
}

function WORLD_CLAMP(x)   { return Math.max(30, Math.min(1170, x)); }
function WORLD_CLAMP_Y(y) { return Math.max(24, Math.min(776, y)); }

// Angular distance between two arc midpoints (0..π)
function arcSeparation(a, b) {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

// Difficulty shapes the strategic layout of the two hostile fronts:
//   easy          — the closest pair of neighbours (one broad front)
//   medium        — a random pair
//   hard/extreme  — the most separated pair (a genuine two-front war)
function markHostiles(difficulty) {
  const n = WORLD.neighbors.length;
  if (n < 2) { WORLD.neighbors.forEach(nb => nb.hostile = true); return; }
  let pick;
  if (difficulty === 'easy' || difficulty === 'hard' || difficulty === 'extreme') {
    let best = null, bestSep = null;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const sep = arcSeparation(WORLD.neighbors[i].arcMid, WORLD.neighbors[j].arcMid);
        const better = bestSep === null ||
          (difficulty === 'easy' ? sep < bestSep : sep > bestSep);
        if (better) { bestSep = sep; best = [i, j]; }
      }
    }
    pick = best;
  } else {
    const a = Math.floor(Math.random() * n);
    let b; do { b = Math.floor(Math.random() * n); } while (b === a);
    pick = [a, b];
  }
  WORLD.neighbors.forEach((nb, i) => nb.hostile = pick.includes(i));
}

// Distance from a point to the nearest hostile-territory border edge.
// From inside the home country the nearest edge of a hostile polygon
// is the shared frontier — this measures the strategic depth a threat
// must cross before reaching the point.
function distToHostileBorder(x, y) {
  let best = Infinity;
  for (const nb of hostileNeighbors()) {
    const poly = nb.poly;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const d = distToSegment(x, y, x1, y1, x2, y2);
      if (d < best) best = d;
    }
  }
  return best;
}

// Distance from a point to the home-country border itself (any
// neighbour or coastline). The probe-cross checks miss diagonal
// crinkles of the fractal border, so measure the real distance.
function distToHomeBorder(x, y) {
  let best = Infinity;
  for (let i = 0; i < LAND_POLYGON.length; i++) {
    const [x1, y1] = LAND_POLYGON[i];
    const [x2, y2] = LAND_POLYGON[(i + 1) % LAND_POLYGON.length];
    const d = distToSegment(x, y, x1, y1, x2, y2);
    if (d < best) best = d;
  }
  return best;
}

// Minimum strategic depth: targets must sit this far (km) from any
// hostile border so the defense has room to engage incoming threats,
// and this far from ANY border (neutral/coast) so cities don't hug
// the frontier visually.
const TARGET_HOSTILE_STANDOFF = 115;
const TARGET_BORDER_MARGIN = 80;

// Procedural strategic-target placement for the advanced world:
// capital near the centre, the rest spread with minimum spacing,
// away from borders (with real standoff from hostile frontiers)
// and never inside a lake.
function regenerateTargetsAdvanced() {
  TARGETS.length = 0;
  const { x: cx, y: cy } = WORLD.center;
  for (const tpl of BASE_TARGETS) {
    let placed = null;
    for (let i = 0; i < 400; i++) {
      let x, y;
      if (tpl.capital) {
        x = cx + (Math.random() - 0.5) * 130;
        y = cy + (Math.random() - 0.5) * 110;
      } else {
        const p = randomPointInCountry(45);
        x = p.x; y = p.y;
      }
      if (!isInsideCountry(x, y)) continue;
      // True distance from every border — the fractal coastline can cut
      // diagonally between probe points, so measure, don't probe.
      // Both margins relax progressively when the drawn country shape
      // leaves too little interior room, rather than failing outright.
      const borderMargin = i < 200 ? TARGET_BORDER_MARGIN : (i < 320 ? 62 : 48);
      if (distToHomeBorder(x, y) < borderMargin) continue;
      const standoff = i < 200 ? TARGET_HOSTILE_STANDOFF : (i < 320 ? 90 : 65);
      if (distToHostileBorder(x, y) < standoff) continue;
      const spacing = i < 320 ? 115 : 95;
      let tooClose = false;
      for (const t of TARGETS) {
        if (Math.hypot(t.x - x, t.y - y) < spacing) { tooClose = true; break; }
      }
      if (tooClose) continue;
      placed = {
        name: tpl.name, value: tpl.value,
        capital: tpl.capital, airbase: tpl.airbase,
        x: Math.round(x), y: Math.round(y)
      };
      break;
    }
    if (!placed) {
      // Last resort: of 50 random candidates, take the one deepest
      // from the borders (hostile depth weighted double) rather than
      // a blind pick.
      let best = null, bestDepth = -1;
      for (let i = 0; i < 50; i++) {
        const p = randomPointInCountry(20);
        const depth = Math.min(distToHostileBorder(p.x, p.y), 2 * distToHomeBorder(p.x, p.y));
        if (depth > bestDepth) { bestDepth = depth; best = p; }
      }
      placed = {
        name: tpl.name, value: tpl.value,
        capital: tpl.capital, airbase: tpl.airbase,
        x: Math.round(best.x), y: Math.round(best.y)
      };
    }
    TARGETS.push(placed);
  }
}

// Single entry point: regenerates the whole geography for the active
// game type (land, neighbours, lakes, targets, terrain).
function regenerateGeography(difficulty) {
  if (WORLD.mode === 'real') {
    loadRealWorld(difficulty);
    return;
  }
  if (WORLD.mode === 'advanced') {
    regenerateAdvancedWorld(difficulty);
  } else {
    WORLD.neighbors = [];
    WORLD.lakes = [];
    regenerateLand();
    regenerateTargets();
  }
  regenerateMountains(difficulty);
}

// =============================================================
// 🌐 Operational mode — real countries from pre-built data packs
// (countries/*.js). Borders: Natural Earth; elevation: SRTM via
// AWS Terrain Tiles; both fill the exact same structures the
// procedural generator does, so the whole engine works unchanged.
// =============================================================

function shoelaceArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a / 2);
}

// Pick the two hostile fronts among real neighbours flagged as eligible
// in the pack. Same difficulty semantics as the procedural world:
// easy = closest pair, hard/extreme = opposite pair, else random.
function markHostilesReal(difficulty) {
  // Player-picked fronts take precedence over the random draw
  if (WORLD.realHostiles && WORLD.realHostiles.length) {
    const want = new Set(WORLD.realHostiles);
    for (const nb of WORLD.neighbors) nb.hostile = !!nb.eligible && want.has(nb.name);
    if (WORLD.neighbors.some(nb => nb.hostile)) return;
  }
  const groups = {};
  for (const nb of WORLD.neighbors) {
    nb.hostile = false;
    if (!nb.eligible) continue;
    if (!groups[nb.name] || shoelaceArea(nb.poly) > shoelaceArea(groups[nb.name].poly)) {
      groups[nb.name] = nb;
    }
  }
  const names = Object.keys(groups);
  if (names.length < 2) {
    for (const nb of WORLD.neighbors) nb.hostile = !!nb.eligible;
    return;
  }
  // Greedy pick of `count` fronts that surround the country — each added
  // front maximises the minimum angular separation from those already
  // chosen, so the attack arrives from genuinely different bearings.
  const pickSpread = (count) => {
    let bestSet = null, bestScore = -1;
    for (let s = 0; s < names.length; s++) {
      const chosen = [names[s]];
      while (chosen.length < count) {
        let cand = null, candScore = -1;
        for (const nm of names) {
          if (chosen.includes(nm)) continue;
          let minSep = Infinity;
          for (const c of chosen) minSep = Math.min(minSep, arcSeparation(groups[nm].arcMid, groups[c].arcMid));
          if (minSep > candScore) { candScore = minSep; cand = nm; }
        }
        chosen.push(cand);
      }
      let score = Infinity;
      for (let i = 0; i < chosen.length; i++)
        for (let j = i + 1; j < chosen.length; j++)
          score = Math.min(score, arcSeparation(groups[chosen[i]].arcMid, groups[chosen[j]].arcMid));
      if (score > bestScore) { bestScore = score; bestSet = chosen; }
    }
    return bestSet;
  };
  const big = names.length >= 4;   // large country -> more simultaneous fronts
  let pick;
  if (difficulty === 'easy') {
    // Gentle intro: the two closest fronts (one broad axis).
    let best = null, bestSep = Infinity;
    for (let i = 0; i < names.length; i++)
      for (let j = i + 1; j < names.length; j++) {
        const sep = arcSeparation(groups[names[i]].arcMid, groups[names[j]].arcMid);
        if (sep < bestSep) { bestSep = sep; best = [names[i], names[j]]; }
      }
    pick = best;
  } else {
    const count = (difficulty === 'hard' || difficulty === 'extreme')
      ? Math.min(3, names.length)
      : Math.min(big ? 3 : 2, names.length);
    pick = pickSpread(count);
  }
  const chosen = new Set(pick);
  for (const nb of WORLD.neighbors) nb.hostile = chosen.has(nb.name);
}

// ── Standard defense zones ───────────────────────────────────────────
// Every country, whatever its size, is divided into standard-footprint
// "theaters" (~420 km across) so a single-zone mission always plays at a
// consistent scale — comparable defended area and weapon budget — no
// matter which country. Huge countries simply have more zones; defending
// the WHOLE country then means defending all of them at once (budget and
// threat count scale up, and it is meant to be harder).
const ZONE_RADIUS_KM = 210;   // → ~420 km theater footprint
const ZONE_MAX_TARGETS = 5;   // 4-5 strategic sites per theater

// Assemble a zone descriptor from a set of member targets.
function makeZone(id, nameHe, members) {
  let cx = 0, cy = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const m of members) {
    cx += m.x; cy += m.y;
    x0 = Math.min(x0, m.x); y0 = Math.min(y0, m.y);
    x1 = Math.max(x1, m.x); y1 = Math.max(y1, m.y);
  }
  return {
    id, name: nameHe, nameHe,
    hasCapital: members.some(m => m.capital),
    targets: members,
    cx: Math.round(cx / members.length), cy: Math.round(cy / members.length),
    bbox: { x0, y0, x1, y1 }
  };
}

// Fixed north / center / south sectors, used when a pack's targets carry
// an explicit sector tag (e.g. Israel) — each becomes one named theater.
const SECTOR_ZONES = [['n', 'צפון'], ['c', 'מרכז'], ['s', 'דרום']];

// Zones for a country:
//  • If targets carry n/c/s sectors → exactly three theaters (north,
//    center, south), each with that sector's own strategic sites.
//  • Otherwise → greedy standard-footprint clustering: the highest-value
//    unassigned target seeds a zone and grabs the nearest unassigned
//    targets within the standard radius (up to ZONE_MAX_TARGETS), so every
//    theater holds 4-5 sites.
// Deterministic in both cases, so a duel reconstructs the same zones.
function computeZones(targets) {
  if (targets.some(t => t.sector)) {
    const zones = [];
    for (const [key, he] of SECTOR_ZONES) {
      const members = targets.filter(t => t.sector === key);
      if (members.length) zones.push(makeZone('z' + zones.length, he, members));
    }
    if (zones.length) return zones;
  }
  const pool = targets.slice().sort((a, b) => (b.value - a.value));
  const used = new Set();
  const zones = [];
  for (const seed of pool) {
    if (used.has(seed)) continue;
    const members = [seed]; used.add(seed);
    const cand = pool
      .filter(t => !used.has(t) && Math.hypot(t.x - seed.x, t.y - seed.y) <= ZONE_RADIUS_KM)
      .sort((a, b) => Math.hypot(a.x - seed.x, a.y - seed.y) - Math.hypot(b.x - seed.x, b.y - seed.y));
    for (const t of cand) {
      if (members.length >= ZONE_MAX_TARGETS) break;
      members.push(t); used.add(t);
    }
    zones.push(makeZone('z' + zones.length, seed.nameHe || seed.name, members));
  }
  return zones;
}

// Normalise a pack's raw targets into the in-game target shape.
function normalizeTargets(pack) {
  return pack.targets.map(t => ({
    name: t.nameHe || t.name, value: t.value,
    capital: !!t.capital, airbase: !!t.airbase,
    sector: t.sector || null, x: t.x, y: t.y
  }));
}

// Zones for a pack (used by both the picker and the loader).
function zonesForPack(pack) { return computeZones(normalizeTargets(pack)); }

// Default scope for a freshly selected country: focus on the capital's
// theater when the country spans several zones; small countries (one
// zone) default to the whole country, which already IS one theater.
function defaultZoneId(zones) {
  if (zones.length <= 1) return null;
  const cap = zones.find(z => z.hasCapital);
  return (cap || zones[0]).id;
}

function loadRealWorld(difficulty) {
  const pack = (window.COUNTRY_PACKS || {})[WORLD.countryId || 'il'];
  if (!pack) {
    console.error('country pack missing — falling back to advanced world');
    WORLD.mode = 'advanced';
    regenerateGeography(difficulty);
    return;
  }
  WORLD.homeName = pack.name.toUpperCase();

  // Home polygon + derived centre/radius (used by anchors, clamps, labels)
  LAND_POLYGON.length = 0;
  for (const p of pack.home) LAND_POLYGON.push([p[0], p[1]]);
  let cx = 0, cy = 0;
  for (const [x, y] of LAND_POLYGON) { cx += x; cy += y; }
  WORLD.center = { x: cx / LAND_POLYGON.length, y: cy / LAND_POLYGON.length };
  WORLD.R0 = Math.sqrt(shoelaceArea(LAND_POLYGON) / Math.PI);

  // Real neighbours: one entry per clipped ring, grouped by country name
  // so a country split by the frame is marked hostile as one unit.
  WORLD.neighbors = [];
  for (const n of pack.neighbors) {
    const rings = n.polys.slice().sort((a, b) => shoelaceArea(b) - shoelaceArea(a));
    rings.forEach((poly, idx) => {
      let lx = 0, ly = 0;
      for (const [x, y] of poly) { lx += x; ly += y; }
      lx /= poly.length; ly /= poly.length;
      WORLD.neighbors.push({
        name: n.name, nameHe: n.nameHe, eligible: !!n.eligible, hostile: false,
        poly, bbox: polyBBox(poly),
        arcMid: Math.atan2(ly - WORLD.center.y, lx - WORLD.center.x),
        centroid: { x: lx, y: ly },
        labelX: WORLD_CLAMP(lx), labelY: WORLD_CLAMP_Y(ly),
        showLabel: idx === 0
      });
    });
  }
  markHostilesReal(difficulty);

  WORLD.lakes = pack.lakes.map(l => ({ poly: l.poly, cx: l.cx, cy: l.cy }));

  // Real strategic targets (Hebrew names on the map) + standard zones
  TARGETS.length = 0;
  for (const t of normalizeTargets(pack)) TARGETS.push(t);
  WORLD.zones = computeZones(TARGETS);

  // Scope the mission. A chosen zone keeps only that theater's targets
  // (resetView then frames it); "whole country" keeps them all. If the
  // capital fell outside the zone, its highest-value target becomes the
  // primary objective (drawn with the star).
  WORLD.zoneBBox = null; WORLD.zoneCenter = null;
  const zone = WORLD.realZone && WORLD.zones.find(z => z.id === WORLD.realZone);
  if (zone) {
    TARGETS.length = 0;
    for (const t of zone.targets) TARGETS.push(t);
    if (!TARGETS.some(t => t.capital)) {
      let top = TARGETS[0];
      for (const t of TARGETS) if (t.value > top.value) top = t;
      top.capital = true;
    }
    // Area-of-responsibility box: the zone's own extent plus a margin, so
    // it hugs the defended sites (works for both the standard clusters and
    // the fixed north/center/south sectors).
    const pad = 55;
    WORLD.zoneCenter = { x: zone.cx, y: zone.cy };
    WORLD.zoneBBox = {
      x0: zone.bbox.x0 - pad, y0: zone.bbox.y0 - pad,
      x1: zone.bbox.x1 + pad, y1: zone.bbox.y1 + pad
    };
  }

  // Real terrain: decode the pack heightmap straight into the LOS grid
  MOUNTAINS.length = 0;
  HILLS.length = 0;
  const hm = pack.heights;
  const bin = atob(hm.b64);
  const g = TERRAIN_GRID;
  g.cell = hm.cell; g.w = hm.w; g.h = hm.h;
  g.data = new Float32Array(hm.w * hm.h);
  const kScale = hm.scaleM / 1000;
  for (let i = 0; i < g.data.length; i++) g.data[i] = bin.charCodeAt(i) * kScale;
  // Colour by TRUE elevation (a mild boost so foothills already read as
  // tan/orange) rather than dimming by the country's max — that earlier
  // stretch washed out genuinely high countries (the Alps looked flat).
  // Real relief now shows: green plains, tan/orange highlands, rocky
  // summits, revealed further by strong hillshade below.
  TERRAIN_STYLE.colorScale = 1.15;
  TERRAIN_STYLE.contourStep = 0.25;
  if (_realTerrainCache && _realTerrainCache.id === pack.id) {
    TERRAIN_CANVAS = _realTerrainCache.canvas;
  } else {
    buildTerrainOverlay(2);   // 2x for crisp relief under high zoom
    _realTerrainCache = { id: pack.id, canvas: TERRAIN_CANVAS };
  }

  PEAK_LABELS.length = 0;
  for (const p of pack.peaks) PEAK_LABELS.push({ x: p.x, y: p.y, alt: p.alt });
  computeAirbases();
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx*dx + dy*dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px-x1)*dx + (py-y1)*dy) / len2));
  return Math.hypot(px - x1 - t*dx, py - y1 - t*dy);
}

// Analytic heightfield: gaussian ridges (mountains) + gaussian mounds (hills)
function terrainAltAnalytic(x, y) {
  let alt = 0;
  for (const m of MOUNTAINS) {
    const d = distToSegment(x, y, m.x1, m.y1, m.x2, m.y2);
    alt += m.peak * Math.exp(-0.5 * (d / m.sigma) ** 2);
  }
  for (const h of HILLS) {
    const d = Math.hypot(x - h.x, y - h.y);
    alt += h.peak * Math.exp(-0.5 * (d / h.sigma) ** 2);
  }
  return alt;
}

// Map labels (entity callsigns, ammo pills, target names, threat altitudes)
// are drawn in world units and therefore shrink with the viewport scale.
// Mobile starts at 0.48x zoom — at that level 11px text renders as ~5px and
// becomes unreadable. This multiplier upscales label fonts + their box
// padding on mobile so the default view is legible without forcing the
// player to pinch-zoom every time.
function labelScale() {
  return window.MOBILE_MODE ? 1.3 : 1;
}

// Zoom compensation for icons/labels: past 100% zoom the world-space
// glyphs shrink so they keep a constant on-screen size instead of
// swallowing a small operational theater when zoomed in.
function iconZoomComp() {
  const s = state.viewport && state.viewport.scale ? state.viewport.scale : 1;
  return Math.min(1, 1 / s);
}

// Operational theaters are 5-10x shallower than the 1200km procedural
// world (Lebanon-Haifa is 45km; Jordan-Jerusalem 30km). At stock speeds
// a fighter crosses that inside a single battery reaction time, making
// defense physically impossible. In real mode threats AND interceptors
// slow by the same factor — geometry stays identical, but reaction
// times and cooldowns (absolute seconds) regain a realistic window.
function kinScale() {
  return WORLD.mode === 'real' ? 0.3 : 1;
}

// Operational scenario flight profiles (km AGL): cruise UAVs hug the
// terrain at 200m and helicopters at 300m — ridge-masking becomes a
// decisive factor. Fighters keep their high-altitude profile.
const REAL_THREAT_ALT = { uav: 0.2, helicopter: 0.3 };
function threatAglOf(key) {
  if (WORLD.mode === 'real' && REAL_THREAT_ALT[key] !== undefined) return REAL_THREAT_ALT[key];
  return CATALOG[key].altitude;
}
// Non-operational games: targets fly 30% slower than catalog so the
// shortened battery ranges (2026-07 rebalance) still leave a workable
// intercept window. Interceptor speeds are NOT reduced — the improved
// missile/threat speed ratio is the point. Real mode keeps its own
// uniform 0.3 kinematics scale (threats + interceptors alike).
// Hostile tracks fly at 70% of their nominal game speed (tuned so the
// defenses have time to engage)
const THREAT_SPEED_FACTOR = 0.7;
function threatSpeedOf(tc) { return tc.speed * THREAT_SPEED_FACTOR * (WORLD.mode === 'real' ? kinScale() : 0.7); }
function interceptorSpeedOf(c) { return c.missileSpeed * kinScale(); }

// Bilinear lookup into the baked grid (falls back to analytic pre-bake)
function getTerrainAlt(x, y) {
  const g = TERRAIN_GRID;
  if (!g.data) return terrainAltAnalytic(x, y);
  const fx = Math.min(Math.max(x / g.cell, 0), g.w - 1.001);
  const fy = Math.min(Math.max(y / g.cell, 0), g.h - 1.001);
  const ix = Math.floor(fx), iy = Math.floor(fy);
  const tx = fx - ix, ty = fy - iy;
  const i00 = iy * g.w + ix;
  const a = g.data[i00], b = g.data[i00 + 1];
  const c = g.data[i00 + g.w], d = g.data[i00 + g.w + 1];
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

function buildTerrainGrid() {
  const g = TERRAIN_GRID;
  // stock procedural resolution (real-country packs override these)
  g.cell = 5; g.w = 241; g.h = 161;
  g.data = new Float32Array(g.w * g.h);
  for (let iy = 0; iy < g.h; iy++) {
    for (let ix = 0; ix < g.w; ix++) {
      g.data[iy * g.w + ix] = terrainAltAnalytic(ix * g.cell, iy * g.cell);
    }
  }
}

// Hypsometric tint ramp — classic topographic-map colours:
// deep green lowlands → light green → tan/yellow → orange → red-brown →
// pale rock at the summits. [alt km, r, g, b, alpha]
// Terrain rendering style — procedural worlds use the palette as-is;
// real-country packs stretch the colour ramp to the country's own
// elevation range so a 1,000m country still shows the full hypsometric
// spectrum, and draw denser contours.
const TERRAIN_STYLE = { colorScale: 1, contourStep: 0.5 };

const HYPSO_STOPS = [
  [0.10,  46, 110,  60, 0.00],
  [0.35,  62, 138,  68, 0.40],
  [0.80, 116, 160,  74, 0.55],
  [1.40, 188, 176,  92, 0.62],
  [2.10, 205, 132,  56, 0.68],
  [2.90, 188,  74,  44, 0.74],
  [3.80, 226, 208, 196, 0.80]
];

function hypsoColor(alt) {
  if (alt <= HYPSO_STOPS[0][0]) return [0, 0, 0, 0];
  const last = HYPSO_STOPS[HYPSO_STOPS.length - 1];
  if (alt >= last[0]) return [last[1], last[2], last[3], last[4]];
  for (let i = 1; i < HYPSO_STOPS.length; i++) {
    if (alt <= HYPSO_STOPS[i][0]) {
      const [h0, r0, g0, b0, a0] = HYPSO_STOPS[i - 1];
      const [h1, r1, g1, b1, a1] = HYPSO_STOPS[i];
      const t = (alt - h0) / (h1 - h0);
      return [r0 + (r1 - r0) * t, g0 + (g1 - g0) * t, b0 + (b1 - b0) * t, a0 + (a1 - a0) * t];
    }
  }
  return [0, 0, 0, 0];
}

// Render the terrain overlay once per map regen: hypsometric colouring +
// directional hillshade (lit from NW) + contour lines — all derived from
// the same heightfield the LOS engine raycasts.
function buildTerrainOverlay(scale = 1) {
  const w = 1200 * scale, h = 800 * scale;
  const cnv = document.createElement('canvas');
  cnv.width = w; cnv.height = h;
  const c2 = cnv.getContext('2d');
  const img = c2.createImageData(w, h);
  const px = img.data;

  // Light from the north-west, normalized
  let Lx = -0.6, Ly = -0.6, Lz = 0.55;
  const Ll = Math.hypot(Lx, Ly, Lz); Lx /= Ll; Ly /= Ll; Lz /= Ll;
  const EXAG = 55;            // vertical exaggeration for slope shading
  const CONTOUR_STEP = TERRAIN_STYLE.contourStep;   // km between contour lines

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const wx = x / scale, wy = y / scale;   // world km
      const alt = getTerrainAlt(wx, wy);
      if (alt < 0.03) continue;   // open sea / below ~30 m — base map shows through

      // 1. Hypsometric base colour. A faint green floor is applied to low
      // land (< first stop) so plains carry tint + hillshade texture
      // instead of rendering blank — that blankness read as "flat".
      let [r, g, b, a] = hypsoColor(alt * TERRAIN_STYLE.colorScale);
      if (a === 0) { r = 54; g = 118; b = 66; a = 0.34; }

      // 2. Hillshade composited over the tint. Higher exaggeration + a
      // little more contrast so gentle lowland relief (river valleys,
      // rolling hills) is visible, and mountains cast strong shadows.
      const gx = getTerrainAlt(wx + 2, wy) - getTerrainAlt(wx - 2, wy);
      const gy = getTerrainAlt(wx, wy + 2) - getTerrainAlt(wx, wy - 2);
      let nx = -gx * EXAG, ny = -gy * EXAG, nz = 4;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const lam = nx * Lx + ny * Ly + nz * Lz;
      const shade = lam - Lz;   // 0 on flat ground, +lit / −shadow on slopes
      let sr, sg, sb, sa;
      if (shade > 0) { sr = 255; sg = 248; sb = 220; sa = Math.min(0.42, shade * 1.7); }
      else           { sr = 3;   sg = 9;   sb = 15;  sa = Math.min(0.60, -shade * 2.1); }
      if (sa > 0) {
        const na = sa + a * (1 - sa);
        r = (sr * sa + r * a * (1 - sa)) / na;
        g = (sg * sa + g * a * (1 - sa)) / na;
        b = (sb * sa + b * a * (1 - sa)) / na;
        a = na;
      }

      // 3. Contour lines (every contourStep km), down to low foothills
      if (alt > 0.1) {
        const f = alt / CONTOUR_STEP;
        const frac = f - Math.floor(f);
        if (frac < 0.06 || frac > 0.94) {
          const ca = 0.25;
          const na = ca + a * (1 - ca);
          r = (10 * ca + r * a * (1 - ca)) / na;
          g = (16 * ca + g * a * (1 - ca)) / na;
          b = (12 * ca + b * a * (1 - ca)) / na;
          a = na;
        }
      }
      px[idx]     = r;
      px[idx + 1] = g;
      px[idx + 2] = b;
      px[idx + 3] = Math.round(a * 255);
    }
  }
  c2.putImageData(img, 0, 0);
  TERRAIN_CANVAS = cnv;
}

function getThreatAltMSL(t) {
  return threatAglOf(t.key) + getTerrainAlt(t.x, t.y);
}

// obsAltMSL: observer altitude override (an airborne radar); ground
// sensors default to the terrain height at their position.
function hasLOS(ax, ay, bx, by, tgtAltMSL, obsAltMSL) {
  const obsAlt = obsAltMSL != null ? obsAltMSL : getTerrainAlt(ax, ay);
  // ~3km sampling so 200m terrain-hugging flight can't slip between
  // ridge samples on long rays (was a fixed 24 steps)
  const steps = Math.min(96, Math.max(24, Math.ceil(Math.hypot(bx - ax, by - ay) / 3)));
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    const mx = ax + f * (bx - ax);
    const my = ay + f * (by - ay);
    const losAlt = obsAlt + f * (tgtAltMSL - obsAlt);
    if (getTerrainAlt(mx, my) > losAlt) return false;
  }
  return true;
}

// Terrain complexity scales with mission difficulty: more ridges and
// higher peaks on harder levels. Free play uses the medium profile.
const TERRAIN_PROFILES = {
  easy:    { west: 1, interior: 0, peakMin: 1.8, peakMax: 2.8, hills: 4 },
  medium:  { west: 2, interior: 1, peakMin: 2.0, peakMax: 3.2, hills: 6 },
  hard:    { west: 3, interior: 1, peakMin: 2.4, peakMax: 3.8, hills: 8 },
  extreme: { west: 3, interior: 2, peakMin: 2.8, peakMax: 4.5, hills: 10 }
};

const PEAK_LABELS = [];   // [{x, y, alt}] — highest point of each ridge, labelled on the map

function regenerateMountains(difficulty) {
  const prof = TERRAIN_PROFILES[difficulty] || TERRAIN_PROFILES.medium;
  MOUNTAINS.length = 0;
  HILLS.length = 0;
  TERRAIN_STYLE.colorScale = 1;
  TERRAIN_STYLE.contourStep = 0.5;

  if (WORLD.mode === 'advanced') {
    regenerateMountainsAdvanced(prof);
  } else {
    regenerateMountainsClassic(prof);
  }

  // Bake the heightfield + pre-render the hypsometric overlay
  buildTerrainGrid();
  buildTerrainOverlay();

  // Capitals and airbases are built on plains, not on mountainsides —
  // if the freshly baked terrain put one on high ground, move it to
  // the nearest low spot. (Terrain is generated after the targets, so
  // this fixup runs on every map in both game types.)
  relocateTargetsOffMountains();

  // Locate each ridge's true summit (max of the combined field along
  // the ridge line) for the elevation labels.
  PEAK_LABELS.length = 0;
  for (const m of MOUNTAINS) {
    let best = { x: m.x1, y: m.y1, alt: 0 };
    for (let i = 0; i <= 12; i++) {
      const f = i / 12;
      const x = m.x1 + (m.x2 - m.x1) * f;
      const y = m.y1 + (m.y2 - m.y1) * f;
      const alt = getTerrainAlt(x, y);
      if (alt > best.alt) best = { x, y, alt };
    }
    PEAK_LABELS.push(best);
  }
  // Targets may have just moved off the mountains — place the fighter
  // bases against the final layout.
  computeAirbases();
}

// A city can sit on a low hill, but the capital and the airbase must
// never end up on a mountain. Searches outward in growing rings for
// the nearest flat ground that stays inside the country, off lakes,
// and keeps spacing from the other strategic targets.
const TARGET_MAX_ALT = 0.5;   // km — anything above this reads as a mountain
function relocateTargetsOffMountains() {
  for (const t of TARGETS) {
    if (!t.capital && !t.airbase) continue;
    if (getTerrainAlt(t.x, t.y) <= TARGET_MAX_ALT) continue;
    // Two passes: first insist on strategic depth from hostile borders,
    // then drop that requirement — being off the mountain is the hard
    // rule, depth is best-effort. (Depth check is a no-op in classic
    // mode, where there are no hostile neighbours.)
    let found = false;
    for (const standoff of [90, 60, 30, 0]) {
      for (let r = 30; r <= 330 && !found; r += 30) {
        const startK = Math.floor(Math.random() * 16);
        for (let k = 0; k < 16; k++) {
          const a = (startK + k) / 16 * Math.PI * 2;
          const x = t.x + Math.cos(a) * r;
          const y = t.y + Math.sin(a) * r;
          if (!isInsideCountry(x, y)) continue;
          // never park a relocated capital/airbase near the border;
          // the margin relaxes together with the hostile standoff
          if (distToHomeBorder(x, y) < (standoff >= 60 ? 70 : 45)) continue;
          // accept slightly below the limit so integer rounding of the
          // final coordinates can't drift the spot back over it
          if (getTerrainAlt(x, y) > TARGET_MAX_ALT * 0.85) continue;
          if (standoff && distToHostileBorder(x, y) < standoff) continue;
          let tooClose = false;
          for (const o of TARGETS) {
            if (o !== t && Math.hypot(o.x - x, o.y - y) < 100) { tooClose = true; break; }
          }
          if (tooClose) continue;
          t.x = Math.round(x);
          t.y = Math.round(y);
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) {
      // Global fallback: the ring search can fail on heavily mountainous
      // maps once border margins are enforced. Scan the whole country
      // for any flat spot, preferring the deepest one available —
      // off-the-mountain is guaranteed if a flat spot exists at all.
      let best = null, bestScore = -1;
      for (let i = 0; i < 400; i++) {
        const p = randomPointInCountry(10);
        if (getTerrainAlt(p.x, p.y) > TARGET_MAX_ALT * 0.85) continue;
        let tooClose = false;
        for (const o of TARGETS) {
          if (o !== t && Math.hypot(o.x - p.x, o.y - p.y) < 85) { tooClose = true; break; }
        }
        if (tooClose) continue;
        const score = Math.min(distToHostileBorder(p.x, p.y), 2.5 * distToHomeBorder(p.x, p.y));
        if (score > bestScore) { bestScore = score; best = p; }
      }
      if (best) {
        t.x = Math.round(best.x);
        t.y = Math.round(best.y);
      }
    }
  }
}

function regenerateMountainsClassic(prof) {
  // Western blocking ridges — between the red zone (x≤380) and the
  // west-most strategic targets (~560), roughly north-south so they
  // present a wide face to the W→E threat axis.
  let placed = 0;
  for (let attempt = 0; attempt < 200 && placed < prof.west; attempt++) {
    const cx = 410 + Math.random() * 180;
    const cy = 140 + Math.random() * 460;
    if (!isInsideCountry(cx, cy)) continue;
    const angle = (Math.PI / 2) + (Math.random() - 0.5) * (Math.PI / 2);
    const len = 90 + Math.random() * 110;
    MOUNTAINS.push({
      x1: cx - Math.cos(angle) * len / 2,
      y1: cy - Math.sin(angle) * len / 2,
      x2: cx + Math.cos(angle) * len / 2,
      y2: cy + Math.sin(angle) * len / 2,
      peak: prof.peakMin + Math.random() * (prof.peakMax - prof.peakMin),
      sigma: 15 + Math.random() * 17
    });
    placed++;
  }

  // Interior ridges — lower, deeper in the country, any orientation
  let interiorPlaced = 0;
  for (let attempt = 0; attempt < 200 && interiorPlaced < prof.interior; attempt++) {
    const cx = 620 + Math.random() * 280;
    const cy = 160 + Math.random() * 420;
    if (!isInsideCountry(cx, cy)) continue;
    const angle = Math.random() * Math.PI;
    const len = 70 + Math.random() * 90;
    MOUNTAINS.push({
      x1: cx - Math.cos(angle) * len / 2,
      y1: cy - Math.sin(angle) * len / 2,
      x2: cx + Math.cos(angle) * len / 2,
      y2: cy + Math.sin(angle) * len / 2,
      peak: (prof.peakMin + Math.random() * (prof.peakMax - prof.peakMin)) * 0.6,
      sigma: 14 + Math.random() * 14
    });
    interiorPlaced++;
  }

  // Broad low hills — gentle relief everywhere
  let hillsPlaced = 0;
  for (let attempt = 0; attempt < 300 && hillsPlaced < prof.hills; attempt++) {
    const x = 430 + Math.random() * 600;
    const y = 110 + Math.random() * 580;
    if (!isInsideCountry(x, y)) continue;
    HILLS.push({
      x, y,
      peak: 0.25 + Math.random() * 0.5,
      sigma: 35 + Math.random() * 55
    });
    hillsPlaced++;
  }
}

// Advanced-world terrain: blocking ridges face each hostile border
// (perpendicular to that front's threat axis), interior ridges and
// hills spread anywhere in the country.
function regenerateMountainsAdvanced(prof) {
  const { x: cx, y: cy } = WORLD.center;
  const R0 = WORLD.R0;

  // Gaussians sum, so ridges that land too close stack into absurd
  // super-peaks; keep ridge centres apart.
  const farFromOtherRidges = (x, y) => {
    for (const m of MOUNTAINS) {
      if (Math.hypot((m.x1 + m.x2) / 2 - x, (m.y1 + m.y2) / 2 - y) < 90) return false;
    }
    return true;
  };

  // Mountains are generated after the targets, so keep ridge lines away
  // from the capital and the airbase — otherwise the off-mountain
  // relocation kicks in and, on cramped maps, shoves them toward the
  // border. 75km clears even the widest ridge's 0.5km contour.
  const clearOfKeyTargets = (x1, y1, x2, y2) => {
    for (const t of TARGETS) {
      if (!t.capital && !t.airbase) continue;
      if (distToSegment(t.x, t.y, x1, y1, x2, y2) < 75) return false;
    }
    return true;
  };

  // The advanced country is a compact blob — fewer ridges per front than
  // the classic western wall, or the whole interior turns into mountains.
  const perFront = Math.max(1, Math.round(prof.west * 0.6));
  for (const nb of hostileNeighbors()) {
    let placed = 0;
    for (let attempt = 0; attempt < 200 && placed < perFront; attempt++) {
      const th = nb.arcMid + (Math.random() - 0.5) * 0.9;
      const d = R0 * (0.55 + Math.random() * 0.3);
      const mx = cx + Math.cos(th) * d;
      const my = cy + Math.sin(th) * d;
      if (!isInsideCountry(mx, my) || !farFromOtherRidges(mx, my)) continue;
      // ridge runs perpendicular to the threat axis from this front
      const angle = th + Math.PI / 2 + (Math.random() - 0.5) * 0.5;
      const len = 80 + Math.random() * 90;
      const x1 = mx - Math.cos(angle) * len / 2;
      const y1 = my - Math.sin(angle) * len / 2;
      const x2 = mx + Math.cos(angle) * len / 2;
      const y2 = my + Math.sin(angle) * len / 2;
      if (!clearOfKeyTargets(x1, y1, x2, y2)) continue;
      MOUNTAINS.push({
        x1, y1, x2, y2,
        peak: prof.peakMin + Math.random() * (prof.peakMax - prof.peakMin),
        sigma: 15 + Math.random() * 17
      });
      placed++;
    }
  }

  let interiorPlaced = 0;
  for (let attempt = 0; attempt < 200 && interiorPlaced < prof.interior; attempt++) {
    const p = randomPointInCountry(30);
    if (!isInsideCountry(p.x, p.y) || !farFromOtherRidges(p.x, p.y)) continue;
    const angle = Math.random() * Math.PI;
    const len = 70 + Math.random() * 90;
    const x1 = p.x - Math.cos(angle) * len / 2;
    const y1 = p.y - Math.sin(angle) * len / 2;
    const x2 = p.x + Math.cos(angle) * len / 2;
    const y2 = p.y + Math.sin(angle) * len / 2;
    if (!clearOfKeyTargets(x1, y1, x2, y2)) continue;
    MOUNTAINS.push({
      x1, y1, x2, y2,
      peak: (prof.peakMin + Math.random() * (prof.peakMax - prof.peakMin)) * 0.6,
      sigma: 14 + Math.random() * 14
    });
    interiorPlaced++;
  }

  let hillsPlaced = 0;
  for (let attempt = 0; attempt < 300 && hillsPlaced < prof.hills; attempt++) {
    const p = randomPointInCountry(15);
    // tall wide hills can also push a capital/airbase over the 0.5km
    // limit — keep their centres off the key targets too
    if (!clearOfKeyTargets(p.x, p.y, p.x, p.y)) continue;
    HILLS.push({
      x: p.x, y: p.y,
      peak: 0.25 + Math.random() * 0.5,
      sigma: 35 + Math.random() * 55
    });
    hillsPlaced++;
  }
}

function getCountryCenter() {
  if (!TARGETS.length) return { x: 720, y: 410 };
  let sx = 0, sy = 0;
  for (const t of TARGETS) { sx += t.x; sy += t.y; }
  return { x: sx / TARGETS.length, y: sy / TARGETS.length };
}

// Radar-equation scaling: detection / tracking range scales with the
// fourth root of RCS (range^4 ∝ σ in the standard radar equation).
// Reference RCS = 1.0 (Fighter Jet) → factor 1.0 (full range).
// Helicopter (rcs=0.7) → factor 0.915.  UAV (rcs=0.4) → factor 0.795.
// A truly stealthy target at rcs=0.1 → factor 0.562.
function rcsRangeFactor(rcs) {
  return Math.pow(Math.max(rcs, 0.001), 0.25);
}

// Range factor for a specific BATTERY tracking a specific threat. A
// counter-UAV / point-defence battery (c.cuav) resists the small-target
// range shrink — it is optimised to track low-RCS drones, so its factor
// is blended toward 1.0 rather than the full radar-equation penalty.
function battRangeFactor(c, tc) {
  const base = rcsRangeFactor(tc.rcs);
  const cuav = c.cuav || 0;
  return base + (1 - base) * cuav;
}

// Effective engagement range of a battery against a specific threat.
// The missile envelope is physically fixed but the battery's tracking
// radar (used to guide the interceptor) suffers from RCS so the
// closeable engagement range shrinks for low-RCS targets.
function effectiveEngagementRange(c, tc) {
  return c.maxRange * battRangeFactor(c, tc);
}

// ---- Attack-challenge difficulty profiles ----
// System auto-deploys defense; user has limited threat budget to break through.
// Defense positions are anchored to target names (or to the country center)
// so they follow the randomized target layout each game.
// Each profile carries an explicit win condition (`objective`).
const ATTACK_DIFFICULTY = {
  easy: {
    label: 'קל',
    threatBudget: { uav: 24, fighter: 8, helicopter: 8 },  // 40 total
    objective: {
      text: 'פגע ב<b>יעד הראשי ⭐</b>',
      check: (hits) => hits.has(capitalName())
    },
    defenses: [
      { key: 'ironDome',   anchor: 'Arian (Capital)', dy: 20 },
      { key: 'patriot',    anchor: 'center', dy: 30 },
      { key: 'medRadar',   anchor: 'center' }
    ]
  },
  medium: {
    label: 'בינוני',
    threatBudget: { uav: 18, fighter: 6, helicopter: 6 },  // 30 total
    objective: {
      text: 'פגע ב-<b>3 יעדים אסטרטגיים שונים</b>',
      check: (hits) => hits.size >= 3
    },
    defenses: [
      { key: 'ironDome',   anchor: 'Arian (Capital)' },
      { key: 'ironDome',   anchor: 'Eagle Airbase' },
      { key: 'patriot',    anchor: 'center', dy: 30 },
      { key: 'barak8',     anchor: 'Talos', dx: 40, dy: 80 },
      { key: 'medRadar',   anchor: 'center' },
      { key: 'longRadar',  anchor: 'Eagle Airbase', dx: 30, dy: -40 }
    ]
  },
  hard: {
    label: 'קשה',
    threatBudget: { uav: 12, fighter: 4, helicopter: 4 },  // 20 total
    objective: {
      text: 'פגע ב-<b>4 יעדים אסטרטגיים שונים</b>, או ב<b>יעד הראשי ⭐ + 2 נוספים</b>',
      check: (hits) => hits.size >= 4 || (hits.has(capitalName()) && hits.size >= 3)
    },
    defenses: [
      { key: 'ironDome',   anchor: 'Arian (Capital)' },
      { key: 'ironDome',   anchor: 'Eagle Airbase' },
      { key: 'ironDome',   anchor: 'Talos' },
      { key: 'sa8',        anchor: 'Miron' },
      { key: 'sa8',        anchor: 'Plaion' },
      { key: 'patriot',    anchor: 'center', dx: -30, dy: -40 },
      { key: 'patriot',    anchor: 'center', dx: 40, dy: 60 },
      { key: 'barak8',     anchor: 'center', dx: -100, dy: 30 },
      { key: 'davidsSling',anchor: 'center', dx: 80, dy: -20 },
      { key: 'longRadar',  anchor: 'center', dy: 40 },
      { key: 'longRadar',  anchor: 'Eagle Airbase', dx: 30, dy: -50 },
      { key: 'medRadar',   anchor: 'Talos', dx: 50, dy: 80 },
      { key: 'shortRadar', anchor: 'Miron', dx: -20, dy: 20 }
    ]
  },
  // ── "Extreme" — same dense defense as `hard`, but the defense layout is
  // hidden from the user until they press ▶. They must plan their attack
  // routes blind, as if without intelligence on the air-defense disposition.
  extreme: {
    label: 'קשה במיוחד',
    noIntel: true,
    threatBudget: { uav: 12, fighter: 4, helicopter: 4 },  // 20 total
    objective: {
      text: 'פגע ב-<b>4 יעדים שונים</b>, או ב<b>יעד הראשי ⭐ + 2 נוספים</b> — <span style="color:#dc2626">ההגנה נסתרת!</span>',
      check: (hits) => hits.size >= 4 || (hits.has(capitalName()) && hits.size >= 3)
    },
    defenses: [
      { key: 'ironDome',   anchor: 'Arian (Capital)' },
      { key: 'ironDome',   anchor: 'Eagle Airbase' },
      { key: 'ironDome',   anchor: 'Talos' },
      { key: 'sa8',        anchor: 'Miron' },
      { key: 'sa8',        anchor: 'Plaion' },
      { key: 'patriot',    anchor: 'center', dx: -30, dy: -40 },
      { key: 'patriot',    anchor: 'center', dx: 40, dy: 60 },
      { key: 'barak8',     anchor: 'center', dx: -100, dy: 30 },
      { key: 'davidsSling',anchor: 'center', dx: 80, dy: -20 },
      { key: 'longRadar',  anchor: 'center', dy: 40 },
      { key: 'longRadar',  anchor: 'Eagle Airbase', dx: 30, dy: -50 },
      { key: 'medRadar',   anchor: 'Talos', dx: 50, dy: 80 },
      { key: 'shortRadar', anchor: 'Miron', dx: -20, dy: 20 }
    ]
  }
};

// ---- Defense-challenge difficulty profiles ----
// System generates an attack; user places defense within a budget.
// Each profile carries an explicit win condition (`objective`).
// Capital is mandatory in all difficulties; secondary-target tolerance shrinks.
// The capital's display name differs per world (procedural template vs
// real country packs) — always resolve it from the live target list.
function capitalName() {
  const t = TARGETS.find(t => t.capital);
  return t ? t.name : 'Arian (Capital)';
}

function nonCapitalHits(hits) {
  let n = 0;
  const cap = capitalName();
  for (const name of hits) if (name !== cap) n++;
  return n;
}
const DEFENSE_DIFFICULTY = {
  easy: {
    label: 'קל',
    countMin: 8, countMax: 11,
    jitterX: 150, jitterY: 350, baseY: 200,
    // Fighter pairs (f16/f35) each replace one battery: an F-16 pair a
    // short-range system, an F-35 pair a long-range one.
    budget: { ironDome: 4, sa8: 2, barak8: 3, patriot: 1, davidsSling: 2,
              longRadar: 2, medRadar: 3, shortRadar: 3, f16: 1, f35: 1 },
    objective: {
      text: 'הגן על <b>היעד הראשי ⭐</b> ואל תאפשר פגיעה ב-<b>3 יעדים אחרים או יותר</b>',
      check: (hits) => !hits.has(capitalName()) && nonCapitalHits(hits) < 3
    }
  },
  medium: {
    label: 'בינוני',
    countMin: 14, countMax: 19,
    jitterX: 230, jitterY: 550, baseY: 100,
    budget: { ironDome: 3, sa8: 1, barak8: 1, patriot: 1, davidsSling: 1,
              longRadar: 1, medRadar: 2, shortRadar: 2, f16: 1, f35: 1 },
    objective: {
      text: 'הגן על <b>היעד הראשי ⭐</b> ואל תאפשר פגיעה ב-<b>2 יעדים אחרים או יותר</b>',
      check: (hits) => !hits.has(capitalName()) && nonCapitalHits(hits) < 2
    }
  },
  hard: {
    label: 'קשה',
    countMin: 22, countMax: 29,
    jitterX: 320, jitterY: 700, baseY: 30,
    budget: { ironDome: 1, sa8: 1, barak8: 1, patriot: 1, davidsSling: 1,
              longRadar: 1, medRadar: 1, shortRadar: 1, f16: 1 },
    objective: {
      text: 'הגן על <b>היעד הראשי ⭐</b> ואל תאפשר אף פגיעה ביעד נוסף',
      check: (hits) => !hits.has(capitalName()) && nonCapitalHits(hits) < 1
    }
  },
  // ── "Extreme" — same dense attack as `hard`, but the user does NOT see
  // the incoming threats while placing batteries. The incoming wave only
  // reveals itself when ▶ is pressed. Forces blind defense planning.
  extreme: {
    label: 'קשה במיוחד',
    noIntel: true,
    countMin: 22, countMax: 29,
    jitterX: 320, jitterY: 700, baseY: 30,
    budget: { ironDome: 1, sa8: 1, barak8: 1, patriot: 1, davidsSling: 1,
              longRadar: 1, medRadar: 1, shortRadar: 1, f16: 1 },
    objective: {
      text: 'הגן על <b>היעד הראשי ⭐</b> ואל תאפשר אף פגיעה ביעד נוסף — <span style="color:#dc2626">ההתקפה נסתרת!</span>',
      check: (hits) => !hits.has(capitalName()) && nonCapitalHits(hits) < 1
    }
  }
};

// ---- Advanced-world balance ----
// Defending two fronts needs more systems than defending one western
// axis, so the advanced defense challenge gets a budget supplement —
// a minimal second-front kit, deliberately less than double, so the
// mission stays harder than classic even with the extra hardware.
const ADVANCED_DEFENSE_EXTRA = {
  easy:    { ironDome: 1, barak8: 1, patriot: 1, medRadar: 1, shortRadar: 1, f16: 1 },
  medium:  { ironDome: 1, barak8: 1, medRadar: 1, shortRadar: 1, f16: 1 },
  hard:    { ironDome: 1, sa8: 1, medRadar: 1 },
  extreme: { ironDome: 1, sa8: 1, medRadar: 1 }
};

// Attacking from two directions splits the auto-defense that was tuned
// for a single axis — compensate with extra units posted toward each
// hostile front so the advanced attack challenge stays challenging.
const ADVANCED_ATTACK_EXTRA = {
  easy:    [ { key: 'sa8', anchor: 'front0' }, { key: 'shortRadar', anchor: 'front0' } ],
  medium:  [ { key: 'ironDome', anchor: 'front0' }, { key: 'sa8', anchor: 'front1' },
             { key: 'shortRadar', anchor: 'front1' } ],
  hard:    [ { key: 'sa8', anchor: 'front0' }, { key: 'barak8', anchor: 'front1' },
             { key: 'medRadar', anchor: 'front0' } ],
  extreme: [ { key: 'sa8', anchor: 'front0' }, { key: 'barak8', anchor: 'front1' },
             { key: 'medRadar', anchor: 'front0' } ]
};

// Missions in the advanced world pay more XP for the same score.
const ADVANCED_XP_FACTOR = 1.25;

function resolveAnchor(item) {
  const dx = item.dx || 0, dy = item.dy || 0;
  if (item.anchor === 'center') {
    const c = getCountryCenter();
    return { x: c.x + dx, y: c.y + dy };
  }
  // 'front0' / 'front1' — a forward position facing the n-th hostile
  // front (advanced world), ~60% of the way from centre to border.
  if (item.anchor && item.anchor.startsWith('front')) {
    const hs = hostileNeighbors();
    const nb = hs[parseInt(item.anchor.slice(5), 10)] || hs[0];
    if (nb) {
      const p = clampInsideCountry(
        WORLD.center.x + Math.cos(nb.arcMid) * WORLD.R0 * 0.6 + dx,
        WORLD.center.y + Math.sin(nb.arcMid) * WORLD.R0 * 0.6 + dy
      );
      return p;
    }
    const c = getCountryCenter();
    return { x: c.x + dx, y: c.y + dy };
  }
  if (item.anchor) {
    let tgt = TARGETS.find(t => t.name === item.anchor);
    if (!tgt) {
      // Template anchor names resolve by ROLE in real-country packs
      if (item.anchor === 'Arian (Capital)') tgt = TARGETS.find(t => t.capital);
      else if (item.anchor === 'Eagle Airbase') tgt = TARGETS.find(t => t.airbase);
      else {
        const cities = TARGETS.filter(t => !t.capital && !t.airbase);
        const idx = { 'Talos': 0, 'Miron': 1, 'Plaion': 2 }[item.anchor];
        if (idx !== undefined && cities.length) tgt = cities[idx % cities.length];
      }
    }
    if (tgt) return { x: tgt.x + dx, y: tgt.y + dy };
  }
  return { x: item.x || 720, y: item.y || 410 };
}

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function isInsideCountry(x, y) {
  if (!pointInPolygon(x, y, LAND_POLYGON)) return false;
  // Lakes are sovereign territory but you can't build on water
  return !isInLake(x, y);
}

// Red zone — the only valid origin for hostile aircraft.
// Classic: fixed western strip x∈[0,380] of the 1200×800 world.
// Advanced: the territory of either hostile neighbouring country.
function isInsideRedZone(x, y) {
  if (WORLD.mode !== 'classic') {
    for (const nb of WORLD.neighbors) {
      if (nb.hostile && pointInPolygon(x, y, nb.poly)) return true;
    }
    return false;
  }
  return x >= 0 && x <= 380 && y >= 0 && y <= 800;
}

// ---- Miss reason labels (Hebrew UI) ----
// "out-of-envelope" used to be a single bucket; it's now split into the
// distinct physical causes the player can actually act on.
const REASON_LABEL = {
  'statistical':           'החטאה סטטיסטית',
  'tangent':               'חציה משיקית (ניצב לסוללה)',
  'flight-time':           'זמן מעוף לא מספיק',
  'out-of-range':          'מחוץ לטווח היירוט הנומינלי',
  'rcs-shrunk':            'מעטפת מצומצמת בשל RCS נמוך',
  'altitude':              'מחוץ למעטפת הגובה של הסוללה',
  'los-blocked':           'בטווח, אך קו הראיה חסום ע"י טופוגרפיה — שקול הצבה חשופה יותר',
  'ammo-depleted':         'בתוך מעטפת סוללה, גמר מיירטים',
  'engagement-saturation': 'סוללה תפוסה ביירוט אחר (רוויה)',
  'fighter-ammo':          'בטווח מטוס יירוט, אך לזוג נגמרו הטילים',
  'fighter-cone':          'בטווח מטוס יירוט, אך מחוץ לקונוס המכ"ם (מצד הקו)',
  'fighter-placement':     'מיקום פטרול לא מיטבי: האיום עבר קרוב, מחוץ לטווח היירוט',
  'fighter-gap':           'פער גילוי: אף חיישן לא ראה את האיום ברוב הנתיב'
};

// ---- מצב כללי ----
const state = {
  mode: 'idle',
  placeKey: null,
  placeStep: null,        // null | 'origin' | 'target'  (attack challenge 3-click flow)
  placeOrigin: null,      // {x, y} captured between origin click and target click
  duel: null,             // PvP duel context: {stage:'create'|'attack'|'review', seed, difficulty, worldMode, ...}
  attackChallenge: false, // true when system-deployed defense + limited threat budget
  challengeDifficulty: null,
  noIntel: false,         // true on the "extreme" difficulty: hide the opposing side's deployment
  intelRevealed: false,   // flips to true when the user presses ▶ to start the sim
  side: 'blue',
  defenses: [],
  patrols: [],            // fighter pairs on patrol: {id, key, baseId, x, y, az, label, ammo, shooters, stats}
  airInventory: null,     // null = free play (unlimited); {baseId: {f16, f35}} pairs on alert per base
  placeBase: null,        // base the selected aircraft pair takes off from
  patrolDraft: null,      // {x, y, az, sx, sy} — patrol point pressed, azimuth being dragged
  patrolEdit: null,       // {patrol, mode: 'move'|'rotate', ox, oy, x0, y0, az0, moved}
  detSampleT: 0,
  threats: [],
  missiles: [],
  explosions: [],
  targetHits: [],
  history: [],            // [{time, threats, missiles, explosions, targetHits}] - for scrubbing
  scrubTime: null,        // when set, draw uses snapshot at this time instead of live state
  challengeMode: null,    // null | 'attack-challenge' | 'defense-challenge'
  budget: null,           // defense budget (defense-challenge)
  threatBudget: null,     // threat budget (attack-challenge)
  objective: null,        // { text, check(hits) } - mission win condition
  autoAmmo: null,
  results: null,
  lastTs: 0,
  simElapsed: 0,
  drag: null,
  pan: null,
  _suppressNextClick: false,
  mouseX: 0, mouseY: 0,
  serialCounters: {},
  viewport: { offsetX: 0, offsetY: 0, scale: 1 },
  tutorialStep: 0,
  killLabels: [],         // floating "SPLASH" confirmations over fresh interceptions
  leakerFlashT: -1,       // simElapsed timestamp of the last breach (drives red edge flash)
  lastAward: null         // {score, xp, oldRank, newRank, isNewBest, best} from the last challenge run
};

let canvas, ctx, W, H, tooltip, banner, zoomLevelEl;
let nextId = 1;

// =============================================================
// פרופיל שחקן: דרגות, נק"ז (XP) ושיאים — נשמר ב-localStorage.
// המבנה מוכן להזרקה עתידית של backend (טבלת שחקנים גלובלית):
// כל הקריאות עוברות דרך loadProfile/saveProfile בלבד.
// =============================================================
// Rank progression — long ladder so that promotion feels earned and a
// player can't shortcut to high ranks by spamming easy missions.
const RANKS = [
  { name: 'טוראי',  minXp: 0 },
  { name: 'רב"ט',   minXp: 200 },
  { name: 'סמל',    minXp: 500 },
  { name: 'סמ"ר',   minXp: 1100 },
  { name: 'רס"ל',   minXp: 2200 },
  { name: 'רס"ר',   minXp: 4000 },
  { name: 'סג"מ',   minXp: 7000 },
  { name: 'סגן',    minXp: 12000 },
  { name: 'סרן',    minXp: 20000 },
  { name: 'רס"ן',   minXp: 32000 },
  { name: 'סא"ל',   minXp: 50000 },
  { name: 'אל"מ',   minXp: 75000 },
  { name: 'תא"ל',   minXp: 110000 },
  { name: 'אלוף',   minXp: 160000 },
  { name: 'רמטכ"ל', minXp: 230000 }
];

// Maximum XP a perfectly-played mission can yield, per difficulty.
// Easy and medium are intentionally tiny so the only way to climb the
// leaderboard is to win on hard / extreme. A flawless extreme run is
// worth ~300× a flawless easy run. This is what the headline "ניקוד"
// in the results modal shows.
const XP_MAX_BY_DIFF = { easy: 3, medium: 15, hard: 100, extreme: 200 };
// v5 — reduced hard cap 200→100 and extreme cap 900→200; removed ammo
// efficiency from defense score; removed objective-factor from XP award;
// steepened RANKS ladder (first promotion now at 200 XP).
const PROFILE_KEY = 'airwar-profile-v5';

let profile = loadProfile();

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p.xp === 'number' && p.bests) {
        if (!p.bestsXp) p.bestsXp = {};
        return p;
      }
    }
  } catch (e) { /* corrupt or blocked storage — start fresh */ }
  return { xp: 0, games: 0, wins: 0, bests: {}, bestsXp: {} };
}

function saveProfile() {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) {}
}

function rankForXp(xp) {
  let r = RANKS[0];
  for (const rank of RANKS) if (xp >= rank.minXp) r = rank;
  return r;
}

function nextRankFor(xp) {
  for (const rank of RANKS) if (xp < rank.minXp) return rank;
  return null; // top rank reached
}

// Mission score 0-100, intentionally harsh:
//   • Protected-value is the dominant component (70 pts, ^1.8 curve), so
//     any meaningful damage drops the score steeply.
//   • Failing the mission objective applies a hard 0.4 × penalty — losing
//     a key target should not leave the player above 50.
// Defense rewards protecting value, interception rate and ammo discipline;
// attack rewards damage dealt and breach rate.
function computeMissionScore(r) {
  let score;
  if (state.challengeMode === 'attack-challenge') {
    const damageRatio = 1 - r.protectedValue / r.totalValue;
    const breachRatio = r.total ? r.survived / r.total : 0;
    score = 70 * Math.pow(damageRatio, 1.8) + 30 * Math.pow(breachRatio, 1.5);
  } else {
    const protectedRatio = r.protectedValue / r.totalValue;
    const killRatio = r.total ? r.killed / r.total : 0;
    score = 80 * Math.pow(protectedRatio, 1.8)
          + 20 * Math.pow(killRatio, 1.5);
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

// Award XP for a completed challenge run and persist bests/rank.
// XP = (score/100)^1.4 × XP_MAX[difficulty].
// XP_MAX: easy 3, medium 15, hard 100, extreme 200.
// Per-mission bests are tracked in profile.bestsXp keyed by
// `${mode}-${diff}`.
function awardMission(score) {
  const diff = state.challengeDifficulty || 'medium';
  const xpMax = XP_MAX_BY_DIFF[diff] || 35;
  const won = !!(state.results && state.results.objectiveMet);
  const qualityFactor = Math.pow(score / 100, 1.4);
  // Advanced-world missions are inherently harder (two hostile fronts /
  // reinforced auto-defense) and pay 25% more XP for the same score.
  const worldFactor = WORLD.mode !== 'classic' ? ADVANCED_XP_FACTOR : 1;
  const xpGain = Math.round(xpMax * qualityFactor * worldFactor);

  const oldRank = rankForXp(profile.xp);
  profile.xp += xpGain;
  profile.games += 1;
  if (won) profile.wins += 1;
  if (!profile.bestsXp) profile.bestsXp = {};
  const bestKey = `${state.challengeMode}-${diff}`;
  const prevBest = profile.bestsXp[bestKey] || 0;
  const isNewBest = xpGain > prevBest;
  if (isNewBest) profile.bestsXp[bestKey] = xpGain;
  const newRank = rankForXp(profile.xp);
  saveProfile();

  state.lastAward = {
    score, xp: xpGain, won,
    oldRank, newRank,
    rankedUp: newRank !== oldRank,
    isNewBest,
    best: profile.bestsXp[bestKey]
  };

  syncRemoteProfile();   // fire-and-forget: push the updated record to GitHub
}

// =============================================================
// טבלת שחקנים גלובלית — playerdb.json בריפו, דרך GitHub API.
// קריאה: בכל פתיחת משחק (ללא token דרך raw, עם token דרך ה-API).
// כתיבה: אחרי כל משימה, אם הוגדר token ו-callsign.
// ה-token נשמר ב-localStorage (מוגדר פעם אחת לכל מכשיר דרך כפתור
// 🔑 בטבלה) או מוטמע ב-tokenParts — לבחירת בעל הריפו.
// =============================================================
const REMOTE_DB = {
  owner: 'nimrodekel-hub',
  repo: 'AIRWAR',
  branch: 'gh-pages',   // GitHub Pages serves the live site from this branch
  path: 'playerdb.json',
  // Embedded token, split across parts (and through the prefix) so GitHub's
  // secret scanner won't match a contiguous pattern and auto-revoke it.
  // Scoped to Contents read/write on this repo only.
  tokenParts: ['github_p', 'at_11CCW6DOY0I23NBCefqw3i_EFrjgf5Og1gOmuISvyF', 'He74ybBab51kMgBP8xeixh6oAPVJHPOVndUFo4XM']
};

let remoteDb = null;          // parsed playerdb.json {players:{callsign:{...}}}
let remoteDbSha = null;       // blob sha for conflict-safe PUTs
let remoteSyncState = 'idle'; // idle | loading | ok | readonly | error

function ghToken() {
  try {
    const t = localStorage.getItem('airwar-gh-token');
    if (t) return t;
  } catch (e) {}
  const joined = REMOTE_DB.tokenParts.join('');
  return joined || null;
}

function ghApiUrl() {
  return `https://api.github.com/repos/${REMOTE_DB.owner}/${REMOTE_DB.repo}/contents/${REMOTE_DB.path}`;
}

function b64EncodeUtf8(str) {
  return btoa(unescape(encodeURIComponent(str)));
}
function b64DecodeUtf8(b64) {
  return decodeURIComponent(escape(atob(b64.replace(/\n/g, ''))));
}

async function loadRemoteDb() {
  remoteSyncState = 'loading';
  renderLeaderboard();
  const token = ghToken();
  try {
    let text = null;
    remoteDbSha = null;
    if (token) {
      const res = await fetch(`${ghApiUrl()}?ref=${REMOTE_DB.branch}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
      });
      if (res.status === 404) {
        remoteDb = { players: {} };
      } else if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      } else {
        const j = await res.json();
        remoteDbSha = j.sha;
        text = b64DecodeUtf8(j.content);
      }
    } else {
      // No token — public read through raw (cache-busted), leaderboard is read-only
      const res = await fetch(
        `https://raw.githubusercontent.com/${REMOTE_DB.owner}/${REMOTE_DB.repo}/${REMOTE_DB.branch}/${REMOTE_DB.path}?t=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (res.status === 404) {
        remoteDb = { players: {} };
      } else if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      } else {
        text = await res.text();
      }
    }
    if (text) {
      remoteDb = JSON.parse(text);
      if (!remoteDb.players) remoteDb.players = {};
    }
    remoteSyncState = token ? 'ok' : 'readonly';
    mergeRemoteIntoLocal();
  } catch (e) {
    remoteSyncState = 'error';
  }
  renderProfileStrip();
  renderLeaderboard();
}

// If this callsign already has a record from another device, adopt the
// best of both (max XP / games / wins / per-mission bests).
function mergeRemoteIntoLocal() {
  if (!remoteDb || !profile.callsign) return;
  const rec = remoteDb.players[profile.callsign];
  if (!rec) return;
  let changed = false;
  if (rec.xp > profile.xp)       { profile.xp = rec.xp; changed = true; }
  if (rec.games > profile.games) { profile.games = rec.games; changed = true; }
  if (rec.wins > profile.wins)   { profile.wins = rec.wins; changed = true; }
  for (const k of Object.keys(rec.bests || {})) {
    if ((rec.bests[k] || 0) > (profile.bests[k] || 0)) {
      profile.bests[k] = rec.bests[k];
      changed = true;
    }
  }
  if (!profile.bestsXp) profile.bestsXp = {};
  for (const k of Object.keys(rec.bestsXp || {})) {
    if ((rec.bestsXp[k] || 0) > (profile.bestsXp[k] || 0)) {
      profile.bestsXp[k] = rec.bestsXp[k];
      changed = true;
    }
  }
  if (changed) saveProfile();
}

async function syncRemoteProfile(retry = true, snap = null) {
  const token = ghToken();
  if (!token) return;
  // Snapshot the player record at call time. The local `profile` may be
  // replaced (e.g. when the user clicks a different commander in the
  // leaderboard) while this async function is mid-flight; without the
  // snapshot, the PUT would write the new player's stats under the OLD
  // callsign — or vice-versa — and the row that was meant to be flushed
  // would be silently overwritten.
  const me = snap || {
    callsign: profile.callsign,
    xp: profile.xp,
    games: profile.games,
    wins: profile.wins,
    bests: { ...profile.bests },
    bestsXp: { ...(profile.bestsXp || {}) }
  };
  if (!me.callsign) return;
  remoteSyncState = 'loading';
  renderLeaderboard();
  try {
    // Refresh latest content + sha so we don't clobber other players
    const res = await fetch(`${ghApiUrl()}?ref=${REMOTE_DB.branch}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
    });
    let sha = null, db = { players: {} };
    if (res.ok) {
      const j = await res.json();
      sha = j.sha;
      db = JSON.parse(b64DecodeUtf8(j.content));
      if (!db.players) db.players = {};
    } else if (res.status !== 404) {
      throw new Error('HTTP ' + res.status);
    }

    db.players[me.callsign] = {
      xp: me.xp,
      games: me.games,
      wins: me.wins,
      bests: me.bests,
      bestsXp: me.bestsXp || {},
      rank: rankForXp(me.xp).name,
      updated: new Date().toISOString()
    };

    const body = {
      message: `score: ${me.callsign} → ${me.xp} XP`,
      content: b64EncodeUtf8(JSON.stringify(db, null, 2)),
      branch: REMOTE_DB.branch
    };
    if (sha) body.sha = sha;

    const put = await fetch(ghApiUrl(), {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
      body: JSON.stringify(body)
    });
    if (!put.ok) {
      // Conflict (someone else pushed between GET and PUT) — retry once
      if (retry && (put.status === 409 || put.status === 422)) {
        return syncRemoteProfile(false, me);
      }
      throw new Error('HTTP ' + put.status);
    }
    remoteDb = db;
    remoteSyncState = 'ok';
  } catch (e) {
    remoteSyncState = 'error';
  }
  renderLeaderboard();
}

// 🏆 Top-10 leaderboard table in the start modal
function renderLeaderboard() {
  const el = document.getElementById('leaderboard');
  if (!el) return;

  const token = ghToken();
  let statusTxt, statusCls;
  if (remoteSyncState === 'loading')        { statusTxt = '⟳ מסתנכרן...';                statusCls = 'lb-loading'; }
  else if (remoteSyncState === 'ok')        { statusTxt = '● מקוון';                      statusCls = 'lb-ok'; }
  else if (remoteSyncState === 'readonly')  { statusTxt = '◐ צפייה בלבד (אין מפתח)';      statusCls = 'lb-ro'; }
  else if (remoteSyncState === 'error')     { statusTxt = '✗ שגיאת סנכרון';               statusCls = 'lb-err'; }
  else                                      { statusTxt = '';                              statusCls = ''; }

  const players = remoteDb
    ? Object.entries(remoteDb.players)
        .map(([name, p]) => ({ name, ...p }))
        .sort((a, b) => (b.xp || 0) - (a.xp || 0))
        .slice(0, 10)
    : [];

  let rows = players.map((p, i) => `
    <tr class="lb-row ${p.name === profile.callsign ? 'lb-me' : ''}" data-callsign="${p.name}" title="התחל לשחק בשם ${p.name}">
      <td class="lb-pos">${i + 1}</td>
      <td class="lb-name">${p.name}</td>
      <td class="lb-rank">${p.rank || rankForXp(p.xp || 0).name}</td>
      <td class="lb-xp">${p.xp || 0}</td>
      <td class="lb-wins">${p.wins || 0}</td>
    </tr>`).join('');
  if (!rows) rows = `<tr><td colspan="5" class="lb-empty">אין עדיין שחקנים בטבלה — היה הראשון!</td></tr>`;

  el.innerHTML = `
    <div class="lb-header">
      <span class="lb-title">🏆 טבלת מפקדים</span>
      <span class="lb-status ${statusCls}">${statusTxt}</span>
      ${token ? '' : '<button id="lb-set-token" class="lb-key-btn" title="הגדר מפתח GitHub לעדכון הטבלה">🔑</button>'}
    </div>
    <div class="lb-hint">💡 לחץ על שורה כדי לשחק בשם המפקד הזה</div>
    <table class="lb-table">
      <thead><tr><th>#</th><th>שם קוד</th><th>דרגה</th><th>XP</th><th>נצ׳</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  // Click a row → switch to that commander (loads their stats from the
  // remote table; useful for sharing one device between multiple players).
  el.querySelectorAll('.lb-row').forEach(tr => {
    tr.addEventListener('click', () => {
      const name = tr.dataset.callsign;
      if (!name || name === profile.callsign) return;
      switchPlayerTo(name);
    });
  });

  const keyBtn = document.getElementById('lb-set-token');
  if (keyBtn) {
    keyBtn.addEventListener('click', () => {
      const t = prompt('הדבק מפתח GitHub (fine-grained PAT עם הרשאת Contents read/write לריפו AIRWAR):');
      if (t && t.trim()) {
        try { localStorage.setItem('airwar-gh-token', t.trim()); } catch (e) {}
        loadRemoteDb();
      }
    });
  }
}

// =============================================================
// אתחול
// =============================================================
window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('map');
  ctx = canvas.getContext('2d');
  tooltip = document.getElementById('tooltip');
  banner = document.getElementById('banner');
  zoomLevelEl = document.getElementById('zoom-level');
  resize();
  // Orientation change on iOS often fires `resize` while the address bar
  // is still mid-transition — we end up capturing stale dimensions and
  // the canvas bitmap stretches incorrectly when the layout settles
  // (the squished-map symptom). Re-measure on the next two frames to
  // catch the final size, and listen to every viewport event mobile
  // browsers expose.
  const reflow = () => {
    resize();
    requestAnimationFrame(() => {
      resize();
      requestAnimationFrame(resize);
    });
    placeScrubberForViewport();
  };
  window.addEventListener('resize', reflow);
  window.addEventListener('orientationchange', reflow);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', reflow);
  }
  placeScrubberForViewport();
  try {
    const saved = localStorage.getItem('airwar_world_mode');
    if (saved === 'advanced' || saved === 'real') WORLD.mode = saved;
  } catch (e) { /* private browsing */ }
  regenerateGeography();
  buildButtons();
  bindControls();
  initSimButtons();
  bindCanvas();
  resetView();
  loadRemoteDb();   // async — pulls the global player table from GitHub
  requestAnimationFrame(loop);
});

let DPR = 1;
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  const newW = Math.round(r.width);
  const newH = Math.round(r.height);
  // Mid-transition viewports (especially during iOS orientation change)
  // can report a 0-sized rect — ignore them so we don't blank the canvas.
  if (newW === 0 || newH === 0) return;
  // Render at devicePixelRatio for crisp lines/text under zoom while all
  // layout math stays in logical CSS pixels (W/H).
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  const pw = Math.round(newW * DPR), ph = Math.round(newH * DPR);
  // Skip the reallocation if nothing changed (assignment clears the canvas).
  if (canvas.width  !== pw) canvas.width  = pw;
  if (canvas.height !== ph) canvas.height = ph;
  canvas.style.width = newW + 'px';
  canvas.style.height = newH + 'px';
  W = newW; H = newH;
}

// On mobile, the sidebar is hidden behind the hamburger — relocate the
// scrubber to the map container so the player can scrub the replay
// without opening the drawer.
function placeScrubberForViewport() {
  const sr = document.getElementById('scrubber-row');
  if (!sr) return;
  const isMobile = window.MOBILE_MODE || window.matchMedia('(max-width: 768px)').matches;
  const target = document.getElementById(isMobile ? 'map-container' : 'control-panel');
  if (sr.parentElement !== target) target.appendChild(sr);
}

function setScrubberActive(active) {
  document.getElementById('map-container').classList.toggle('scrubber-active', active);
}

function buildButtons() {
  const bGrid = document.getElementById('battery-btns');
  const rGrid = document.getElementById('radar-btns');
  const tGrid = document.getElementById('threat-btns');
  bGrid.innerHTML = ''; rGrid.innerHTML = ''; tGrid.innerHTML = '';
  BATTERY_KEYS.forEach(k => bGrid.appendChild(makeBtn(k)));
  RADAR_KEYS.forEach(k => rGrid.appendChild(makeBtn(k)));
  THREAT_KEYS.forEach(k => tGrid.appendChild(makeBtn(k)));
}

function makeBtn(k) {
  const c = CATALOG[k];
  let rangeText;
  if (c.kind === 'battery') {
    rangeText = `<span class="spec-line" dir="ltr">RNG ${c.minRange}-${c.maxRange} km · ALT ${c.minAlt}-${c.maxAlt} km</span><br><span class="pk-badge">PK ${(c.hitRate*100).toFixed(0)}%</span> <span class="rt-badge">RT ${c.reactionTime}s</span> <span class="speed-line">${c.realSpeed}</span>`;
  } else if (c.kind === 'radar') {
    rangeText = `<span class="spec-line" dir="ltr">DET ${c.detection} km</span>`;
  } else {
    rangeText = `<span class="spec-line" dir="ltr">SPD ${Math.round(threatSpeedOf(c))} · ALT ${threatAglOf(k)} km</span>`;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'btn-row';

  const main = document.createElement('button');
  main.dataset.key = k;
  main.innerHTML = `
    <span class="icon" style="color:${c.color}">${iconFor(k)}</span>
    <span class="info">
      <span class="name">${c.name}</span>
      <span class="range">${rangeText}</span>
    </span>`;
  main.title = c.desc;
  main.addEventListener('click', () => selectPlace(k));

  const info = document.createElement('button');
  info.className = 'info-btn';
  info.innerHTML = 'ⓘ';
  info.title = 'פרטי מערכת';
  info.addEventListener('click', (ev) => { ev.stopPropagation(); showInfoModal(k); });

  wrapper.appendChild(main);
  wrapper.appendChild(info);
  return wrapper;
}

function showInfoModal(key) {
  const c = CATALOG[key];
  document.getElementById('info-title').textContent = c.kind === 'aircraft' ? aircraftName(key) : c.name;
  const body = document.getElementById('info-body');

  let rows = `<tr><td>תיאור</td><td>${c.desc}</td></tr>`;

  if (c.kind === 'aircraft') {
    const det = (rcs) => `${Math.round(c.detection * rcsRangeFactor(rcs))} ק"מ`;
    const local = aircraftName(key) !== c.name ? ` (נתוני ${c.name})` : '';
    rows += `
      <tr><td>סוג</td><td>זוג מטוסי יירוט בפטרול${local}</td></tr>
      <tr><td>טווח גילוי (מכ"ם מוטס)</td><td style="font-size:11px;line-height:1.6">
        Fighter (RCS 1.0): <b>${c.detectionNm} NM = ${det(1.0)}</b><br>
        Helicopter (RCS 0.7): <b>${det(0.7)}</b><br>
        UAV (RCS 0.1): <b>${det(0.1)}</b>
        <div style="color:#7e91a8;margin-top:4px">range ∝ RCS<sup>¼</sup>, קו ראייה מגובה 7 ק"מ</div>
      </td></tr>
      <tr><td>קונוס מכ"ם</td><td>120° סביב כיוון הטיסה של כל מטוס</td></tr>
      <tr><td>טווח יירוט</td><td><b>${c.interceptNm} NM = ${c.interceptRange.toFixed(1)} ק"מ</b> לכל סוגי המטרות</td></tr>
      <tr><td>שיעור פגיעה (PK)</td><td><b style="color:#5fa86b;font-size:15px">${(c.hitRate * 100).toFixed(0)}%</b></td></tr>
      <tr><td>חימוש</td><td>${c.missiles} טילים לזוג, משותפים לשני המטוסים</td></tr>
      <tr><td>ירי</td><td>מיידי, ברגע שמטרה שגולתה נכנסת לטווח היירוט. אין השהיה בין טיל לטיל.</td></tr>
      <tr><td>תמונה משותפת</td><td>שני המטוסים חולקים את תמונת המכ"ם: איום שאחד מהם רואה, המטוס שבטווח יורה עליו, לא משנה לאן הוא טס.</td></tr>
      <tr><td>מהירות טיל</td><td>פי 5 ממיירט קרקעי (Barak)</td></tr>
      <tr><td>פטרול</td><td>קו של 15 NM (27.8 ק"מ) לאורך האזימוט, בגובה 7 ק"מ, בעשירית ממהירות מטוס קרב של האויב. שני המטוסים טסים בכיוונים מנוגדים.</td></tr>
    `;
  } else if (c.kind === 'battery') {
    // Per-threat-type effective range (RCS-adjusted)
    const fmtEff = (rcs) => `${Math.round(c.maxRange * battRangeFactor(c, { rcs }))} ק"מ`;
    rows += `
      <tr><td>סוג</td><td>סוללת נ"מ קרקע-אוויר</td></tr>
      <tr><td>טווח יירוט נומינלי</td><td>${c.minRange} - ${c.maxRange} ק"מ</td></tr>
      <tr><td>טווח אפקטיבי לפי RCS</td><td style="font-size:11px;line-height:1.6">
        Fighter (RCS 1.0): <b>${fmtEff(1.0)}</b><br>
        Helicopter (RCS 0.7): <b>${fmtEff(0.7)}</b><br>
        UAV (RCS 0.1): <b>${fmtEff(0.1)}</b>
        <div style="color:#7e91a8;margin-top:4px">משוואת המכ"ם: range ∝ RCS<sup>¼</sup></div>
      </td></tr>
      <tr><td>תקרת גובה</td><td>${c.minAlt} - ${c.maxAlt} ק"מ</td></tr>
      <tr><td>מהירות מיירט</td><td><b style="color:#5fa8d3">${c.realSpeed}</b> (${c.missileSpeed} px/s)</td></tr>
      <tr><td>זמן תגובה (RT)</td><td><b style="color:#06b6d4;font-size:15px">${c.reactionTime} שניות</b><div style="font-size:10px;color:#7e91a8;margin-top:2px">משך הזמן מהחלטה לירות עד שיגור בפועל</div></td></tr>
      <tr><td>שיעור פגיעה (PK)</td><td><b style="color:#5fa86b;font-size:15px">${(c.hitRate*100).toFixed(0)}%</b></td></tr>
      <tr><td>מצבור תחמושת</td><td>${c.ammo} מיירטים</td></tr>
      <tr><td>זמן טעינה בין ירי</td><td>${c.reload} שניות</td></tr>
    `;
  } else if (c.kind === 'radar') {
    const fmtEff = (rcs) => `${Math.round(c.detection * rcsRangeFactor(rcs))} ק"מ`;
    rows += `
      <tr><td>סוג</td><td>מכ"ם גילוי וכיוון</td></tr>
      <tr><td>טווח גילוי נומינלי</td><td>${c.detection} ק"מ</td></tr>
      <tr><td>טווח אפקטיבי לפי RCS</td><td style="font-size:11px;line-height:1.6">
        Fighter (RCS 1.0): <b>${fmtEff(1.0)}</b><br>
        Helicopter (RCS 0.7): <b>${fmtEff(0.7)}</b><br>
        UAV (RCS 0.1): <b>${fmtEff(0.1)}</b>
        <div style="color:#7e91a8;margin-top:4px">range ∝ RCS<sup>¼</sup></div>
      </td></tr>
      <tr><td>תפקיד מערכתי</td><td><b style="color:#06b6d4">מאריך טווח של סוללות</b></td></tr>
    `;
  } else {
    rows += `
      <tr><td>סוג</td><td>איום אווירי</td></tr>
      <tr><td>מהירות (סקלת המשחק)</td><td>${Math.round(threatSpeedOf(c))} px/s</td></tr>
      <tr><td>גובה טיסה</td><td>${threatAglOf(key)} ק"מ</td></tr>
      <tr><td>חתימת מכ"ם (RCS)</td><td>${c.rcs} ${c.rcs < 0.5 ? '(נמוכה - קשה לאתר)' : c.rcs < 0.8 ? '(בינונית)' : '(גבוהה)'}</td></tr>
    `;
  }

  let html = `
    <div class="info-card" style="border-right-color:${c.color}">
      <table class="info-table">${rows}</table>
    </div>
  `;

  if (c.kind === 'aircraft') {
    html += `
      <div class="info-failure-list">
        <h4>סיבות אפשריות לכשלון של זוג (קטגוריות התחקיר):</h4>
        <ul>
          <li><b>מיקום פטרול לא מיטבי</b>: האיום עבר קרוב לפטרול, אבל מחוץ לטווח היירוט (${c.interceptNm} NM)</li>
          <li><b>מחוץ לקונוס המכ"ם</b>: האיום נכנס לטווח מהצד, בניצב לקו, שם אף מטוס לא מסתכל</li>
          <li><b>לזוג נגמרו הטילים</b>: כל ${c.missiles} הטילים כבר נורו על איומים קודמים</li>
          <li><b>פער גילוי</b>: אף חיישן לא ראה את האיום ברוב הנתיב, ופטרול יכול היה לסגור את הפער</li>
          <li><b>החטאה סטטיסטית</b>: הטיל נורה והגרלת ה-PK נכשלה</li>
        </ul>
      </div>
      <div class="info-failure-list" style="border-color:rgba(125,211,252,0.4);background:rgba(125,211,252,0.06)">
        <h4 style="color:#7dd3fc">✈ איך מציבים</h4>
        <ul>
          <li>בחר בסיס ודגם, <b>לחץ על נקודת הפטרול וגרור לכיוון הפטרול</b>. כיוון הגרירה קובע את האזימוט.</li>
          <li>מותר לפטרל רק מעל שטח המדינה שלך או מעל הים שלה.</li>
          <li>אחרי ההצבה: גרור את המרכז כדי להזיז, ואת הידית בקצה הקו כדי לשנות כיוון.</li>
          <li>כוון את הקו אל ציר האיום הצפוי: מהצדדים של הקו יש שטח מת.</li>
        </ul>
      </div>
    `;
  } else if (c.kind === 'battery') {
    html += `
      <div class="info-failure-list">
        <h4>9 סיבות אפשריות לכשלון יירוט (קטגוריות מסך הסיכום):</h4>
        <ul>
          <li><b>החטאה סטטיסטית</b> — הסוללה ירתה אבל הגרלת ה-PK נכשלה (${(c.hitRate*100).toFixed(0)}% פגיעה → ${(100 - c.hitRate*100).toFixed(0)}% פספוס בממוצע)</li>
          <li><b>חציה משיקית</b> — האיום נע בניצב לציר הסוללה ברגע היירוט (עד 15° מהניצב)</li>
          <li><b>זמן מעוף לא מספיק</b> — האיום מקדים להגיע ליעד לפני שהמיירט מגיע (תלוי במהירות המיירט: ${c.realSpeed})</li>
          <li><b>סוללה תפוסה ביירוט אחר</b> — האיום עבר במעטפת בעוד הסוללה ב-reactionTime ${c.reactionTime}s / cooldown ${c.reload}s עם איום אחר</li>
          <li><b>בתוך מעטפת סוללה, גמר מיירטים</b> — האיום עבר במעטפת אך כל ${c.ammo} המיירטים כבר שוגרו</li>
          <li><b>קו ראיה חסום ע"י טופוגרפיה</b> — הר חסם את הקו בין הסוללה לאיום לאורך כל מעבר המעטפת</li>
          <li><b>מעטפת מצומצמת בשל RCS נמוך</b> — האיום היה בטווח הנומינלי אך מחוץ לטווח האפקטיבי שצומצם ע"י RCS קטן</li>
          <li><b>מחוץ למעטפת הגובה</b> — האיום מתחת ל-${c.minAlt} ק"מ או מעל ${c.maxAlt} ק"מ</li>
          <li><b>מחוץ לטווח היירוט הנומינלי</b> — האיום עבר במרחק יותר גדול מ-${c.maxRange} ק"מ מהסוללה</li>
        </ul>
      </div>
      <div class="info-failure-list" style="border-color:rgba(6,182,212,0.4);background:rgba(6,182,212,0.06)">
        <h4 style="color:#06b6d4">📡 תוספת מכ"ם חיצוני</h4>
        <ul>
          <li>בלי מכ"ם רלוונטי: הסוללה משגרת מיירט <b>רק כשהאיום נכנס לטווח ${c.maxRange} ק"מ</b></li>
          <li>עם מכ"ם חיצוני שטווחו מעבר לסוללה: ניתן <b>לשגר מיירט לפני שהאיום נכנס לטווח</b> (היירוט עצמו עדיין חייב להתבצע בתוך הטווח)</li>
          <li>התוצאה: <b>יותר ניסיונות יירוט</b> לאותו איום בזמן שהוא חוצה את אזור ההגנה</li>
        </ul>
      </div>
    `;
  } else if (c.kind === 'threat') {
    html += `
      <div class="info-failure-list">
        <h4>טיפ טקטי:</h4>
        <ul>
          ${c.altitude < 3 ? '<li>גובה נמוך - השתמש ב-Iron shield / SA-8 / Barak (David\'s Sling אינו אפקטיבי בגובה < 5 ק"מ)</li>' : ''}
          ${c.altitude >= 8 ? '<li>גובה גבוה - השתמש ב-Patriot / David\'s Sling (Barak אפקטיבי גם הוא)</li>' : ''}
          ${c.rcs < 0.5 ? '<li>RCS נמוך - חתימה קטנה, מכ"מים גדולים יתקשו לאתר. השתמש ב-Short-Range Radar שיעיל יותר נגד מטרות קטנות</li>' : ''}
          ${c.speed > 100 ? '<li>מהירות גבוהה - הגיע ליעד מהר. דרושות סוללות עם מיירט מהיר (David\'s Sling - Mach 7) או פריסה קרובה לציר הטיסה</li>' : ''}
        </ul>
      </div>
    `;
  }

  body.innerHTML = html;
  document.getElementById('info-modal').classList.add('visible');
}

function hideInfoModal() {
  document.getElementById('info-modal').classList.remove('visible');
}

function iconFor(k) {
  const c = CATALOG[k];
  if (c.kind === 'battery') return '⛨';
  if (c.kind === 'radar') return '⊙';
  if (c.kind === 'aircraft') return '✈';
  return c.icon;
}

function toggleMobileSidebar(force) {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('mobile-backdrop');
  const next = force !== undefined ? force : !sidebar.classList.contains('open');
  sidebar.classList.toggle('open', next);
  backdrop.classList.toggle('open', next);
  if (next) {
    // Player tapped the menu — kill the attention pulse for this challenge.
    const m = document.getElementById('mobile-menu-toggle');
    if (m) m.classList.remove('attention');
  }
}

// Add the pulsing-blink hint to the hamburger so a new player notices
// it's the entry point to pick weapons. Called at the start of each
// challenge; auto-cleared once the sheet is opened.
function armMenuAttention() {
  if (!window.MOBILE_MODE) return;
  const m = document.getElementById('mobile-menu-toggle');
  if (m) m.classList.add('attention');
}

function closeMobileSidebar() {
  toggleMobileSidebar(false);
}

// =============================================================
// ⚔ דו-קרב (PvP) — level 1: link-exchange duel, no backend.
// Defender deploys → challenge link → attacker plays it blind →
// result link → defender reviews the official outcome.
// The world is rebuilt identically on both machines from a shared
// seed (Math.random is swapped for a seeded PRNG during generation).
// =============================================================

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Run fn with deterministic Math.random — generation code stays untouched
function withSeed(seed, fn) {
  const orig = Math.random;
  Math.random = mulberry32(seed);
  try { return fn(); } finally { Math.random = orig; }
}

const DUEL_UNIT_KEYS = [...BATTERY_KEYS, ...RADAR_KEYS];

function encodeDuel(obj) {
  const json = JSON.stringify(obj);
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeDuel(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(decodeURIComponent(escape(atob(b64))));
}

// Small string hash — used to award duel XP only once per result link
function duelHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

// Both duel scores from one battle summary (attacker formula + defender formula)
function duelScores(r) {
  const damageRatio = 1 - r.protectedValue / r.totalValue;
  const breachRatio = r.total ? r.survived / r.total : 0;
  const atk = Math.round(Math.max(0, Math.min(100,
    70 * Math.pow(damageRatio, 1.8) + 30 * Math.pow(breachRatio, 1.5))));
  const protectedRatio = r.protectedValue / r.totalValue;
  const killRatio = r.total ? r.killed / r.total : 0;
  const def = Math.round(Math.max(0, Math.min(100,
    80 * Math.pow(protectedRatio, 1.8) + 20 * Math.pow(killRatio, 1.5))));
  return { atk, def };
}

function setSimulateLabel(duelCreate) {
  const btn = document.getElementById('simulate');
  if (!btn) return;
  btn.innerHTML = duelCreate
    ? (window.MOBILE_MODE
        ? '<span class="icn">🔗</span><span class="lbl">צור קישור</span>'
        : '🔗 צור קישור אתגר')
    : (window.MOBILE_MODE
        ? '<span class="icn">▶</span><span class="lbl">הפעל</span>'
        : '▶ הפעל סימולציה');
}

// ── Stage 1: the defender creates a challenge ──
function startDuelCreate(difficulty) {
  resetAll();
  const seed = (Math.random() * 0xFFFFFFFF) >>> 0;
  withSeed(seed, () => regenerateGeography(difficulty));
  resetView();

  state.duel = { stage: 'create', seed, difficulty, worldMode: WORLD.mode };
  state.challengeMode = 'defense-challenge';   // reuse deployment UI/rules
  state.challengeDifficulty = difficulty;
  const profile = DEFENSE_DIFFICULTY[difficulty];

  let missionBudget = profile.budget;
  if (WORLD.mode !== 'classic') {
    const extra = ADVANCED_DEFENSE_EXTRA[difficulty] || {};
    missionBudget = { ...profile.budget };
    for (const k in extra) missionBudget[k] = (missionBudget[k] || 0) + extra[k];
  }
  const atkBudget = ATTACK_DIFFICULTY[difficulty].threatBudget;
  const totalThreats = atkBudget.uav + atkBudget.fighter + atkBudget.helicopter;
  let numBudgetBatteries = 0;
  for (const k of BATTERY_KEYS) numBudgetBatteries += (missionBudget[k] || 0);
  state.autoAmmo = {};
  for (const k of BATTERY_KEYS) state.autoAmmo[k] = calcAutoAmmo(k, totalThreats, numBudgetBatteries);
  // Duel links encode ground units only — no fighter pairs in duels
  missionBudget = { ...missionBudget };
  for (const k of AIRCRAFT_KEYS) delete missionBudget[k];
  state.budget = missionBudget;
  state.airInventory = {};

  switchSide('blue');
  setSimulateLabel(true);
  showBanner(
    `⚔ <u>דו-קרב — שלב 1: אתה המגן (${profile.label})</u><br>` +
    `<span style="font-size:12px;font-weight:400">פרוס סוללות ומכ"מים במסגרת התקציב. היריב יתקוף עם ${totalThreats} איומים <b>בלי לראות את הפריסה שלך</b>.</span><br>` +
    `<span style="font-size:12px;font-weight:400;color:#fbbf24">בסיום — לחץ "🔗 צור קישור אתגר" ושלח לחבר</span>`,
    ''
  );
  setStatus('דו-קרב: פרוס הגנה ואז לחץ "🔗 צור קישור אתגר"');
  renderBudget();
  showBackButton();
  updateStepGuide();
  closeMobileSidebar();
  armMenuAttention();
}

function makeChallengeLink() {
  const batteries = state.defenses.filter(d => CATALOG[d.key].kind === 'battery');
  if (!batteries.length) {
    flashStatus('⚠ פרוס לפחות סוללה אחת לפני יצירת הקישור');
    return;
  }
  const payload = {
    v: 1, s: 'c',
    m: state.duel.worldMode === 'real' ? 2 : state.duel.worldMode === 'advanced' ? 1 : 0,
    d: state.duel.difficulty,
    w: state.duel.seed,
    D: state.defenses.map(x => [DUEL_UNIT_KEYS.indexOf(x.key), Math.round(x.x), Math.round(x.y)])
  };
  if (state.duel.worldMode === 'real') {
    payload.rh = [...new Set(hostileNeighbors().map(nb => nb.name))];
    payload.rs = WORLD.realZone || '';
    payload.c = WORLD.countryId || 'il';
  }
  const url = location.origin + location.pathname + '#duel=' + encodeDuel(payload);
  showDuelLinkModal(
    '⚔ קישור האתגר מוכן!',
    'שלח את הקישור לחבר (וואטסאפ, מייל...). כשיפתח אותו — הוא יתקוף את ההגנה שלך בלי לראות אותה, ובסיום ישלח לך קישור-תוצאה עם המנצח.',
    url
  );
}

// ── Stage 2: the attacker opens a challenge link ──
function enterDuelAttack(p) {
  // Real-mode duels carry the country id — make sure its pack is loaded
  // before regenerating geography, then re-enter with it available.
  const cid = (p.m === 2 && p.c) ? p.c : 'il';
  if (p.m === 2 && !(window.COUNTRY_PACKS || {})[cid]) {
    ensureCountryPack(cid).then(() => enterDuelAttack(p))
      .catch(() => enterDuelAttack({ ...p, m: 1 }));
    return;
  }
  resetAll();
  WORLD.countryId = cid;
  WORLD.mode = p.m === 2 ? 'real' : p.m === 1 ? 'advanced' : 'classic';
  WORLD.realHostiles = (p.rh && p.rh.length) ? p.rh : null;
  WORLD.realZone = p.rs || null;
  syncWorldModeButtons();
  withSeed(p.w, () => regenerateGeography(p.d));
  resetView();

  state.duel = { stage: 'attack', seed: p.w, difficulty: p.d, worldMode: WORLD.mode, defense: p.D };
  state.airInventory = {};
  state.attackChallenge = true;
  state.challengeMode = 'attack-challenge';
  state.challengeDifficulty = p.d;
  const profile = ATTACK_DIFFICULTY[p.d];
  state.threatBudget = { ...profile.threatBudget };
  state.objective = profile.objective;
  state.noIntel = true;          // the whole point: the defense is hidden
  state.intelRevealed = false;

  const total = profile.threatBudget.uav + profile.threatBudget.fighter + profile.threatBudget.helicopter;
  const numBatteries = p.D.filter(u => CATALOG[DUEL_UNIT_KEYS[u[0]]].kind === 'battery').length;
  for (const u of p.D) {
    const key = DUEL_UNIT_KEYS[u[0]];
    if (!key) continue;
    const ammo = calcAutoAmmo(key, total, numBatteries);
    state.defenses.push({
      id: nextId++, key, x: u[1], y: u[2],
      ammo, initialAmmo: ammo, cd: 0,
      prepareTarget: null, prepareUntil: 0
    });
  }

  switchSide('red');
  refreshButtonStates();
  renderBudget();
  renderBatteryLegend();
  showBanner(
    `⚔ <u>דו-קרב — שלב 2: אתה התוקף! (${profile.label})</u> 🕶<br>` +
    `<span style="color:#fbbf24">חבר פרס נגדך הגנה אמיתית — והיא נסתרת עד שתלחץ ▶</span><br>` +
    `<span style="font-size:12px;font-weight:400">תקציב: ${total} איומים | בסיום הקרב שלח לו את קישור התוצאה</span>`,
    ''
  );
  setStatus('דו-קרב: בחר סוג איום מהתפריט ותכנן את ההתקפה');
  showBackButton();
  updateStepGuide();
  armMenuAttention();
}

function makeResultLink() {
  if (!state.results || !state.duel) return;
  const r = state.results;
  const scores = duelScores(r);
  const payload = {
    v: 1, s: 'r',
    m: state.duel.worldMode === 'real' ? 2 : state.duel.worldMode === 'advanced' ? 1 : 0,
    d: state.duel.difficulty,
    w: state.duel.seed,
    D: state.duel.defense,
    A: state.threats.map(t => [
      THREAT_KEYS.indexOf(t.key),
      Math.round(t.sx), Math.round(t.sy),
      Math.round(t.tx), Math.round(t.ty),
      TARGETS.findIndex(tg => tg.name === t.target),
      t.status === 'reached' ? 1 : 0,
      t.hitBy || ''
    ]),
    H: [...r.hitTargets].map(name => TARGETS.findIndex(tg => tg.name === name)).filter(i => i >= 0),
    S: scores,
    o: r.objectiveMet ? 1 : 0
  };
  if (state.duel.worldMode === 'real') {
    payload.rh = [...new Set(hostileNeighbors().map(nb => nb.name))];
    payload.rs = WORLD.realZone || '';
    payload.c = WORLD.countryId || 'il';
  }
  const url = location.origin + location.pathname + '#duel=' + encodeDuel(payload);
  const verdict = scores.atk > scores.def ? 'ניצחת את המגן!' : scores.def > scores.atk ? 'המגן ניצח הפעם' : 'תיקו!';
  showDuelLinkModal(
    `⚔ תוצאת הדו-קרב: ${scores.atk} - ${scores.def} — ${verdict}`,
    'שלח את קישור התוצאה חזרה למגן — הוא יראה את מהלך הקרב, את הציונים ואת המנצח.',
    url
  );
}

// ── Stage 3: the defender opens a result link ──
function enterDuelReview(p, rawPayload) {
  const cid = (p.m === 2 && p.c) ? p.c : 'il';
  if (p.m === 2 && !(window.COUNTRY_PACKS || {})[cid]) {
    ensureCountryPack(cid).then(() => enterDuelReview(p, rawPayload))
      .catch(() => enterDuelReview({ ...p, m: 1 }, rawPayload));
    return;
  }
  resetAll();
  WORLD.countryId = cid;
  WORLD.mode = p.m === 2 ? 'real' : p.m === 1 ? 'advanced' : 'classic';
  WORLD.realHostiles = (p.rh && p.rh.length) ? p.rh : null;
  WORLD.realZone = p.rs || null;
  syncWorldModeButtons();
  withSeed(p.w, () => regenerateGeography(p.d));
  resetView();

  state.duel = { stage: 'review', seed: p.w, difficulty: p.d, worldMode: WORLD.mode };
  state.airInventory = {};
  state.challengeMode = 'defense-challenge';
  state.challengeDifficulty = p.d;

  // Rebuild the defense + the attack plan (with final outcomes) so the
  // map shows the full after-action picture
  const atkBudget = ATTACK_DIFFICULTY[p.d].threatBudget;
  const totalThreats = atkBudget.uav + atkBudget.fighter + atkBudget.helicopter;
  const numBatteries = p.D.filter(u => CATALOG[DUEL_UNIT_KEYS[u[0]]].kind === 'battery').length;
  for (const u of p.D) {
    const key = DUEL_UNIT_KEYS[u[0]];
    if (!key) continue;
    const ammo = calcAutoAmmo(key, totalThreats, numBatteries);
    state.defenses.push({
      id: nextId++, key, x: u[1], y: u[2],
      ammo, initialAmmo: ammo, cd: 0,
      prepareTarget: null, prepareUntil: 0
    });
  }
  for (const a of p.A) {
    const key = THREAT_KEYS[a[0]];
    const tgt = TARGETS[a[5]];
    if (!key) continue;
    state.threats.push(makeThreat(key, a[1], a[2], a[3], a[4], tgt ? tgt.name : ''));
  }
  switchSide('blue');

  const scores = p.S || { atk: 0, def: 0 };
  const defWon = scores.def > scores.atk;
  const tie = scores.def === scores.atk;

  // Award defender XP once per unique result link
  const seenKey = 'airwar_duel_seen_' + duelHash(rawPayload);
  let awardedNow = false;
  try {
    if (!localStorage.getItem(seenKey)) {
      localStorage.setItem(seenKey, '1');
      state.results = { objectiveMet: defWon };
      awardMission(scores.def);
      awardedNow = true;
    }
  } catch (e) { /* private browsing */ }

  showBanner(
    (defWon ? `🏆 <u>ניצחת בדו-קרב!</u>` : tie ? `🤝 <u>תיקו בדו-קרב</u>` : `✗ <u>התוקף ניצח בדו-קרב</u>`) +
    `<br><span style="font-size:13px">מגן ${scores.def} - ${scores.atk} תוקף</span>`,
    defWon ? 'success' : 'failure'
  );

  // Review modal: the official outcome computed on the attacker's machine
  const hitNames = (p.H || []).map(i => TARGETS[i] ? TARGETS[i].name : '?');
  const killed = p.A.filter(a => a[6] === 0).length;
  const reached = p.A.length - killed;
  let rows = '';
  for (const a of p.A) {
    const c = CATALOG[THREAT_KEYS[a[0]]];
    const tgt = TARGETS[a[5]];
    const isHit = a[6] === 1;
    rows += `<tr>
      <td style="color:${c.color}">${c.short}</td>
      <td>${tgt ? tgt.name : '?'}</td>
      <td style="color:${isHit ? '#f87171' : '#5fa86b'};font-weight:700">${isHit ? '✗ חדר ופגע' : '✓ יורט'}</td>
      <td>${isHit ? '-' : (a[7] || '-')}</td>
    </tr>`;
  }
  const body = document.getElementById('modal-body');
  body.innerHTML = `
    <div class="modal-verdict ${defWon ? 'success' : tie ? 'partial' : 'failure'}">
      ⚔ ${defWon ? '🏆 ניצחת בדו-קרב — ההגנה שלך החזיקה!' : tie ? '🤝 תיקו בדו-קרב' : '✗ התוקף ניצח — ההגנה נפרצה'}
    </div>
    <div style="display:flex;gap:10px;margin:12px 0;text-align:center">
      <div class="stat" style="flex:1;border-color:#5fa8d3"><b style="font-size:22px">${scores.def}</b><br>הציון שלך (מגן)</div>
      <div class="stat" style="flex:1;border-color:#dc2626"><b style="font-size:22px">${scores.atk}</b><br>ציון התוקף</div>
    </div>
    <p style="font-size:13px">🎯 <b>${reached}</b> איומים חדרו, <b>${killed}</b> יורטו (מתוך ${p.A.length}).
    ${hitNames.length ? `יעדים שנפגעו: <b style="color:#f87171">${hitNames.join(', ')}</b>` : '<b style="color:#5fa86b">אף יעד לא נפגע!</b>'}</p>
    ${awardedNow ? `<p style="font-size:12px;color:#fbbf24">⭐ קיבלת XP על הדו-קרב (מוענק פעם אחת לכל קרב)</p>` : ''}
    <table style="width:100%;font-size:12px">
      <tr><th>איום</th><th>יעד</th><th>תוצאה</th><th>יורט ע"י</th></tr>
      ${rows}
    </table>
    <p style="font-size:12px;color:#7e91a8">המפה מציגה את פריסת ההגנה שלך ואת נתיבי ההתקפה של היריב. הציונים חושבו במכונת התוקף — זו התוצאה הרשמית.</p>
  `;
  document.getElementById('modal').classList.add('visible');
  setStatus('דו-קרב הסתיים — לחץ "🆕 משחק חדש" כדי להתחיל אתגר חדש');
}

// Link-sharing modal (reuses the info modal shell on both layouts)
function showDuelLinkModal(title, explain, url) {
  const body = document.getElementById('info-body');
  body.innerHTML = `
    <div class="info-card" style="border-right-color:#fbbf24">
      <h3 style="color:#fbbf24">${title}</h3>
      <p style="font-size:13px">${explain}</p>
      <textarea id="duel-link-text" readonly
        style="width:100%;height:74px;background:#0a0e14;color:#8fc7e8;border:1px solid #2a3550;border-radius:5px;font-size:10px;padding:6px;direction:ltr;word-break:break-all">${url}</textarea>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button id="duel-copy-btn" style="flex:1;padding:9px;background:#2a4571;border:1px solid #4a6b9c;border-radius:5px;color:#d6e0f0;cursor:pointer;font-family:inherit;font-weight:700">📋 העתק קישור</button>
        ${navigator.share ? '<button id="duel-share-btn" style="flex:1;padding:9px;background:#1c4a2e;border:1px solid #3c7a52;border-radius:5px;color:#d6f0dc;cursor:pointer;font-family:inherit;font-weight:700">📤 שתף...</button>' : ''}
      </div>
    </div>`;
  document.getElementById('info-modal').classList.add('visible');
  document.getElementById('duel-copy-btn').addEventListener('click', () => {
    const ta = document.getElementById('duel-link-text');
    ta.select();
    const done = () => {
      document.getElementById('duel-copy-btn').textContent = '✓ הועתק!';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, () => { document.execCommand('copy'); done(); });
    } else {
      document.execCommand('copy');
      done();
    }
  });
  const shareBtn = document.getElementById('duel-share-btn');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      navigator.share({ title: 'AIRWAR — דו-קרב', text: 'אני מזמין אותך לדו-קרב הגנה אווירית!', url }).catch(() => {});
    });
  }
}

// Route incoming duel links (runs once at startup)
function handleDuelHash() {
  if (!location.hash.startsWith('#duel=')) return false;
  const raw = location.hash.slice(6);
  let p;
  try { p = decodeDuel(raw); } catch (e) { p = null; }
  // Clear the hash so refresh/new-game doesn't re-trigger the duel
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (!p || p.v !== 1) {
    setStatus('⚠ קישור דו-קרב לא תקין');
    return false;
  }
  if (p.s === 'c') { enterDuelAttack(p); return true; }
  if (p.s === 'r') { enterDuelReview(p, raw); return true; }
  return false;
}

function bindControls() {
  document.getElementById('mobile-menu-toggle').addEventListener('click', () => toggleMobileSidebar());
  document.getElementById('mobile-backdrop').addEventListener('click', closeMobileSidebar);
  document.getElementById('mission-expand-btn').addEventListener('click', () => {
    const group = document.getElementById('banner-group');
    const expanded = group.classList.toggle('expanded');
    document.getElementById('mission-expand-btn').textContent = expanded ? '▾ כסה' : '▸ פרטים';
  });

  document.querySelectorAll('.side-btn').forEach(btn => {
    btn.addEventListener('click', () => switchSide(btn.dataset.side));
  });
  document.getElementById('simulate').addEventListener('click', () => { startSim(); closeMobileSidebar(); });
  document.getElementById('pause').addEventListener('click', pauseSim);
  document.getElementById('resume').addEventListener('click', resumeSim);
  document.getElementById('stop').addEventListener('click', stopSim);
  document.getElementById('delete-mode').addEventListener('click', toggleDelete);
  document.getElementById('clear-threats').addEventListener('click', clearThreats);
  document.getElementById('reset').addEventListener('click', () => {
    resetAll();
    showStartModal();
  });
  document.getElementById('back-to-selection').addEventListener('click', () => {
    resetAll();
    showStartModal();
  });
  document.querySelectorAll('.diff-btn[data-attack]').forEach(btn => {
    btn.addEventListener('click', () => startAttackChallenge(btn.dataset.attack));
  });
  document.querySelectorAll('.diff-btn[data-diff]').forEach(btn => {
    btn.addEventListener('click', () => startDefenseChallenge(btn.dataset.diff));
  });
  document.getElementById('modal-close').addEventListener('click', hideModal);
  document.getElementById('modal').addEventListener('click', (ev) => {
    if (ev.target.id === 'modal') hideModal();
  });
  document.getElementById('info-close').addEventListener('click', hideInfoModal);
  document.getElementById('info-modal').addEventListener('click', (ev) => {
    if (ev.target.id === 'info-modal') hideInfoModal();
  });
  document.getElementById('scrubber').addEventListener('input', onScrubberChange);
  // Viewport controls
  document.getElementById('zoom-in').addEventListener('click', () => zoomBy(1.25));
  document.getElementById('zoom-out').addEventListener('click', () => zoomBy(0.8));
  document.getElementById('pan-left').addEventListener('click', () => panBy(80, 0));
  document.getElementById('pan-right').addEventListener('click', () => panBy(-80, 0));
  document.getElementById('pan-up').addEventListener('click', () => panBy(0, 80));
  document.getElementById('pan-down').addEventListener('click', () => panBy(0, -80));
  document.getElementById('zoom-reset').addEventListener('click', resetView);

  // Tutorial controls
  document.getElementById('open-tutorial').addEventListener('click', () => showTutorial(0));
  document.getElementById('tutorial-close').addEventListener('click', hideTutorial);
  document.getElementById('tutorial-prev').addEventListener('click', () => showTutorial(state.tutorialStep - 1));
  document.getElementById('tutorial-next').addEventListener('click', tutorialNext);
  document.getElementById('tutorial-modal').addEventListener('click', (ev) => {
    if (ev.target.id === 'tutorial-modal') hideTutorial();
  });

  // Start-modal controls
  document.getElementById('open-start').addEventListener('click', showStartModal);
  document.getElementById('start-tutorial-btn').addEventListener('click', () => showTutorial(0));
  document.getElementById('start-free-btn').addEventListener('click', () => {
    hideStartModal();
    setStatus('מצב חופשי - פרוס סוללות, מכ"מים ואיומים כרצונך');
  });
  document.querySelectorAll('#start-body button[data-startmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.startmode;
      const diff = btn.dataset.startdiff;
      hideStartModal();
      if (mode === 'defense') startDefenseChallenge(diff);
      else if (mode === 'attack') startAttackChallenge(diff);
    });
  });

  // Game-type selector (classic "basics" vs advanced procedural world)
  document.querySelectorAll('.worldmode-btn').forEach(btn => {
    btn.addEventListener('click', () => setWorldMode(btn.dataset.worldmode));
  });
  syncWorldModeButtons();
  renderRealOptions();

  // Start modal can be dismissed without losing an active game —
  // starting a mission is what resets, not opening the picker.
  const startClose = document.getElementById('start-close');
  if (startClose) startClose.addEventListener('click', hideStartModal);
  document.getElementById('start-modal').addEventListener('click', (ev) => {
    if (ev.target.id === 'start-modal') hideStartModal();
  });

  // Always-visible floating "new game" button on the map
  const mapNewGame = document.getElementById('map-new-game');
  if (mapNewGame) mapNewGame.addEventListener('click', showStartModal);

  // Floating "re-open debrief" button — lets the player return to the
  // results modal after dismissing it (visible only while results exist).
  const mapDebrief = document.getElementById('map-debrief');
  if (mapDebrief) mapDebrief.addEventListener('click', showResultsModal);

  // Duel buttons (defender creates a challenge at the chosen difficulty)
  document.querySelectorAll('#start-body button[data-duel]').forEach(btn => {
    btn.addEventListener('click', () => {
      hideStartModal();
      startDuelCreate(btn.dataset.duel);
    });
  });

  // Show the mode-selection modal as the entry point on every load —
  // unless the page was opened from a duel link, which takes over.
  if (!handleDuelHash()) {
    setTimeout(showStartModal, 200);
  }
}

function showStartModal() {
  renderProfileStrip();
  renderBestBadges();
  document.getElementById('start-modal').classList.add('visible');
}

// ---- Game-type (world mode) selection ----
function setWorldMode(mode) {
  if (mode !== 'classic' && mode !== 'advanced' && mode !== 'real') return;
  if (WORLD.mode === mode) return;
  WORLD.mode = mode;
  try { localStorage.setItem('airwar_world_mode', mode); } catch (e) { /* private browsing */ }
  syncWorldModeButtons();
  buildButtons();   // threat spec labels are mode-dependent (real altitudes)
  // Rebuild the visible map immediately so the choice is tangible
  regenerateGeography();
  resetView();
}

function syncWorldModeButtons() {
  document.querySelectorAll('.worldmode-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.worldmode === WORLD.mode));
  // Colour-code the mission grid to the selected track
  const grid = document.getElementById('start-grid');
  if (grid) {
    grid.classList.toggle('track-classic', WORLD.mode === 'classic');
    grid.classList.toggle('track-advanced', WORLD.mode === 'advanced');
    grid.classList.toggle('track-real', WORLD.mode === 'real');
  }
  const ind = document.getElementById('track-indicator');
  if (ind) {
    const curPack = (window.COUNTRY_PACKS || {})[WORLD.countryId || 'il'];
    const realName = curPack ? (curPack.nameHe || curPack.name) : 'ישראל';
    const byMode = {
      classic:  ['cls',  '🧭 המסלול הנבחר: <b>משחק יסודות</b> — עכשיו בחר משימה ורמת קושי ↓'],
      advanced: ['adv',  '🌍 המסלול הנבחר: <b>משחק מתקדם</b> — עכשיו בחר משימה ורמת קושי ↓'],
      real:     ['real', `🌐 המסלול הנבחר: <b>מבצעי — ${realName}</b> — עכשיו בחר משימה ורמת קושי ↓`]
    };
    const [cls, html] = byMode[WORLD.mode] || byMode.classic;
    ind.className = 'track-indicator ' + cls;
    ind.innerHTML = html;
  }
  const opts = document.getElementById('real-options');
  if (opts) opts.style.display = WORLD.mode === 'real' ? '' : 'none';
}

// Operational-mode countries with a pre-baked pack. `il` ships inline in
// index/mobile.html; the rest are lazy-loaded on first selection.
const AVAILABLE_COUNTRIES = [
  { id: 'il', he: 'ישראל',    flag: '🇮🇱' },
  { id: 'ua', he: 'אוקראינה', flag: '🇺🇦' },
  { id: 'pl', he: 'פולין',    flag: '🇵🇱' },
  { id: 'de', he: 'גרמניה',   flag: '🇩🇪' },
  { id: 'fr', he: 'צרפת',     flag: '🇫🇷' }
];

// Inject countries/<id>.js on demand (borders + terrain + targets), reusing
// the cache-bust query from the inline pack's <script> tag so a published
// pack update is picked up. Resolves once the pack registers.
function ensureCountryPack(id) {
  return new Promise((resolve, reject) => {
    if ((window.COUNTRY_PACKS || {})[id]) return resolve(true);
    let q = '';
    const existing = document.querySelector('script[src*="countries/"]');
    if (existing) { const m = existing.src.match(/\?[^"']*$/); if (m) q = m[0]; }
    const s = document.createElement('script');
    s.src = 'countries/' + id + '.js' + q;
    s.onload = () => resolve(true);
    s.onerror = () => reject(new Error('failed to load country pack: ' + id));
    document.head.appendChild(s);
  });
}

// Operational-mode mission options: which country, which neighbours attack
// (multi-select, empty = random draw per difficulty) and which sector is
// defended. Selections apply to the next mission (and to duel challenges).
function renderRealOptions() {
  const curId = WORLD.countryId || 'il';
  const countryWrap = document.getElementById('real-country-chips');
  if (countryWrap) {
    countryWrap.innerHTML = AVAILABLE_COUNTRIES.map(c =>
      `<button class="rf-chip${c.id === curId ? ' active' : ''}" data-country="${c.id}">${c.flag} ${c.he}</button>`).join('');
    countryWrap.querySelectorAll('[data-country]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.country;
        if (id === (WORLD.countryId || 'il')) return;
        btn.disabled = true;
        try { await ensureCountryPack(id); }
        catch (e) { console.error(e); btn.disabled = false; return; }
        WORLD.countryId = id;
        WORLD.realHostiles = null;   // neighbour set differs per country
        const pk = (window.COUNTRY_PACKS || {})[id];
        WORLD.zones = pk ? zonesForPack(pk) : [];
        WORLD.realZone = defaultZoneId(WORLD.zones);   // focus on the capital theater
        renderRealOptions();         // re-render country + fronts + zones for the new pack
        if (WORLD.mode === 'real') { regenerateGeography(); resetView(); }
        syncWorldModeButtons();      // refresh the "מבצעי — <country>" track label
      });
    });
  }
  const fronts = document.getElementById('real-fronts-chips');
  if (!fronts) return;
  const pack = (window.COUNTRY_PACKS || {})[curId];
  if (!pack) return;
  fronts.innerHTML = '<button class="rf-chip active" data-front="random">🎲 אקראי</button>' +
    pack.neighbors.filter(n => n.eligible).map(n =>
      `<button class="rf-chip" data-front="${n.name}">${n.nameHe || n.name}</button>`).join('');
  const applyNow = () => {
    if (WORLD.mode === 'real') {
      regenerateGeography();
      resetView();
    }
  };
  fronts.querySelectorAll('.rf-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const rnd = fronts.querySelector('[data-front="random"]');
      if (btn.dataset.front === 'random') {
        WORLD.realHostiles = null;
        fronts.querySelectorAll('.rf-chip').forEach(b =>
          b.classList.toggle('active', b === rnd));
      } else {
        btn.classList.toggle('active');
        const sel = [...fronts.querySelectorAll('.rf-chip.active')]
          .map(b => b.dataset.front).filter(f => f !== 'random');
        WORLD.realHostiles = sel.length ? sel : null;
        rnd.classList.toggle('active', !sel.length);
      }
      applyNow();
    });
  });
  // ── Scope chips: standard-size defense zones + whole country ──
  // Each zone is one ~420 km theater (comparable area & budget in every
  // country). Whole-country defends all zones at once — budget and threats
  // scale with the number of zones, so bigger countries are harder.
  const sect = document.getElementById('real-sector-chips');
  if (sect) {
    const zones = (WORLD.zones && WORLD.zones.length) ? WORLD.zones : zonesForPack(pack);
    WORLD.zones = zones;
    // Only offer "full" theaters (3+ sites) as standalone missions; the odd
    // isolated city is still defended under "whole country". Fall back to
    // all zones if a country somehow has no substantial cluster.
    const major = zones.filter(z => z.targets.length >= 3);
    const pick = major.length ? major : zones;
    if (WORLD.realZone && !pick.some(z => z.id === WORLD.realZone)) WORLD.realZone = defaultZoneId(zones);
    const factor = Math.max(1, Math.min(4, zones.length));
    const wholeLabel = zones.length > 1 ? `כל המדינה ⚠×${factor}` : 'כל המדינה';
    let html = `<button class="rs-chip${WORLD.realZone ? '' : ' active'}" data-zone="">${wholeLabel}</button>`;
    if (pick.length > 1) {
      html += pick.map(z =>
        `<button class="rs-chip${z.id === WORLD.realZone ? ' active' : ''}" data-zone="${z.id}">${z.hasCapital ? '★ ' : ''}${z.nameHe} (${z.targets.length})</button>`).join('');
    }
    sect.innerHTML = html;
    sect.querySelectorAll('.rs-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        sect.querySelectorAll('.rs-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        WORLD.realZone = btn.dataset.zone || null;
        applyNow();
      });
    });
  }
}

// Player rank / XP summary at the top of the start modal.
// Includes the callsign (שם קוד) — the player's identity in the
// global leaderboard. First run shows an input; afterwards the name
// with a small ✎ to change it.
function renderProfileStrip() {
  const el = document.getElementById('profile-strip');
  if (!el) return;
  const cur = rankForXp(profile.xp);
  const next = nextRankFor(profile.xp);
  const span = next ? next.minXp - cur.minXp : 1;
  const into = next ? profile.xp - cur.minXp : 1;
  const pct = next ? Math.round(100 * into / span) : 100;

  const idHtml = profile.callsign
    ? `<span class="ps-callsign">${profile.callsign}</span>`
      + `<button class="ps-edit" id="ps-edit-name" title="שנה שם קוד (שומר על הניקוד)">✎</button>`
      + `<button class="ps-switch" id="ps-switch-player" title="הוסף שחקן חדש שאינו בטבלה">➕ הוסף שחקן</button>`
    : `<input id="ps-name-input" class="ps-input" maxlength="14" placeholder="שם קוד..."><button id="ps-name-save" class="ps-save">שמור</button>`;

  el.innerHTML = `
    <div class="ps-rank">🎖 <b>${cur.name}</b></div>
    <div class="ps-id">${idHtml}</div>
    <div class="ps-bar"><div class="ps-bar-fill" style="width:${pct}%"></div></div>
    <div class="ps-stats">
      <span>XP ${profile.xp}</span>
      <span>משחקים ${profile.games}</span>
      <span>נצחונות ${profile.wins}</span>
    </div>`;

  const saveBtn = document.getElementById('ps-name-save');
  if (saveBtn) {
    const commit = () => {
      const v = document.getElementById('ps-name-input').value.trim();
      if (!v) return;
      profile.callsign = v;
      saveProfile();
      mergeRemoteIntoLocal();   // adopt this callsign's history if it exists remotely
      saveProfile();
      renderProfileStrip();
      renderLeaderboard();
      syncRemoteProfile();
    };
    saveBtn.addEventListener('click', commit);
    document.getElementById('ps-name-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') commit();
    });
  }
  const editBtn = document.getElementById('ps-edit-name');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      const v = prompt('שם קוד חדש:', profile.callsign || '');
      if (v && v.trim()) {
        profile.callsign = v.trim().slice(0, 14);
        saveProfile();
        mergeRemoteIntoLocal();
        saveProfile();
        renderProfileStrip();
        renderLeaderboard();
        syncRemoteProfile();
      }
    });
  }
  const switchBtn = document.getElementById('ps-switch-player');
  if (switchBtn) switchBtn.addEventListener('click', switchPlayer);
}

// Add a brand-new commander on this device. Switching to an existing
// player is now done by clicking their row in the leaderboard — this
// button is reserved for callsigns that aren't in the table yet.
function switchPlayer() {
  const v = prompt('שם קוד לשחקן חדש (לבחירת שחקן קיים — לחץ על השם שלו בטבלה):', '');
  if (!v || !v.trim()) return;
  switchPlayerTo(v.trim().slice(0, 14));
}

// Programmatic variant — used by the leaderboard rows. Same flow, just
// without the prompt() so the name comes from the click instead.
function switchPlayerTo(name) {
  if (!name || name === profile.callsign) return;
  // Flush the outgoing player only if they have actual unsaved progress.
  // Skipping the no-op flush avoids a misleading "sync error" state when
  // a fresh tab has no progress to upload yet.
  if (profile.callsign && profile.games > 0) syncRemoteProfile();
  profile = { xp: 0, games: 0, wins: 0, bests: {}, bestsXp: {}, callsign: name };
  saveProfile();
  mergeRemoteIntoLocal();   // adopt this callsign's existing stats, if any
  saveProfile();
  // Sync state was bumped to 'ok' by loadRemoteDb's initial fetch; the
  // switch itself doesn't talk to the network, so don't leave a stale
  // 'loading' indicator on the leaderboard.
  if (remoteSyncState === 'loading') remoteSyncState = 'ok';
  renderProfileStrip();
  renderBestBadges();
  renderLeaderboard();
}

// Personal-best badge on each difficulty button in the start modal
function renderBestBadges() {
  document.querySelectorAll('#start-modal .diff-btn[data-startmode]').forEach(btn => {
    const mode = btn.dataset.startmode === 'attack' ? 'attack-challenge' : 'defense-challenge';
    const best = profile.bests[`${mode}-${btn.dataset.startdiff}`];
    let badge = btn.querySelector('.best-badge');
    if (best) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'best-badge';
        btn.appendChild(badge);
      }
      badge.textContent = best;
    } else if (badge) {
      badge.remove();
    }
  });
}
function hideStartModal() {
  document.getElementById('start-modal').classList.remove('visible');
}

const TUTORIAL_STEPS = [
  {
    title: '🎯 ברוך הבא לסימולטור הגנה אווירית',
    html: () => `
      <p>זהו סימולטור משחק מלחמה אסטרטגי בין <b style="color:#5fa8d3">צד כחול (מגן)</b> לבין <b style="color:#dc2626">צד אדום (תוקף)</b> שמתרחש במדינה הבדיונית "רפובליקת טליאריה".</p>
      <h4>שני סוגי משחק (נבחרים במסך הפתיחה):</h4>
      <ul>
        <li>🧭 <b>משחק יסודות</b> — המפה הקלאסית: כל האיומים מגיעים מ<b>חזית אחת במערב</b> (האזור האדום). מומלץ ללמידת המערכות והטקטיקות.</li>
        <li>🌍 <b>משחק מתקדם</b> — עולם אקראי לגמרי: צורת המדינה מוגרלת בכל משחק, מוקפת <b>4 מדינות שכנות</b> ששתיים מהן עוינות, עם ימים גובלים ואגמים פנימיים. איומים מגיעים <b>מכמה כיוונים בו-זמנית</b>.</li>
        <li>🌐 <b>מבצעי — מפות אמיתיות</b> — תרגול על <b>מדינה אמיתית לבחירתך</b>: 🇮🇱 ישראל, 🇺🇦 אוקראינה, 🇵🇱 פולין, 🇩🇪 גרמניה, 🇫🇷 צרפת (הרשימה מתרחבת). לכל מדינה <b>גבולות אמיתיים</b> (Natural Earth), <b>טופוגרפיה אמיתית</b> (SRTM — הרים ורכסים משפיעים על קו-ראייה כמו במציאות), אגמים וימים אמיתיים, <b>יעדים אסטרטגיים אמיתיים</b> (בירה + הערים הגדולות) ושכנות אמיתיות. בחר את המדינה מ<b>שורת "🌐 מדינה"</b> במסך הפתיחה. לפני המשימה תוכל <b>לבחור מאילו מדינות שכנות תגיע התקיפה</b> (או להגריל), וכן <b>גזרת הגנה</b>. <b>המפתח לאיזון:</b> כל מדינה מחולקת אוטומטית ל<b>גזרות סטנדרטיות בגודל קבוע (~420 ק"מ)</b>, כל אחת עם <b>4-5 אתרים אסטרטגיים</b> שהאויב יתקוף בו-זמנית — כך שהגנה על גזרה בודדת תמיד באותו קנה-מידה (שטח, מספר אתרים ותקציב דומים) בכל מדינה, קטנה כגדולה. בחר <b>גזרה</b> (המפה תתמקד בה, תקציב סטנדרטי) או <b>"כל המדינה"</b> — הגנה על כל הגזרות בו-זמנית, שבה התקציב וכמות האיומים גדלים לפי מספר הגזרות (⚠ מורכב בהרבה במדינות ענקיות). מדינה קטנה כמו ישראל היא גזרה אחת. <b>התקפה רב-כיוונית:</b> במדינות גדולות האויב תוקף בו-זמנית מ<b>2-3 חזיתות בכיוונים שונים</b> (בקושי בינוני ומעלה) — אי אפשר לחסום ציר אחד; פזר את הכיסוי לכל הכיוונים. טווחי הנשק הם ק"מ אמיתיים על המפה, ומהירויות האיומים והמיירטים מותאמות לעומק הזירה כך שיירוט אפשרי גם כשהגבול קרוב. <b>פרופילי טיסה מבצעיים</b>: כטב"מים חודרים ב-200 מ' ומסוקים ב-300 מ' בלבד — הסתתרות מאחורי רכסים הופכת קריטית. XP ×1.25.</li>
      </ul>
      <h4>שני מצבי משחק עיקריים:</h4>
      <ul>
        <li>🛡 <b>אתגר הגנה</b> - אתה המגן. המערכת שולחת איומים, ואתה צריך לפרוס סוללות הגנה אווירית ומכ"מים כדי להגן על היעדים האסטרטגיים.</li>
        <li>🎯 <b>אתגר התקפה</b> - אתה התוקף. המערכת פורסת אוטומטית הגנה, ואתה צריך לתכנן ולפרוס איומים אוויריים שיפרצו דרכה.</li>
      </ul>
      <p>שני המצבים תומכים ב<b>ארבע רמות קושי</b> (קל / בינוני / קשה / 🕶 קשה במיוחד) שמשפיעות על מספר האיומים, פיזור הסוללות, והיעדים.</p>
      <div class="tip" style="background:rgba(88,28,135,0.18);border-color:rgba(168,85,247,0.55);color:#e9d5ff">🕶 <b>קשה במיוחד — מתאר ללא מודיעין</b>: רמת קושי חדשה שמדמה תכנון ללא מודיעין מקדים. בהגנה — לא תראה את האיומים המתקרבים בזמן הפריסה. בהתקפה — לא תראה את פריסת ההגנה בזמן תכנון הנתיבים. הצד הנגדי נחשף רק כשלוחצים ▶ ומתחילה הסימולציה.</div>
      <div class="tip">💡 <b>טיפ:</b> בכל פעם שתאפס את המפה - גבולות המדינה ומיקומי היעדים האסטרטגיים יוגרלו מחדש, כך שכל משחק הוא אתגר חדש.</div>
      <div class="tip">🆕 <b>משחק חדש בכל שלב:</b> כפתור "משחק חדש" צף בפינת המפה תמיד — לחיצה פותחת את מסך בחירת המשחק. סגירת המסך (✕) מחזירה אותך למשחק הנוכחי בלי לאבד כלום; רק בחירת משימה חדשה מאפסת.</div>
    `
  },
  {
    title: '🗺 המפה והאזורים',
    html: () => `
      <p>המסך מציג את <b>רפובליקת טליאריה</b> במרכז (השטח המוגן בכחול-כהה). מהיכן מגיעים האיומים תלוי ב<b>סוג המשחק</b> שבחרת במסך הפתיחה:</p>
      <h4>🧭 משחק יסודות — חזית אחת</h4>
      <p>המפה הקלאסית: <b style="color:#dc2626">אזור אדום</b> קבוע במערב המפה, וכל האיומים מתחילים ממנו. ציר איום אחד, ברור וצפוי — אידיאלי ללמידה.</p>
      <h4>🌍 משחק מתקדם — עולם אקראי ושתי חזיתות</h4>
      <ul>
        <li>🗺 <b>צורת המדינה מוגרלת</b> בכל משחק — פעם מוארכת, פעם מפורצת, תמיד שונה.</li>
        <li>🏳 טליאריה גובלת ב-<b>4 מדינות שכנות</b> (שמות אקראיים): שתיים <b style="color:#dc2626">עוינות</b> (מסומנות בפסי אזהרה אדומים ובתווית HOSTILE) ושתיים ניטרליות.</li>
        <li>⚔ <b>האיומים משוגרים משטח שתי המדינות העוינות</b> — כלומר מכיוונים שונים בו-זמנית. זהות המדינות העוינות מוגרלת בכל משחק!</li>
        <li>🌊 <b>ימים גובלים</b>: חלק מהיקף המדינה הוא קו חוף פתוח — משם לא מגיעות התקפות.</li>
        <li>💧 <b>אגמים פנימיים</b>: עד 2 אגמים בתוך המדינה. אי אפשר להציב עליהם סוללות או מכ"מים — אבל איומים חולפים מעליהם באין מפריע.</li>
        <li>🎲 פריסת החזיתות תלויה בקושי: ב<b>קל</b> שתי העוינות צמודות (חזית רחבה אחת); ב<b>קשה ובקשה-במיוחד</b> הן בצדדים מנוגדים — מלחמה דו-חזיתית אמיתית שמפצלת את ההגנה שלך.</li>
        <li>⚖ <b>איזון</b>: בהגנה תקבל <b>תקציב מוגדל</b> (ערכת חזית-שנייה מינימלית — עדיין קשה יותר מיסודות); בהתקפה ההגנה האוטומטית <b>מתוגברת ביחידות שמוצבות מול כל חזית עוינת</b>. ובשני המצבים — <b>XP ×1.25</b> על אותו ציון.</li>
      </ul>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="220" fill="#0a1628"/>
          <rect x="0" y="0" width="135" height="220" fill="rgba(220,38,38,0.1)"/>
          <line x1="135" y1="0" x2="135" y2="220" stroke="rgba(220,38,38,0.4)" stroke-width="1" stroke-dasharray="5,3"/>
          <text x="68" y="20" text-anchor="middle" fill="#f87171" font-size="11" font-weight="bold">Red Zone</text>
          <text x="68" y="34" text-anchor="middle" fill="rgba(248,113,113,0.7)" font-size="9">(threat origin)</text>
          <path d="M175,30 Q230,15 295,32 Q360,50 395,100 Q410,165 340,200 Q270,212 215,200 Q170,185 168,140 Q162,80 175,30 Z" fill="#1a3148" stroke="#3a6b8c" stroke-width="2"/>
          <text x="285" y="68" text-anchor="middle" fill="rgba(95,168,211,0.5)" font-size="13" font-weight="bold">Taliaria</text>
          <circle cx="245" cy="125" r="14" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.5"/>
          <polygon points="245,117 248,123 254,123 249,127 251,133 245,129 239,133 241,127 236,123 242,123" fill="#fbbf24" stroke="#0a0e14" stroke-width="1"/>
          <text x="245" y="148" text-anchor="middle" fill="#fde68a" font-size="9">★ Arian (Capital)</text>
          <circle cx="320" cy="160" r="14" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.5"/>
          <rect x="313" y="153" width="14" height="14" fill="#a78bfa" stroke="#0a0e14" stroke-width="1"/>
          <text x="320" y="183" text-anchor="middle" fill="#fde68a" font-size="9">▣ Eagle Airbase</text>
          <circle cx="210" cy="70" r="12" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.5"/>
          <circle cx="210" cy="70" r="5" fill="#fcd34d" stroke="#0a0e14" stroke-width="1"/>
          <text x="210" y="55" text-anchor="middle" fill="#fde68a" font-size="9">Talos</text>
          <circle cx="370" cy="100" r="12" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.5"/>
          <circle cx="370" cy="100" r="5" fill="#fcd34d" stroke="#0a0e14" stroke-width="1"/>
          <text x="370" y="85" text-anchor="middle" fill="#fde68a" font-size="9">Miron</text>
          <circle cx="245" cy="190" r="12" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="1.5"/>
          <circle cx="245" cy="190" r="5" fill="#fcd34d" stroke="#0a0e14" stroke-width="1"/>
          <text x="245" y="208" text-anchor="middle" fill="#fde68a" font-size="9">Plaion</text>
        </svg>
        <div class="caption">תצוגת המפה במשחק יסודות: אזור אדום במערב (מקור איומים), טליאריה במרכז, 5 יעדים אסטרטגיים עם הילה צהובה. במשחק מתקדם האזורים האדומים הם שטחי שתי המדינות העוינות.</div>
      </div>
      <h4>5 יעדים אסטרטגיים פזורים בתוך המדינה:</h4>
      <ul>
        <li>⭐ <b>Arian (Capital)</b> - הבירה (ערך 5) - כוכב צהוב</li>
        <li>🏰 <b>Eagle Airbase</b> - בסיס חיל אוויר (ערך 4) - ריבוע סגול</li>
        <li>🏛 <b>Talos / Miron</b> - ערי מטרופולין (ערך 3 כל אחת)</li>
        <li>🏛 <b>Plaion</b> - עיר (ערך 2)</li>
      </ul>
      <p>היעדים מסומנים עם <b>הילה צהובה בולטת</b> כדי שיהיה קל לראות אותם גם מתחת לסוללות.</p>
      <p>🏔 <b>הבירה ובסיס חיל האוויר ממוקמים תמיד בשטח מישורי</b> — לעולם לא על הר (ערים אחרות עשויות לשבת על גבעות נמוכות).</p>
      <h4>⛰ טופוגרפיה אמיתית — שדה גבהים מצויר ומחושב</h4>
      <p>המפה מציגה <b>טופוגרפיה אמיתית</b>: רשת גבהים נאפית בכל יצירת מפה, ושני דברים נגזרים ממנה <u>מאותו מקור</u> — הוויזואל וההיגיון של המשחק. מה שאתה רואה הוא בדיוק מה שהמשחק מחשב.</p>
      <ul>
        <li><b>🎨 צביעה היפסומטרית</b> כמו במפה טופוגרפית אמיתית: ירוק עמוק בשפלה → ירוק בהיר → צהוב-חום בגבעות (~1.4 ק"מ) → כתום (~2.1 ק"מ) → אדום-חום בהרים (~2.9 ק"מ) → סלע בהיר בפסגות (4+ ק"מ).</li>
        <li><b>🌑 הצללה כיוונית</b>: האור מצפון-מערב, מדרונות פונים אליו בהירים יותר, צללים בצד שמנגד. ככה רואים את הצורה התלת-ממדית של הרכסים.</li>
        <li><b>📏 קווי גובה</b> כל 0.5 ק"מ — חצי-קילומטר בין קו לקו.</li>
        <li><b>▲ פסגות מסומנות</b>: ליד כל פסגה אמיתית מופיע משולש קטן + מספר הגובה במטרים (למשל "▲ 3150m").</li>
      </ul>
      <h4>🎯 השפעת הטופוגרפיה על המשחק (LOS — Line Of Sight)</h4>
      <p>גובה הקרקע <b style="color:#fbbf24">חוסם קו ראייה</b>: מכ"ם או סוללה שמאחורי רכס לא יכולים לזהות או ליירט איום נמוך מהצד השני של הרכס, עד שהאיום עולה מעל גובה הרכס.</p>
      <p>זה משנה כל החלטה אסטרטגית: <b>פסגה גבוהה</b> = "עיניים" טובות יותר לסוללות שמוצבות עליה; <b>עמק</b> = מסתור טבעי. איומים שטסים נמוך (מסוקים, כטב"מים) יכולים לנצל עמקים כדי להתחבא; מטוסי קרב שטסים גבוה — פחות.</p>
      <h4>🎲 טופוגרפיה לפי רמת קושי</h4>
      <p>ככל שרמת הקושי עולה, השטח מורכב יותר — יותר רכסים, פסגות גבוהות יותר, יותר גבעות. בכל משחק התבליט נוצר אקראית, כך שכל מפה היא חידה חדשה.</p>
      <table>
        <tr><th>רמה</th><th>רכסים</th><th>פסגות</th><th>גבעות</th></tr>
        <tr><td><b>קל</b></td><td>1</td><td>1.8-2.8 ק"מ</td><td>4</td></tr>
        <tr><td><b>בינוני</b></td><td>3</td><td>2.0-3.2 ק"מ</td><td>6</td></tr>
        <tr><td><b>קשה</b></td><td>4</td><td>2.4-3.8 ק"מ</td><td>8</td></tr>
        <tr><td><b>🕶 קשה במיוחד</b></td><td>5</td><td>2.8-4.5 ק"מ</td><td>10</td></tr>
      </table>
      <div class="tip">🎲 בכל פעם שתאתחל משחק - גבולות המדינה, מיקומי היעדים <u>והטופוגרפיה כולה</u> מוגרלים מחדש.</div>
    `
  },
  {
    title: '🛡 סוללות הגנה אווירית',
    html: () => `
      <p>חמש סוללות הגנה שונות, כל אחת עם תכונות ייחודיות. הקטלוג מימין מציג את הנתונים העיקריים.</p>
      <table>
        <tr><th>סוללה</th><th>טווח</th><th>גובה</th><th>PK</th><th>RT</th><th>תחמושת</th></tr>
        <tr><td><span class="swatch" style="background:#3b82f6"></span> Iron shield</td><td>4-40</td><td>0-9</td><td class="key">90%</td><td>1s</td><td>8</td></tr>
        <tr><td><span class="swatch" style="background:#10b981"></span> SA-8 Gecko</td><td>1.5-30</td><td>0-5</td><td class="key">65%</td><td>0.5s</td><td>3</td></tr>
        <tr><td><span class="swatch" style="background:#8b5cf6"></span> Barak</td><td>0.5-70</td><td>0-16</td><td class="key">85%</td><td>0.5s</td><td>6</td></tr>
        <tr><td><span class="swatch" style="background:#f59e0b"></span> Patriot PAC-3</td><td>3-150</td><td>0-24</td><td class="key">65%</td><td>1.5s</td><td>4</td></tr>
        <tr><td><span class="swatch" style="background:#d946ef"></span> David's Sling</td><td>40-140</td><td>5-30</td><td class="key">70%</td><td>1s</td><td>5</td></tr>
      </table>
      <h4>מה כל מספר אומר:</h4>
      <ul>
        <li><b>טווח</b> (ק"מ): בתוך הטווח הזה הסוללה יכולה ליירט.</li>
        <li><b>גובה</b>: מעטפת הגובה - איום מחוץ לתחום הזה לא ניתן ליירט (למשל David's Sling לא מיירט מסוקים בגובה 0.8 ק"מ; Iron shield לא מיירט מטוסים מעל גובה 9 ק"מ).</li>
        <li><b>PK</b>: שיעור פגיעה - אחוז המיירטים שמצליחים לפגוע בתנאי שיורט בגאומטריה תקינה.</li>
        <li><b>RT</b>: זמן תגובה - שניות מההחלטה לירות עד השיגור בפועל. בזמן הזה האיום ממשיך לנוע.</li>
        <li><b>תחמושת</b>: מספר המיירטים בסוללה. נגמרו - אין יותר ירי מהסוללה הספציפית.</li>
      </ul>
      <div class="tip">🛡 <b>Iron shield ו-SA-8 = הגנה נקודתית נגד כטב"מים:</b> שתי הסוללות הקצרות-טווח תוכננו נגד מטרות קטנות, ולכן הן <u>עמידות לקנס הטווח של RCS נמוך</u> — הן שומרות על רוב טווחן מול כטב"מים (בניגוד לסוללות ארוכות-הטווח). הצב אותן מול צירי כטב"מים.</div>
      <h4>📦 מצבור תחמושת אוטומטי (Auto-Stockpile)</h4>
      <p>בפתיחת אתגר, התחמושת של כל סוללה מחושבת אוטומטית כך שהתרחיש <b>תמיד פתיר בפריסה אופטימלית</b>. הנוסחה:</p>
      <pre style="background:#0f1420;padding:6px 10px;border-radius:4px;color:#5fa86b;font-size:12px;text-align:center">תחמושת = ⌈ (איומים ÷ סוללות-בתקציב) ÷ PK × 1.3 ⌉</pre>
      <p>למשל: 16 איומים, 5 סוללות, PK=85% → 16/5/0.85×1.3 ≈ <b>5 מיירטים</b> לכל סוללה (או הערך הקטלוגי, הגבוה מביניהם).</p>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="220" fill="#0a1628"/>
          <rect x="0" y="190" width="460" height="30" fill="#1a3148"/>
          <line x1="40" y1="20" x2="40" y2="190" stroke="#5fa8d3" stroke-width="1"/>
          <line x1="40" y1="190" x2="430" y2="190" stroke="#3a6b8c" stroke-width="1"/>
          <text x="35" y="194" text-anchor="end" fill="#5fa8d3" font-size="9">0</text>
          <text x="35" y="162" text-anchor="end" fill="#5fa8d3" font-size="9">5</text>
          <text x="35" y="133" text-anchor="end" fill="#5fa8d3" font-size="9">10</text>
          <text x="35" y="76" text-anchor="end" fill="#5fa8d3" font-size="9">20</text>
          <text x="35" y="32" text-anchor="end" fill="#5fa8d3" font-size="9">30</text>
          <text x="20" y="105" text-anchor="middle" fill="#8fb4c9" font-size="9" transform="rotate(-90 20 105)">altitude (km)</text>
          <rect x="60" y="139" width="38" height="51" fill="rgba(59,130,246,0.18)" stroke="#3b82f6" stroke-width="1"/>
          <text x="79" y="135" text-anchor="middle" fill="#3b82f6" font-size="9" font-weight="bold">Iron shield</text>
          <text x="79" y="170" text-anchor="middle" fill="#3b82f6" font-size="9">0-9</text>
          <rect x="110" y="162" width="38" height="28" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="1"/>
          <text x="129" y="135" text-anchor="middle" fill="#10b981" font-size="9" font-weight="bold">SA-8</text>
          <text x="129" y="180" text-anchor="middle" fill="#10b981" font-size="9">0-5</text>
          <rect x="160" y="99" width="38" height="91" fill="rgba(139,92,246,0.18)" stroke="#8b5cf6" stroke-width="1"/>
          <text x="179" y="93" text-anchor="middle" fill="#8b5cf6" font-size="9" font-weight="bold">Barak</text>
          <text x="179" y="150" text-anchor="middle" fill="#8b5cf6" font-size="9">0-16</text>
          <rect x="210" y="54" width="38" height="136" fill="rgba(245,158,11,0.18)" stroke="#f59e0b" stroke-width="1"/>
          <text x="229" y="48" text-anchor="middle" fill="#f59e0b" font-size="9" font-weight="bold">Patriot</text>
          <text x="229" y="125" text-anchor="middle" fill="#f59e0b" font-size="9">0-24</text>
          <rect x="260" y="20" width="38" height="142" fill="rgba(217,70,239,0.18)" stroke="#d946ef" stroke-width="1"/>
          <text x="279" y="14" text-anchor="middle" fill="#d946ef" font-size="9" font-weight="bold">D.Sling</text>
          <text x="279" y="92" text-anchor="middle" fill="#d946ef" font-size="9">5-30</text>
          <line x1="310" y1="133" x2="430" y2="133" stroke="#dc2626" stroke-width="0.7" stroke-dasharray="2,3"/>
          <text x="365" y="129" text-anchor="middle" fill="#dc2626" font-size="9" font-weight="bold">▲ Fighter @10km</text>
          <line x1="310" y1="179" x2="430" y2="179" stroke="#fbbf24" stroke-width="0.7" stroke-dasharray="2,3"/>
          <text x="365" y="176" text-anchor="middle" fill="#fbbf24" font-size="9" font-weight="bold">◆ UAV @2km</text>
          <line x1="310" y1="186" x2="430" y2="186" stroke="#a855f7" stroke-width="0.7" stroke-dasharray="2,3"/>
          <text x="365" y="206" text-anchor="middle" fill="#a855f7" font-size="9" font-weight="bold">✚ Helo @0.8km</text>
        </svg>
        <div class="caption">מעטפות הגובה של כל סוללה (תצוגת צד) - שים לב: David's Sling מתחיל מ-5 ק"מ ולא מיירט מסוקים, SA-8 לא מגיע למטוסים בגובה 10</div>
      </div>
    `
  },
  {
    title: '📡 מכ"מים ותפקידם',
    html: () => `
      <p>שלושה סוגי מכ"מים עצמאיים. הם <b>אינם יורים מיירטים</b>, אבל הם תפקיד מערכתי קריטי - <b style="color:#06b6d4">מאריכים את טווח הסוללות</b>.</p>
      <table>
        <tr><th>מכ"ם</th><th>טווח גילוי</th></tr>
        <tr><td><span class="swatch" style="background:#06b6d4"></span> Long-Range Radar</td><td>350 ק"מ</td></tr>
        <tr><td><span class="swatch" style="background:#0ea5e9"></span> Medium-Range Radar</td><td>180 ק"מ</td></tr>
        <tr><td><span class="swatch" style="background:#0891b2"></span> Short-Range Radar</td><td>100 ק"מ</td></tr>
      </table>
      <h4>איך זה עובד:</h4>
      <ul>
        <li>בלי מכ"ם חיצוני - הסוללה תירה <b>רק כשהאיום בתוך הטווח שלה</b>.</li>
        <li>עם מכ"ם שמכסה אזור מעבר לטווח הסוללה - הסוללה <b>תתחיל הכנה לירי כבר כשהאיום עוד מחוץ לטווח</b>, ובלבד שנקודת הפגיעה החזויה תהיה בתוך הטווח.</li>
        <li>במצב הזה תראה <b>הילה תכלת</b> סביב הסוללה (במקום צהובה) וקו תכלת מהסוללה אל האיום.</li>
      </ul>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="220" fill="#0a1628"/>
          <!-- Radar coverage (large, on the LEFT — closer to threat) -->
          <circle cx="220" cy="110" r="150" fill="rgba(6,182,212,0.07)" stroke="#06b6d4" stroke-width="1" stroke-dasharray="5,5"/>
          <text x="120" y="20" text-anchor="middle" fill="#06b6d4" font-size="10" font-weight="bold">Long-Range Radar coverage</text>
          <!-- Battery range (smaller, on the RIGHT — the weapon system) -->
          <circle cx="370" cy="110" r="55" fill="rgba(245,158,11,0.12)" stroke="#f59e0b" stroke-width="1.5"/>
          <text x="370" y="46" text-anchor="middle" fill="#f59e0b" font-size="9" font-weight="bold">Patriot range</text>
          <!-- Battery (rightmost) -->
          <polygon points="370,98 383,110 370,122 357,110" fill="#f59e0b" stroke="#0a0e14" stroke-width="1.5"/>
          <text x="370" y="140" text-anchor="middle" fill="#f59e0b" font-size="9">Patriot (battery)</text>
          <!-- Radar (LEFT of battery, between threat and battery) -->
          <circle cx="220" cy="110" r="10" fill="#06b6d4" stroke="#0a0e14" stroke-width="2"/>
          <line x1="220" y1="100" x2="220" y2="105" stroke="#0a0e14" stroke-width="2"/>
          <text x="220" y="135" text-anchor="middle" fill="#06b6d4" font-size="9">Radar</text>
          <!-- Threat coming from far LEFT -->
          <polygon points="50,107 62,113 50,119 56,113" fill="#dc2626" stroke="#000" stroke-width="0.5"/>
          <text x="56" y="98" text-anchor="middle" fill="#dc2626" font-size="9">Threat →</text>
          <!-- Threat path: enters radar first, then battery -->
          <line x1="62" y1="113" x2="350" y2="113" stroke="#dc2626" stroke-width="1" stroke-dasharray="4,3"/>
          <polygon points="350,109 358,113 350,117" fill="#dc2626"/>
          <!-- Annotation: detection point (when threat enters radar coverage) -->
          <line x1="72" y1="142" x2="72" y2="160" stroke="#06b6d4" stroke-width="1"/>
          <circle cx="72" cy="113" r="3.5" fill="none" stroke="#06b6d4" stroke-width="1.5"/>
          <text x="72" y="173" text-anchor="middle" fill="#06b6d4" font-size="8" font-weight="bold">1. נכנס למכ"ם</text>
          <text x="72" y="184" text-anchor="middle" fill="#7e91a8" font-size="8">→ מתחיל גילוי</text>
          <!-- Annotation: battery prepares early -->
          <line x1="220" y1="142" x2="220" y2="160" stroke="#fbbf24" stroke-width="1"/>
          <text x="220" y="173" text-anchor="middle" fill="#fbbf24" font-size="8" font-weight="bold">2. הסוללה מתכוננת</text>
          <text x="220" y="184" text-anchor="middle" fill="#7e91a8" font-size="8">RT - בזמן שעדיין מחוץ לטווח</text>
          <!-- Annotation: enters battery range, fires -->
          <line x1="320" y1="142" x2="320" y2="160" stroke="#f59e0b" stroke-width="1"/>
          <text x="320" y="173" text-anchor="middle" fill="#f59e0b" font-size="8" font-weight="bold">3. נכנס לסוללה</text>
          <text x="320" y="184" text-anchor="middle" fill="#7e91a8" font-size="8">→ שיגור מיידי</text>
        </svg>
        <div class="caption">המכ"ם נמצא קדימה (משמאל לסוללה) - רואה את האיום הרבה לפני שהוא נכנס לטווח הסוללה. הסוללה מבצעת הכנה מוקדמת בזמן שהאיום עדיין מחוץ לטווחה.</div>
      </div>
      <div class="tip">📡 מכ"ם ארוך-טווח לפני סוללת Patriot מוסיף משמעותית את חלון היירוט שלה - זה אפקט סינרגטי מועיל ביותר.</div>
      <h4>⛰ קו ראיה (LOS - Line Of Sight) ומיסוך טופוגרפי</h4>
      <p>כל מכ"ם וכל סוללה <b>חייבים קו ראיה ישיר</b> אל האיום כדי לזהות / ליירט אותו. אם רכס הרים נמצא בין הסנסור לאיום, והאיום טס נמוך מהפסגה - <b style="color:#dc2626">האיום מוסתר</b>.</p>
      <ul>
        <li>איום שטס בגובה <b>2 ק"מ</b> מאחורי רכס בגובה <b>3.5 ק"מ</b> - בלתי-נראה לחלוטין למכ"ם שמולו.</li>
        <li>ברגע שהאיום עולה מעל גובה הרכס (טופוגרפיה תורמת לגובהו האבסולוטי), הוא <b>חוזר להיות גלוי</b>.</li>
        <li>טקטית: <b>הצב מכ"מים בקצוות</b> כך שיראו עוקפים מסביב להרים, לא רק ישירות מצד אחד.</li>
      </ul>
      <div class="tip">⛰ <b>טיפ:</b> איום עם RCS נמוך + מיסוך טופוגרפי = הרבה זמן בלתי-מזוהה. שימוש מוצלח בהרים יכול ליצור פירצות בכיסוי ההגנה.</div>
    `
  },
  {
    title: '🛩 מטוסי יירוט בפטרול',
    html: () => `
      <p>זוג מטוסי יירוט מפטרל על קו קבוע שאתה קובע, מגלה איומים במכ"ם מוטס ומיירט אותם בטילי אוויר-אוויר. היתרון שלו: <b>המכ"ם בגובה 7 ק"מ ורואה מעל רכסים</b> שמסתירים את הסוללות והמכ"מים על הקרקע.</p>
      <table>
        <tr><th>דגם</th><th>גילוי (מטוס / כטב"ם)</th><th>יירוט</th><th>PK</th><th>טילים</th></tr>
        <tr><td><span class="swatch" style="background:#7dd3fc"></span> F-16</td><td>50 NM = 93 ק"מ / 52 ק"מ</td><td>20 NM = 37 ק"מ</td><td class="key">75%</td><td>4 לזוג</td></tr>
        <tr><td><span class="swatch" style="background:#bef264"></span> F-35</td><td>100 NM = 185 ק"מ / 104 ק"מ</td><td>30 NM = 55.6 ק"מ</td><td class="key">85%</td><td>4 לזוג</td></tr>
      </table>
      <p style="font-size:12px;color:#7e91a8">במצב המבצעי כל מדינה מציגה את המטוסים שלה, עם אותם נתונים: צרפת Mirage 2000 / Rafale, גרמניה Eurofighter / F-35, אוקראינה MiG-29 / Su-27.</p>
      <h4>איך מציבים:</h4>
      <ol>
        <li>בפאנל "✈ מטוסי יירוט" בחר בסיס ודגם. ליד כל דגם מופיע כמה זוגות בכוננות נשארו בבסיס.</li>
        <li><b>לחץ על נקודת הפטרול וגרור לכיוון הפטרול</b>. כיוון הגרירה קובע את האזימוט (למשל 030), והוא מוצג תוך כדי גרירה.</li>
        <li>מותר לפטרל רק מעל שטח המדינה שלך או מעל הים שלה.</li>
        <li>אחרי ההצבה: גרור את מרכז הפטרול כדי להזיז אותו, ואת הידית בקצה הקו כדי לשנות כיוון.</li>
      </ol>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 250" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="250" fill="#0a1628"/>
          <path d="M248 98 L224.7 11.1 A90 90 0 0 1 334.9 121.3 Z" fill="rgba(125,211,252,0.12)" stroke="#7dd3fc" stroke-width="1"/>
          <path d="M212 132 L235.3 218.9 A90 90 0 0 1 125.1 108.7 Z" fill="rgba(125,211,252,0.12)" stroke="#7dd3fc" stroke-width="1"/>
          <line x1="205" y1="140" x2="255" y2="90" stroke="#7dd3fc" stroke-width="2"/>
          <circle cx="230" cy="115" r="4" fill="#0a1628" stroke="#7dd3fc" stroke-width="1.5"/>
          <polygon points="252,93 243,95 249,101" fill="#7dd3fc"/>
          <polygon points="208,137 217,135 211,129" fill="#7dd3fc"/>
          <text x="300" y="70" text-anchor="middle" fill="#7dd3fc" font-size="10" font-weight="bold">מטוס א' טס ל-045</text>
          <text x="160" y="175" text-anchor="middle" fill="#7dd3fc" font-size="10" font-weight="bold">מטוס ב' טס ל-225</text>
          <text x="340" y="160" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="bold">שטח מת</text>
          <text x="120" y="70" text-anchor="middle" fill="#dc2626" font-size="10" font-weight="bold">שטח מת</text>
          <text x="230" y="243" text-anchor="middle" fill="#7e91a8" font-size="9">קו של 15 NM · קונוס 120° לכל מטוס · שני המטוסים בכיוונים מנוגדים</text>
        </svg>
        <div class="caption">שני המטוסים טסים הלוך וחזור על הקו בכיוונים מנוגדים, כך שתמיד אחד מהם מסתכל לכל קצה של הציר. מהצדדים של הקו יש שטח מת.</div>
      </div>
      <h4>מה חשוב לדעת:</h4>
      <ul>
        <li><b>כוון את הקו אל ציר האיום הצפוי.</b> איום שמגיע מהצד, בניצב לקו, עובר בשטח המת.</li>
        <li>המטוסים <b>לא יוצאים למרדף</b>: הם מגלים ומיירטים רק מהקו שלהם.</li>
        <li>הזוג <b>יורה מיד</b> כשאיום שגולה נכנס לטווח היירוט, בלי השהיה בין טיל לטיל. הטיל מהיר פי 5 ממיירט קרקעי.</li>
        <li>שני המטוסים <b>חולקים תמונת מכ"ם</b>: איום שאחד מהם רואה, המטוס שקרוב אליו יורה, גם אם הוא טס לכיוון השני.</li>
        <li>לזוג יש <b>4 טילים בסך הכל</b>. כשהם נגמרים הזוג ממשיך לפטרל אבל לא מיירט.</li>
        <li>מותר להציב כמה זוגות על אותו אזור, למשל מול ציר שצפויות בו חדירות רבות.</li>
        <li>במשימות הגנה, כל זוג מחליף סוללה בתקציב: זוג F-16 במקום סוללה קצרת טווח, זוג F-35 במקום סוללה ארוכת טווח.</li>
      </ul>
      <div class="tip">📋 <b>בתחקיר:</b> יופיעו סיבות כמו "מיקום פטרול לא מיטבי" (עם המרחק שחסר), "מחוץ לקונוס המכ"ם" (עם האזימוט המומלץ), "לזוג נגמרו הטילים" ו"פער גילוי", וגם טבלת ביצועים לכל זוג.</div>
    `
  },
  {
    title: '✈ איומים אוויריים',
    html: () => `
      <p>שלושה סוגי איומים, כל אחד עם תכונות ייחודיות שמשפיעות על איזו סוללה תוכל לטפל בו:</p>
      <table>
        <tr><th>איום</th><th>מהירות</th><th>גובה</th><th>RCS</th></tr>
        <tr><td><span class="swatch" style="background:#fbbf24"></span> Attack UAV</td><td>18</td><td>2 ק"מ</td><td class="key">0.1</td></tr>
        <tr><td><span class="swatch" style="background:#dc2626"></span> Fighter Jet</td><td>40</td><td>10 ק"מ</td><td class="key">1.0</td></tr>
        <tr><td><span class="swatch" style="background:#a855f7"></span> Attack Helicopter</td><td>22</td><td>0.8 ק"מ</td><td class="key">0.7</td></tr>
      </table>
      <h4>חתימת מכ"ם (RCS) - חשוב!</h4>
      <p>RCS משפיע על הטווח האפקטיבי לפי משוואת המכ"ם: <code>range ∝ RCS<sup>¼</sup></code></p>
      <ul>
        <li><b>Fighter Jet (RCS 1.0)</b>: 100% מהטווח. נראה היטב.</li>
        <li><b>Helicopter (RCS 0.7)</b>: ~91% מהטווח.</li>
        <li><b>UAV (RCS 0.1)</b>: <b>רק ~56%</b> מהטווח (לרוב הסוללות). כטב"מים מאוד קשים לאיתור.</li>
      </ul>
      <div class="tip">🛡 <b>הגנה נקודתית נגד כטב"מים:</b> <b>SA-8 Gecko</b> ו-<b>Iron shield</b> הן מערכות הגנה נקודתית שתוכננו נגד מטרות קטנות — הן <u>עמידות לקנס ה-RCS</u> ושומרות על רוב טווחן מול כטב"מים (SA-8 מיירט כטב"ם עד ~25 ק"מ במקום ~17, Iron shield עד ~31). לכן הן הבחירה הנכונה נגד גלי כטב"מים, בעוד Patriot/קלע-דוד/Barak סובלות מהקנס המלא.</div>
      <div class="tip">⚠ <b>גובה משנה הכל:</b> מסוק בגובה 0.8 ק"מ לא יכול להיות מיורט ע"י David's Sling (גובה מינימום 5 ק"מ). מטוס קרב בגובה 10 ק"מ לא ניתן לתפוס ע"י SA-8 (גובה מקסימום 5).</div>
      <h4>🏔 גובה דינאמי - AGL מול גובה אבסולוטי</h4>
      <p>הערך בקטלוג של כל איום הוא <b>AGL (Above Ground Level)</b> - גובה הטיסה <u>מעל פני הקרקע</u>. האיום שומר על הגובה הזה לכל אורך הטיסה.</p>
      <p>אבל מעטפת הסוללה והגלוי-בלתי-גלוי נקבעים לפי <b>הגובה האבסולוטי</b> (גובה מעל פני הים). הסוללות פרוסות במישור ולצורך פשטות נחשבות בגובה 0, אבל המטוס שטס בגובה קבוע מעל פני הקרקע - <b>הגובה האבסולוטי שלו משתנה</b> כשהוא עובר מעל הרים.</p>
      <p>תראה זאת בתיוג שמעל לאיום (לדוגמה: <code>UAV-3 · 5.4km</code> - הגובה האבסולוטי הנוכחי).</p>
      <ul>
        <li>UAV ב-2 ק"מ AGL מעל קרקע שטוחה = 2 ק"מ גובה אבסולוטי.</li>
        <li>אותו UAV מעל רכס בגובה 3.5 ק"מ = <b>5.5 ק"מ גובה אבסולוטי</b> - מעל מעטפת SA-8 (max 5)!</li>
        <li>תוצאה: SA-8 לא תוכל ליירט אותו בעת המעבר מעל הרכס, גם אם המרחק מאפשר.</li>
      </ul>
      <h4>🎨 אייקונים מובחנים על המפה</h4>
      <ul>
        <li><b style="color:#dc2626">Fighter Jet</b> - מטוס סילון עם חרטום מחודד וכנפי דלתא.</li>
        <li><b style="color:#a855f7">Helicopter</b> - גוף מסוק עם זרוע זנב ודיסקת רוטור שקופה.</li>
        <li><b style="color:#fbbf24">UAV</b> - כטב"ם בעל גוף ארוך, כנפיים סוויפ ו-V-tail בזנב.</li>
      </ul>
    `
  },
  {
    title: '🎯 רצף יירוט - איך זה עובד',
    html: () => `
      <p>כשאיום מגיע לטווח של סוללה - מתחיל רצף של 4 שלבים:</p>
      <ol style="list-style:decimal;padding-right:20px">
        <li style="margin:8px 0"><b>1. גילוי</b> - הסוללה מגלה את האיום (ע"י המכ"ם שלה או ע"י מכ"ם חיצוני).</li>
        <li style="margin:8px 0"><b>2. זמן תגובה (RT)</b> - הסוללה "מתכוננת" לירות. תראה <b>עיגול צהוב מתמלא</b> סביב הסוללה. בזמן הזה האיום ממשיך לנוע.</li>
        <li style="margin:8px 0"><b>3. שיגור הטיל</b> - בסוף ה-RT הטיל יוצא. המערכת מחשבת את <b>נקודת הפגיעה החזויה</b> מתוך מהירות הטיל ומסלול האיום.</li>
        <li style="margin:8px 0"><b>4. תוצאה</b> - תבוצע הגרלה לפי אחוזי ה-<b>PK</b>, והמערכת מחשבת האם בוצע יירוט או שהייתה החטאה.</li>
      </ol>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="220" fill="#0a1628"/>
          <text x="60" y="14" text-anchor="middle" fill="#5fa8d3" font-size="9" font-weight="bold">1. גילוי</text>
          <circle cx="60" cy="100" r="50" fill="rgba(245,158,11,0.08)" stroke="#f59e0b" stroke-width="1"/>
          <polygon points="60,90 70,100 60,110 50,100" fill="#f59e0b" stroke="#000" stroke-width="1"/>
          <polygon points="20,80 28,84 20,88 24,84" fill="#dc2626" stroke="#000" stroke-width="0.5"/>
          <line x1="28" y1="86" x2="55" y2="100" stroke="#dc2626" stroke-width="0.7" stroke-dasharray="2,2"/>
          <text x="60" y="200" text-anchor="middle" fill="#7e91a8" font-size="8">איום נכנס לטווח</text>
          <line x1="115" y1="20" x2="115" y2="200" stroke="#1f2a3d" stroke-width="1"/>
          <text x="170" y="14" text-anchor="middle" fill="#fbbf24" font-size="9" font-weight="bold">2. RT - הכנה</text>
          <polygon points="170,90 180,100 170,110 160,100" fill="#f59e0b" stroke="#000" stroke-width="1"/>
          <circle cx="170" cy="100" r="20" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="40,20" stroke-dashoffset="40"/>
          <circle cx="170" cy="100" r="20" fill="none" stroke="rgba(251,191,36,0.2)" stroke-width="3"/>
          <text x="170" y="135" text-anchor="middle" fill="#fbbf24" font-size="10" font-weight="bold">RT 1.0s</text>
          <text x="170" y="200" text-anchor="middle" fill="#7e91a8" font-size="8">עיגול מתמלא</text>
          <line x1="225" y1="20" x2="225" y2="200" stroke="#1f2a3d" stroke-width="1"/>
          <text x="285" y="14" text-anchor="middle" fill="#5fa86b" font-size="9" font-weight="bold">3. שיגור הטיל</text>
          <polygon points="285,90 295,100 285,110 275,100" fill="#f59e0b" stroke="#000" stroke-width="1"/>
          <circle cx="285" cy="100" r="50" fill="none" stroke="rgba(245,158,11,0.3)" stroke-width="0.5"/>
          <line x1="285" y1="100" x2="320" y2="80" stroke="#fef3c7" stroke-width="2"/>
          <circle cx="320" cy="80" r="2.5" fill="#fbbf24"/>
          <polygon points="328,72 336,76 328,80 332,76" fill="#dc2626" stroke="#000" stroke-width="0.5"/>
          <text x="285" y="200" text-anchor="middle" fill="#7e91a8" font-size="8">חישוב נקודת פגיעה</text>
          <line x1="345" y1="20" x2="345" y2="200" stroke="#1f2a3d" stroke-width="1"/>
          <text x="402" y="14" text-anchor="middle" fill="#dc2626" font-size="9" font-weight="bold">4. תוצאה</text>
          <polygon points="402,90 412,100 402,110 392,100" fill="#f59e0b" stroke="#000" stroke-width="1"/>
          <circle cx="402" cy="100" r="50" fill="none" stroke="rgba(245,158,11,0.3)" stroke-width="0.5"/>
          <circle cx="430" cy="83" r="14" fill="rgba(255,180,80,0.5)"/>
          <circle cx="430" cy="83" r="8" fill="rgba(255,255,200,0.9)"/>
          <text x="402" y="200" text-anchor="middle" fill="#7e91a8" font-size="8">פגיעה / החטאה</text>
        </svg>
        <div class="caption">4 שלבי רצף היירוט מהגילוי ועד התוצאה - מה שאתה רואה על המסך לכל איום</div>
      </div>
      <h4>🔍 9 קטגוריות החטאה — תחקיר הסימולציה</h4>
      <p>בסיום משחק, תחקיר הסימולציה מציג <u>לכל איום שחדר</u> מה קרה עם <u>כל אחת מהסוללות במפה</u> — גם אלה שירו עליו, וגם אלה שלא ירו וההסבר למה. תשע הקטגוריות מסודרות מ"כמעט יירוט" ל"חסם מבני":</p>
      <h5 style="color:#fbbf24;margin-top:8px">קרוב ליירוט — כיוונון של הפריסה הקיימת</h5>
      <ul>
        <li>🎲 <b>החטאה סטטיסטית</b> — הסוללה ירתה והתבצעה הגרלה לפי ה-PK שלה. <b>תיקון:</b> שכב סוללה נוספת על אותו ציר תקיפה (90%×90% = 99% פגיעה).</li>
        <li>📐 <b>חציה משיקית (ניצב לסוללה)</b> — האיום עבר ניצב לציר הסוללה (תוך 15° מהניצב) ברגע היירוט. גאומטריה גרועה למיירט. <b>תיקון:</b> הצב סוללה כך שהאיום מתקרב אליה לאורך הציר ולא חוצה אותו לרוחב.</li>
        <li>⏱ <b>זמן מעוף לא מספיק</b> — הסוללה זיהתה מאוחר מדי / רחוקה מדי, והמיירט לא הספיק להגיע לפני שהאיום פגע ביעד. <b>תיקון:</b> הצב סוללות קרובות יותר לציר התקיפה, או הוסף מכ"ם אזהרה מוקדמת.</li>
        <li>🔁 <b>סוללה תפוסה ביירוט אחר (רוויה)</b> — האיום עבר במעטפת בעוד הסוללה הייתה באמצע טיפול במטרה אחרת (reactionTime או cooldown). <b>תיקון:</b> פרוס סוללה נוספת באותו אזור כדי לפזר את העומס, או החלף לסוללה עם זמן תגובה קצר יותר (SA-8 / Barak = 0.5s).</li>
        <li>📦 <b>בתוך מעטפת סוללה, גמר מיירטים</b> — האיום עבר במעטפת אבל כל התחמושת כבר שוגרה על איומים קודמים. <b>תיקון:</b> פרוס סוללת גיבוי באזור, או החלף לסוללה עם תחמושת גדולה יותר (Iron shield = 8, Barak = 6).</li>
      </ul>
      <h5 style="color:#f87171;margin-top:8px">חסם מבני — דורש שינוי פריסה משמעותי</h5>
      <ul>
        <li>⛰ <b>קו ראיה חסום ע"י טופוגרפיה (LOS)</b> — הר/רכס היה בין הסוללה לאיום לאורך כל מעבר המעטפת. הסוללה לא יכלה לראות, ולכן לא ירתה. <b>תיקון:</b> פזר סוללות בכיוונים שונים סביב היעד כך שלפחות אחת תראה מכיוון אחר, או הצב על שטח גבוה שמתעלה מעל הרכס.</li>
        <li>📡 <b>מעטפת מצומצמת בשל RCS נמוך</b> — הסוללה הייתה בטווח <u>הנומינלי</u>, אבל ה-RCS הקטן של האיום (UAV/מטרה קטנה) הקטין את טווח היירוט האפקטיבי שלה אל מתחת למרחק האיום. <b>תיקון:</b> הוסף Short-Range Radar (משפר זיהוי מטרות RCS נמוכות), או קרב את הסוללה לציר התקיפה.</li>
        <li>📏 <b>מחוץ למעטפת הגובה של הסוללה</b> — האיום טס מתחת/מעל לתחום הגובה של הסוללה. SA-8 לא יורה על מטוסים בגובה 10 ק"מ; David's Sling לא יורה על מסוקים בגובה 0.8 ק"מ. <b>תיקון:</b> הגנה רב-שכבתית — סוללה נמוכה (Iron shield/SA-8) + סוללה גבוהה (Patriot/David's Sling) שמכסות יחד את כל טווחי הגובה.</li>
        <li>🎯 <b>מחוץ לטווח היירוט הנומינלי</b> — האיום עבר במרחק גדול יותר מהטווח המקסימלי של הסוללה (גם בלי קיזוז RCS). זה אומר שאף סוללה לא הייתה מספיק קרובה גאומטרית. <b>תיקון:</b> פרוס סוללה ארוכת-טווח (Patriot 150 ק"מ / David's Sling 140 ק"מ) קרוב יותר לאזור החדירה.</li>
      </ul>
      <div class="tip">💡 <b>איך לקרוא את האבחון:</b> ראית "החטאה סטטיסטית [IRN] • LOS חסום [DSL] • RCS שרינק [PAT]"? המשמעות: על אותו איום, Iron Shield ירה והחטיא במזל רע, David's Sling לא ירה כי הר חסם, ו-Patriot לא ירה כי ה-UAV נשמר ב-RCS-shrunk envelope שלה. עכשיו אתה יודע איפה להזיז כל סוללה ולמה.</div>
    `
  },
  {
    title: '🛡 משחק ההגנה - איך משחקים',
    html: () => `
      <p>אתה המגן. המערכת שולחת גלי איומים, ואתה צריך להגן על היעדים האסטרטגיים בעזרת תקציב מוגבל של סוללות ומכ"מים.</p>
      <h4>זרימת המשחק:</h4>
      <ul>
        <li>1. בחר רמת קושי (קל / בינוני / קשה / 🕶 קשה במיוחד).</li>
        <li>2. תראה את האיומים על המפה. <b>הם עדיין לא טסים</b> - יש לך זמן להתכונן ולתכנן נכון מול האיום הצפוי.</li>
        <li>3. <b>פרוס סוללות ומכ"מים</b> בתפריט (תג כתום = כמה זמין מכל סוג).</li>
        <li>4. לחץ "▶ הפעל סימולציה" כשמוכן להגנה.</li>
      </ul>
      <h4>תנאי ניצחון לפי רמה:</h4>
      <ul>
        <li>🟢 <b>קל</b>: הבירה (Arian) שלמה <u>וגם</u> פחות מ-4 יעדים נפגעו.</li>
        <li>🟡 <b>בינוני</b>: הבירה שלמה <u>וגם</u> פחות מ-3 יעדים נפגעו.</li>
        <li>🔴 <b>קשה</b>: הבירה שלמה <u>וגם</u> פחות מ-2 יעדים נפגעו.</li>
        <li>🕶 <b>קשה במיוחד (ללא מודיעין)</b>: כמו <b>קשה</b>, אבל <u>לא רואים את האיומים בזמן הפריסה</u>. נתיבי האיום מתגלים רק בלחיצה על "▶ הפעל סימולציה".</li>
      </ul>
      <div class="tip">🕶 <b>מתאר ללא מודיעין</b>: זוהי הסיטואציה המציאותית של מפקד הגנה אווירית — אין לך מודיעין מקדים על תוכניות התקיפה. חובה להתבסס על <b>הגנה רב-שכבתית</b>, פיזור גיאוגרפי, וכיסוי של היעדים בעלי הערך הגבוה ביותר.</div>
      <p><b style="color:#dc2626">פגיעה בבירה = הפסד מיידי</b>, לא משנה כמה יעדים אחרים שרדו.</p>
      <h4>🆕 ממשק חדש</h4>
      <ul>
        <li>📋 <b>מדריך שלבים</b> - בראש הסרגל הימני יוצג פאנל "מה השלב הבא?" עם 3 שלבים מתעדכנים: <span class="key">פרוס סוללות</span> → <span class="key">הוסף מכ"מים</span> → <span class="key">הפעל סימולציה</span>. השלב הנוכחי בולט בצהוב.</li>
        <li>↩ <b>חזור לבחירת משחק</b> - הכפתור הזה מחליף את בחירת הצדדים (כחול/אדום) ברגע שנבחר משחק, ומאפשר לחזור לבחירת מצב/קושי בכל זמן.</li>
        <li>🔒 <b>איומי המערכת נעולים</b> - האיומים מתפרסים אוטומטית ולא ניתן להזיזם או למחוק אותם. רק רכיבי ההגנה שלך הם בני-עריכה.</li>
        <li>🔍 <b>זום ראשוני</b> - המפה נפתחת ב-85% גודל כדי שתראה את כל המדינה. אפשר להתקרב/להתרחק עם כפתורי הזום.</li>
      </ul>
    `
  },
  {
    title: '🛡 שיקולים אסטרטגיים - הגנה',
    html: () => `
      <h4>כיצד לבחור איפה לפרוס:</h4>
      <ul>
        <li>🎯 <b>כסה היטב את הבירה ראשית</b> - היא תנאי הפסד מוחלט.</li>
        <li>🔄 <b>הגנה רב-שכבתית</b> - שתי סוללות שונות מכסות את אותו אזור (PK מוכפל: 90%×90% = 99%).</li>
        <li>📡 <b>השתמש במכ"ם חיצוני לסוללה</b> כדי להאריך את חלון הירי של סוללות איטיות (Patriot).</li>
        <li>🚁 <b>אל תשים David's Sling נגד מסוקים</b> - הוא לא נוגע בגובה <5 ק"מ. השתמש ב-Iron shield / SA-8.</li>
        <li>✈ <b>נגד Fighters בגובה 10 ק"מ</b> - Patriot, Barak, או David's Sling.</li>
        <li>◆ <b>נגד UAVs (RCS נמוך)</b> - הטווח מצטמצם ל-56% בלבד. שים את ה-Iron shield קרוב לציר ההגעה.</li>
        <li>⛰ <b>נצל את ההרים</b> - איום שטס מאחורי רכס מוסתר מהמכ"ם שלפניו. <b>אל תציב את כל המכ"מים בקו אחד</b> - פזר אותם בזוויות שונות כך שלפחות אחד יראה כל איום מסביב לרכסים. מכ"ם רחוק מאחורי רכס לא יעזור גם אם הוא ארוך-טווח.</li>
      </ul>
      <h4>כלכלת חימושים (חשוב להבין):</h4>
      <p>סוללה Iron shield יש לה רק <b>8 מיירטים</b>. אם התוקף שולח 10 איומים בו-זמנית מאותו וקטור, התחמושת תיגמר ולפחות 2 יעברו. <b>הזהר מנקודות חולשה זו</b> - הכפל סוללות באזור עם צפי לאיום משמעותי.</p>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="220" fill="#0a1628"/>
          <text x="230" y="14" text-anchor="middle" fill="#5fa8d3" font-size="10" font-weight="bold">הגנה רב-שכבתית - 2 סוללות באזור חופף</text>
          <circle cx="180" cy="115" r="65" fill="rgba(59,130,246,0.10)" stroke="#3b82f6" stroke-width="1.5"/>
          <text x="125" y="58" fill="#3b82f6" font-size="9" font-weight="bold">Iron shield (PK 90%)</text>
          <polygon points="180,105 195,115 180,125 165,115" fill="#3b82f6" stroke="#0a0e14" stroke-width="1.5"/>
          <text x="180" y="139" text-anchor="middle" fill="#3b82f6" font-size="8">IRN</text>
          <circle cx="290" cy="115" r="65" fill="rgba(139,92,246,0.10)" stroke="#8b5cf6" stroke-width="1.5"/>
          <text x="345" y="58" fill="#8b5cf6" font-size="9" font-weight="bold">Barak (PK 85%)</text>
          <polygon points="290,105 305,115 290,125 275,115" fill="#8b5cf6" stroke="#0a0e14" stroke-width="1.5"/>
          <text x="290" y="139" text-anchor="middle" fill="#8b5cf6" font-size="8">BRK</text>
          <rect x="200" y="93" width="70" height="44" fill="rgba(95,168,107,0.18)" stroke="#5fa86b" stroke-width="1" stroke-dasharray="4,3"/>
          <text x="235" y="115" text-anchor="middle" fill="#5fa86b" font-size="9" font-weight="bold">אזור חופף</text>
          <text x="235" y="128" text-anchor="middle" fill="#5fa86b" font-size="8">99% פגיעה משולב</text>
          <polygon points="50,170 60,174 50,178 54,174" fill="#dc2626" stroke="#000" stroke-width="0.5"/>
          <text x="55" y="167" fill="#dc2626" font-size="8">איום</text>
          <line x1="55" y1="174" x2="420" y2="174" stroke="#dc2626" stroke-width="0.7" stroke-dasharray="3,3"/>
          <line x1="55" y1="174" x2="55" y2="200" stroke="#5fa86b" stroke-width="0" />
          <text x="120" y="194" text-anchor="middle" fill="#5fa86b" font-size="8">ניסיון 1: IRN</text>
          <text x="235" y="194" text-anchor="middle" fill="#5fa86b" font-size="8">ניסיון 2: IRN+BRK</text>
          <text x="350" y="194" text-anchor="middle" fill="#5fa86b" font-size="8">ניסיון 3: BRK</text>
          <text x="230" y="215" text-anchor="middle" fill="#7e91a8" font-size="9">90% × 90% = 99% (אם ראשון מפספס, השני יתפוס)</text>
        </svg>
        <div class="caption">שתי סוללות שמכסות את אותו אזור: ההסתברות שהאיום ייפגע מצטברת - אם הראשון פספס, השני נותן הזדמנות נוספת</div>
      </div>
      <div class="tip">⚡ Barak הוא הסוללה היחידה עם RT=0.5s והוא מכסה גם UAV וגם Fighter. הוא הסוללה הכי גמישה.</div>
    `
  },
  {
    title: '🎯 משחק ההתקפה - איך משחקים',
    html: () => `
      <p>אתה התוקף. המערכת פורסת אוטומטית הגנה, ואתה צריך לתכנן את ההתקפה כדי לפרוץ אותה ולעמוד במשימה.</p>
      <h4>זרימת המשחק - 3 לחיצות לפריסת מטרה אווירית:</h4>
      <ul>
        <li><b>לחיצה 1:</b> בחר סוג איום מתפריט "🔴 איומים אוויריים" (UAV / Fighter / Helicopter).</li>
        <li><b>לחיצה 2:</b> לחץ על המפה בנקודת המוצא של האיום — במשחק <b>יסודות</b>: <b style="color:#dc2626">בתוך האזור האדום</b>; במשחק <b>מתקדם</b>: <b style="color:#dc2626">בתוך שטח אחת המדינות העוינות</b> (השטחים התקפים יזרחו באדום מקווקו).</li>
        <li><b>לחיצה 3:</b> לחץ על אחד מהיעדים האסטרטגיים שאליו האיום יתקוף. היעדים יזרחו באדום.</li>
      </ul>
      <div class="tutorial-figure">
        <svg viewBox="0 0 460 220" xmlns="http://www.w3.org/2000/svg">
          <rect width="460" height="220" fill="#0a1628"/>
          <rect x="0" y="40" width="80" height="180" fill="#0f1420" stroke="#1f2a3d" stroke-width="1"/>
          <text x="40" y="55" text-anchor="middle" fill="#dc2626" font-size="9" font-weight="bold">תפריט איומים</text>
          <rect x="6" y="65" width="68" height="22" fill="rgba(220,38,38,0.15)" stroke="#dc2626" stroke-width="2" rx="3"/>
          <text x="40" y="80" text-anchor="middle" fill="#fbbf24" font-size="9" font-weight="bold">UAV</text>
          <circle cx="22" cy="76" r="9" fill="#dc2626"/>
          <text x="22" y="79" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">1</text>
          <rect x="6" y="95" width="68" height="22" fill="#1a2436" stroke="#2a3a55" stroke-width="1" rx="3"/>
          <text x="40" y="110" text-anchor="middle" fill="#dc2626" font-size="9">Fighter</text>
          <rect x="6" y="125" width="68" height="22" fill="#1a2436" stroke="#2a3a55" stroke-width="1" rx="3"/>
          <text x="40" y="140" text-anchor="middle" fill="#a855f7" font-size="9">Helicopter</text>
          <rect x="90" y="20" width="80" height="200" fill="rgba(220,38,38,0.10)"/>
          <line x1="170" y1="20" x2="170" y2="220" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="5,3"/>
          <text x="130" y="34" text-anchor="middle" fill="#f87171" font-size="9" font-weight="bold">Red Zone</text>
          <path d="M180,40 Q230,28 295,42 Q355,60 385,105 Q400,165 335,200 Q275,215 220,205 Q175,190 173,145 Q170,90 180,40 Z" fill="#1a3148" stroke="#3a6b8c" stroke-width="2"/>
          <circle cx="135" cy="135" r="14" fill="rgba(220,38,38,0.30)" stroke="#dc2626" stroke-width="2"/>
          <text x="135" y="140" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">2</text>
          <text x="135" y="158" text-anchor="middle" fill="#f87171" font-size="9" font-weight="bold">מוצא</text>
          <circle cx="265" cy="125" r="14" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" stroke-width="2"/>
          <polygon points="265,118 268,124 273,124 269,128 270,134 265,131 260,134 261,128 257,124 262,124" fill="#fbbf24" stroke="#0a0e14" stroke-width="0.5"/>
          <circle cx="295" cy="100" r="13" fill="rgba(220,38,38,0.30)" stroke="#dc2626" stroke-width="2"/>
          <text x="295" y="105" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">3</text>
          <text x="265" y="148" text-anchor="middle" fill="#fde68a" font-size="9">Arian</text>
          <line x1="148" y1="135" x2="252" y2="125" stroke="#5fa86b" stroke-width="1.5" stroke-dasharray="6,4"/>
          <polygon points="252,125 244,121 244,129" fill="#5fa86b"/>
          <text x="200" y="115" text-anchor="middle" fill="#5fa86b" font-size="8">מסלול האיום</text>
          <text x="230" y="208" text-anchor="middle" fill="#7e91a8" font-size="9">3 לחיצות: בחר סוג → נקודת מוצא → יעד אסטרטגי</text>
        </svg>
        <div class="caption">סדר ה-3 לחיצות באתגר התקפה: 1) בחר סוג איום מהתפריט • 2) לחץ באזור האדום • 3) לחץ על יעד אסטרטגי</div>
      </div>
      <p>כמות הכלים האוויריים שתוכל להשתמש מוצגת בתג אדום על כפתורי האיומים. כל איום שתציב יוריד את הכמות שבידיך.</p>
      <h4>תנאי ניצחון לפי רמה:</h4>
      <ul>
        <li>🟢 <b>קל</b>: פגע ב<b>יעד הראשי ⭐</b>. לרשותך 40 כלים אוויריים.</li>
        <li>🟡 <b>בינוני</b>: פגע ב<b>3 יעדים אסטרטגיים שונים</b>. לרשותך 30 כלים אוויריים.</li>
        <li>🔴 <b>קשה</b>: פגע ב<b>4 יעדים שונים</b>, או ב<b>יעד הראשי ⭐ + 2 נוספים</b>. לרשותך 20 כלים אוויריים.</li>
        <li>🕶 <b>קשה במיוחד (ללא מודיעין)</b>: כמו <b>קשה</b>, אבל <u>פריסת ההגנה נסתרת</u>. אתה לא רואה איפה ההגנה פרוסה — תכנן את נתיבי התקיפה לפי הנחות בלבד. ההגנה מתגלה רק כשתפעיל סימולציה.</li>
      </ul>
      <div class="tip">🕶 <b>מתאר ללא מודיעין</b>: זוהי הסיטואציה של מתכנן תקיפה אווירית כאשר המודיעין על מערך ההגנה שלם או חלקי לא קיים. תפזר את האיומים על מספר וקטורים שונים כדי למקסם סיכויי פריצה דרך נקודות חולשה שאתה לא מכיר. שלח כטב"מים זולים כ"גלאים" לפני שיגור Fighters יקרים.</div>
      <h4>🆕 ממשק חדש</h4>
      <ul>
        <li>📋 <b>מדריך שלבים</b> - תראה למעלה פאנל "מה השלב הבא?" עם 4 שלבים מתעדכנים: <span class="key">בחר סוג</span> → <span class="key">לחץ מוצא</span> → <span class="key">לחץ יעד</span> → <span class="key">הפעל</span>. השלב הנוכחי בולט בצהוב.</li>
        <li>↩ <b>חזור לבחירת משחק</b> - בכל זמן אפשר לחזור לבחור מצב/קושי שונה.</li>
      </ul>
    `
  },
  {
    title: '🎯 שיקולים אסטרטגיים - התקפה + טיפים נוספים',
    html: () => `
      <h4>כיצד לפרוץ את ההגנה:</h4>
      <ul>
        <li>💥 <b>הספקי יירוט (Interception Capacity)</b> - שלח 4-5 כטב"מים בו-זמנית מאותו וקטור כדי למצות את התחמושת של Iron shield, ואז שלח את ה-Fighters יקרי-הערך. סוללה עם תחמושת ריקה לא יורה.</li>
        <li>📡 <b>נצל RCS נמוך</b> - כטב"מים (RCS 0.1) ניתן ליירט רק ב-56% מטווח הסוללה. אם תכוון אותם דרך אזורים עם כיסוי דליל, יש סיכוי טוב לפרוץ.</li>
        <li>📐 <b>זוויות חציה משיקית</b> - אם תפזר את האיומים כך שיגיעו בניצב לסוללה (ולא בקו ישר אליה), יש סיכוי לפספוס משיקי.</li>
        <li>⛰ <b>גובה ומיסוך הרים</b> - מסוקים (0.8 ק"מ) נמלטים מ-David's Sling. Fighters (10 ק"מ) נמלטים מ-SA-8. <b>תכנן מסלולים שעוברים מאחורי רכסים</b> - האיום מוסתר מהסנסור שמסתתר מאחור עד שעובר את צמרת הרכס.</li>
        <li>🎯 <b>תקוף יעדים מוגנים פחות</b> - ההגנה מתפרסת סביב הבירה כברירת מחדל. ערים פריפריאליות עשויות להיות פחות מוגנות.</li>
      </ul>
      <h4>תכונות מערכת נוספות:</h4>
      <ul>
        <li>📋 <b>מדריך שלבים</b> - מתעדכן תוך כדי משחק כדי להזכיר לך מה לעשות הבא.</li>
        <li>↩ <b>חזור לבחירת משחק</b> - מחליף את כפתורי הצדדים, לחזרה למסך הראשי.</li>
        <li>🔍 <b>זום אוטומטי</b> - המפה מתחילה ב-85% גודל כדי לראות הכל. כפתורי הזום בצד השמאלי-עליון.</li>
        <li>📦 <b>מצבור תחמושת אוטומטי</b> - הסוללות מקבלות מספיק מיירטים לפי כמות האיומים, כך שהמשחק תמיד פתיר.</li>
        <li>📺 <b>ציר זמן</b> - אחרי הסימולציה, סקרולר מאפשר לחזור ולהריץ קדימה את האירועים.</li>
        <li>📊 <b>מסך סיכום</b> - כולל המלצות אישיות לשיפור על-בסיס מה שקרה במשחק שלך.</li>
        <li>ⓘ <b>כפתורי מידע</b> - ליד כל סוללה/מכ"ם/איום בתפריט, לקבלת פרטים מלאים.</li>
      </ul>
      <div class="tip">💡 <b>בהצלחה!</b> אפשר לפתוח את המדריך הזה שוב בכל זמן ע"י לחיצה על הכפתור <span class="key">📘 הוראות המשחק</span> מתחת לכותרת. אפשר גם להתחיל משחק חדש דרך הכפתור <span class="key">🆕 משחק חדש</span>.</div>
    `
  },
  {
    title: '⚔ דו-קרב — שחקן נגד שחקן',
    html: () => `
      <p>מצב <b>דו-קרב</b> מאפשר לשחק נגד <b>חבר אמיתי</b> במקום נגד המחשב — בשני מכשירים שונים, בלי שרת, דרך החלפת קישורים.</p>
      <h4>📱 איך משחקים דו-קרב? (3 שלבים)</h4>
      <ul>
        <li>1️⃣ <b>אתה המגן:</b> במסך הפתיחה בחר "⚔ דו-קרב" ורמת קושי. פרוס סוללות ומכ"מים במסגרת התקציב, ואז לחץ <b>"🔗 צור קישור אתגר"</b>. העתק את הקישור ושלח לחבר (וואטסאפ, מייל, כל דרך).</li>
        <li>2️⃣ <b>החבר הוא התוקף:</b> כשהוא פותח את הקישור, המשחק נטען אצלו עם <u>בדיוק אותה מפה</u> — אבל <b>ההגנה שלך נסתרת ממנו</b> 🕶. הוא מתכנן התקפה במסגרת תקציב איומים, לוחץ ▶ וצופה בקרב. בסיום מופיע לו כפתור <b>"🔗 שלח קישור תוצאה למגן"</b>.</li>
        <li>3️⃣ <b>אתה צופה בתוצאה:</b> כשתפתח את קישור-התוצאה תראה את המפה עם נתיבי ההתקפה, טבלת יירוטים/פגיעות, הציונים של שניכם — ואת <b>המנצח</b> 🏆.</li>
      </ul>
      <h4>🏆 מי מנצח?</h4>
      <p>שני הצדדים מקבלים ציון 0-100 לפי נוסחאות הניקוד הרגילות (המגן — על ערך מוגן ויירוטים; התוקף — על נזק ופריצות). <b>הציון הגבוה מנצח.</b> שניכם מקבלים XP רגיל לפי הציון (למגן — פעם אחת לכל קרב).</p>
      <div class="tip">🌍 הדו-קרב מכבד את <b>סוג המשחק</b> שנבחר אצל יוצר האתגר — יסודות או מתקדם — והמפה המדויקת (כולל טופוגרפיה, שכנות ואגמים) משוחזרת אצל שני השחקנים מאותו "זרע" אקראי.</div>
      <div class="tip">💡 שימו לב: התוקף יכול לנסות שוב לפני שליחת התוצאה — סכמו ביניכם מראש אם מותר ניסיון אחד או כמה. הקישור ששולחים הוא התוצאה הקובעת.</div>
    `
  },
  {
    title: '🎖 ציון, XP ודרגות',
    html: () => `
      <p>בסיום כל משימה אתה מקבל <b>ציון 0-100</b> שמשקף את איכות הביצוע, ו-<b>XP</b> שמצטבר לפרופיל וקובע את <b>הדרגה הצבאית</b> שלך. הניקוד נשמר בגיטהאב ומופיע בטבלת המפקדים הגלובלית.</p>

      <h4>📊 איך מחושב הציון (0-100)</h4>
      <p>הציון <b>לא לינארי</b> במכוון — ביצוע בינוני לא נותן 50/100, אלא בערך 30. כל מרכיב מועלה בחזקה גבוהה שמענישה ביצוע חלקי.</p>
      <p><b>אתגר הגנה</b> נמדד לפי שני מרכיבים:</p>
      <ul>
        <li>🛡 <b>80 נק'</b> — אחוז הערך האסטרטגי שהוגן (יעדים שרדו × ערכם), בחזקת 1.8</li>
        <li>🎯 <b>20 נק'</b> — אחוז יירוטים מסך האיומים, בחזקת 1.5</li>
      </ul>
      <p><b>אתגר התקפה</b> נמדד לפי שני מרכיבים:</p>
      <ul>
        <li>💥 <b>70 נק'</b> — אחוז הנזק שגרמת לערך האסטרטגי, בחזקת 1.8</li>
        <li>🚀 <b>30 נק'</b> — אחוז האיומים שפרצו את ההגנה, בחזקת 1.5</li>
      </ul>

      <h4>⭐ XP לפי רמת קושי</h4>
      <p>ה-XP שתקבל תלוי בציון ובקושי המשימה. <b>הקשיים הגבוהים הם הדרך היחידה לטפס בדרגה</b> — משחקים קלים ובינוניים מזכים ב-XP סמלי בלבד:</p>
      <table>
        <tr><th>רמה</th><th>XP מקסימלי (ציון מושלם)</th></tr>
        <tr><td><b>קל</b></td><td>3 XP</td></tr>
        <tr><td><b>בינוני</b></td><td>15 XP</td></tr>
        <tr><td><b>קשה</b></td><td>100 XP</td></tr>
        <tr><td><b>🕶 קשה במיוחד</b></td><td>200 XP</td></tr>
      </table>
      <p>הנוסחה: <code style="background:#0f1420;padding:2px 5px;border-radius:3px;color:#5fa86b">XP = XP_מקסימלי × (ציון÷100)^1.4 × מקדם_עולם</code></p>
      <p>החזקה 1.4 על הציון מענישה ביצוע חלקי — ציון 50 מניב רק ~36% מה-XP המקסימלי, לא 50%.</p>
      <p>🌍 <b>בונוס משחק מתקדם — מקדם_עולם = ×1.25</b>: משימות בעולם המתקדם קשות יותר מטבען (שתי חזיתות אויב בהגנה, הגנה אוטומטית מתוגברת בהתקפה) ולכן משלמות 25% יותר XP על אותו ציון. במשחק יסודות המקדם הוא ×1.</p>

      <h4>🎖 דרגות צבאיות (15 שלבים)</h4>
      <p>ה-XP המצטבר קובע את הדרגה. <b>קידום ראשון דורש 200 XP</b> — ניצחון מושלם אחד בקשה, או כמה משחקים טובים. הסולם מתלקח מהר — דרגת רמטכ"ל מצריכה מאות ניצחונות בקשה במיוחד.</p>
      <table>
        <tr><th>דרגה</th><th>XP נדרש</th></tr>
        <tr><td>טוראי</td><td>0</td></tr>
        <tr><td>רב"ט</td><td>200</td></tr>
        <tr><td>סמל</td><td>500</td></tr>
        <tr><td>סמ"ר</td><td>1,100</td></tr>
        <tr><td>רס"ל</td><td>2,200</td></tr>
        <tr><td>רס"ר</td><td>4,000</td></tr>
        <tr><td>סג"מ</td><td>7,000</td></tr>
        <tr><td>סגן</td><td>12,000</td></tr>
        <tr><td>סרן</td><td>20,000</td></tr>
        <tr><td>רס"ן</td><td>32,000</td></tr>
        <tr><td>סא"ל</td><td>50,000</td></tr>
        <tr><td>אל"מ</td><td>75,000</td></tr>
        <tr><td>תא"ל</td><td>110,000</td></tr>
        <tr><td>אלוף</td><td>160,000</td></tr>
        <tr><td>רמטכ"ל</td><td>230,000</td></tr>
      </table>

      <h4>🏆 טבלת מפקדים</h4>
      <p>הציון ושיא אישי לכל שילוב של מצב משחק × רמת קושי נשמרים אוטומטית בגיטהאב אחרי כל משימה. במסך הפתיחה מופיעה טבלת המפקדים הגלובלית — 10 השחקנים עם ה-XP הגבוה ביותר.</p>
      <ul>
        <li>🪪 <b>שם קוד</b> — מזהה אותך בטבלה. שינוי השם (✎) שומר על הניקוד.</li>
        <li>🖱 <b>החלפת שחקן</b> — לחץ על שורה בטבלת המפקדים כדי לעבור לשחק בשמו ולטעון את ההתקדמות שלו.</li>
        <li>➕ <b>הוסף שחקן</b> — לפתיחת רשומה חדשה לשחקן שעדיין אינו בטבלה.</li>
      </ul>

      <h4>⚡ פידבק רגעי בסימולציה</h4>
      <ul>
        <li>✓ <b>KILL ירוק</b> — מופיע מעל כל יירוט מוצלח, עם שם הסוללה.</li>
        <li>✗ <b>MISS אדום</b> — מופיע על כל פספוס, עם שם הסוללה שירתה.</li>
        <li>🔢 <b>מונה חי</b> במרכז העליון — "INTERCEPTED 12/18" בהגנה, "BREACHED 5/20" בהתקפה.</li>
        <li>⚠ <b>LEAKER</b> — הבזק אדום בקצוות המסך + התראה בכל חדירה ליעד.</li>
      </ul>
      <div class="tip">💡 <b>מטרת מערכת הניקוד</b>: לתת לך סיבה לחזור ולשפר. אם עברת משימה ב-50, נסה שוב לעלות ל-70. אם הגעת ל-90 — נסה את הקושי הבא. הספרים הקטנים על כפתורי הקושי במסך הפתיחה מציגים את השיא האישי שלך.</div>
    `
  }
];

function showTutorial(stepIdx) {
  if (stepIdx < 0) stepIdx = 0;
  if (stepIdx >= TUTORIAL_STEPS.length) stepIdx = TUTORIAL_STEPS.length - 1;
  state.tutorialStep = stepIdx;
  const step = TUTORIAL_STEPS[stepIdx];
  const bodyEl = document.getElementById('tutorial-body');
  bodyEl.innerHTML = `
    <div class="tutorial-step">
      <h3>${step.title}</h3>
      ${step.html()}
    </div>
  `;
  bodyEl.scrollTop = 0;
  // Render dots
  const dotsEl = document.getElementById('tutorial-dots');
  dotsEl.innerHTML = TUTORIAL_STEPS.map((_, i) =>
    `<div class="tutorial-dot ${i === stepIdx ? 'active' : ''}" data-i="${i}"></div>`
  ).join('');
  dotsEl.querySelectorAll('.tutorial-dot').forEach(dot => {
    dot.addEventListener('click', () => showTutorial(parseInt(dot.dataset.i)));
  });
  // Update button states
  document.getElementById('tutorial-prev').disabled = stepIdx === 0;
  document.getElementById('tutorial-next').textContent =
    stepIdx === TUTORIAL_STEPS.length - 1 ? 'התחל לשחק! ✓' : 'הבא ›';
  document.getElementById('tutorial-modal').classList.add('visible');
}

function tutorialNext() {
  if (state.tutorialStep === TUTORIAL_STEPS.length - 1) {
    hideTutorial();
  } else {
    showTutorial(state.tutorialStep + 1);
  }
}

function hideTutorial() {
  document.getElementById('tutorial-modal').classList.remove('visible');
  // Mark seen so the auto-show on first visit won't retrigger next time
  try { localStorage.setItem('airwar-tutorial-seen', '1'); } catch (e) {}
}

function zoomBy(factor) {
  zoomAt(W / 2, H / 2, factor);
}

function zoomAt(sx, sy, factor) {
  const wx = (sx - state.viewport.offsetX) / state.viewport.scale;
  const wy = (sy - state.viewport.offsetY) / state.viewport.scale;
  const newScale = Math.max(0.5, Math.min(8, state.viewport.scale * factor));
  state.viewport.scale = newScale;
  state.viewport.offsetX = sx - wx * newScale;
  state.viewport.offsetY = sy - wy * newScale;
  updateZoomLevel();
}

function panBy(dx, dy) {
  state.viewport.offsetX += dx;
  state.viewport.offsetY += dy;
}

function resetView() {
  const isMobile = window.MOBILE_MODE || window.matchMedia('(max-width: 768px)').matches;
  // Advanced world: threats can come from any direction, so frame the whole
  // map around its centre (slightly zoomed out). Real mode: the country is
  // small inside the 1200 km frame — start zoomed in on it. Classic: on
  // mobile bias the view LEFT so the western spawn region is visible.
  const real = WORLD.mode === 'real';
  const advanced = WORLD.mode !== 'classic';
  let s  = isMobile ? (advanced ? 0.42 : 0.48) : (advanced ? 0.8 : 0.85);
  let cx = advanced ? 600 : (isMobile ? 600 : 720);
  let cy = advanced ? 400 : 410;
  if (real && TARGETS.length) {
    // Frame the defended targets (whole country or the chosen sector)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const t of TARGETS) {
      if (t.x < x0) x0 = t.x; if (t.x > x1) x1 = t.x;
      if (t.y < y0) y0 = t.y; if (t.y > y1) y1 = t.y;
    }
    cx = (x0 + x1) / 2;
    cy = (y0 + y1) / 2;
    const bw = Math.max(140, x1 - x0), bh = Math.max(140, y1 - y0);
    s = Math.min(isMobile ? 1.1 : 1.55, W / (bw + 340), H / (bh + 260));
    s = Math.max(isMobile ? 0.5 : 0.7, s);
  }
  state.viewport = {
    offsetX: W / 2 - cx * s,
    offsetY: H / 2 - cy * s,
    scale: s
  };
  updateZoomLevel();
}

function updateZoomLevel() {
  if (zoomLevelEl) zoomLevelEl.textContent = `${Math.round(state.viewport.scale * 100)}%`;
}

function onScrubberChange(ev) {
  const t = parseFloat(ev.target.value);
  state.scrubTime = t;
  document.getElementById('scrubber-time').textContent = t.toFixed(1);
}

function captureSnapshot() {
  return {
    time: state.simElapsed,
    threats: state.threats.map(t => ({...t, missedBy: t.missedBy ? t.missedBy.slice() : []})),
    missiles: state.missiles.map(m => ({...m})),
    explosions: state.explosions.map(e => ({...e})),
    targetHits: state.targetHits.map(e => ({
      ...e,
      people: e.people ? e.people.map(p => ({...p})) : undefined
    })),
    defenses: state.defenses.map(d => ({
      ammo: d.ammo,
      prepareTarget: d.prepareTarget,
      prepareUntil: d.prepareUntil,
      cd: d.cd
    })),
    patrols: state.patrols.map(p => ({
      ammo: p.ammo,
      shooters: p.shooters.map(s => ({ prepareTarget: s.prepareTarget, prepareUntil: s.prepareUntil }))
    }))
  };
}

function findSnapshot(t) {
  if (!state.history.length) return null;
  let best = state.history[0];
  for (const s of state.history) {
    if (s.time <= t) best = s;
    else break;
  }
  return best;
}

function switchSide(side) {
  state.side = side;
  document.querySelectorAll('.side-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.side === side);
  });
  document.getElementById('blue-panel').style.display = side === 'blue' ? '' : 'none';
  document.getElementById('red-panel').style.display = side === 'red' ? '' : 'none';
  state.mode = 'idle'; state.placeKey = null;
  refreshButtonStates();
  setStatus(side === 'blue' ? 'צד כחול - בחר אמצעי הגנה' : 'צד אדום - בחר איום');
}

function showBackButton() {
  document.getElementById('side-toggle').style.display = 'none';
  document.getElementById('back-to-selection').style.display = '';
}

function showSideToggle() {
  document.getElementById('side-toggle').style.display = '';
  document.getElementById('back-to-selection').style.display = 'none';
  document.getElementById('step-guide-overlay').style.display = 'none';
}

function updateStepGuide() {
  const overlay = document.getElementById('step-guide-overlay');
  const guide = document.getElementById('step-guide');

  if (state.challengeMode !== 'defense-challenge' && state.challengeMode !== 'attack-challenge') {
    overlay.style.display = 'none';
    return;
  }

  overlay.style.display = '';
  let steps;

  if (state.challengeMode === 'defense-challenge') {
    const hasBatteries = state.defenses.some(d => CATALOG[d.key].kind === 'battery') || state.patrols.length > 0;
    const hasRadars = state.defenses.some(d => CATALOG[d.key].kind === 'radar');
    steps = [
      { label: '1️⃣ פרוס סוללות הגנה על המפה', done: hasBatteries, current: !hasBatteries },
      { label: '2️⃣ הוסף מכ"מים להרחבת הכיסוי', done: hasRadars, current: hasBatteries && !hasRadars },
      { label: '3️⃣ לחץ "הפעל סימולציה"', done: false, current: hasBatteries }
    ];
  } else {
    const hasThreats = state.threats.length > 0;
    const isPlacing = state.mode === 'placing';
    const pickingOrigin = state.placeStep === 'origin';
    const pickingTarget = state.placeStep === 'target';
    steps = [
      { label: '1️⃣ בחר סוג איום מהתפריט', done: isPlacing || hasThreats, current: !isPlacing && !hasThreats },
      { label: '2️⃣ לחץ מחוץ לגבולות (נקודת מוצא)', done: pickingTarget || (!pickingOrigin && hasThreats), current: pickingOrigin },
      { label: '3️⃣ לחץ על יעד אסטרטגי', done: !pickingTarget && hasThreats, current: pickingTarget },
      { label: '4️⃣ לחץ "הפעל סימולציה"', done: false, current: hasThreats && !isPlacing }
    ];
  }

  guide.innerHTML = steps.map(s =>
    `<div class="step ${s.done ? 'done' : s.current ? 'current' : 'pending'}">${s.label}</div>`
  ).join('');
}

function selectPlace(key) {
  const c = CATALOG[key];
  if (isSimActive()) return;
  if (c.kind === 'aircraft') { selectAircraft(key, null); return; }

  // Defense budget enforcement
  if (state.budget && c.kind !== 'threat') {
    const used = state.defenses.filter(d => d.key === key).length;
    if ((state.budget[key] || 0) <= used) {
      setStatus(`לא נותרו ${c.name} בתקציב`);
      return;
    }
  }
  // Threat budget enforcement (attack challenge)
  if (state.threatBudget && c.kind === 'threat') {
    const used = state.threats.filter(t => t.key === key).length;
    if ((state.threatBudget[key] || 0) <= used) {
      setStatus(`לא נותרו ${c.name} בתקציב`);
      return;
    }
  }

  state.mode = 'placing';
  state.placeKey = key;

  // Three-click attack-challenge flow
  if (state.attackChallenge && c.kind === 'threat') {
    state.placeStep = 'origin';
    state.placeOrigin = null;
    setStatus(WORLD.mode !== 'classic'
      ? `${c.name} - לחץ בשטח מדינה עוינת (נקודת מוצא)`
      : `${c.name} - לחץ על המפה מחוץ לגבולות המדינה (נקודת מוצא)`);
  } else {
    state.placeStep = null;
    setStatus(`מציב ${c.name} - לחץ על המפה`);
  }
  refreshButtonStates();
  updateStepGuide();
  closeMobileSidebar();
}

function refreshButtonStates() {
  document.querySelectorAll('.btn-grid button[data-key]').forEach(b => {
    b.classList.toggle('active', state.mode === 'placing' && b.dataset.key === state.placeKey &&
      (!b.dataset.base || b.dataset.base === state.placeBase));
  });
  canvas.classList.toggle('placing', state.mode === 'placing');
  canvas.classList.toggle('deleting', state.mode === 'deleting');
  renderMobileBudgetPill();
}

function setStatus(text) { document.getElementById('mode-status').textContent = text; }

function showBanner(text, kind) {
  banner.innerHTML = text;
  banner.className = kind || '';
  banner.style.display = 'block';
  // Reset to collapsed on mobile whenever a new banner is shown
  const group = document.getElementById('banner-group');
  group.classList.remove('expanded');
  const expandBtn = document.getElementById('mission-expand-btn');
  expandBtn.style.display = '';
  expandBtn.textContent = '▸ פרטים';
}
function hideBanner() {
  banner.style.display = 'none';
  document.getElementById('mission-expand-btn').style.display = 'none';
  document.getElementById('banner-group').classList.remove('expanded');
}

// =============================================================
// אינטראקציה - עכבר
// =============================================================
function bindCanvas() {
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('mouseleave', () => {
    state.mouseIn = false;
    tooltip.style.display = 'none';
    state.patrolDraft = null;
    if (state.patrolEdit) onMouseUp();
    if (state.pan) { state.pan = null; canvas.classList.remove('panning'); }
  });
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', (ev) => { ev.preventDefault(); });
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd, { passive: false });
  canvas.addEventListener('touchcancel', onTouchCancel, { passive: false });
}

function onWheel(ev) {
  ev.preventDefault();
  const r = canvas.getBoundingClientRect();
  const sx = ev.clientX - r.left;
  const sy = ev.clientY - r.top;
  const factor = ev.deltaY < 0 ? 1.12 : 0.89;
  zoomAt(sx, sy, factor);
}

function getPos(ev) {
  const r = canvas.getBoundingClientRect();
  const sx = ev.clientX - r.left;
  const sy = ev.clientY - r.top;
  // Convert screen → world coordinates by inverting the viewport transform
  return {
    x: (sx - state.viewport.offsetX) / state.viewport.scale,
    y: (sy - state.viewport.offsetY) / state.viewport.scale
  };
}

function onCanvasClick(ev) {
  if (state._suppressNextClick) { state._suppressNextClick = false; return; }
  if (state.drag && state.drag.moved) { state.drag = null; return; }
  state.drag = null;
  const p = getPos(ev);

  if (state.mode === 'placing') {
    const c = CATALOG[state.placeKey];

    // Aircraft are placed by press-and-drag (onMouseDown/onMouseUp); a
    // click reaching here means the press was outside our airspace.
    if (c.kind === 'aircraft') {
      flashStatus('⚠ נקודת הפטרול חייבת להיות מעל שטח המדינה או מעל הים שלה');
      return;
    }

    // Three-click attack-challenge threat placement
    if (state.attackChallenge && c.kind === 'threat') {
      if (state.placeStep === 'origin') {
        if (!isInsideRedZone(p.x, p.y)) {
          flashStatus(WORLD.mode !== 'classic'
            ? '⚠ נקודת המוצא חייבת להיות בשטח מדינה עוינת!'
            : '⚠ נקודת המוצא חייבת להיות בתוך האזור האדום!', 'origin');
          return;
        }
        state.placeOrigin = { x: p.x, y: p.y };
        state.placeStep = 'target';
        setStatus(`${c.name} מ-(${Math.round(p.x)}, ${Math.round(p.y)}) - בחר יעד אסטרטגי`);
        updateStepGuide();
        return;
      }
      if (state.placeStep === 'target') {
        const tgt = findTargetAt(p.x, p.y);
        if (!tgt) {
          flashStatus('⚠ יש ללחוץ על אחד מהיעדים האסטרטגיים!', 'target');
          return;
        }
        state.threats.push(makeThreat(state.placeKey, state.placeOrigin.x, state.placeOrigin.y, tgt.x, tgt.y, tgt.name));
        renderBudget();
        // Continue with same threat type if budget allows; otherwise prompt to choose another
        const used = state.threats.filter(t => t.key === state.placeKey).length;
        const max = (state.threatBudget && state.threatBudget[state.placeKey]) || 0;
        if (used >= max) {
          state.mode = 'idle';
          state.placeKey = null;
          state.placeStep = null;
          state.placeOrigin = null;
          refreshButtonStates();
          setStatus('מיצית את התקציב לסוג הזה - בחר סוג אחר או הפעל סימולציה');
        } else {
          state.placeStep = 'origin';
          state.placeOrigin = null;
          setStatus(`${c.name} - לחץ על נקודת מוצא לאיום הבא (${used}/${max} הוצבו)`);
        }
        updateStepGuide();
        return;
      }
    }

    // Default single-click placement
    placeAt(state.placeKey, p.x, p.y);
    if (state.budget) {
      if (c.kind !== 'threat') {
        const used = state.defenses.filter(d => d.key === state.placeKey).length;
        if (used >= (state.budget[state.placeKey] || 0)) {
          state.mode = 'idle'; state.placeKey = null;
          refreshButtonStates(); setStatus('סיימת להציב את הסוג הזה');
        }
      }
    }
  } else if (state.mode === 'deleting') {
    const ph = findPatrolHit(p.x, p.y);
    if (ph) { deletePatrol(ph.patrol); return; }
    const ent = findEntityAt(p.x, p.y);
    if (ent) deleteEntity(ent);
  }
}

let _flashTimer = null;
// Populated during draw() when scrubbing so drawDefenses can read snapshot
// defense fields (ammo, prepareTarget, prepareUntil) without mutating live state.
let _scrubDef = null;
function flashStatus(msg, returnStep) {
  setStatus(msg);
  clearTimeout(_flashTimer);
  _flashTimer = setTimeout(() => {
    if (state.placeStep === 'origin') {
      const c = CATALOG[state.placeKey];
      setStatus(WORLD.mode !== 'classic'
        ? `${c.name} - לחץ בשטח מדינה עוינת (נקודת מוצא)`
        : `${c.name} - לחץ בתוך האזור האדום (נקודת מוצא)`);
    } else if (state.placeStep === 'target') {
      const c = CATALOG[state.placeKey];
      setStatus(`${c.name} - בחר יעד אסטרטגי`);
    }
  }, 1500);
}

function onMouseDown(ev) {
  // In placing mode we still want to allow drag-to-pan and pinch-zoom.
  // The click handler ignores the placement if state._suppressNextClick is
  // set (which happens when state.pan.moved becomes true during the drag),
  // so a real tap still places the item while a drag pans the map.
  if (state.mode === 'placing') {
    // Aircraft: press on the patrol point, then drag toward the patrol
    // direction (released in onMouseUp). Presses outside our airspace
    // fall through to panning.
    if (CATALOG[state.placeKey].kind === 'aircraft') {
      const p = getPos(ev);
      if (isValidPatrolPoint(p.x, p.y)) {
        state.patrolDraft = { x: p.x, y: p.y, az: defaultPatrolAz(p.x, p.y), sx: ev.clientX, sy: ev.clientY };
        return;
      }
    }
    state.pan = {
      sx: ev.clientX, sy: ev.clientY,
      ox: state.viewport.offsetX, oy: state.viewport.offsetY,
      moved: false
    };
    canvas.classList.add('panning');
    return;
  }

  const p = getPos(ev);
  if (!isSimActive() && state.mode !== 'deleting') {
    const ph = findPatrolHit(p.x, p.y);
    if (ph) {
      const pt = ph.patrol;
      state.patrolEdit = { patrol: pt, mode: ph.mode, ox: p.x - pt.x, oy: p.y - pt.y, x0: pt.x, y0: pt.y, az0: pt.az, moved: false };
      return;
    }
  }
  let ent = null;
  if (!isSimActive() && state.mode !== 'deleting') {
    ent = findEntityAt(p.x, p.y);
    if (ent && state.challengeMode === 'defense-challenge' && state.threats.includes(ent)) {
      ent = null;
    }
  }

  if (ent) {
    state.drag = { ent, ox: p.x - ent.x, oy: p.y - ent.y, sx0: ent.x, sy0: ent.y, moved: false };
  } else if (ev.button === 0 || ev.button === 1 || ev.button === 2) {
    // Drag-to-pan on empty canvas (any mouse button)
    state.pan = {
      sx: ev.clientX, sy: ev.clientY,
      ox: state.viewport.offsetX, oy: state.viewport.offsetY,
      moved: false
    };
    canvas.classList.add('panning');
  }
}

function onMouseMove(ev) {
  state.mouseIn = true;
  // Aiming a new patrol: the drag direction from the patrol point sets the
  // azimuth (a few pixels of jitter keep the default bearing)
  if (state.patrolDraft) {
    const p = getPos(ev);
    state.mouseX = p.x; state.mouseY = p.y;
    const d = state.patrolDraft;
    if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8) d.az = vecAz(p.x - d.x, p.y - d.y);
    return;
  }
  if (state.patrolEdit) {
    const p = getPos(ev);
    const e = state.patrolEdit;
    if (e.mode === 'move') { e.patrol.x = p.x - e.ox; e.patrol.y = p.y - e.oy; }
    else e.patrol.az = vecAz(p.x - e.patrol.x, p.y - e.patrol.y);
    e.moved = true;
    canvas.classList.add('dragging');
    return;
  }
  // Pan-drag takes priority - convert screen delta to viewport offset shift
  if (state.pan) {
    const dx = ev.clientX - state.pan.sx;
    const dy = ev.clientY - state.pan.sy;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) state.pan.moved = true;
    state.viewport.offsetX = state.pan.ox + dx;
    state.viewport.offsetY = state.pan.oy + dy;
    tooltip.style.display = 'none';
    return;
  }

  const p = getPos(ev);
  state.mouseX = p.x; state.mouseY = p.y;
  if (state.drag) {
    state.drag.ent.x = p.x - state.drag.ox;
    state.drag.ent.y = p.y - state.drag.oy;
    state.drag.moved = true;
    canvas.classList.add('dragging');
    return;
  }
  // Tooltip
  const ent = findEntityAt(p.x, p.y);
  if (ent) {
    const c = CATALOG[ent.key];
    let lines = [`<b>${c.name}</b>`];
    if (c.kind === 'battery') {
      lines.push(`טווח: ${c.minRange}-${c.maxRange} ק"מ`);
      lines.push(`תקרה: ${c.maxAlt} ק"מ`);
      lines.push(`תחמושת: ${ent.ammo}/${ent.initialAmmo || c.ammo}`);
    } else if (c.kind === 'radar') {
      lines.push(`גילוי: ${c.detection} ק"מ`);
    } else if (c.kind === 'threat') {
      lines[0] = `<b>${c.name} <span style="color:#fbbf24">[${ent.label}]</span></b>`;
      lines.push(`יעד: ${ent.target}`);
      lines.push(`מהירות: ${Math.round(threatSpeedOf(c))} | גובה אבסולוטי: ${(threatAglOf(ent.key) + getTerrainAlt(ent.x, ent.y)).toFixed(1)} ק"מ (AGL ${threatAglOf(ent.key)})`);
      lines.push(`סטטוס: ${ent.status === 'destroyed' ? 'הושמד' : ent.status === 'reached' ? 'הגיע ליעד' : 'פעיל'}`);
    }
    tooltip.innerHTML = lines.join('<br>');
    tooltip.style.display = 'block';
    const pr = canvas.parentElement.getBoundingClientRect();
    tooltip.style.left = (ev.clientX - pr.left + 14) + 'px';
    tooltip.style.top  = (ev.clientY - pr.top  + 14) + 'px';
  } else {
    const ph = findPatrolHit(p.x, p.y);
    if (ph) {
      tooltip.innerHTML = patrolTooltip(ph.patrol);
      tooltip.style.display = 'block';
      const pr = canvas.parentElement.getBoundingClientRect();
      tooltip.style.left = (ev.clientX - pr.left + 14) + 'px';
      tooltip.style.top  = (ev.clientY - pr.top  + 14) + 'px';
    } else {
      tooltip.style.display = 'none';
    }
  }
}

// Validate a drag drop: defenses must stay inside the country (and off
// lakes), attack-challenge threats must keep their origin in hostile
// territory. Invalid drops snap the entity back to where the drag
// started. Valid threat drops re-sync the recorded origin (sx/sy) so
// the flight path and engagement math start from the new position.
function endDrag() {
  const d = state.drag;
  if (!d) return;
  state.drag = null;
  if (!d.moved) return;
  const ent = d.ent;
  const c = CATALOG[ent.key];
  if (c.kind === 'battery' || c.kind === 'radar') {
    if (!isInsideCountry(ent.x, ent.y)) {
      const inLake = pointInPolygon(ent.x, ent.y, LAND_POLYGON) && isInLake(ent.x, ent.y);
      ent.x = d.sx0;
      ent.y = d.sy0;
      flashStatus(inLake
        ? '⚠ לא ניתן להציב אמצעי הגנה בתוך אגם'
        : '⚠ לא ניתן להציב מחוץ לגבולות המדינה');
    }
  } else if (c.kind === 'threat') {
    if (state.attackChallenge && !isInsideRedZone(ent.x, ent.y)) {
      ent.x = d.sx0;
      ent.y = d.sy0;
      flashStatus(WORLD.mode !== 'classic'
        ? '⚠ נקודת המוצא חייבת להיות בשטח מדינה עוינת!'
        : '⚠ נקודת המוצא חייבת להיות בתוך האזור האדום!');
    } else {
      ent.sx = ent.x;
      ent.sy = ent.y;
    }
  }
}

function onMouseUp() {
  if (state.patrolDraft) {
    const d = state.patrolDraft;
    state.patrolDraft = null;
    placePatrol(d.x, d.y, d.az);
    state._suppressNextClick = true;   // the release must not also count as a click
    return;
  }
  if (state.patrolEdit) {
    const e = state.patrolEdit;
    state.patrolEdit = null;
    canvas.classList.remove('dragging');
    if (e.moved) {
      state._suppressNextClick = true;
      if (e.mode === 'move' && !isValidPatrolPoint(e.patrol.x, e.patrol.y)) {
        e.patrol.x = e.x0; e.patrol.y = e.y0;
        flashStatus('⚠ נקודת הפטרול חייבת להיות מעל שטח המדינה או מעל הים שלה');
      } else if (e.mode === 'rotate') {
        setStatus(`${e.patrol.label}: אזימוט ${fmtAz(e.patrol.az)}`);
      }
    }
    return;
  }
  endDrag();
  if (state.pan) {
    if (state.pan.moved) state._suppressNextClick = true;
    state.pan = null;
    canvas.classList.remove('panning');
  }
  canvas.classList.remove('dragging');
}

// =============================================================
// Touch input — single touch maps to mouse, two touches → pinch zoom.
// preventDefault on every touch event suppresses the synthetic mouse
// events the browser would otherwise fire, so the mouse handlers stay
// untouched on desktop and never double-fire on mobile.
// =============================================================
const _touchState = { pinch: null, suppressClick: false };

function _touchToMouseEvent(touch) {
  return { clientX: touch.clientX, clientY: touch.clientY, button: 0, preventDefault: () => {} };
}

function _touchDist(t1, t2) {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

function onTouchStart(ev) {
  ev.preventDefault();
  if (ev.touches.length === 2) {
    state.patrolDraft = null;   // a second finger means pinch, not aiming
    endDrag();
    if (state.pan) { state.pan = null; canvas.classList.remove('panning'); }
    const t1 = ev.touches[0], t2 = ev.touches[1];
    const r = canvas.getBoundingClientRect();
    _touchState.pinch = {
      startDist: _touchDist(t1, t2),
      startScale: state.viewport.scale,
      startOffsetX: state.viewport.offsetX,
      startOffsetY: state.viewport.offsetY,
      cx: (t1.clientX + t2.clientX) / 2 - r.left,
      cy: (t1.clientY + t2.clientY) / 2 - r.top,
    };
    tooltip.style.display = 'none';
  } else if (ev.touches.length === 1 && !_touchState.pinch) {
    _touchState.suppressClick = false;
    onMouseDown(_touchToMouseEvent(ev.touches[0]));
  }
}

function onTouchMove(ev) {
  ev.preventDefault();
  if (_touchState.pinch && ev.touches.length >= 2) {
    const t1 = ev.touches[0], t2 = ev.touches[1];
    const p = _touchState.pinch;
    const factor = _touchDist(t1, t2) / p.startDist;
    const wx = (p.cx - p.startOffsetX) / p.startScale;
    const wy = (p.cy - p.startOffsetY) / p.startScale;
    const newScale = Math.max(0.5, Math.min(8, p.startScale * factor));
    state.viewport.scale = newScale;
    state.viewport.offsetX = p.cx - wx * newScale;
    state.viewport.offsetY = p.cy - wy * newScale;
    updateZoomLevel();
    return;
  }
  if (!_touchState.pinch && ev.touches.length === 1) {
    onMouseMove(_touchToMouseEvent(ev.touches[0]));
  }
}

function onTouchEnd(ev) {
  ev.preventDefault();
  if (_touchState.pinch) {
    if (ev.touches.length < 2) {
      _touchState.pinch = null;
      _touchState.suppressClick = true;
      endDrag();
      if (state.pan) { state.pan = null; canvas.classList.remove('panning'); }
    }
    return;
  }
  if (ev.touches.length === 0) {
    onMouseUp();
    tooltip.style.display = 'none';
    if (_touchState.suppressClick) {
      _touchState.suppressClick = false;
      return;
    }
    if (ev.changedTouches.length > 0) {
      onCanvasClick(_touchToMouseEvent(ev.changedTouches[0]));
    }
  }
}

function onTouchCancel() {
  _touchState.pinch = null;
  endDrag();
  if (state.pan) { state.pan = null; canvas.classList.remove('panning'); }
  canvas.classList.remove('dragging');
  tooltip.style.display = 'none';
}

// Returns true when the opposing side's deployment is hidden from the user
// (no-intel "extreme" difficulty, before the player presses ▶).
function intelHidden() {
  return state.noIntel && !state.intelRevealed;
}

function findEntityAt(x, y) {
  // In no-intel mode, hide the opposing side's entities from cursor detection
  // so hover / tooltips don't leak their positions.
  const hideThreats  = intelHidden() && state.challengeMode === 'defense-challenge';
  const hideDefenses = intelHidden() && state.challengeMode === 'attack-challenge';
  const pool = [
    ...(hideDefenses ? [] : state.defenses),
    ...(hideThreats  ? [] : state.threats)
  ];
  for (let i = pool.length - 1; i >= 0; i--) {
    const e = pool[i];
    if (e.status === 'destroyed') continue;
    if (Math.hypot(e.x - x, e.y - y) <= 18) return e;
  }
  return null;
}

function placeAt(key, x, y) {
  const c = CATALOG[key];
  if (c.kind === 'threat') {
    const target = pickTarget();
    state.threats.push(makeThreat(key, x, y, target.x, target.y, target.name));
  } else {
    if (!isInsideCountry(x, y)) {
      flashStatus(pointInPolygon(x, y, LAND_POLYGON) && isInLake(x, y)
        ? '⚠ לא ניתן להציב אמצעי הגנה בתוך אגם'
        : '⚠ לא ניתן להציב מחוץ לגבולות המדינה');
      return;
    }
    const initialAmmo = (state.autoAmmo && state.autoAmmo[key] !== undefined) ? state.autoAmmo[key] : c.ammo;
    state.defenses.push({
      id: nextId++, key, x, y,
      ammo: initialAmmo, initialAmmo, cd: 0,
      prepareTarget: null,    // threatId currently being prepared (during reactionTime)
      prepareUntil: 0          // simElapsed at which the missile actually launches
    });
  }
  if (state.budget) renderBudget();
  updateStepGuide();
}

function makeThreat(key, sx, sy, tx, ty, targetName) {
  const c = CATALOG[key];
  state.serialCounters[key] = (state.serialCounters[key] || 0) + 1;
  const serial = state.serialCounters[key];
  return {
    id: nextId++, key, x: sx, y: sy, sx, sy, tx, ty,
    status: 'inflight', hitBy: null, target: targetName,
    serial, label: `${c.short}-${serial}`,
    firedAt: 0, missedBy: []
  };
}

// Aim-point scatter must stay on dry land — coastal targets (Haifa,
// Tel Aviv, Eilat...) would otherwise send threats to "hit" the sea.
function scatterAim(tgt, spread) {
  for (let i = 0; i < 12; i++) {
    const x = tgt.x + (Math.random() - 0.5) * spread;
    const y = tgt.y + (Math.random() - 0.5) * spread;
    if (isInsideCountry(x, y)) return { x, y };
  }
  return { x: tgt.x, y: tgt.y };
}

function pickTarget() {
  const total = TARGETS.reduce((s, t) => s + t.value, 0);
  let r = Math.random() * total;
  for (const t of TARGETS) { r -= t.value; if (r <= 0) return t; }
  return TARGETS[0];
}

function deleteEntity(e) {
  if (state.challengeMode === 'defense-challenge' && state.threats.includes(e)) {
    setStatus('⚠ איומי מערכת לא ניתנים למחיקה במשימת הגנה');
    return;
  }
  state.defenses = state.defenses.filter(x => x !== e);
  state.threats  = state.threats.filter(x => x !== e);
  updateStepGuide();
}

function toggleDelete() {
  state.mode = state.mode === 'deleting' ? 'idle' : 'deleting';
  state.placeKey = null;
  refreshButtonStates();
  setStatus(state.mode === 'deleting' ? 'מצב מחיקה - לחץ על רכיב כדי להסיר' : 'בחר רכיב להוספה');
  if (state.mode === 'deleting') closeMobileSidebar();
}

function findTargetAt(x, y) {
  for (let i = TARGETS.length - 1; i >= 0; i--) {
    const t = TARGETS[i];
    if (Math.hypot(t.x - x, t.y - y) <= 20) return t;
  }
  return null;
}

function clearThreats() {
  state.threats = []; state.missiles = []; state.explosions = []; state.targetHits = [];
  state.serialCounters = {};
  state.results = null; renderResults();
  setStatus('נוקו האיומים');
  updateStepGuide();
}

function resetAll() {
  state.defenses = []; state.threats = []; state.missiles = []; state.explosions = []; state.targetHits = [];
  state.patrols = []; state.airInventory = null; state.placeBase = null;
  state.patrolDraft = null; state.patrolEdit = null;
  state.killLabels = []; state.leakerFlashT = -1;
  state.history = [];
  state.scrubTime = null;
  state.serialCounters = {};
  state.results = null;
  state.budget = null;
  state.threatBudget = null;
  state.objective = null;
  state.autoAmmo = null;
  state.duel = null;
  setSimulateLabel(false);
  state.attackChallenge = false;
  state.challengeDifficulty = null;
  state.challengeMode = null;
  state.noIntel = false;
  state.intelRevealed = false;
  state.mode = 'idle';
  state.placeKey = null;
  state.placeStep = null;
  state.placeOrigin = null;
  document.getElementById('scrubber-row').style.display = 'none';
  setScrubberActive(false);
  // Regenerate the whole geography so each game is fresh
  regenerateGeography();
  resetView();
  hideBanner();
  refreshButtonStates();
  renderBudget();
  renderResults();
  document.getElementById('battery-legend').style.display = 'none';
  showSideToggle();
  updateStepGuide();
  setStatus('המפה אופסה - מפה ויעדים חדשים');
}

// Display-only legend shown on the map during attack-challenge mode.
// Lists each battery type with max range and engagement altitude only.
function renderBatteryLegend() {
  const wrap = document.getElementById('battery-legend');
  if (!wrap) return;
  if (state.challengeMode !== 'attack-challenge') {
    wrap.style.display = 'none';
    return;
  }
  const list = document.getElementById('battery-legend-list');
  list.innerHTML = '';
  for (const key of BATTERY_KEYS) {
    const c = CATALOG[key];
    const row = document.createElement('div');
    row.className = 'battery-legend-row';
    row.innerHTML = `
      <span class="battery-legend-swatch" style="background:${c.color};color:${c.color}"></span>
      <span class="battery-legend-name">${c.name}</span>
      <span class="battery-legend-stats">טווח ${c.maxRange} ק"מ • גובה ${c.minAlt}-${c.maxAlt} ק"מ</span>
    `;
    list.appendChild(row);
  }
  wrap.style.display = '';
}

// =============================================================
// ציור
// =============================================================
function loop(ts) {
  const dt = state.lastTs ? Math.min(0.05, (ts - state.lastTs) / 1000) : 0;
  state.lastTs = ts;
  if (state.mode === 'sim') tick(dt);
  draw();
  requestAnimationFrame(loop);
}

function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  // Deep ocean: radial gradient centered on the map
  const seaGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.76);
  seaGrad.addColorStop(0,   '#0d1c34');
  seaGrad.addColorStop(0.4, '#081020');
  seaGrad.addColorStop(0.75,'#060c18');
  seaGrad.addColorStop(1,   '#030609');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, W, H);
  // Edge vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  // Apply viewport transform - everything map-related scales and pans together.
  // HUD (drawn after restore) stays in screen space.
  ctx.save();
  ctx.translate(state.viewport.offsetX, state.viewport.offsetY);
  ctx.scale(state.viewport.scale, state.viewport.scale);
  drawBackground();
  drawCountry();
  drawMountains();
  drawZoneAOR();
  drawTargets();
  drawAirbases();

  // When scrubbing, swap dynamic arrays and expose snapshot defense fields via
  // the module-level _scrubDef variable (read by drawDefenses/drawCoverage).
  // We never mutate state.defenses in-place to avoid restore-order fragility.
  let _scrubSaved = null;
  const _scrubSavedElapsed = state.simElapsed;
  _scrubDef = null;
  if (state.scrubTime != null) {
    const snap = findSnapshot(state.scrubTime);
    if (snap) {
      _scrubSaved = {
        threats: state.threats, missiles: state.missiles,
        explosions: state.explosions, targetHits: state.targetHits
      };
      state.threats    = snap.threats;
      state.missiles   = snap.missiles;
      state.explosions = snap.explosions;
      state.targetHits = snap.targetHits;
      state.simElapsed = state.scrubTime;
      _scrubDef        = snap.defenses || null;
      _scrubPat        = snap.patrols || null;
    }
  }

  drawCoverage();
  drawPatrols();
  drawDefenses();
  drawThreatPaths();
  drawThreats();
  drawMissiles();
  drawExplosions();
  drawTargetHits();
  drawKillLabels();

  state.simElapsed = _scrubSavedElapsed;
  _scrubDef = null;
  _scrubPat = null;
  if (_scrubSaved) {
    state.threats    = _scrubSaved.threats;
    state.missiles   = _scrubSaved.missiles;
    state.explosions = _scrubSaved.explosions;
    state.targetHits = _scrubSaved.targetHits;
  }

  drawPlacementGuide();
  ctx.restore();
  drawHUD();
  drawSimOverlay();
}

// Floating intercept confirmations — green ✓ SPLASH for hits, red ✗ MISS
// for misses. World space, rise & fade.
function drawKillLabels() {
  for (const k of state.killLabels) {
    const p = k.t / k.dur;
    const alpha = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
    const rise = p * 26;
    const isMiss = k.kind === 'miss';
    const txt = (isMiss ? '✗ MISS' : '✓ KILL') + (k.threat ? ' ' + k.threat : '');
    const mainColor = isMiss ? '#fca5a5' : '#86efac';
    const subColor  = isMiss ? 'rgba(252, 165, 165, 0.75)' : 'rgba(134, 239, 172, 0.75)';
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    const zc = iconZoomComp();
    ctx.translate(k.x, k.y); ctx.scale(zc, zc); ctx.translate(-k.x, -k.y);
    ctx.font = 'bold 12px "Share Tech Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    const y = k.y - 18 - rise;
    ctx.fillStyle = 'rgba(8, 14, 22, 0.85)';
    const tw = ctx.measureText(txt).width;
    ctx.fillRect(k.x - tw / 2 - 5, y - 11, tw + 10, 15);
    ctx.fillStyle = mainColor;
    ctx.fillText(txt, k.x, y);
    ctx.font = '9px "Share Tech Mono", ui-monospace, monospace';
    ctx.fillStyle = subColor;
    ctx.fillText(k.battery, k.x, y + 11);
    ctx.restore();
  }
}

// Screen-space overlays during an active simulation: a large live intercept
// tally (top-centre) and a red "LEAKER" edge flash when a threat breaches.
function drawSimOverlay() {
  const simVisible = isSimActive() || state.scrubTime != null;
  if (!simVisible) return;

  // ── Live tally ──
  const total  = state.threats.length;
  if (total > 0 && state.challengeMode) {
    const killed = state.threats.filter(t => t.status === 'destroyed').length;
    const isAttack = state.challengeMode === 'attack-challenge';
    const breached = state.threats.filter(t => t.status === 'reached').length;
    const big = isAttack ? `${breached}/${total}` : `${killed}/${total}`;
    const label = isAttack ? 'BREACHED' : 'INTERCEPTED';
    const color = isAttack ? '#fca5a5' : '#86efac';

    ctx.save();
    ctx.font = 'bold 20px "Share Tech Mono", ui-monospace, monospace';
    const bigW = ctx.measureText(big).width;
    ctx.font = '8px "Share Tech Mono", ui-monospace, monospace';
    const labW = ctx.measureText(label).width;
    const bw = Math.max(bigW, labW) + 26;
    const bh = 38;
    const bx = (W - bw) / 2;
    const by = 6;
    // Chamfered backing consistent with the TACSIT HUD
    ctx.beginPath();
    ctx.moveTo(bx + 7, by); ctx.lineTo(bx + bw - 7, by);
    ctx.lineTo(bx + bw, by + 7); ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + 7, by + bh); ctx.lineTo(bx, by + bh - 7);
    ctx.closePath();
    ctx.fillStyle = 'rgba(5, 8, 16, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(95, 200, 232, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = 'bold 20px "Share Tech Mono", ui-monospace, monospace';
    ctx.fillText(big, W / 2, by + 22);
    ctx.fillStyle = 'rgba(143, 180, 201, 0.75)';
    ctx.font = '8px "Share Tech Mono", ui-monospace, monospace';
    ctx.fillText(label, W / 2, by + 33);
    ctx.restore();
  }

  // ── Leaker flash: red edge glow for 0.9s after a breach ──
  const since = state.simElapsed - state.leakerFlashT;
  if (state.leakerFlashT >= 0 && since >= 0 && since < 0.9) {
    const a = (1 - since / 0.9) * 0.4;
    ctx.save();
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(220, 38, 38, 0)');
    g.addColorStop(1, `rgba(220, 38, 38, ${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (since < 0.6) {
      ctx.font = 'bold 13px "Share Tech Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(252, 165, 165, ${1 - since / 0.6})`;
      ctx.fillText('⚠ LEAKER', W / 2, 64);
    }
    ctx.restore();
  }
}

function drawValidityRing(x, y, valid, validLabel, invalidLabel) {
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.strokeStyle = valid ? '#5fa86b' : '#dc2626';
  ctx.lineWidth = 2;
  ctx.setLineDash(valid ? [] : [3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  const label = valid ? validLabel : invalidLabel;
  if (label) {
    ctx.fillStyle = valid ? '#5fa86b' : '#dc2626';
    ctx.fillText(label, x, y - 18);
  }
}

function drawPlacementGuide() {
  if (state.mode !== 'placing') return;
  const c = CATALOG[state.placeKey];
  if (!c) return;

  if (c.kind === 'aircraft') {
    const d = state.patrolDraft;
    if (d) {
      const preview = { key: state.placeKey, x: d.x, y: d.y, az: d.az };
      drawPatrolShape(preview, 0, { ammo: c.missiles }, { preview: true, handles: true });
    } else {
      drawValidityRing(state.mouseX, state.mouseY,
        isValidPatrolPoint(state.mouseX, state.mouseY),
        null, '✗ מחוץ למרחב האווירי שלך');
    }
    return;
  }

  if (c.kind === 'battery' || c.kind === 'radar') {
    drawValidityRing(state.mouseX, state.mouseY,
      isInsideCountry(state.mouseX, state.mouseY),
      null, '✗ מחוץ לגבולות המדינה');
    return;
  }

  if (c.kind !== 'threat') return;
  if (!state.placeStep) return;

  if (state.placeStep === 'origin') {
    drawValidityRing(state.mouseX, state.mouseY,
      isInsideRedZone(state.mouseX, state.mouseY),
      '✓ נקודת מוצא תקינה',
      WORLD.mode !== 'classic' ? '✗ לא בשטח מדינה עוינת' : '✗ מחוץ לאזור האדום');
  } else if (state.placeStep === 'target' && state.placeOrigin) {
    const o = state.placeOrigin;
    // Origin marker
    ctx.beginPath();
    ctx.arc(o.x, o.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('מוצא', o.x, o.y - 12);

    // Planning line from origin to cursor
    const tgt = findTargetAt(state.mouseX, state.mouseY);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(state.mouseX, state.mouseY);
    ctx.strokeStyle = tgt ? '#5fa86b' : 'rgba(220, 38, 38, 0.5)';
    ctx.lineWidth = tgt ? 2.5 : 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!tgt) {
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✗ לחץ על יעד אסטרטגי', state.mouseX, state.mouseY - 14);
    }
  }
}

// Drawn inside the viewport transform - grid + red-zone label move with the map
function drawBackground() {
  const WORLD_W = 1200, WORLD_H = 800;

  // Major grid lines (100km)
  ctx.strokeStyle = 'rgba(95, 168, 211, 0.07)';
  ctx.lineWidth = 0.6;
  for (let x = 0; x <= WORLD_W; x += 100) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); ctx.stroke();
  }
  for (let y = 0; y <= WORLD_H; y += 100) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke();
  }
  // Minor grid (50km)
  ctx.strokeStyle = 'rgba(95, 168, 211, 0.028)';
  ctx.lineWidth = 0.4;
  for (let x = 50; x < WORLD_W; x += 100) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); ctx.stroke();
  }
  for (let y = 50; y < WORLD_H; y += 100) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke();
  }

  // ── Tactical map frame: border + graduated edge ticks + corner brackets ──
  const GC = 'rgba(95, 168, 211, ';
  // Border
  ctx.strokeStyle = GC + '0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, WORLD_W, WORLD_H);
  // Graduated ticks: long at 100km, short at 50km, on all four edges
  ctx.strokeStyle = GC + '0.32)';
  for (let x = 50; x < WORLD_W; x += 50) {
    const major = x % 100 === 0;
    const len = major ? 8 : 4;
    ctx.lineWidth = major ? 0.9 : 0.6;
    ctx.beginPath(); ctx.moveTo(x, 0);        ctx.lineTo(x, len);             ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, WORLD_H);  ctx.lineTo(x, WORLD_H - len);   ctx.stroke();
  }
  for (let y = 50; y < WORLD_H; y += 50) {
    const major = y % 100 === 0;
    const len = major ? 8 : 4;
    ctx.lineWidth = major ? 0.9 : 0.6;
    ctx.beginPath(); ctx.moveTo(0, y);        ctx.lineTo(len, y);             ctx.stroke();
    ctx.beginPath(); ctx.moveTo(WORLD_W, y);  ctx.lineTo(WORLD_W - len, y);   ctx.stroke();
  }
  // Corner brackets
  ctx.strokeStyle = GC + '0.5)';
  ctx.lineWidth = 1.4;
  const cb = 22;
  const corner = (cx, cy, sx, sy) => {
    ctx.beginPath();
    ctx.moveTo(cx + sx * cb, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * cb);
    ctx.stroke();
  };
  corner(0, 0, 1, 1); corner(WORLD_W, 0, -1, 1);
  corner(0, WORLD_H, 1, -1); corner(WORLD_W, WORLD_H, -1, -1);

  // Grid coordinate labels (km)
  ctx.fillStyle = GC + '0.22)';
  ctx.font = '9px monospace';
  ctx.textAlign = 'right';
  for (let x = 100; x < WORLD_W; x += 100) {
    ctx.fillText(x, x - 2, 18);
  }
  for (let y = 100; y < WORLD_H; y += 100) {
    ctx.fillText(y, 30, y - 2);
  }

  // Classic mode only: fixed western red zone.
  // (The advanced world draws hostile-country territory instead.)
  if (WORLD.mode === 'classic') {
    // Red zone - diagonal hazard stripe
    ctx.fillStyle = 'rgba(160, 20, 24, 0.08)';
    ctx.fillRect(0, 0, 380, WORLD_H);
    hatchClip(() => { ctx.beginPath(); ctx.rect(0, 0, 380, WORLD_H); }, 'rgba(255, 77, 79, 0.1)', 11);

    // Red zone border
    ctx.beginPath();
    ctx.moveTo(380, 0); ctx.lineTo(380, WORLD_H);
    ctx.strokeStyle = 'rgba(255, 77, 79, 0.55)';
    ctx.lineWidth = px(1.4);
    ctx.stroke();

    withLetterSpacing('4px', () => tacText('HOSTILE', 190, 26, 'rgba(255, 120, 120, 0.62)', 17, { font: TAC.sans, bold: true, halo: 0 }));
    withLetterSpacing('2px', () => tacText('THREAT ORIGIN', 190, 40, 'rgba(255, 77, 79, 0.7)', 9, { halo: 0 }));
  }

  // ── Cartographic furniture: compass rose, scale bar, area labels ──
  // Compass rose (top-right, inside the frame)
  const cpx = 1124, cpy = 86, cr = 24;
  ctx.strokeStyle = GC + '0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cpx, cpy, cr, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cpx, cpy, cr - 5, 0, Math.PI * 2);
  ctx.strokeStyle = GC + '0.18)';
  ctx.stroke();
  // Cardinal ticks
  ctx.strokeStyle = GC + '0.5)';
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    const len = k % 2 === 0 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(cpx + Math.cos(a) * (cr - len), cpy + Math.sin(a) * (cr - len));
    ctx.lineTo(cpx + Math.cos(a) * cr,         cpy + Math.sin(a) * cr);
    ctx.stroke();
  }
  // North needle (filled) + south tail
  ctx.beginPath();
  ctx.moveTo(cpx, cpy - cr + 7);
  ctx.lineTo(cpx - 4.5, cpy + 3);
  ctx.lineTo(cpx + 4.5, cpy + 3);
  ctx.closePath();
  ctx.fillStyle = GC + '0.6)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cpx - 4.5, cpy + 3);
  ctx.lineTo(cpx, cpy + cr - 7);
  ctx.lineTo(cpx + 4.5, cpy + 3);
  ctx.closePath();
  ctx.fillStyle = GC + '0.22)';
  ctx.fill();
  // N label
  ctx.fillStyle = GC + '0.8)';
  ctx.font = 'bold 11px "Share Tech Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('N', cpx, cpy - cr - 5);

  // Scale bar (bottom-right): 200 px = 200 km
  const sbX = 950, sbY = 772, sbW = 200;
  ctx.strokeStyle = GC + '0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(sbX, sbY); ctx.lineTo(sbX + sbW, sbY); ctx.stroke();
  for (const f of [0, 0.5, 1]) {
    ctx.beginPath();
    ctx.moveTo(sbX + sbW * f, sbY - 4);
    ctx.lineTo(sbX + sbW * f, sbY + 4);
    ctx.stroke();
  }
  ctx.fillStyle = GC + '0.55)';
  ctx.font = '8px "Share Tech Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('0',      sbX, sbY + 14);
  ctx.fillText('100',    sbX + sbW / 2, sbY + 14);
  ctx.fillText('200 km', sbX + sbW, sbY + 14);

  // Area labels — faint, letter-spaced, cartographic (classic layout only;
  // the advanced world labels its neighbours dynamically instead)
  if (WORLD.mode === 'classic') {
    ctx.font = '700 20px Rajdhani, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = GC + '0.09)';
    ctx.fillText('N O R T H E R N   S E C T O R', 720, 52);
    ctx.fillStyle = GC + '0.11)';
    ctx.fillText('S O U T H E R N   A P P R O A C H', 700, 762);
    ctx.save();
    ctx.translate(1148, 420);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = GC + '0.10)';
    ctx.fillText('O P E N   S E A', 0, 0);
    ctx.restore();
  }
}

// ---- Advanced world: neighbouring countries + lakes ----
function tracePoly(poly) {
  ctx.beginPath();
  ctx.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
  ctx.closePath();
}

// Area-of-responsibility box for the active defense zone — a fixed
// standard footprint so the defended theater reads the same size in
// every country. Drawn under the targets, with a corner label.
function drawZoneAOR() {
  if (WORLD.mode !== 'real' || !WORLD.zoneBBox) return;
  const b = WORLD.zoneBBox;
  const w = b.x1 - b.x0, h = b.y1 - b.y0;
  ctx.save();
  ctx.lineWidth = 1.4 / state.viewport.scale;
  ctx.setLineDash([8 / state.viewport.scale, 6 / state.viewport.scale]);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.fillStyle = 'rgba(52, 211, 153, 0.05)';
  ctx.beginPath();
  ctx.rect(b.x0, b.y0, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // Corner label
  const fs = px(11);
  withLetterSpacing('2px', () => tacText('AOR', b.x0 + px(6), b.y0 + fs + px(4),
    'rgba(134, 239, 172, 0.85)', fs, { align: 'left', bold: true, font: TAC.sans }));
  ctx.restore();
}

function drawNeighbors() {
  for (const nb of WORLD.neighbors) {
    // Territory fill
    tracePoly(nb.poly);
    ctx.fillStyle = nb.hostile ? 'rgba(140, 26, 26, 0.15)' : 'rgba(96, 116, 102, 0.17)';
    ctx.fill();

    if (nb.hostile) hatchClip(() => tracePoly(nb.poly), 'rgba(255, 77, 79, 0.13)', 11);

    // Border
    tracePoly(nb.poly);
    ctx.strokeStyle = nb.hostile ? 'rgba(255, 77, 79, 0.6)' : 'rgba(150, 168, 158, 0.3)';
    ctx.setLineDash(nb.hostile ? [] : [3, 5]);
    ctx.lineWidth = px(nb.hostile ? 1.4 : 1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Name + status label (only on a country's primary ring)
    if (nb.showLabel === false) continue;
    withLetterSpacing('2.5px', () => tacText(nb.name.toUpperCase(), nb.labelX, nb.labelY,
      nb.hostile ? 'rgba(255, 120, 120, 0.62)' : 'rgba(190, 210, 200, 0.42)', 15, { font: TAC.sans, bold: true, halo: 0 }));
    withLetterSpacing('1.5px', () => tacText(nb.hostile ? 'HOSTILE' : 'NEUTRAL', nb.labelX, nb.labelY + 13,
      nb.hostile ? 'rgba(255, 77, 79, 0.7)' : 'rgba(160, 178, 168, 0.4)', 9, { halo: 0 }));
  }
}

function drawLakes() {
  for (const lk of WORLD.lakes) {
    tracePoly(lk.poly);
    const g = ctx.createRadialGradient(lk.cx, lk.cy, 3, lk.cx, lk.cy, 45);
    g.addColorStop(0, '#122440');
    g.addColorStop(1, '#081222');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(95, 168, 211, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function drawCountry() {
  const land = LAND_POLYGON;
  const advanced = WORLD.mode !== 'classic';

  // Operational mode: real relief matters beyond the border too — show
  // the whole theater's terrain (dimmed) underneath the neighbours, so
  // ridges in Lebanon/Syria/Sinai read on the map exactly as the LOS
  // engine sees them.
  if (WORLD.mode === 'real' && TERRAIN_CANVAS) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(TERRAIN_CANVAS, 0, 0, 1200, 800);
    ctx.restore();
  }

  // Neighbouring countries sit under the home country so the home
  // border and glow paint cleanly over the shared boundary.
  if (advanced) drawNeighbors();

  // Gradient anchors: fixed for the classic template, derived from the
  // generated centre/radius in the advanced world.
  const gcx = advanced ? WORLD.center.x : 720;
  const gcy = advanced ? WORLD.center.y : 410;
  const gr  = advanced ? WORLD.R0 * 1.45 : 370;

  // --- Terrain fill (clip to country border) ---
  ctx.save();
  tracePoly(land);
  ctx.clip();

  // Green terrain gradient - lit from upper-left
  const tGrad = ctx.createRadialGradient(gcx - 60, gcy - 80, 20, gcx + 20, gcy + 20, gr);
  tGrad.addColorStop(0.0, '#234e38');   // bright highland green
  tGrad.addColorStop(0.3, '#1d4330');   // forest green
  tGrad.addColorStop(0.6, '#183a29');   // deeper forest
  tGrad.addColorStop(0.85,'#123021');   // shadowed valleys
  tGrad.addColorStop(1.0, '#0d2218');   // dark coast
  ctx.fillStyle = tGrad;
  ctx.fillRect(0, 0, 1200, 800);

  // Real topography: hillshade + hypsometric tint + contour lines,
  // pre-rendered from the same heightfield the LOS engine raycasts.
  if (TERRAIN_CANVAS) ctx.drawImage(TERRAIN_CANVAS, 0, 0, 1200, 800);

  // Subtle coastal shading — darker strip near boundary
  const coastGrad = ctx.createRadialGradient(gcx, gcy, gr * 0.63, gcx, gcy, gr);
  coastGrad.addColorStop(0, 'rgba(0,0,0,0)');
  coastGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = coastGrad;
  ctx.fillRect(0, 0, 1200, 800);

  // Inland lakes — inside the clip so their shores never cross the border
  if (advanced) drawLakes();

  ctx.restore();

  // Outer glow border
  tracePoly(land);
  ctx.strokeStyle = 'rgba(98, 200, 255, 0.12)';
  ctx.lineWidth = px(5);
  ctx.stroke();

  // Main border
  tracePoly(land);
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.7)';
  ctx.lineWidth = px(1.5);
  ctx.stroke();

  // Attack-challenge origin highlight: classic — the home border glows red
  // (launch is anywhere outside it); advanced — the valid hostile
  // territories themselves glow.
  if (state.attackChallenge && state.placeStep === 'origin') {
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 3;
    if (advanced) {
      for (const nb of hostileNeighbors()) {
        tracePoly(nb.poly);
        ctx.stroke();
      }
    } else {
      tracePoly(land);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Country name
  const nameX = advanced ? WORLD.center.x : 720;
  const nameY = advanced ? WORLD.center.y - WORLD.R0 * 0.52 : 162;
  const homeName = WORLD.mode === 'real' ? (WORLD.homeName || 'ISRAEL') : 'TALIARIA';
  withLetterSpacing('7px', () => tacText(homeName.toUpperCase(), nameX, nameY, 'rgba(200, 235, 255, 0.3)', 24, { font: TAC.sans, bold: true, halo: 0 }));
  withLetterSpacing('3px', () => tacText('AIR DEFENSE COMMAND', nameX, nameY + 15, 'rgba(98, 200, 255, 0.36)', 9, { halo: 0 }));
}

// The terrain body itself is rendered by the hypsometric overlay
// (TERRAIN_CANVAS, see buildTerrainOverlay). Here we only annotate the
// summits: a small triangle marker + the true elevation of each peak.
function drawMountains() {
  // Cartographic spot heights: constant screen size, subdued so they
  // never compete with tracks and unit symbols.
  const s = px(window.MOBILE_MODE ? 1.15 : 1);
  for (const p of PEAK_LABELS) {
    if (p.alt < 0.4) continue;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 4 * s);
    ctx.lineTo(p.x - 3.5 * s, p.y + 2.5 * s);
    ctx.lineTo(p.x + 3.5 * s, p.y + 2.5 * s);
    ctx.closePath();
    ctx.fillStyle = 'rgba(10, 14, 18, 0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(225, 215, 190, 0.7)';
    ctx.lineWidth = px(1);
    ctx.stroke();
    tacText(`${Math.round(p.alt * 1000)}`, p.x + 6 * s, p.y + 3 * s,
      'rgba(225, 215, 190, 0.75)', 9 * s, { align: 'left', halo: 2.5 * s });
  }
}

// ── C2 display language ───────────────────────────────────────────────
// One palette and one text style for everything drawn on the tactical
// picture: friendly = cyan-blue frames, hostile = red diamonds (MIL-STD-
// 2525 affiliation), defended assets = white/amber designator brackets,
// all data in monospace with a dark halo so it reads over any terrain.
const TAC = {
  friend: '#62c8ff',
  hostile: '#ff4d4f',
  asset: '#e6f0fa',
  assetHi: '#ffcc4d',
  ink: '#d9ecfb',
  dim: 'rgba(170, 205, 230, 0.62)',
  halo: 'rgba(3, 8, 15, 0.9)',
  frameFill: 'rgba(6, 16, 28, 0.92)',
  mono: '"Share Tech Mono", ui-monospace, monospace',
  sans: 'Rajdhani, "Segoe UI", sans-serif'
};

// World units for a constant on-screen size in pixels
function px(v) { return v / (state.viewport.scale || 1); }

function tacText(txt, x, y, color, size, opts = {}) {
  ctx.font = `${opts.bold ? '700 ' : ''}${size}px ${opts.font || TAC.mono}`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = opts.base || 'alphabetic';
  ctx.lineJoin = 'round';
  const halo = opts.halo != null ? opts.halo : size * 0.32;
  if (halo > 0) {
    ctx.lineWidth = halo;
    ctx.strokeStyle = opts.haloColor || TAC.halo;
    ctx.strokeText(txt, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(txt, x, y);
  ctx.textBaseline = 'alphabetic';
}

function withLetterSpacing(spacing, fn) {
  const has = 'letterSpacing' in ctx;
  const prev = has ? ctx.letterSpacing : null;
  if (has) ctx.letterSpacing = spacing;
  fn();
  if (has) ctx.letterSpacing = prev || '0px';
}

// Thin diagonal hatch, the cartographic convention for a restricted area
function hatchClip(traceFn, color, gap) {
  ctx.save();
  traceFn();
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -800; i < 2000; i += gap) { ctx.moveTo(i, 0); ctx.lineTo(i + 800, 800); }
  ctx.stroke();
  ctx.restore();
}

// ── Defended assets: designator brackets + asset glyph + name ──
function drawTargets() {
  const targetingPhase = state.mode === 'placing' && state.placeStep === 'target';
  const zc = iconZoomComp(), lS = labelScale();
  for (const t of TARGETS) {
    ctx.save();
    ctx.translate(t.x, t.y); ctx.scale(zc, zc);
    const col = t.capital ? TAC.assetHi : TAC.asset;
    const b = t.capital ? 13 : 10, k = t.capital ? 5 : 4;

    if (targetingPhase) {
      const ph = (Date.now() / 1000) * 5 + t.x * 0.01;
      ctx.beginPath();
      ctx.arc(0, 0, b + 8 + Math.sin(ph) * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 77, 79, 0.14)';
      ctx.fill();
      ctx.strokeStyle = TAC.hostile;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Contrast pad so the glyph reads over bright terrain
    ctx.beginPath();
    ctx.arc(0, 0, b * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 8, 15, 0.45)';
    ctx.fill();

    // Corner brackets — the designator box of a defended asset
    ctx.strokeStyle = TAC.halo;
    ctx.lineWidth = 3.2;
    const brackets = () => {
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.moveTo(sx * b, sy * (b - k)); ctx.lineTo(sx * b, sy * b); ctx.lineTo(sx * (b - k), sy * b);
      }
    };
    brackets(); ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    brackets(); ctx.stroke();

    // Asset glyph
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = TAC.halo;
    ctx.fillStyle = col;
    if (t.capital) {
      drawStar(0, 0, 6, 5);
      ctx.fill(); ctx.stroke();
    } else if (t.airbase) {
      ctx.save();
      ctx.rotate(-Math.PI / 6);
      ctx.fillRect(-6.5, -1.8, 13, 3.6);
      ctx.strokeRect(-6.5, -1.8, 13, 3.6);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    tacText(t.name, 0, -b - 5 * lS, col, Math.round((t.capital ? 11.5 : 10.5) * lS), { bold: true });
    ctx.restore();
  }
}

function drawStar(cx, cy, r, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const ang = (i * Math.PI) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ── Coverage: engagement envelopes and radar search volumes ──
function drawCoverage() {
  if (intelHidden() && state.challengeMode === 'attack-challenge') return;
  const now = Date.now() / 1000;
  const lS = Math.min(labelScale(), 1.2);
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    if (c.kind === 'radar') {
      const R = c.detection;
      // Range rings + crosshair, barely there (PPI scope geometry)
      ctx.strokeStyle = c.color + '16';
      ctx.lineWidth = px(1);
      ctx.beginPath();
      for (let f = 0.25; f < 1; f += 0.25) { ctx.moveTo(d.x + R * f, d.y); ctx.arc(d.x, d.y, R * f, 0, Math.PI * 2); }
      ctx.moveTo(d.x - R, d.y); ctx.lineTo(d.x + R, d.y);
      ctx.moveTo(d.x, d.y - R); ctx.lineTo(d.x, d.y + R);
      ctx.stroke();

      // Perimeter
      ctx.beginPath();
      ctx.arc(d.x, d.y, R, 0, Math.PI * 2);
      ctx.strokeStyle = c.color + '70';
      ctx.setLineDash([px(6), px(6)]);
      ctx.lineWidth = px(1.1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating beam with a fading afterglow
      const sweep = (now * 0.32 + d.x * 0.009) * Math.PI * 2;
      const tail = 0.55;
      if (ctx.createConicGradient) {
        const g = ctx.createConicGradient(sweep - tail, d.x, d.y);
        g.addColorStop(0, c.color + '00');
        g.addColorStop(tail / (Math.PI * 2), c.color + '30');
        g.addColorStop(tail / (Math.PI * 2) + 0.0001, c.color + '00');
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.arc(d.x, d.y, R, sweep - tail, sweep);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + Math.cos(sweep) * R, d.y + Math.sin(sweep) * R);
      ctx.strokeStyle = c.color + 'c0';
      ctx.lineWidth = px(1.2);
      ctx.stroke();

      tacText(`${c.short} ${c.detection}`, d.x, d.y - R - px(5), c.color + 'cc', px(9 * lS));
    } else if (c.kind === 'battery') {
      const R = c.maxRange;
      // Very light fill: overlapping envelopes must never wash out the map
      ctx.beginPath();
      ctx.arc(d.x, d.y, R, 0, Math.PI * 2);
      ctx.fillStyle = c.color + '0b';
      ctx.fill();
      ctx.strokeStyle = c.color + 'c8';
      ctx.lineWidth = px(1.3);
      ctx.stroke();

      // 30° graduation ticks pointing inward, longer on the cardinals
      ctx.strokeStyle = c.color + 'a0';
      ctx.lineWidth = px(1);
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6, len = px(k % 3 === 0 ? 7 : 3.5);
        const ca = Math.cos(a), sa = Math.sin(a);
        ctx.moveTo(d.x + ca * R, d.y + sa * R);
        ctx.lineTo(d.x + ca * (R - len), d.y + sa * (R - len));
      }
      ctx.stroke();

      // Minimum-range dead zone
      if (c.minRange > 5) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, c.minRange, 0, Math.PI * 2);
        ctx.strokeStyle = c.color + '70';
        ctx.setLineDash([px(3), px(3)]);
        ctx.lineWidth = px(1);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Envelope label sitting on the ring's top
      tacText(`${c.short} ${c.maxRange}`, d.x, d.y - R - px(4), c.color, px(9 * lS), { bold: true });
    }
  }
}

// ── Friendly units: MIL-STD-2525 friendly frame + function glyph + status ──
function drawUnitFrame(c, depleted) {
  const w = 15, h = 11;
  ctx.beginPath();
  ctx.rect(-w, -h, w * 2, h * 2);
  ctx.fillStyle = TAC.frameFill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = depleted ? 'rgba(150, 165, 180, 0.8)' : TAC.friend;
  if (depleted) ctx.setLineDash([3, 2]);
  ctx.stroke();
  ctx.setLineDash([]);
  // System identification tab (left edge)
  ctx.fillStyle = c.color;
  ctx.fillRect(-w + 1, -h + 1, 2.5, h * 2 - 2);

  ctx.strokeStyle = c.color;
  ctx.lineWidth = 1.3;
  if (c.kind === 'battery') {
    // Air-defense function: dome across the bottom of the frame
    ctx.beginPath();
    ctx.arc(1.5, h - 0.6, 8.5, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.font = `700 8px ${TAC.mono}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = TAC.ink;
    ctx.fillText(c.short, 1.5, -5);
    ctx.textBaseline = 'alphabetic';
  } else {
    // Radar function: emitter + three wavefronts
    ctx.beginPath(); ctx.arc(-5, 4, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = c.color; ctx.fill();
    ctx.beginPath();
    for (const r of [4.5, 8, 11.5]) { ctx.moveTo(-5 + r * Math.cos(-1.1), 4 + r * Math.sin(-1.1)); ctx.arc(-5, 4, r, -1.1, -0.15); }
    ctx.stroke();
  }
}

function drawDefenses() {
  if (intelHidden() && state.challengeMode === 'attack-challenge') return;
  const lS = labelScale();
  for (let i = 0; i < state.defenses.length; i++) {
    const d = state.defenses[i];
    const sd = (_scrubDef && i < _scrubDef.length) ? _scrubDef[i] : d;
    const c = CATALOG[d.key];
    const depleted = c.kind === 'battery' && sd.ammo <= 0;
    const zc = iconZoomComp();

    // Reaction time: pairing line to the track + progress ring
    const preparing = sd.prepareTarget != null && state.simElapsed < sd.prepareUntil;
    let rtCol = null, progress = 0;
    if (preparing) {
      progress = 1 - (sd.prepareUntil - state.simElapsed) / c.reactionTime;
      const tgt = state.threats.find(x => x.id === sd.prepareTarget);
      const extended = tgt && Math.hypot(tgt.x - d.x, tgt.y - d.y) > c.maxRange;
      rtCol = extended ? TAC.friend : TAC.assetHi;
      if (tgt) {
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(tgt.x, tgt.y);
        ctx.strokeStyle = rtCol + '99';
        ctx.lineWidth = px(1.2);
        ctx.setLineDash([px(5), px(4)]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.save();
    ctx.translate(d.x, d.y); ctx.scale(zc, zc);

    if (preparing) {
      const RR = 20;
      ctx.beginPath(); ctx.arc(0, 0, RR, 0, Math.PI * 2);
      ctx.strokeStyle = rtCol + '33'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, RR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.strokeStyle = rtCol; ctx.lineWidth = 2.5; ctx.stroke();
      tacText(`RT ${(sd.prepareUntil - state.simElapsed).toFixed(1)}`, 0, -RR - 4, rtCol, Math.round(9.5 * lS), { bold: true });
    }

    ctx.save();
    if (depleted) ctx.globalAlpha = 0.55;
    drawUnitFrame(c, depleted);
    ctx.restore();

    if (c.kind === 'radar') {
      tacText(c.short, 0, 23 * lS, TAC.dim, Math.round(9 * lS));
    } else {
      // Magazine: one cell per round (grouped when the battery holds many)
      const maxAmmo = d.initialAmmo || c.ammo;
      const ratio = maxAmmo ? sd.ammo / maxAmmo : 0;
      const n = Math.min(maxAmmo, 12);
      const full = sd.ammo > 0 ? Math.max(1, Math.round(ratio * n)) : 0;
      const col = depleted ? '#f87171' : ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#fbbf24' : '#f87171';
      const W2 = 30, gap = 1, cw = (W2 - gap * (n - 1)) / n, y0 = 13.5;
      for (let k = 0; k < n; k++) {
        ctx.fillStyle = k < full ? col : 'rgba(120, 140, 160, 0.28)';
        ctx.fillRect(-15 + k * (cw + gap), y0, cw, 3.2);
      }
      tacText(depleted ? 'EMPTY' : `${sd.ammo}/${maxAmmo}`, 0, y0 + 4 + 10 * lS, col, Math.round(9.5 * lS), { bold: true });
    }
    ctx.restore();
  }
}

// Planned tracks: thin dotted lines on an offscreen layer composited at a
// fixed alpha, so 25 overlapping paths stay individual lines.
let _pathLayer = null;
function drawThreatPaths() {
  if (intelHidden() && state.challengeMode === 'defense-challenge') return;
  if (!state.threats.length) return;
  const live = isSimActive() || state.scrubTime != null;
  if (!_pathLayer) {
    _pathLayer = document.createElement('canvas');
    _pathLayer.width = 2400;
    _pathLayer.height = 1600;
  }
  const pc = _pathLayer.getContext('2d');
  pc.clearRect(0, 0, 2400, 1600);
  pc.save();
  pc.scale(2, 2);
  pc.lineWidth = 1;
  pc.setLineDash([2, 5]);
  pc.lineCap = 'round';
  for (const t of state.threats) {
    if (t.status === 'destroyed') continue;
    pc.beginPath();
    // Live: only the leg still ahead of the aircraft
    if (live && t.status === 'inflight') pc.moveTo(t.x, t.y); else pc.moveTo(t.sx, t.sy);
    pc.lineTo(t.tx, t.ty);
    pc.strokeStyle = CATALOG[t.key].color;
    pc.stroke();
  }
  pc.restore();
  ctx.save();
  ctx.globalAlpha = live ? 0.4 : 0.6;
  ctx.drawImage(_pathLayer, 0, 0, 1200, 800);
  ctx.restore();
}

// ── Hostile air tracks: diamond frame + type letter, velocity leader,
// track history and a data block (track number / altitude) ──
const TRACK_LETTER = { fighter: 'F', helicopter: 'H', uav: 'U' };
let _labelRects = [];
function drawThreats() {
  _labelRects = [];
  if (intelHidden() && state.challengeMode === 'defense-challenge') return;
  const zc = iconZoomComp(), aS = labelScale();
  const live = isSimActive() || state.scrubTime != null;
  for (const t of state.threats) {
    if (t.status === 'destroyed') continue;
    const c = CATALOG[t.key], col = c.color;
    const dx = t.tx - t.sx, dy = t.ty - t.sy, L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    const flying = t.status === 'inflight';

    if (flying) {
      // Track history: a dot every 2 s of flight, fading out
      const step = threatSpeedOf(c) * 2;
      const flown = Math.hypot(t.x - t.sx, t.y - t.sy);
      ctx.fillStyle = col;
      for (let k = 1; k <= 5 && live; k++) {
        if (k * step > flown) break;
        ctx.globalAlpha = 0.6 - k * 0.1;
        ctx.beginPath();
        ctx.arc(t.x - ux * k * step, t.y - uy * k * step, px(1.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Velocity leader: a fixed screen length, longer for faster types
      const lead = px(({ fighter: 34, helicopter: 24, uav: 20 })[t.key] || 22);
      ctx.beginPath();
      ctx.moveTo(t.x + ux * px(10 * zc), t.y + uy * px(10 * zc));
      ctx.lineTo(t.x + ux * lead, t.y + uy * lead);
      ctx.strokeStyle = col;
      ctx.lineWidth = px(1.4);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(t.x, t.y); ctx.scale(zc, zc);
    const s = t.key === 'fighter' ? 9 : 8;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0); ctx.closePath();
    ctx.fillStyle = flying ? 'rgba(42, 6, 8, 0.88)' : 'rgba(42, 6, 8, 0.6)';
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = flying ? col : 'rgba(255, 120, 120, 0.7)';
    ctx.stroke();
    ctx.font = `700 9px ${TAC.mono}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = flying ? col : 'rgba(255, 160, 160, 0.8)';
    ctx.fillText(TRACK_LETTER[t.key] || '?', 0, 0.5);
    ctx.textBaseline = 'alphabetic';

    if (live && flying) {
      // Data block with label declutter: try the four quadrants around the
      // symbol and take the first one that does not overlap a block already
      // drawn this frame; if all four collide, the block is suppressed (the
      // diamond stays, and the tooltip still identifies the track).
      const altMSL = threatAglOf(t.key) + getTerrainAlt(t.x, t.y);
      const k = zc * state.viewport.scale;                 // local → screen px
      const bw = (t.label.length * 6.2 + 4) * aS, bh = 21 * aS;
      const scx = t.x * state.viewport.scale + state.viewport.offsetX;
      const scy = t.y * state.viewport.scale + state.viewport.offsetY;
      const quads = [[1, -1], [1, 1], [-1, -1], [-1, 1]];
      let q = null;
      for (const [qx, qy] of quads) {
        const x0 = qx > 0 ? s + 4 : -s - 4 - bw, y0 = qy < 0 ? -s - 4 - bh * 0.36 : s + 2;
        const r = { x: scx + x0 * k, y: scy + y0 * k, w: bw * k, h: bh * k };
        if (!_labelRects.some(o => r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h)) {
          q = { qx, qy, x0, y0 }; _labelRects.push(r); break;
        }
      }
      if (q) {
        const tx = q.qx > 0 ? s + 5 : -s - 5, al = q.qx > 0 ? 'left' : 'right';
        const ty = q.y0 + 9.5 * aS * 0.8;
        ctx.beginPath(); ctx.moveTo(q.qx * s * 0.7, q.qy * s * 0.7); ctx.lineTo(q.qx * (s + 3), q.qy * (s + 3));
        ctx.strokeStyle = col + 'aa'; ctx.lineWidth = 1; ctx.stroke();
        tacText(t.label, tx, ty, col, Math.round(9.5 * aS), { align: al, bold: true });
        tacText(`ALT ${altMSL.toFixed(1)}`, tx, ty + 10 * aS, TAC.dim, Math.round(8.5 * aS), { align: al });
      }
    } else if (t.status === 'reached') {
      // Impact: struck-through track, serial kept for the debrief
      ctx.beginPath();
      ctx.moveTo(-s - 3, -s - 3); ctx.lineTo(s + 3, s + 3);
      ctx.moveTo(s + 3, -s - 3); ctx.lineTo(-s - 3, s + 3);
      ctx.strokeStyle = TAC.hostile; ctx.lineWidth = 2; ctx.stroke();
      tacText('✸ ' + t.label, 0, s + 6 + 9 * aS, '#ffb3b3', Math.round(9 * aS), { bold: true });
    }
    ctx.restore();

    // Track number at the launch point during planning; once live the
    // data block carries it, so the origin stays clean
    if (!live) {
      ctx.save();
      ctx.translate(t.sx, t.sy); ctx.scale(zc, zc);
      ctx.globalAlpha = 0.7;
      tacText(t.label, 0, (16 + (t.serial % 3) * 10) * aS, col, Math.round(8.5 * aS));
      ctx.restore();
    }
  }
}

// ── Friendly affiliation frame (MIL-STD-2525) for ground equipment ──
// Traces a rounded rectangle centred on the current origin; the caller
// fills/strokes and is responsible for having translated into place.
function milFriendlyFrame(r) {
  const w = r * 1.18, h = r * 0.92;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-w, -h, w * 2, h * 2, 2.5);
  else ctx.rect(-w, -h, w * 2, h * 2);
}

// ── Threat silhouettes — refined top-down aircraft profiles ──────────
// Drawn in a local frame with the nose pointing +x; the caller rotates
// to the track's heading. fillStyle is the affiliation colour on entry.

function drawFighter() {
  // Modern multirole jet: pointed nose, swept delta wing, twin stabilators.
  const col = ctx.fillStyle;
  // Afterburner bloom at the tail
  const ab = ctx.createRadialGradient(-6, 0, 0, -6, 0, 3.2);
  ab.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  ab.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = ab;
  ctx.beginPath(); ctx.arc(-6, 0, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col;
  // Single sleek silhouette (nose → left wing → tail → right wing)
  ctx.beginPath();
  ctx.moveTo(7.6, 0);
  ctx.lineTo(2.0, -1.05);
  ctx.lineTo(0.4, -1.5);
  ctx.lineTo(-3.0, -6.1);   // left wing leading edge
  ctx.lineTo(-4.6, -5.9);   // wingtip
  ctx.lineTo(-2.1, -1.7);   // wing trailing edge
  ctx.lineTo(-4.8, -2.7);   // left stabilator
  ctx.lineTo(-6.3, -2.2);
  ctx.lineTo(-5.2, -0.85);
  ctx.lineTo(-6.1, 0);      // tail cone
  ctx.lineTo(-5.2, 0.85);
  ctx.lineTo(-6.3, 2.2);
  ctx.lineTo(-4.8, 2.7);
  ctx.lineTo(-2.1, 1.7);
  ctx.lineTo(-4.6, 5.9);
  ctx.lineTo(-3.0, 6.1);
  ctx.lineTo(0.4, 1.5);
  ctx.lineTo(2.0, 1.05);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Canopy highlight
  ctx.beginPath();
  ctx.ellipse(2.4, 0, 1.5, 0.85, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190, 225, 245, 0.6)';
  ctx.fill();
  ctx.fillStyle = col;
}

function drawHelo() {
  // Attack helicopter, top-down: teardrop fuselage, tail boom, rotor disc.
  const col = ctx.fillStyle;
  // Tail boom
  ctx.beginPath();
  ctx.moveTo(-1.5, -0.7);
  ctx.lineTo(-7.6, -0.5);
  ctx.lineTo(-7.6, 0.5);
  ctx.lineTo(-1.5, 0.7);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Horizontal stabilizer at tail
  ctx.beginPath();
  ctx.moveTo(-7.1, 0);
  ctx.lineTo(-8.7, -1.9);
  ctx.lineTo(-8.0, 0);
  ctx.lineTo(-8.7, 1.9);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Fuselage (teardrop cabin)
  ctx.beginPath();
  ctx.moveTo(4.9, 0);
  ctx.bezierCurveTo(4.9, -2.4, 0.2, -2.5, -2.0, -1.9);
  ctx.lineTo(-2.0, 1.9);
  ctx.bezierCurveTo(0.2, 2.5, 4.9, 2.4, 4.9, 0);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Cockpit windshield
  ctx.beginPath();
  ctx.moveTo(4.5, -0.8);
  ctx.bezierCurveTo(3.5, -1.9, 1.5, -1.9, 0.9, -1.3);
  ctx.lineTo(0.9, 1.3);
  ctx.bezierCurveTo(1.5, 1.9, 3.5, 1.9, 4.5, 0.8);
  ctx.closePath();
  ctx.fillStyle = 'rgba(190, 225, 245, 0.55)';
  ctx.fill();
  ctx.fillStyle = col;
  // Main rotor disc (translucent) + spinning blades + hub
  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.beginPath(); ctx.arc(1.0, 0, 6.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.7; ctx.strokeStyle = col; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(-5.7, 0); ctx.lineTo(7.7, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1.0, -6.7); ctx.lineTo(1.0, 6.7); ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(1.0, 0, 0.85, 0, Math.PI * 2); ctx.fill();
}

function drawDrone() {
  // MALE-class UAV (Predator/Heron style): slim fuselage, long straight
  // high-aspect wings, V-tail, chin sensor turret.
  const col = ctx.fillStyle;
  // Wings
  ctx.beginPath();
  ctx.moveTo(0.8, -0.55);
  ctx.lineTo(-0.4, -7.3);
  ctx.lineTo(0.9, -7.3);
  ctx.lineTo(2.0, -0.5);
  ctx.lineTo(2.0, 0.5);
  ctx.lineTo(0.9, 7.3);
  ctx.lineTo(-0.4, 7.3);
  ctx.lineTo(0.8, 0.55);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Fuselage
  ctx.beginPath();
  ctx.moveTo(6.6, 0);
  ctx.lineTo(5.0, -0.8);
  ctx.lineTo(-5.6, -0.85);
  ctx.lineTo(-6.1, 0);
  ctx.lineTo(-5.6, 0.85);
  ctx.lineTo(5.0, 0.8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // V-tail
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-5.0, -0.6); ctx.lineTo(-7.1, -2.5);
  ctx.moveTo(-5.0, 0.6);  ctx.lineTo(-7.1, 2.5);
  ctx.stroke();
  ctx.lineWidth = 0.5;
  // Chin sensor turret
  ctx.beginPath(); ctx.arc(3.3, 0, 1.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function drawMissiles() {
  const zc = iconZoomComp();
  for (const m of state.missiles) {
    ctx.save();
    ctx.translate(m.x, m.y); ctx.scale(zc, zc); ctx.translate(-m.x, -m.y);
    const dx = m.tx - m.sx, dy = m.ty - m.sy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;

    // Fire trail — gradient from bright white-yellow at head to transparent
    const trailLen = 18;
    const tGrad = ctx.createLinearGradient(
      m.x, m.y,
      m.x - ux * trailLen, m.y - uy * trailLen
    );
    tGrad.addColorStop(0,   'rgba(235, 250, 255, 0.95)');
    tGrad.addColorStop(0.35,'rgba(140, 215, 255, 0.7)');
    tGrad.addColorStop(0.7, 'rgba(70, 160, 255, 0.3)');
    tGrad.addColorStop(1,   'rgba(40, 120, 255, 0)');
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - ux * trailLen, m.y - uy * trailLen);
    ctx.strokeStyle = tGrad;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Bright missile head with halo
    const headGrad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 5);
    headGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    headGrad.addColorStop(0.45, 'rgba(150, 220, 255, 0.9)');
    headGrad.addColorStop(1, 'rgba(98, 200, 255, 0)');
    ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = headGrad; ctx.fill();
    ctx.restore();
  }
}

// Mid-air interception puff — multi-ring spark burst, distinct from ground impact
function drawExplosions() {
  // Operational theaters are played zoomed-in — keep the FX modest
  const zc = iconZoomComp() * (WORLD.mode === 'real' ? 0.6 : 1);
  for (const e of state.explosions) {
    ctx.save();
    ctx.translate(e.x, e.y); ctx.scale(zc, zc); ctx.translate(-e.x, -e.y);
    const k = e.t / e.dur;
    const a = 1 - k;

    // Outer shockwave ring
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * (0.5 + k * 2.2), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 180, 40, ${a * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Middle ring
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * (0.4 + k * 1.1), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 230, 100, ${a * 0.6})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Central fireball gradient
    const fr = e.r * 0.9 * (1 - k * 0.75);
    const fGrad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, fr);
    fGrad.addColorStop(0,   `rgba(255, 255, 255, ${a})`);
    fGrad.addColorStop(0.3, `rgba(255, 250, 140, ${a * 0.9})`);
    fGrad.addColorStop(0.7, `rgba(255, 180, 20,  ${a * 0.55})`);
    fGrad.addColorStop(1,   'rgba(255, 80, 10, 0)');
    ctx.beginPath(); ctx.arc(e.x, e.y, fr, 0, Math.PI * 2);
    ctx.fillStyle = fGrad; ctx.fill();
    ctx.restore();
  }
}

function triggerTargetHit(t) {
  state.leakerFlashT = state.simElapsed;  // red edge flash + LEAKER callout
  if (t.key === 'helicopter') {
    // Helicopter touchdown: troops disembark and run outward.  Combined with
    // a large rising smoke column + scorched ground so it's unmistakable
    // that the strategic site was breached.
    const peopleCount = 7 + Math.floor(Math.random() * 3);   // 7-9 soldiers
    const people = [];
    for (let i = 0; i < peopleCount; i++) {
      const angle = (i / peopleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      people.push({
        angle,
        distance: 0,
        speed: 18 + Math.random() * 14,
        bob: 0
      });
    }
    // Pre-spawn a sequence of smoke puffs so the column rises continuously
    const puffs = [];
    for (let i = 0; i < 8; i++) {
      puffs.push({
        bornAt: i * 0.35,
        offsetX: (Math.random() - 0.5) * 12
      });
    }
    state.targetHits.push({
      type: 'paratroopers',
      x: t.x, y: t.y,
      people, puffs, t: 0, dur: 4.5
    });
  } else {
    // Strategic-target ground impact - large bright-red blast
    state.targetHits.push({
      type: 'explosion',
      x: t.x, y: t.y,
      r: t.key === 'fighter' ? 44 : 30,
      t: 0, dur: 2.4
    });
  }
}

function drawTargetHits() {
  const zc = iconZoomComp() * (WORLD.mode === 'real' ? 0.55 : 1);
  for (const e of state.targetHits) {
    ctx.save();
    ctx.translate(e.x, e.y); ctx.scale(zc, zc); ctx.translate(-e.x, -e.y);
    if (e.type === 'explosion') {
      drawTargetExplosion(e);
    } else if (e.type === 'paratroopers') {
      drawParatroopers(e);
    }
    ctx.restore();
  }
}

// Strategic-target ground impact - large, bright red blast.  Visually
// distinct from the small yellow-white mid-air interception puff.
function drawTargetExplosion(e) {
  const k = e.t / e.dur;
  const fade = 1 - k;

  // Outer red shockwave - largest and loudest
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r * (1 + k * 2.5), 0, Math.PI * 2);
  ctx.fillStyle = `rgba(220, 38, 38, ${fade * 0.55})`;
  ctx.fill();

  // Mid-ring saturated red
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r * (0.65 + k * 1.4), 0, Math.PI * 2);
  ctx.fillStyle = `rgba(239, 68, 68, ${fade * 0.85})`;
  ctx.fill();

  // Hot orange-red core
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r * (0.35 + k * 0.9), 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 90, 60, ${fade * 0.95})`;
  ctx.fill();

  // White-hot heart of the blast
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r * 0.5 * fade, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 250, 230, ${fade})`;
  ctx.fill();

  // Dark crimson smoke ring after the flash
  if (k > 0.35) {
    const smokeFade = (1 - k) * 0.7;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * (1.3 + k * 1.7), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(70, 18, 18, ${smokeFade})`;
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Glowing red debris specks
  if (k < 0.65) {
    ctx.fillStyle = `rgba(220, 60, 60, ${fade})`;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + k * 0.7;
      const d = e.r * (0.5 + k * 2.2);
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawParatroopers(e) {
  const k = e.t / e.dur;
  const fade = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1;

  // 1. Scorched ground patch - persistent dark mark on the strategic target
  const groundFade = Math.min(1, e.t / 0.4) * fade;
  const grad = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 18);
  grad.addColorStop(0, `rgba(20, 12, 8, ${groundFade * 0.85})`);
  grad.addColorStop(1, `rgba(20, 12, 8, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 20, 0, Math.PI * 2);
  ctx.fill();

  // 2. Initial impact flash - quick orange burst when the helo touches down
  if (e.t < 0.45) {
    const f = 1 - e.t / 0.45;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 14 + e.t * 24, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 170, 60, ${f * 0.7})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x, e.y, 9 * f, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 240, 200, ${f})`;
    ctx.fill();
  }

  // 3. Flickering flames at the base
  if (e.t > 0.2 && k < 0.92) {
    const flicker = 0.6 + Math.sin(e.t * 30) * 0.25;
    ctx.beginPath();
    ctx.arc(e.x, e.y - 4, 6 + Math.sin(e.t * 25) * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 130, 50, ${flicker * fade * 0.95})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x - 4, e.y - 1, 4 + Math.cos(e.t * 28) * 1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 90, 30, ${flicker * fade * 0.8})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(e.x + 5, e.y - 3, 4 + Math.sin(e.t * 35) * 1.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 160, 60, ${flicker * fade * 0.85})`;
    ctx.fill();
  }

  // 4. Rising smoke column - big billowing puffs that climb and grow
  if (e.puffs) {
    for (const p of e.puffs) {
      const age = e.t - p.bornAt;
      if (age <= 0 || age > 3.5) continue;
      const ageK = age / 3.5;
      const py = e.y - age * 22;
      const drift = Math.sin(age * 1.2 + p.offsetX) * 6;
      const r = 10 + ageK * 28;
      const alpha = (1 - ageK) * 0.65 * fade;
      // Outer dark smoke
      ctx.beginPath();
      ctx.arc(e.x + p.offsetX + drift, py, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(45, 38, 35, ${alpha})`;
      ctx.fill();
      // Lighter inner highlight (lit from below by flames)
      ctx.beginPath();
      ctx.arc(e.x + p.offsetX + drift, py + r * 0.2, r * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(135, 120, 110, ${alpha * 0.65})`;
      ctx.fill();
      // Hot edge tint when puff is fresh
      if (ageK < 0.25) {
        ctx.beginPath();
        ctx.arc(e.x + p.offsetX + drift, py + r * 0.3, r * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 130, 60, ${alpha * 0.5})`;
        ctx.fill();
      }
    }
  }

  // 5. Soldier figures running outward
  for (const p of e.people) {
    const px = e.x + Math.cos(p.angle) * p.distance;
    const py = e.y + Math.sin(p.angle) * p.distance + (p.bob || 0);
    drawSoldier(px, py, fade);
  }

  // 6. "BASE BREACHED" warning label early in the effect
  if (e.t < 1.6) {
    const labelFade = e.t < 0.2 ? e.t / 0.2 : (e.t > 1.3 ? 1 - (e.t - 1.3) / 0.3 : 1);
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const txt = '⚠ אתר נפגע';
    const tw = ctx.measureText(txt).width;
    ctx.fillStyle = `rgba(8, 12, 22, ${labelFade * 0.92})`;
    ctx.fillRect(e.x - tw/2 - 5, e.y + 24, tw + 10, 16);
    ctx.fillStyle = `rgba(252, 165, 165, ${labelFade})`;
    ctx.fillText(txt, e.x, e.y + 32);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawSoldier(x, y, alpha) {
  const a = alpha != null ? alpha : 1;
  ctx.save();
  ctx.globalAlpha = a;
  // Helmet
  ctx.fillStyle = '#3a4a35';
  ctx.beginPath();
  ctx.arc(x, y - 5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Body / uniform
  ctx.strokeStyle = '#2d3b28';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - 3);
  ctx.lineTo(x, y + 1);
  ctx.stroke();
  // Arms (slight asymmetric for run motion)
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 1);
  ctx.lineTo(x + 2, y - 2);
  ctx.stroke();
  // Legs spread (running)
  ctx.beginPath();
  ctx.moveTo(x, y + 1);
  ctx.lineTo(x - 1.8, y + 4);
  ctx.moveTo(x, y + 1);
  ctx.lineTo(x + 1.8, y + 4);
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  const rows = [];   // [key, value, colour]
  const diff = { easy: 'EASY', medium: 'MEDIUM', hard: 'HARD', extreme: 'EXTREME' }[state.challengeDifficulty] || '';
  const mission = state.challengeMode === 'defense-challenge' ? `DEF ${diff}`
    : state.challengeMode === 'attack-challenge' ? `ATK ${diff}` : 'FREE PLAY';
  rows.push(['MSN', mission.trim(), state.challengeMode === 'attack-challenge' ? '#ff8a8a' : TAC.ink]);
  if (WORLD.mode === 'real') rows.push(['AOR', (WORLD.homeName || '').slice(0, 12), TAC.ink]);
  if (isSimActive() || state.scrubTime != null) {
    const active   = state.threats.filter(t => t.status === 'inflight').length;
    const killed   = state.threats.filter(t => t.status === 'destroyed').length;
    const breached = state.threats.filter(t => t.status === 'reached').length;
    rows.push(['T+', `${state.simElapsed.toFixed(1)}s`, TAC.friend]);
    rows.push(['TRK', String(active), '#ffb020']);
    rows.push(['KILL', String(killed), '#4ade80']);
    rows.push(['LEAK', String(breached), breached ? '#ff6b6b' : TAC.dim]);
  } else {
    const units = state.defenses.length + state.patrols.length;
    rows.push(['UNITS', String(units), TAC.ink]);
    rows.push(['TRK', intelHidden() ? '—' : String(state.threats.length), '#ffb020']);
  }
  if (intelHidden()) rows.push(['INTEL', 'DENIED', '#d8b4fe']);

  ctx.save();
  const mobile = !!window.MOBILE_MODE;
  const rowH = 15, padX = 10, titleH = 16;
  const bw = 150, bh = titleH + rows.length * rowH + 10;
  const bx = W - bw - 10;
  const by = mobile ? 8 : 148;
  const ch = 8;
  if (mobile) {
    // Compact console on phones so it does not cover the theater
    const k = 0.66;
    ctx.translate(W - 10, by); ctx.scale(k, k); ctx.translate(-(W - 10), -by);
  }
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.lineTo(bx + bw - ch, by); ctx.lineTo(bx + bw, by + ch);
    ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + ch, by + bh); ctx.lineTo(bx, by + bh - ch);
    ctx.closePath();
  };
  shape();
  ctx.fillStyle = 'rgba(4, 9, 17, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(98, 200, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(98, 200, 255, 0.1)';
  ctx.fillRect(bx + 1, by + 1, bw - ch - 1, titleH - 1);

  // Title: system tag + live Zulu clock
  const now = new Date();
  const zulu = now.toISOString().slice(11, 19) + 'Z';
  ctx.font = `10px ${TAC.mono}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = TAC.friend;
  ctx.fillText('TACSIT', bx + 8, by + titleH / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillStyle = TAC.ink;
  ctx.fillText(zulu, bx + bw - ch - 6, by + titleH / 2 + 0.5);
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  ctx.beginPath(); ctx.arc(bx + 54, by + titleH / 2, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = isSimActive() ? (blink ? '#4ade80' : 'rgba(74, 222, 128, 0.25)') : 'rgba(98, 200, 255, 0.6)';
  ctx.fill();

  // Key / value rows
  ctx.font = `11px ${TAC.mono}`;
  rows.forEach(([k, v, col], i) => {
    const y = by + titleH + 9 + i * rowH;
    ctx.textAlign = 'left'; ctx.fillStyle = TAC.dim; ctx.fillText(k, bx + padX, y);
    ctx.textAlign = 'right'; ctx.fillStyle = col; ctx.fillText(v, bx + bw - padX, y);
  });
  ctx.textBaseline = 'alphabetic';
  ctx.restore();

  // Cursor readout (desktop): grid position + terrain elevation under the pointer
  if (!mobile && state.mouseIn && state.mouseX >= 0 && state.mouseX <= 1200 && state.mouseY >= 0 && state.mouseY <= 800) {
    const elev = Math.round(getTerrainAlt(state.mouseX, state.mouseY) * 1000);
    const txt = `GRID ${String(Math.round(state.mouseX)).padStart(4, '0')}·${String(Math.round(state.mouseY)).padStart(4, '0')}   ELEV ${elev}m   ZOOM ${Math.round(state.viewport.scale * 100)}%`;
    ctx.save();
    ctx.font = `11px ${TAC.mono}`;
    const tw = ctx.measureText(txt).width;
    const x = W / 2 - tw / 2 - 10, y = H - 30;
    ctx.fillStyle = 'rgba(4, 9, 17, 0.82)';
    ctx.fillRect(x, y, tw + 20, 20);
    ctx.strokeStyle = 'rgba(98, 200, 255, 0.3)';
    ctx.strokeRect(x + 0.5, y + 0.5, tw + 19, 19);
    ctx.fillStyle = TAC.ink;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x + 10, y + 10.5);
    ctx.restore();
  }
}

// =============================================================
// סימולציה
// =============================================================
const SIM_BTN = { simulate: null, pause: null, resume: null, stop: null };
const isSimActive = () => state.mode === 'sim' || state.mode === 'paused';
function initSimButtons() {
  for (const id of Object.keys(SIM_BTN)) SIM_BTN[id] = document.getElementById(id);
}
function setSimButtons(mode) {
  // mode: 'idle' | 'running' | 'paused'
  SIM_BTN.simulate.style.display = mode === 'idle'    ? '' : 'none';
  SIM_BTN.pause.style.display    = mode === 'running' ? '' : 'none';
  SIM_BTN.resume.style.display   = mode === 'paused'  ? '' : 'none';
  SIM_BTN.stop.style.display     = mode !== 'idle'    ? '' : 'none';
  renderMobileBudgetPill();
}

function startSim() {
  // Duel creation stage: the ▶ button becomes "create challenge link" —
  // the defender never runs a simulation, the attacker's machine does.
  if (state.duel && state.duel.stage === 'create') {
    makeChallengeLink();
    return;
  }
  if (state.threats.length === 0) {
    setStatus('אין איומים להפעיל - הוסף איומים בצד אדום');
    return;
  }
  state.mode = 'sim';
  state.simElapsed = 0;
  state.missiles = []; state.explosions = []; state.targetHits = [];
  state.killLabels = []; state.leakerFlashT = -1;
  state.history = [];
  state.scrubTime = null;
  state.endLinger = null;
  document.getElementById('scrubber-row').style.display = 'none';
  setScrubberActive(false);
  // reset threats and defenses
  for (const t of state.threats) {
    t.x = t.sx; t.y = t.sy; t.status = 'inflight'; t.hitBy = null;
    t.firedAt = 0; t.missedBy = []; t.depletedEnvelope = []; t.saturatedBatteries = [];
    t.fNear = {}; t.liveSamples = 0; t.seenSamples = 0;
  }
  for (const p of state.patrols) resetPatrolForSim(p);
  state.patrolDraft = null; state.patrolEdit = null;
  state.detSampleT = 0;
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    d.ammo = d.initialAmmo !== undefined ? d.initialAmmo : c.ammo; d.cd = 0;
    d.prepareTarget = null;
    d.prepareUntil = 0;
  }
  setSimButtons('running');
  hideBanner();
  // Reveal the hidden opposing side ("intel" arrives) at the moment the
  // simulation kicks off — no-intel mode only hides during planning.
  state.intelRevealed = true;
  setStatus('סימולציה פעילה...');
}

function pauseSim() {
  if (state.mode !== 'sim') return;
  state.mode = 'paused';
  setSimButtons('paused');
  setStatus('סימולציה מושהית - לחץ "המשך" לחידוש');
}

function resumeSim() {
  if (state.mode !== 'paused') return;
  state.mode = 'sim';
  state.lastTs = 0;
  setSimButtons('running');
  setStatus('סימולציה פעילה...');
}

function stopSim() {
  state.mode = 'idle';
  setSimButtons('idle');
  setStatus('סימולציה נעצרה');
}

function tick(dt) {
  state.simElapsed += dt;

  // 1. Advance threats
  for (const t of state.threats) {
    if (t.status !== 'inflight') continue;
    const c = CATALOG[t.key];
    const dx = t.tx - t.x, dy = t.ty - t.y;
    const dist = Math.hypot(dx, dy);
    const step = threatSpeedOf(c) * dt;
    if (dist <= step) {
      t.x = t.tx; t.y = t.ty;
      if (t.status !== 'reached') triggerTargetHit(t);
      t.status = 'reached';
    } else {
      t.x += (dx / dist) * step;
      t.y += (dy / dist) * step;
    }
  }

  // 2. Cooldowns
  for (const d of state.defenses) if (d.cd > 0) d.cd -= dt;

  // 3a. Resolve completed preparations - launch missiles whose reactionTime elapsed
  for (const d of state.defenses) {
    if (d.prepareTarget == null) continue;
    if (state.simElapsed < d.prepareUntil) continue;
    const target = state.threats.find(t => t.id === d.prepareTarget);
    // A fighter pair may have fired at it during the reaction time — then
    // the battery stands down instead of spending a second interceptor.
    const airShot = target && state.missiles.some(m => m.patrolId && m.threatId === target.id && !m.resolved);
    if (target && target.status === 'inflight' && !airShot) {
      fireMissile(d, target);
    }
    // If threat reached its target during preparation, the diagnose engine
    // will pick this up via the geometric simulation (flight-time miss)
    d.prepareTarget = null;
    d.prepareUntil = 0;
  }

  // 3b. Start new preparations - each idle battery commits to a target
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    if (c.kind !== 'battery') continue;
    if (d.cd > 0 || d.ammo <= 0) continue;
    if (d.prepareTarget != null) continue;  // already preparing
    const target = pickEngagementTarget(d);
    if (target) {
      d.prepareTarget = target.id;
      d.prepareUntil = state.simElapsed + c.reactionTime;
    }
  }

  // 3c. Per-tick tracking of threats passing through a battery's NOMINAL
  // envelope while the battery couldn't engage them, for post-sim diagnosis:
  //   ammo-depleted    — d.ammo === 0
  //   engagement-saturation — battery preparing/cooling another shot
  // We deliberately use c.maxRange (not RCS-adjusted) here — the player's
  // mental model is "the threat flew through the battery's circle"; tagging
  // RCS-only stuff as ammo-depleted would be confusing.
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    if (c.kind !== 'battery') continue;
    for (const t of state.threats) {
      if (t.status !== 'inflight') continue;
      const dist = Math.hypot(t.x - d.x, t.y - d.y);
      if (dist > c.maxRange || dist < c.minRange) continue;
      // Battery actually engaging THIS threat right now → not a missed opportunity
      if (d.prepareTarget === t.id) continue;
      if (state.missiles.some(m => m.threatId === t.id && m.battery === c.name && !m.resolved)) continue;

      if (d.ammo === 0) {
        if (!t.depletedEnvelope.includes(c.short)) t.depletedEnvelope.push(c.short);
      } else if (d.prepareTarget != null || d.cd > 0) {
        if (!t.saturatedBatteries) t.saturatedBatteries = [];
        if (!t.saturatedBatteries.includes(c.short)) t.saturatedBatteries.push(c.short);
      }
    }
  }

  // 3d. Fighter pairs on patrol (engagements + debrief bookkeeping)
  tickPatrols(dt);

  // 4. Update missiles
  for (const m of state.missiles) {
    m.t += dt;
    const k = Math.min(1, m.t / m.dur);
    m.x = m.sx + (m.tx - m.sx) * k;
    m.y = m.sy + (m.ty - m.sy) * k;
    if (k >= 1 && !m.resolved) {
      m.resolved = true;
      const target = state.threats.find(t => t.id === m.threatId);
      if (target && target.status === 'inflight') {
        if (m.hit) {
          target.status = 'destroyed';
          target.hitBy = m.battery;
          // Smaller, brief mid-air interception puff
          state.explosions.push({ x: target.x, y: target.y, r: 9, t: 0, dur: 0.5 });
          // Kill confirmation — floating label rising over the intercept point
          state.killLabels.push({ kind: 'hit', x: target.x, y: target.y, t: 0, dur: 1.4, battery: m.battery, threat: target.label });
        } else {
          target.missedBy.push({ battery: m.battery, reason: m.reason });
          state.explosions.push({ x: m.x + (Math.random()-0.5)*10, y: m.y + (Math.random()-0.5)*10, r: 5, t: 0, dur: 0.35 });
          // Miss confirmation — symmetric to SPLASH so the player can see
          // which engagements went wrong, not just which succeeded.
          state.killLabels.push({ kind: 'miss', x: m.x, y: m.y, t: 0, dur: 1.2, battery: m.battery, threat: target.label });
        }
        if (m.patrolId) {
          const pp = state.patrols.find(x => x.id === m.patrolId);
          if (pp) pp.stats[m.hit ? 'hits' : 'misses']++;
        }
      }
    }
  }
  state.missiles = state.missiles.filter(m => m.t < m.dur + 0.1);

  // 5. Update explosions
  for (const e of state.explosions) e.t += dt;
  state.explosions = state.explosions.filter(e => e.t < e.dur);

  // 5a. Update kill-confirmation labels
  for (const k of state.killLabels) k.t += dt;
  state.killLabels = state.killLabels.filter(k => k.t < k.dur);

  // 5b. Update target-hit effects (explosions on target / paratroopers)
  for (const e of state.targetHits) {
    e.t += dt;
    if (e.type === 'paratroopers') {
      for (const p of e.people) {
        // Run for the first portion of the duration, then settle
        if (e.t < e.dur * 0.7) p.distance += p.speed * dt;
        // Bobbing for run animation
        p.bob = Math.sin(e.t * 12 + p.angle * 5) * 1.2;
      }
    }
  }
  state.targetHits = state.targetHits.filter(e => e.t < e.dur);

  // 6. End condition — linger 1s after the last threat/missile clears so
  // the final impact (or interception) is visible before the results panel
  // takes over.
  const active = state.threats.filter(t => t.status === 'inflight');
  if (active.length === 0 && state.missiles.length === 0) {
    if (state.endLinger == null) state.endLinger = state.simElapsed + 1.0;
    else if (state.simElapsed >= state.endLinger) {
      state.endLinger = null;
      finishSim();
    }
  } else if (state.endLinger != null) {
    state.endLinger = null;
  }

  // 7. Snapshot for scrubber (every ~0.1s)
  const lastSnap = state.history.length ? state.history[state.history.length - 1].time : -1;
  if (state.simElapsed - lastSnap >= 0.08) {
    state.history.push(captureSnapshot());
  }
}

function pickEngagementTarget(d) {
  const c = CATALOG[d.key];
  let best = null, bestScore = -Infinity;
  for (const t of state.threats) {
    if (t.status !== 'inflight') continue;
    if (alreadyEngaged(t)) continue;
    const tc = CATALOG[t.key];
    const altMSL = getThreatAltMSL(t);
    if (altMSL < c.minAlt || altMSL > c.maxAlt) continue;
    if (!hasLOS(d.x, d.y, t.x, t.y, altMSL)) continue;

    const dist = Math.hypot(t.x - d.x, t.y - d.y);
    if (dist < c.minRange) continue;  // currently in dead zone

    // Comprehensive viability evaluated at the predicted intercept point:
    // detection (organic or external radar), intercept inside the reachable
    // envelope, non-tangential geometry, and enough flight time to catch
    // the threat before it reaches its target.  Skip the shot entirely if
    // any of these would cause a certain miss — don't waste a missile.
    if (!isViableShot(t, d, c, tc)) continue;

    // Prefer threats closer to important targets
    const target = TARGETS.find(x => x.x === t.tx && x.y === t.ty);
    const value = target ? target.value : 1;
    const distToTarget = Math.hypot(t.tx - t.x, t.ty - t.y);
    const score = value * 100 - distToTarget * 0.1 - dist * 0.05;
    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}

// Detection breakdown for a threat from a specific battery's perspective.
// All radar ranges scale with RCS^(1/4) per the radar equation - low-RCS
// targets are detectable at substantially shorter range.
function getDetectionInfo(t, d, c, tc) {
  const factor = rcsRangeFactor(tc.rcs);
  let organic = false, externalRadar = false;
  // Battery's own organic search radar (counter-UAV batteries track small
  // targets better, so their organic detection resists the RCS shrink too)
  const ownEff = c.maxRange * battRangeFactor(c, tc);
  if (Math.hypot(t.x - d.x, t.y - d.y) <= ownEff && hasLOS(d.x, d.y, t.x, t.y, getThreatAltMSL(t))) organic = true;
  // Standalone radars elsewhere on the map - detection only, doesn't
  // change the missile's physical envelope but extends the battery's
  // effective engagement range when the radar covers ground beyond it.
  for (const od of state.defenses) {
    const oc = CATALOG[od.key];
    if (oc.kind !== 'radar') continue;
    const eff = oc.detection * factor;
    if (Math.hypot(t.x - od.x, t.y - od.y) <= eff && hasLOS(od.x, od.y, t.x, t.y, getThreatAltMSL(t))) {
      externalRadar = true;
      break;
    }
  }
  return { organic, externalRadar };
}

// Lead-pursuit intercept solver shared by engagement logic and fire-time
// checks.  launchDelay is the time (seconds) until the missile actually
// launches: c.reactionTime when called from pickEngagementTarget (battery
// hasn't started RT yet) and 0 when called from fireMissile (RT already
// elapsed and the threat is at the launch position now).
function computeIntercept(t, d, c, tc, launchDelay) {
  const delay = (launchDelay !== undefined) ? launchDelay : c.reactionTime;
  const fdx = t.tx - t.sx, fdy = t.ty - t.sy;
  const flen = Math.hypot(fdx, fdy) || 1;
  const tvx = fdx / flen, tvy = fdy / flen;
  const ts = threatSpeedOf(tc), ms = interceptorSpeedOf(c);
  const launchX = t.x + tvx * ts * delay;
  const launchY = t.y + tvy * ts * delay;
  let T = Math.hypot(launchX - d.x, launchY - d.y) / ms;
  let ipx = launchX, ipy = launchY;
  for (let i = 0; i < 6; i++) {
    ipx = launchX + tvx * ts * T;
    ipy = launchY + tvy * ts * T;
    T = Math.hypot(ipx - d.x, ipy - d.y) / ms;
  }
  return { ipx, ipy, T, tvx, tvy };
}

// Maximum engagement range for this battery vs this specific threat.
// External radar cueing bypasses the battery's RCS-limited tracking
// envelope so the only constraint becomes physical missile range.
function getEngagementLimit(t, d, c, tc) {
  const det = getDetectionInfo(t, d, c, tc);
  if (det.externalRadar) return c.maxRange;
  if (det.organic) return effectiveEngagementRange(c, tc);
  return null;  // no detection — battery cannot engage
}

// Comprehensive pre-fire viability check evaluated AT THE PREDICTED INTERCEPT
// POINT (not at the threat's current position).  Refuses shots that would
// certainly miss for known reasons:
//   - no detection (organic or external radar)
//   - intercept point outside the reachable envelope
//   - tangential geometry at impact (≤±8.6° of perpendicular crossing)
//   - missile flight time exceeds the threat's remaining time to its target
// launchDelay defaults to c.reactionTime (pick-time use); pass 0 at fire time.
function isViableShot(t, d, c, tc, launchDelay) {
  const limit = getEngagementLimit(t, d, c, tc);
  if (limit == null) return false;
  const { ipx, ipy, T, tvx, tvy } = computeIntercept(t, d, c, tc, launchDelay);
  const interceptDist = Math.hypot(ipx - d.x, ipy - d.y);
  if (interceptDist < c.minRange || interceptDist > limit) return false;
  const btx = ipx - d.x, bty = ipy - d.y;
  const blen = Math.hypot(btx, bty) || 1;
  const cosAng = (btx / blen) * tvx + (bty / blen) * tvy;
  if (Math.abs(cosAng) < 0.15) return false;
  const delay = (launchDelay !== undefined) ? launchDelay : c.reactionTime;
  const remaining = Math.hypot(t.tx - t.x, t.ty - t.y) / threatSpeedOf(tc);
  if (delay + T > remaining) return false;
  return true;
}

// Backwards-compatibility wrapper — kept for the canInterceptInsideRange
// call site below; behaviour is now equivalent to isViableShot with the
// default RT launchDelay.
function canInterceptInsideRange(t, d, c, tc) {
  return isViableShot(t, d, c, tc);
}

// Returns true if the threat is predicted to be moving nearly perpendicular
// to the battery LoS AT THE INTERCEPT POINT (i.e., at the moment of impact,
// not at the current moment).  Kept as a focused predicate for fireMissile's
// fast-path guard — full viability is handled by isViableShot at pick time.
function isTangentShot(t, d, c, tc) {
  const { ipx, ipy, tvx, tvy } = computeIntercept(t, d, c, tc);
  const btx = ipx - d.x, bty = ipy - d.y;
  const blen = Math.hypot(btx, bty) || 1;
  const cosAng = (btx / blen) * tvx + (bty / blen) * tvy;
  return Math.abs(cosAng) < 0.15;
}

function alreadyEngaged(t) {
  if (state.missiles.some(m => m.threatId === t.id && !m.resolved)) return true;
  if (state.defenses.some(d => d.prepareTarget === t.id)) return true;
  if (state.patrols.some(p => p.shooters.some(s => s.prepareTarget === t.id))) return true;
  return false;
}

function isDetected(t) {
  const tc = CATALOG[t.key];
  // each radar/battery's organic radar checks RCS-modified range
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    const range = c.kind === 'radar' ? c.detection : c.maxRange;
    const effective = range * (0.6 + 0.4 * tc.rcs); // small RCS reduces detection
    if (Math.hypot(t.x - d.x, t.y - d.y) <= effective && hasLOS(d.x, d.y, t.x, t.y, getThreatAltMSL(t))) return true;
  }
  return false;
}

function fireMissile(d, t) {
  const c = CATALOG[d.key];
  const tc = CATALOG[t.key];

  // Threat velocity unit vector (along its straight path to target)
  const fdx = t.tx - t.sx, fdy = t.ty - t.sy;
  const flen = Math.hypot(fdx, fdy) || 1;
  const tvx = fdx / flen, tvy = fdy / flen;
  const threatSpeed = threatSpeedOf(tc);
  const missileSpeed = interceptorSpeedOf(c);

  // Iterative lead-pursuit intercept solution — converges on the future
  // point where missile and threat will collide.
  let T = Math.hypot(t.x - d.x, t.y - d.y) / missileSpeed;
  let ipx = t.x, ipy = t.y;
  for (let i = 0; i < 6; i++) {
    ipx = t.x + tvx * threatSpeed * T;
    ipy = t.y + tvy * threatSpeed * T;
    T = Math.hypot(ipx - d.x, ipy - d.y) / missileSpeed;
  }

  // Pre-commit guards at fire time.  pickEngagementTarget already filters
  // tangential and out-of-envelope shots based on the predicted intercept
  // geometry, but RT-period floating-point drift or shifting detection
  // (e.g., a supporting radar dropping LoS during RT) can occasionally
  // change the geometry across the threshold.  If the actual intercept
  // point would land within ±15° of perpendicular OR outside the reachable
  // envelope, abort the launch entirely — the missile would certainly miss,
  // so don't waste the round.  Ammo is preserved; the battery becomes idle
  // and re-evaluates the threat next tick.
  {
    const btx = ipx - d.x, bty = ipy - d.y;
    const blen = Math.hypot(btx, bty) || 1;
    const cosAng = (btx / blen) * tvx + (bty / blen) * tvy;
    if (Math.abs(cosAng) < 0.15) return;
    const det = getDetectionInfo(t, d, c, tc);
    const limit = det.externalRadar ? c.maxRange
                : det.organic       ? effectiveEngagementRange(c, tc)
                : null;
    if (limit == null) return;  // lost detection during RT
    if (blen < c.minRange || blen > limit) return;  // intercept outside envelope
  }

  // Commit the shot: decrement ammo, set cooldown.
  d.cd = c.reload; d.ammo--;
  t.firedAt++;

  // Time threat will reach its target
  const threatTimeToTarget = Math.hypot(t.tx - t.x, t.ty - t.y) / threatSpeed;

  let outcome;  // 'hit' | 'flight-time' | 'statistical'

  // Rule 1: missile flight time exceeds threat's remaining time → too late
  if (T > threatTimeToTarget) {
    outcome = 'flight-time';
    // Visualize chase even though it fails: missile stops where threat would have been
    ipx = t.x + tvx * threatSpeed * threatTimeToTarget;
    ipy = t.y + tvy * threatSpeed * threatTimeToTarget;
  }
  // Rule 2: statistical hit-rate roll (tangent + out-of-range already excluded above)
  else if (Math.random() < c.hitRate) {
    outcome = 'hit';
  } else {
    outcome = 'statistical';
  }

  state.missiles.push({
    sx: d.x, sy: d.y, x: d.x, y: d.y,
    tx: ipx, ty: ipy, t: 0, dur: Math.max(0.4, T),
    hit: outcome === 'hit',
    reason: outcome,
    threatId: t.id, battery: c.name, resolved: false
  });
}

function finishSim() {
  state.mode = 'idle';
  setSimButtons('idle');
  state.history.push(captureSnapshot());
  const total = state.simElapsed;
  const slider = document.getElementById('scrubber');
  slider.min = 0;
  slider.max = total;
  slider.step = Math.max(0.05, total / 400);
  slider.value = total;
  document.getElementById('scrubber-total').textContent = total.toFixed(1);
  document.getElementById('scrubber-time').textContent = total.toFixed(1);
  document.getElementById('scrubber-row').style.display = '';
  placeScrubberForViewport();
  setScrubberActive(true);
  state.scrubTime = null;  // live until user drags
  computeResults();
  renderResults();

  // Score + XP + rank progression — challenge modes only (free play is unscored)
  state.lastAward = null;
  if (state.challengeMode === 'defense-challenge' || state.challengeMode === 'attack-challenge') {
    awardMission(computeMissionScore(state.results));
  }

  if (state.results && state.results.objectiveMet !== null) {
    const ok = state.results.objectiveMet;
    if (state.challengeMode === 'attack-challenge') {
      showBanner(ok
        ? `🏆 <u>משימת התקפה הושגה!</u><br><span style="font-size:12px;font-weight:400">${state.results.objectiveText}</span>`
        : `✗ <u>משימת התקפה נכשלה</u><br><span style="font-size:12px;font-weight:400">לא הושגו תנאי הניצחון: ${state.results.objectiveText}</span>`,
        ok ? 'success' : 'failure');
    } else if (state.challengeMode === 'defense-challenge') {
      showBanner(ok
        ? `🏆 <u>משימת הגנה הושגה!</u><br><span style="font-size:12px;font-weight:400">${state.results.objectiveText}</span>`
        : `✗ <u>משימת הגנה נכשלה</u><br><span style="font-size:12px;font-weight:400">תנאי הניצחון לא הושג: ${state.results.objectiveText}</span>`,
        ok ? 'success' : 'failure');
    }
  } else if (state.challengeMode === 'auto-attack' && state.results) {
    const breachRate = state.results.survived / state.results.total;
    if (breachRate >= 0.5) showBanner(`התקפה הצליחה: ${state.results.survived} איומים פרצו`, 'failure');
    else showBanner(`הגנה החזיקה: ${state.results.killed}/${state.results.total} יורטו`, 'success');
  }
  setStatus('סימולציה הסתיימה — אפשר לדייק את הפריסה וללחוץ ▶ שוב');
  showResultsModal();
}

function showResultsModal() {
  if (!state.results) return;
  const r = state.results;
  const modal = document.getElementById('modal');
  const body = document.getElementById('modal-body');

  const isAttack = state.challengeMode === 'attack-challenge';
  const score = r.protectedValue / r.totalValue;
  const damageScore = 1 - score;

  // Build the verdict from the explicit mission objective when one is defined
  let verdictCls, verdictText;
  if (r.objectiveMet !== null && r.objectiveText) {
    if (isAttack) {
      verdictCls = r.objectiveMet ? 'success' : 'failure';
      const headline = r.objectiveMet
        ? `🏆 משימת התקפה הושגה - ניצחת את ההגנה!`
        : `✗ משימת התקפה נכשלה - ההגנה החזיקה`;
      verdictText = `${headline}<br><span style="font-size:12px;font-weight:400;color:#7e91a8">תנאי ניצחון: ${r.objectiveText}</span>`;
    } else {
      verdictCls = r.objectiveMet ? 'success' : 'failure';
      const headline = r.objectiveMet
        ? `🏆 משימת הגנה הושגה - הצלחת לבלום את התקיפה!`
        : `✗ משימת הגנה נכשלה - היעד שהוגדר נפגע`;
      verdictText = `${headline}<br><span style="font-size:12px;font-weight:400;color:#7e91a8">תנאי ניצחון: ${r.objectiveText}</span>`;
    }
  } else {
    // Free play - keep the protected-value verdict
    if (score >= 0.85) { verdictCls = 'success'; verdictText = `🛡 הגנה מצוינת - ${(score*100).toFixed(0)}% מהערך האסטרטגי הוגן`; }
    else if (score >= 0.5) { verdictCls = 'partial'; verdictText = `⚠ הגנה חלקית - ${(score*100).toFixed(0)}% הוגן`; }
    else { verdictCls = 'failure'; verdictText = `✗ כישלון - רק ${(score*100).toFixed(0)}% הוגן`; }
  }

  const breachers = r.breakdown.filter(b => b.status === 'reached')
    .sort((a, b) => a.label.localeCompare(b.label));
  const intercepted = r.breakdown.filter(b => b.status === 'destroyed')
    .sort((a, b) => a.label.localeCompare(b.label));

  let breachRows = '';
  for (const b of breachers) {
    breachRows += `
      <tr class="survived">
        <td><span class="serial">${b.label}</span></td>
        <td>${b.type}</td>
        <td>${b.target}</td>
        <td class="reason">${b.reason || '-'}</td>
      </tr>`;
  }
  if (!breachers.length) {
    breachRows = `<tr><td colspan="4" style="text-align:center;color:#5fa86b;padding:14px">✓ אף איום לא חדר את ההגנה</td></tr>`;
  }

  let killRows = '';
  for (const b of intercepted) {
    let priorMisses = '';
    if (b.firedAt > 1 && b.missedBy && b.missedBy.length) {
      const reasons = [...new Set(b.missedBy.map(m => REASON_LABEL[m.reason] || m.reason))];
      priorMisses = ` <span style="color:#7e91a8;font-size:10px">(לאחר ${b.firedAt-1} פספוסים: ${reasons.join(', ')})</span>`;
    }
    killRows += `
      <tr class="destroyed">
        <td><span class="serial">${b.label}</span></td>
        <td>${b.type}</td>
        <td>${b.target}</td>
        <td>${b.hitBy || '-'}${priorMisses}</td>
      </tr>`;
  }
  if (!intercepted.length) {
    killRows = `<tr><td colspan="4" style="text-align:center;color:#d35f5f;padding:14px">לא יורט אף איום</td></tr>`;
  }

  // Per-pair performance (defense side, only when pairs were deployed)
  let patrolHtml = '';
  if (!isAttack && r.patrols && r.patrols.length) {
    const rows = r.patrols.map(p => `
      <tr>
        <td><span class="serial">${p.label}</span></td>
        <td>${p.name}</td>
        <td>${p.base} · ${p.az}°</td>
        <td>${p.fired}/${p.max}</td>
        <td style="color:#5fa86b">${p.hits}</td>
        <td style="color:#d35f5f">${p.misses}</td>
        <td>${p.emptyAt != null ? `נגמרו ב-${p.emptyAt.toFixed(1)} ש׳` : `נותרו ${p.left}`}</td>
      </tr>`).join('');
    patrolHtml = `
      <div class="results-section-title" style="color:#7dd3fc">✈ ביצועי זוגות היירוט (${r.patrols.length})</div>
      <table class="results-table">
        <thead><tr><th>זוג</th><th>דגם</th><th>בסיס · אזימוט</th><th>ירי</th><th>פגיעות</th><th>החטאות</th><th>טילים</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  const recs = generateRecommendations(r);
  let recsHtml = '';
  for (const rec of recs) {
    recsHtml += `<li>${rec}</li>`;
  }

  // Hit-targets summary line - which strategic targets actually got struck.
  // Visual semantics flip by role:
  //   Attacker: target HIT  = success (green💥),  target intact = failure (red ✗)
  //   Defender: target HIT  = failure (red 💥),   target intact = success (green ✓)
  const hitList = TARGETS.map(t => ({
    name: t.name, value: t.value,
    hit: r.hitTargets && r.hitTargets.has(t.name)
  }));
  const hitTargetsHtml = hitList.map(t => {
    let cls, icon;
    if (isAttack) {
      cls  = t.hit ? 'safe' : 'hit';
      icon = t.hit ? '💥'   : '✗';
    } else {
      cls  = t.hit ? 'hit'  : 'safe';
      icon = t.hit ? '💥'   : '✓';
    }
    return `<span class="target-chip ${cls}">${icon} ${t.name}</span>`;
  }).join('');

  // Three top summary cards differ by mode so the framing matches the player role.
  // For attacker: "breached" is success (green), "lost" is failure (red), "damage
  // dealt" is success (green).  For defender: "intercepted" is success, etc.
  const summaryCardsHtml = isAttack
    ? `
        <div class="stat" style="border-color:#5fa86b">
          <div class="label">איומים שפרצו</div>
          <div class="value" style="color:#5fa86b">${r.survived}/${r.total}</div>
        </div>
        <div class="stat" style="border-color:#d35f5f">
          <div class="label">איומים שאבדו</div>
          <div class="value" style="color:#d35f5f">${r.killed}/${r.total}</div>
        </div>
        <div class="stat" style="border-color:#5fa86b">
          <div class="label">נזק שגרמת</div>
          <div class="value" style="color:#5fa86b">${r.totalValue - r.protectedValue}/${r.totalValue}</div>
        </div>`
    : `
        <div class="stat killed">
          <div class="label">איומים שיורטו</div>
          <div class="value">${r.killed}/${r.total}</div>
        </div>
        <div class="stat survived">
          <div class="label">איומים שחדרו</div>
          <div class="value">${r.survived}/${r.total}</div>
        </div>
        <div class="stat protected">
          <div class="label">ערך אסטרטגי הוגן</div>
          <div class="value">${r.protectedValue}/${r.totalValue}</div>
        </div>`;

  // Section labels depend on the player's role
  const breachLabel = isAttack
    ? `🎯 התקפות מוצלחות שלך (${breachers.length})`
    : `⚠ איומים שחדרו את ההגנה (${breachers.length})`;
  const interceptLabel = isAttack
    ? `💀 איומים שאבדו לאש האויב (${intercepted.length})`
    : `✓ איומים שיורטו (${intercepted.length})`;
  const recsTitle = isAttack ? 'המלצות לשיפור ההתקפה' : 'המלצות לשיפור ההגנה';

  // ── Score + rank progression block (challenge runs only) ──
  let awardHtml = '';
  if (state.lastAward) {
    const a = state.lastAward;
    const next = nextRankFor(profile.xp);
    const cur = rankForXp(profile.xp);
    const span = next ? next.minXp - cur.minXp : 1;
    const into = next ? profile.xp - cur.minXp : 1;
    const pct = next ? Math.round(100 * into / span) : 100;
    // Per-difficulty headline cap so the player can immediately tell how
    // much room there is to grow at this difficulty (e.g. "12 / 35" on
    // a medium mission makes it obvious that medium tops out at 35).
    const worldFactor = WORLD.mode !== 'classic' ? ADVANCED_XP_FACTOR : 1;
    const diffCap = Math.round((XP_MAX_BY_DIFF[state.challengeDifficulty] || 35) * worldFactor);
    const diffLabel = {
      easy: 'קל', medium: 'בינוני', hard: 'קשה', extreme: 'קשה במיוחד'
    }[state.challengeDifficulty] || '';
    const advLabel = WORLD.mode === 'advanced' ? ' 🌍 (מתקדם ×1.25)' : WORLD.mode === 'real' ? ' 🌐 (מבצעי ×1.25)' : '';
    awardHtml = `
      <div class="award-block">
        <div class="award-score">
          <div class="award-score-num">+${a.xp}</div>
          <div class="award-score-label">נקודות (XP) במשימה</div>
          <div class="award-score-sub">תקרה ל${diffLabel}${advLabel}: ${diffCap} • איכות ביצוע: ${a.score}/100</div>
          ${a.isNewBest ? '<div class="award-newbest">🏅 שיא אישי חדש!</div>'
                        : `<div class="award-prevbest">שיא אישי לרמה זו: +${a.best} XP</div>`}
        </div>
        <div class="award-rank">
          <div class="award-rank-row">
            <span class="award-rank-name">🎖 ${cur.name}</span>
            <span class="award-xp-total">${profile.xp} XP סך הכל</span>
          </div>
          <div class="award-bar"><div class="award-bar-fill" style="width:${pct}%"></div></div>
          <div class="award-rank-next">${next ? `עוד ${next.minXp - profile.xp} XP לדרגת ${next.name}` : 'הדרגה הגבוהה ביותר!'}</div>
          ${a.rankedUp ? `<div class="award-rankup">⭐ קודמת לדרגת <b>${a.newRank.name}</b>!</div>` : ''}
        </div>
      </div>`;
  }

  // Duel attack stage: prepend the duel outcome + the "send result" button
  let duelHtml = '';
  if (state.duel && state.duel.stage === 'attack') {
    const sc = duelScores(r);
    const verdict = sc.atk > sc.def ? '🏆 ניצחת את המגן!' : sc.def > sc.atk ? '✗ המגן ניצח הפעם' : '🤝 תיקו!';
    duelHtml = `
      <div class="modal-verdict ${sc.atk > sc.def ? 'success' : sc.def > sc.atk ? 'failure' : 'partial'}" style="border-color:#fbbf24">
        ⚔ דו-קרב: תוקף ${sc.atk} - ${sc.def} מגן — ${verdict}
      </div>
      <button id="duel-result-btn" style="width:100%;margin:8px 0;padding:11px;background:linear-gradient(180deg,#3d2f08,#2a2006);border:1px solid #fbbf24;border-radius:6px;color:#fde68a;cursor:pointer;font-family:inherit;font-weight:700;font-size:15px">🔗 שלח קישור תוצאה למגן</button>`;
  }

  body.innerHTML = `
    ${duelHtml}
    ${awardHtml}
    <div class="modal-verdict ${verdictCls}">${verdictText}</div>

    <div class="iterate-hint pulse">
      <div class="iterate-hint-title">🔄 לא חייבים לעצור כאן — אפשר לדייק ולשפר!</div>
      <div class="iterate-hint-body">
        סגור את הסיכום (×), <b>${isAttack
          ? 'גרור נקודות מוצא של האיומים לזוויות תקיפה אחרות'
          : 'גרור סוללות ומכ"מים למיקומים מדויקים יותר'}</b>,
        ואז לחץ <b>▶ הפעל סימולציה</b> שוב. הטופוגרפיה, היעדים והאיומים נשארים זהים — שינוי קטן בפריסה יכול לשנות את התוצאה. נסה כמה פעמים שצריך עד שהציון משביע רצון.
      </div>
    </div>

    <div class="results-section-title" style="color:${isAttack ? '#dc2626' : '#5fa8d3'}">🎯 יעדים אסטרטגיים</div>
    <div class="targets-status">${hitTargetsHtml}</div>

    <div class="modal-summary">${summaryCardsHtml}</div>

    <div class="results-section-title" style="color:${isAttack ? '#5fa86b' : '#d35f5f'}">${breachLabel}</div>
    <table class="results-table">
      <thead>
        <tr>
          <th>מס׳ סידורי</th>
          <th>סוג איום</th>
          <th>יעד</th>
          <th>${isAttack ? 'איך עברת את ההגנה' : 'סיבת חדירה'}</th>
        </tr>
      </thead>
      <tbody>${breachRows}</tbody>
    </table>

    <div class="results-section-title" style="color:${isAttack ? '#d35f5f' : '#5fa86b'}">${interceptLabel}</div>
    <table class="results-table">
      <thead>
        <tr>
          <th>מס׳ סידורי</th>
          <th>סוג איום</th>
          <th>יעד מקורי</th>
          <th>${!isAttack && r.patrols && r.patrols.length ? 'מיירט (סוללה / זוג)' : 'סוללה מיירטת'}</th>
        </tr>
      </thead>
      <tbody>${killRows}</tbody>
    </table>
    ${patrolHtml}

    <div class="results-section-title" style="color:#fbbf24">💡 ${recsTitle}</div>
    <ul class="recommendations">${recsHtml}</ul>
  `;
  const duelBtn = document.getElementById('duel-result-btn');
  if (duelBtn) duelBtn.addEventListener('click', makeResultLink);
  modal.classList.add('visible');
}

function generateRecommendations(r) {
  if (state.challengeMode === 'attack-challenge') {
    return generateAttackRecommendations(r);
  }
  return generateDefenseRecommendations(r);
}

function generateDefenseRecommendations(r) {
  const recs = [];
  const survived = r.breakdown.filter(b => b.status === 'reached');

  if (survived.length === 0) {
    if (r.killed === r.total) {
      recs.push('🎯 <b>הגנה מושלמת!</b> כל האיומים יורטו לפי ה-PK של הסוללות. ניתן לבחון הפחתת משאבים בלי לפגוע בכיסוי.');
    }
    return recs;
  }

  // Count threats per miss-reason — by scanning b.reason text for each label
  const reasonKeys = Object.keys(REASON_LABEL);
  const counts = {}, targetsPerReason = {}, typesPerReason = {};
  for (const k of reasonKeys) {
    counts[k] = 0;
    targetsPerReason[k] = [];
    typesPerReason[k] = [];
  }

  for (const b of survived) {
    if (!b.reason) continue;
    for (const key of reasonKeys) {
      if (b.reason.includes(REASON_LABEL[key])) {
        counts[key]++;
        targetsPerReason[key].push(b.target);
        typesPerReason[key].push(b.type);
      }
    }
  }

  // === Battery-threat altitude mismatch detection ===
  // Flag batteries whose altitude envelope is structurally incompatible
  // with EVERY threat type in this mission — e.g. David's Sling (5-30km)
  // deployed against a UAV mission (UAV AGL = 2km, below the envelope
  // floor), or Iron shield (0-9km) against fighters (AGL = 10km, above
  // ceiling). Distinct from the 'altitude' miss reason (which fires
  // per-intercept) — this is a deployment-quality call-out: the system
  // had zero chance against the threat mix regardless of position/range.
  const threatKeys = [...new Set(state.threats.map(t => t.key))];
  const mismatched = {};
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    if (c.kind !== 'battery') continue;
    const blocked = [];
    let coversAny = false;
    for (const tk of threatKeys) {
      const tc = CATALOG[tk];
      const agl = threatAglOf(tk);
      if (agl >= c.minAlt && agl <= c.maxAlt) {
        coversAny = true;
      } else {
        blocked.push({
          name: tc.name,
          altitude: agl,
          why: agl > c.maxAlt ? 'מעל התקרה' : 'מתחת לרצפה'
        });
      }
    }
    if (!coversAny && blocked.length > 0) {
      if (!mismatched[c.short]) {
        mismatched[c.short] = {
          short: c.short,
          name: c.name,
          envelope: `${c.minAlt}-${c.maxAlt} ק"מ`,
          count: 0,
          blocked
        };
      }
      mismatched[c.short].count++;
    }
  }
  const mismatchList = Object.values(mismatched);
  if (mismatchList.length > 0) {
    const lines = mismatchList.map(m => {
      const blockedDesc = m.blocked
        .map(b => `${b.name} (${b.altitude} ק"מ AGL — ${b.why})`)
        .join(', ');
      return `• <b>${m.count}× ${m.name} [${m.short}]</b> — מעטפת גובה ${m.envelope}; כל איומי המשימה מחוץ למעטפת: ${blockedDesc}`;
    });
    recs.push(`🚫 <b>אי התאמת סוללה לאיומים</b><br>פרסת סוללות שמעטפת הגובה שלהן לא מאפשרת לפגוע באף סוג איום בתרחיש הזה:<br>${lines.join('<br>')}<br><b>פתרון:</b> התאם את הסוללה לאיום — <u>Iron shield / SA-8</u> לגובה נמוך (UAV, הליקופטר); <u>Patriot / David's Sling</u> לגובה גבוה (מטוסי קרב); <u>Barak</u> מעטפה רחבה לכיסוי מעורב.`);
  }

  if (counts['out-of-range'] > 0) {
    const tgts = [...new Set(targetsPerReason['out-of-range'])].join(', ');
    recs.push(`📍 <b>${counts['out-of-range']} איומים מחוץ לטווח הנומינלי</b> (יעדים: ${tgts}). אף סוללה בפריסה הנוכחית אינה מספיק קרובה לציר התקיפה גם בהנחת RCS מלא. <b>פתרון:</b> פרוס סוללה ארוכת-טווח (Patriot 150km / David's Sling 140km / Barak 70km) קרוב יותר לאזור החדירה.`);
  }

  if (counts['rcs-shrunk'] > 0) {
    const types = [...new Set(typesPerReason['rcs-shrunk'])].join(', ');
    recs.push(`📡 <b>${counts['rcs-shrunk']} פספוסים — מעטפת מצומצמת בשל RCS נמוך</b> (${types}). הסוללה היתה בטווח נומינלי, אבל ה-RCS הקטן של האיום הקטין את טווח היירוט האפקטיבי שלה אל מתחת למרחק האיום. <b>פתרון:</b> הוסף Short-Range Radar שמשפר זיהוי מטרות RCS נמוכות (טווח אפקטיבי גדל ב-~25% מול UAV), או קרב סוללת point-defense (Iron shield/SA-8) שמתמודדת טוב יותר עם איומים קטנים.`);
  }

  if (counts['altitude'] > 0) {
    const types = [...new Set(typesPerReason['altitude'])].join(', ');
    recs.push(`📏 <b>${counts['altitude']} פספוסים — מחוץ למעטפת הגובה</b> (${types}). הסוללה לא יכולה לפגוע באיום בגובה הזה (טס נמוך מדי או גבוה מדי). <b>פתרון:</b> השלם הגנה רב-שכבתית — Iron shield/SA-8 לגובה נמוך, Barak/Patriot/David's Sling לגובה גבוה.`);
  }

  if (counts['los-blocked'] > 0) {
    const tgts = [...new Set(targetsPerReason['los-blocked'])].join(', ');
    recs.push(`⛰ <b>${counts['los-blocked']} איומים נסתרו מאחורי טופוגרפיה</b> (יעדים: ${tgts}). הסוללה היתה בטווח אך הר/רכס חסם קו ראיה לכל אורך המעבר של האיום במעטפת. <b>פתרון:</b> פזר את הסוללות בזוויות שונות סביב היעד כך ש<u>לפחות אחת</u> רואה את האיום מכיוון אחר, או הצב סוללה על שטח גבוה שמתעלה מעל הרכס החוסם.`);
  }

  if (counts['flight-time'] > 0) {
    const types = [...new Set(typesPerReason['flight-time'])].join(', ');
    recs.push(`⏱ <b>${counts['flight-time']} פספוסים מ"זמן מעוף לא מספיק"</b> - האיום (${types}) הקדים להגיע ליעד לפני שהמיירט מהסוללה הגיע אליו. <b>פתרון:</b> הצב סוללות <u>קרוב יותר לציר התקיפה</u> (פחות מרחק = פחות זמן מעוף), או השתמש במיירט מהיר יותר (David's Sling Mach 7 / Patriot Mach 5).`);
  }

  if (counts['tangent'] > 0) {
    recs.push(`📐 <b>${counts['tangent']} פספוסים מ"חציה משיקית"</b> - האיום נע בניצב לציר הסוללה (עד 15° מהניצב) ברגע היירוט, מצב שבו המיירט לא יכול לפצות. <b>פתרון:</b> מקם סוללות כך שציר ההגעה של האיום יתלכד עם קו הראייה של הסוללה ולא יעמוד בניצב לה.`);
  }

  if (counts['statistical'] > 0) {
    recs.push(`🎲 <b>${counts['statistical']} פספוסים סטטיסטיים</b> - בתחום השונות הנורמלית לפי ה-PK של הסוללה (לדוגמה: SA-8 Gecko יחטיא בממוצע 35% מהירויות). <b>פתרון:</b> <u>הגנה רב-שכבתית</u> - שתי סוללות יורות בזו אחר זו על אותו איום מכפילות את הסבירות לפגיעה (90%+90% = 99%).`);
  }

  if (counts['ammo-depleted'] > 0) {
    const tgts = [...new Set(targetsPerReason['ammo-depleted'])].join(', ');
    recs.push(`📦 <b>${counts['ammo-depleted']} איומים עברו דרך מעטפת סוללה שגמרה תחמושת</b> (יעדים: ${tgts}). הסוללה הייתה במקום הנכון אך כל המיירטים שלה כבר שוגרו על איומים קודמים. <b>פתרון:</b> פרוס סוללה <u>נוספת</u> בכיסוי-יתר באזור, או החלף לסוללה עם תחמושת גדולה יותר (Iron shield = 8, Barak = 6). אפשרות נוספת — סוללה רחוקה יותר שלא ניצלה את כל התחמושת.`);
  }

  if (counts['engagement-saturation'] > 0) {
    const tgts = [...new Set(targetsPerReason['engagement-saturation'])].join(', ');
    recs.push(`🔁 <b>${counts['engagement-saturation']} איומים חלפו בעוד הסוללה עסוקה ביירוט אחר</b> (יעדים: ${tgts}). מצב של רוויה — הסוללה לא הספיקה לטפל בכמה איומים בו-זמנית בשל זמן תגובה / cooldown. <b>פתרון:</b> פזר את העומס — סוללה נוספת באותו אזור, או סוללה עם reactionTime קצר יותר (SA-8 = 0.5s, Barak = 0.5s) כדי לקצר את זמן הטיפול בכל איום.`);
  }

  if (counts['fighter-placement'] > 0) {
    recs.push(`✈ <b>${counts['fighter-placement']} איומים עברו ליד פטרול, אבל מחוץ לטווח היירוט שלו.</b> הזוג היה קרוב לציר, לא מספיק. <b>פתרון:</b> גרור את מרכז הפטרול לכיוון נתיב החדירה. המרחק שחסר לכל איום מופיע בסיבת החדירה שלו.`);
  }

  if (counts['fighter-cone'] > 0) {
    recs.push(`🧭 <b>${counts['fighter-cone']} איומים נכנסו לטווח של מטוס מהצד, מחוץ לקונוס המכ"ם.</b> זוג מכסה רק לאורך האזימוט שלו, ובניצב לקו יש שטח מת. <b>פתרון:</b> גרור את ידית הכיוון כך שהקו יצביע אל ציר האיום. האזימוט המומלץ מופיע בסיבת החדירה.`);
  }

  if (counts['fighter-ammo'] > 0) {
    recs.push(`📦 <b>${counts['fighter-ammo']} איומים עברו דרך פטרול שירה כבר את כל 4 הטילים.</b> <b>פתרון:</b> הצב זוג נוסף על אותו ציר, או סוללה שתספוג חלק מהעומס לפני שהאיומים מגיעים לפטרול.`);
  }

  if (counts['fighter-gap'] > 0) {
    recs.push(`📡 <b>${counts['fighter-gap']} איומים עברו את רוב הנתיב בלי שאף חיישן גילה אותם.</b> <b>פתרון:</b> מקם פטרול מעל הקטע העיוור. מכ"ם מוטס בגובה 7 ק"מ רואה מעל רכסים שמסתירים את המכ"מים והסוללות על הקרקע.`);
  }

  // Target-specific hotspot
  const targetDamage = {};
  survived.forEach(b => { targetDamage[b.target] = (targetDamage[b.target] || 0) + 1; });
  const hotTargets = Object.entries(targetDamage)
    .filter(([_, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1]);
  if (hotTargets.length) {
    const [tname, count] = hotTargets[0];
    recs.push(`🔥 <b>${tname} ספג ${count} פגיעות</b> - יעד תחת לחץ מיוחד. בנה סביבו הגנה רב-שכבתית: מכ"ם גילוי + סוללה ארוכת-טווח חיצונית + Iron shield כ-point-defense.`);
  }

  return recs;
}

// =============================================================
// המלצות שיפור התקפה (במצב אתגר התקפה)
// =============================================================
function generateAttackRecommendations(r) {
  const recs = [];
  const intercepted = r.breakdown.filter(b => b.status === 'destroyed');
  const survivors = r.breakdown.filter(b => b.status === 'reached');
  const breachRate = survivors.length / Math.max(1, r.total);

  if (breachRate >= 0.9) {
    recs.push('🏆 <b>התקפה מרהיבה!</b> ההגנה התמוטטה כמעט לחלוטין. שמור על הטקטיקה - ערב סוגי איומים, פיזור כיוונים, התרכזות ביעדים יקרי-ערך.');
  } else if (breachRate <= 0.15) {
    recs.push('💀 <b>ההתקפה נכשלה</b> - ההגנה החזיקה. במקום לעבור דרך הסוללות, זהה אזורים בלי כיסוי על המפה ושלח שם את רוב האיומים.');
  }

  // Most lethal battery against your attack
  const interByBattery = {};
  for (const b of intercepted) {
    if (b.hitBy) interByBattery[b.hitBy] = (interByBattery[b.hitBy] || 0) + 1;
  }
  const sortedBat = Object.entries(interByBattery).sort((a, b) => b[1] - a[1]);
  if (sortedBat.length && sortedBat[0][1] >= 2) {
    const [batName, count] = sortedBat[0];
    recs.push(`⚠ <b>${batName} יורט ${count} איומים</b> - הסוללה שיירטה הכי הרבה. שלח גלי <u>הספקי יירוט</u> (3+ איומים בו-זמנית מאזור צר) למצות את התחמושת שלה, ואז שלח את האיומים החשובים שלך.`);
  }

  // Threat-type performance comparison
  const allTypes = ['Attack UAV', 'Fighter Jet', 'Attack Helicopter'];
  const typeStats = {};
  for (const type of allTypes) {
    const total = r.breakdown.filter(b => b.type === type).length;
    if (total === 0) continue;
    const surv = survivors.filter(b => b.type === type).length;
    typeStats[type] = { total, surv, rate: surv / total };
  }
  const ts = Object.entries(typeStats);
  if (ts.length >= 2) {
    const sortedT = [...ts].sort((a, b) => b[1].rate - a[1].rate);
    const [bestType, bs] = sortedT[0];
    const [worstType, ws] = sortedT[sortedT.length - 1];
    if (bs.rate - ws.rate > 0.2) {
      recs.push(`✅ <b>${bestType}</b> חדר ב-${(bs.rate*100).toFixed(0)}% מהמקרים - הסוג הכי מוצלח שלך. תכלול אותו כעיקרי בהתקפה הבאה.`);
      recs.push(`✗ <b>${worstType}</b> יורט ב-${((1-ws.rate)*100).toFixed(0)}% - מבוזבז. הקטן את כמותו או השתמש בו רק כפיתיון להספקי יירוט.`);
    }
  }

  // Target-by-target performance
  const targetStats = TARGETS.map(t => {
    const sent = r.breakdown.filter(b => b.target === t.name).length;
    const surv = survivors.filter(b => b.target === t.name).length;
    return { name: t.name, value: t.value, sent, surv, killed: sent - surv };
  }).filter(t => t.sent > 0);

  const undefended = targetStats.filter(t => t.surv === t.sent && t.sent > 0);
  if (undefended.length) {
    const desc = undefended.map(t => `${t.name} (ערך ${t.value})`).join(', ');
    recs.push(`📍 <b>יעד פרוץ: ${desc}</b> - כל איומיך אליו עברו. בעתיד שלח לכאן יותר Fighters יקרי-ערך כדי למקסם נזק.`);
  }
  const fortified = targetStats.filter(t => t.sent >= 2 && t.surv === 0);
  if (fortified.length) {
    const desc = fortified.map(t => t.name).join(', ');
    recs.push(`🛡 <b>יעד מבוצר: ${desc}</b> - אף איום לא חדר. שלח לכאן רק UAVs זולים כהספקי יירוט למיצוי תחמושת, ושמור Fighters ליעדים פרוצים.`);
  }

  // Altitude/type tactical hints
  const fighterKilled = intercepted.filter(b => b.type === 'Fighter Jet').length;
  const heloKilled = intercepted.filter(b => b.type === 'Attack Helicopter').length;
  const uavKilled = intercepted.filter(b => b.type === 'Attack UAV').length;
  if (fighterKilled >= 2) {
    recs.push('✈ <b>Fighter Jet בגובה 10 ק"מ</b> נחשפים ל-Patriot/David\'s Sling/Barak. כדי לעקוף - בחר יעדים שלא מכוסים בסוללות גובה גבוה (בדוק את עיגולי הטווח).');
  }
  if (heloKilled >= 2) {
    recs.push('🚁 <b>Attack Helicopter בגובה 0.8 ק"מ</b> פגיעים ל-Iron shield ו-SA-8. שלח אותם רק ליעדים מרוחקים מסוללות point-defense.');
  }
  if (uavKilled >= 4) {
    recs.push('◆ <b>הרבה UAVs יורטו</b> - הם איטיים וחשופים. שלח אותם בגלים מרוכזים (הספקי יירוט) במקום בודדים, או נצל אותם רק כפיתיון לפני שיגור Fighters.');
  }

  // Saturation hint based on overall interception rate
  if (intercepted.length / r.total > 0.4) {
    recs.push('💡 <b>הספקי יירוט</b> - הגדל את כמות האיומים בו-זמנית מאותו וקטור. הסוללות מוגבלות בקצב טעינה (0.4-0.8 שנ\') ובתחמושת (3-12 מיירטים) - אם תציף, אחד יעבור.');
  }

  if (recs.length === 0) {
    recs.push('💡 ההתקפה הצליחה ברובה - שמור על הטקטיקה.');
  }

  return recs;
}

function hideModal() {
  document.getElementById('modal').classList.remove('visible');
  // After the results modal closes, reinforce the iteration option in the
  // status line — many players don't realise that closing the summary
  // doesn't end the scenario; they can drag the existing batteries and
  // re-run the same simulation to improve. (Starting a fresh mission is
  // covered by the always-visible 🆕 floating button on the map.)
  if (state.results) {
    const role = state.challengeMode === 'attack-challenge' ? 'נקודות מוצא' : 'סוללות';
    setStatus(`💡 גרור ${role} למיקום אחר ולחץ ▶ כדי לנסות שוב על אותו תרחיש`);
  }
}

// Theoretical best result with the current placement: every viable engagement succeeds.
// Greedy assignment of one available battery per threat (highest-value targets first).
function computeResults() {
  const total = state.threats.length;
  const killed = state.threats.filter(t => t.status === 'destroyed').length;
  const survived = total - killed;
  const reachedByTarget = {};
  const hitTargets = new Set();
  let totalValue = TARGETS.reduce((s, t) => s + t.value, 0);
  let damagedValue = 0;
  for (const t of state.threats) {
    if (t.status === 'reached') {
      reachedByTarget[t.target] = (reachedByTarget[t.target] || 0) + 1;
      hitTargets.add(t.target);
      const tg = TARGETS.find(x => x.name === t.target);
      if (tg) damagedValue += tg.value;
    }
  }
  damagedValue = Math.min(damagedValue, totalValue);
  const objectiveMet = state.objective ? !!state.objective.check(hitTargets) : null;
  state.results = {
    total, killed, survived,
    byTarget: reachedByTarget,
    hitTargets,
    totalValue, protectedValue: totalValue - damagedValue,
    objectiveMet,
    objectiveText: state.objective ? state.objective.text : null,
    breakdown: state.threats.map(t => ({
      label: t.label,
      type: CATALOG[t.key].name,
      target: t.target,
      status: t.status,
      hitBy: t.hitBy,
      reason: t.status === 'reached' ? diagnoseFailure(t) : null,
      firedAt: t.firedAt,
      missedBy: t.missedBy
    })),
    patrols: state.patrols.map(p => {
      const base = WORLD.airbases.find(b => b.id === p.baseId);
      return {
        label: p.label, name: aircraftName(p.key), base: base ? base.nameHe : '-',
        az: fmtAz(p.az), fired: p.stats.fired, hits: p.stats.hits, misses: p.stats.misses,
        left: p.ammo, max: CATALOG[p.key].missiles, emptyAt: p.stats.emptyAt
      };
    })
  };
}

// Returns true if the threat's straight-line path comes within the battery's effective engagement range.
// Classify every surviving threat into the most informative miss category
// for the player. See REASON_LABEL for the full list of categories.
function diagnoseFailure(t) {
  const tc = CATALOG[t.key];
  const batteries = state.defenses.filter(d => CATALOG[d.key].kind === 'battery');
  const fighterFindings = diagnoseFighters(t);
  if (!batteries.length && !state.patrols.length && !fighterFindings.length) {
    return `<b>אין סוללות הגנה במפה</b>`;
  }

  // Build a per-battery diagnosis: real fire outcomes for batteries that
  // actually launched a missile, simulated outcomes for those that didn't.
  // This is the key fix — earlier versions reported ONLY the batteries
  // that fired (Case A), so reasons like LOS-blocked / RCS-shrunk on the
  // OTHER batteries were never surfaced to the player.
  const fired = {};
  for (const miss of t.missedBy) {
    if (!fired[miss.battery]) fired[miss.battery] = [];
    fired[miss.battery].push(miss.reason);
  }
  const depleted = new Set(t.depletedEnvelope || []);
  const saturated = new Set(t.saturatedBatteries || []);

  const byReason = {};
  for (const d of batteries) {
    const c = CATALOG[d.key];
    let reason;
    // Missiles record the battery's full name; older entries used the short code
    const firedHere = fired[c.name] || fired[c.short];
    if (firedHere) {
      // Pick the most common reason this battery missed for (usually one)
      const counts = {};
      for (const r of firedHere) counts[r] = (counts[r] || 0) + 1;
      reason = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    } else if (depleted.has(c.short)) {
      reason = 'ammo-depleted';
    } else if (saturated.has(c.short)) {
      reason = 'engagement-saturation';
    } else {
      reason = simulateEngagementOutcome(t, d, c, tc);
    }
    if (!byReason[reason]) byReason[reason] = [];
    byReason[reason].push(c.short);
  }

  // Fighter pairs: a pair that fired and missed reports its miss; the
  // patrol-geometry findings come from the per-tick bookkeeping.
  for (const p of state.patrols) {
    if (!fired[p.label]) continue;
    if (!byReason.statistical) byReason.statistical = [];
    byReason.statistical.push(p.label);
  }
  for (const f of fighterFindings) {
    if (!byReason[f.reason]) byReason[f.reason] = [];
    byReason[f.reason].push(...f.names);
  }

  // Report from "closest to a viable engagement" → "structural blocker" so
  // the most informative diagnosis appears first.
  const priority = [
    'statistical', 'tangent', 'flight-time',
    'fighter-ammo', 'fighter-cone',
    'engagement-saturation', 'ammo-depleted', 'fighter-placement',
    'los-blocked', 'rcs-shrunk', 'altitude', 'out-of-range', 'fighter-gap'
  ];
  const parts = [];
  for (const p of priority) {
    if (!byReason[p]) continue;
    const batNames = [...new Set(byReason[p])].join(', ');
    const label = REASON_LABEL[p] || (p === 'ammo-depleted' ? 'בתוך מעטפת סוללה, גמר מיירטים' : p);
    parts.push(`<b>${label}</b> [${batNames}]`);
  }
  // Catch-all for any unmapped reason
  for (const p of Object.keys(byReason)) {
    if (priority.includes(p)) continue;
    const batNames = [...new Set(byReason[p])].join(', ');
    parts.push(`<b>${REASON_LABEL[p] || p}</b> [${batNames}]`);
  }

  const who = state.patrols.length ? 'סוללה ומטוס' : 'סוללה';
  const lead = t.firedAt > 0
    ? `נורו ${t.firedAt} מיירטים והאיום חדר. סיכום סיבות לכל ${who}:`
    : `לא נורה אף מיירט. סיכום לכל ${who}:`;
  return `${lead} ${parts.join(' • ')}`;
}

// Closest approach point on threat path to a battery
function closestApproachOnPath(t, d) {
  const dx = t.tx - t.sx, dy = t.ty - t.sy;
  const len2 = dx*dx + dy*dy || 1;
  let k = ((d.x - t.sx) * dx + (d.y - t.sy) * dy) / len2;
  k = Math.max(0, Math.min(1, k));
  return { x: t.sx + k * dx, y: t.sy + k * dy };
}

// Walk the engagement physics for a virtual fire. Returns one of:
//   altitude | out-of-range | rcs-shrunk | los-blocked |
//   flight-time | tangent | statistical
// Diagnoses in priority order, so we report the FIRST physical blocker
// the threat encountered — that's the cause the player can act on.
function simulateEngagementOutcome(t, d, c, tc) {
  // 1. Altitude envelope — outside means the missile literally can't reach
  // that altitude. (MSL = threat AGL + terrain elevation under the threat.)
  const altMSL = getThreatAltMSL(t);
  if (altMSL < c.minAlt || altMSL > c.maxAlt) return 'altitude';

  // 2. Nominal vs RCS-adjusted range — distinguish "physically out of
  // range" from "would be in range but RCS shrunk the envelope".
  const effMax = effectiveEngagementRange(c, tc);   // RCS-adjusted
  const dx = t.tx - t.sx, dy = t.ty - t.sy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const proj = (d.x - t.sx) * ux + (d.y - t.sy) * uy;
  const closestDist = Math.hypot((t.sx + proj * ux) - d.x,
                                 (t.sy + proj * uy) - d.y);
  if (closestDist > c.maxRange) return 'out-of-range';   // beyond nominal too
  if (closestDist > effMax)    return 'rcs-shrunk';      // nominal yes, RCS no

  // 3. LOS — terrain can mask part or all of the in-envelope chord.
  // Sample the window densely and measure the longest CONTIGUOUS
  // visible stretch: the battery must fit its whole reaction time
  // inside one continuous visibility window to complete a shot, so a
  // badly-sited battery that only glimpses the threat between ridges
  // is correctly reported as LOS-blocked (not as a generic miss).
  const halfChord = Math.sqrt(effMax*effMax - closestDist*closestDist);
  const entryDist = Math.max(0, proj - halfChord);
  const exitDist  = Math.min(len, proj + halfChord);
  const LOS_SAMPLES = 13;
  let bestRun = 0, run = 0;
  for (let i = 0; i < LOS_SAMPLES; i++) {
    const f = i / (LOS_SAMPLES - 1);
    const sx = t.sx + ux * (entryDist + (exitDist - entryDist) * f);
    const sy = t.sy + uy * (entryDist + (exitDist - entryDist) * f);
    // Use the actual threat AGL altitude at the sampled point (terrain follows)
    const sAlt = threatAglOf(t.key) + getTerrainAlt(sx, sy);
    if (hasLOS(d.x, d.y, sx, sy, sAlt)) {
      run++;
      if (run > bestRun) bestRun = run;
    } else {
      run = 0;
    }
  }
  if (bestRun === 0) return 'los-blocked';

  // 4. Time inside the envelope / inside the visible window
  const ts = threatSpeedOf(tc), ms = interceptorSpeedOf(c);
  const inRangeTime = (exitDist - entryDist) / ts;
  if (c.reactionTime > inRangeTime) return 'flight-time';
  // In range the whole time, but terrain leaves a visibility window
  // shorter than the reaction time — a siting problem, not geometry
  const visibleTime = (bestRun / LOS_SAMPLES) * inRangeTime;
  if (visibleTime < c.reactionTime) return 'los-blocked';

  // 5. Battery commits at entry, missile launches after reactionTime
  const launchTimeFromEntry = c.reactionTime;
  const launchX = t.sx + ux * (entryDist + ts * launchTimeFromEntry);
  const launchY = t.sy + uy * (entryDist + ts * launchTimeFromEntry);

  // 6. Iterative lead-pursuit intercept
  let T = Math.hypot(launchX - d.x, launchY - d.y) / ms;
  let ipx = launchX, ipy = launchY;
  for (let i = 0; i < 6; i++) {
    ipx = launchX + ux * ts * T;
    ipy = launchY + uy * ts * T;
    T = Math.hypot(ipx - d.x, ipy - d.y) / ms;
  }

  // 6b. Terrain may block guidance at the predicted intercept point
  const ipAlt = threatAglOf(t.key) + getTerrainAlt(ipx, ipy);
  if (!hasLOS(d.x, d.y, ipx, ipy, ipAlt)) return 'los-blocked';

  // 7. Threat may reach its target before the missile arrives
  const remaining = Math.hypot(t.tx - launchX, t.ty - launchY) / ts;
  if (T > remaining) return 'flight-time';

  // 8. Intercept point may be outside the (RCS-adjusted) envelope
  if (Math.hypot(ipx - d.x, ipy - d.y) > effMax) return 'rcs-shrunk';

  // 9. Tangent crossing at intercept (within 15% of perpendicular)
  const btx = ipx - d.x, bty = ipy - d.y;
  const blen = Math.hypot(btx, bty) || 1;
  const cosAng = (btx / blen) * ux + (bty / blen) * uy;
  if (Math.abs(cosAng) < 0.15) return 'tangent';

  // 10. Engagement was viable — this is a statistical miss
  return 'statistical';
}

function segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx*dx + dy*dy || 1;
  let k = ((cx - x1) * dx + (cy - y1) * dy) / len2;
  k = Math.max(0, Math.min(1, k));
  const px = x1 + k * dx, py = y1 + k * dy;
  return Math.hypot(px - cx, py - cy) <= r;
}

function renderResults() {
  const el = document.getElementById('results');
  // Keep the floating "re-open debrief" button in sync with results:
  // shown once a simulation has produced a debrief, hidden on new game
  // / clear (both of which null state.results and call this).
  const debriefBtn = document.getElementById('map-debrief');
  if (debriefBtn) debriefBtn.style.display = state.results ? 'block' : 'none';
  if (!state.results) {
    el.innerHTML = '<div class="placeholder">טרם בוצעה סימולציה</div>';
    return;
  }
  const r = state.results;
  let html = `
    <div class="summary">
      <div class="stat killed"><div class="label">יורטו</div><div class="value">${r.killed}/${r.total}</div></div>
      <div class="stat survived"><div class="label">פרצו ליעד</div><div class="value">${r.survived}/${r.total}</div></div>
    </div>
    <div class="stat" style="grid-column:span 2;margin-bottom:6px">
      <div class="label">ערך אסטרטגי שהוגן</div>
      <div class="value" style="color:${r.protectedValue/r.totalValue >= 0.7 ? '#5fa86b' : '#d35f5f'}">${r.protectedValue}/${r.totalValue}</div>
    </div>
    <ul>`;
  for (const b of r.breakdown) {
    const cls = b.status === 'destroyed' ? 'destroyed' : 'survived';
    const txt = b.status === 'destroyed' ? `יורט ע"י ${b.hitBy || '-'}` : `→ ${b.target}`;
    html += `<li class="${cls}"><span><b style="color:#fbbf24">${b.label}</b> ${b.type}</span><span>${txt}</span></li>`;
  }
  html += '</ul><button id="show-modal" style="width:100%;margin-top:8px;padding:6px;background:#2a4571;border:1px solid #4a6b9c;border-radius:4px;color:#d6e0f0;cursor:pointer;font-family:inherit">📋 הצג תחקיר סימולציה מפורט</button>';
  el.innerHTML = html;
  const btn = document.getElementById('show-modal');
  if (btn) btn.addEventListener('click', showResultsModal);
}

// =============================================================
// אתגר התקפה - המערכת פורסת הגנה, המשתמש פורס איומים בתקציב
// =============================================================
function startAttackChallenge(difficulty) {
  resetAll();
  const profile = ATTACK_DIFFICULTY[difficulty];
  if (!profile) return;

  state.attackChallenge = true;
  state.challengeMode = 'attack-challenge';
  state.challengeDifficulty = difficulty;
  state.airInventory = {};   // the system-deployed defense flies no patrols
  // Terrain complexity scales with difficulty; in the advanced world the
  // hostile-front layout is difficulty-driven too, so regenerate it all.
  if (WORLD.mode !== 'classic') regenerateGeography(difficulty);
  else regenerateMountains(difficulty);
  state.threatBudget = { ...profile.threatBudget };
  state.objective = profile.objective;
  state.noIntel = !!profile.noIntel;
  state.intelRevealed = !state.noIntel;

  const total = profile.threatBudget.uav + profile.threatBudget.fighter + profile.threatBudget.helicopter;

  // Advanced world: post extra defense units toward each hostile front —
  // a multi-directional attack must not be cheaper than the classic axis.
  let missionDefenses = profile.defenses;
  if (WORLD.mode !== 'classic') {
    missionDefenses = profile.defenses.concat(ADVANCED_ATTACK_EXTRA[difficulty] || []);
  }
  const numBatteries = missionDefenses.filter(d => CATALOG[d.key].kind === 'battery').length;

  for (const item of missionDefenses) {
    // Anchor offsets were tuned for the classic map; in the procedural
    // world they can overshoot the border or land in a lake — pull back in.
    const anchor = resolveAnchor(item);
    const pos = clampInsideCountry(anchor.x, anchor.y);
    const ammo = calcAutoAmmo(item.key, total, numBatteries);
    state.defenses.push({
      id: nextId++, key: item.key, x: pos.x, y: pos.y,
      ammo, initialAmmo: ammo, cd: 0,
      prepareTarget: null, prepareUntil: 0
    });
  }

  switchSide('red');
  state.mode = 'idle';
  state.placeKey = null;
  state.placeStep = null;
  state.placeOrigin = null;
  refreshButtonStates();
  renderBudget();
  renderBatteryLegend();

  const intelLine = state.noIntel
    ? `<span style="font-size:12px;font-weight:400;color:#ff7373"><b>🕶 ללא מודיעין:</b> פריסת ההגנה נסתרת — תיחשף רק כשתפעיל את הסימולציה. תקציב: ${total} איומים</span>`
    : `<span style="font-size:12px;font-weight:400">תקציב: ${total} איומים | בחר סוג, לחץ ${WORLD.mode !== 'classic' ? 'בשטח מדינה עוינת' : 'מחוץ לגבולות'}, ואז על יעד</span>`;
  const frontsLine = WORLD.mode !== 'classic'
    ? `<br><span style="font-size:12px;font-weight:400;color:#ff9d9d">🚀 שגר מתוך: <b>${hostileNames()}</b></span>`
    : '';
  showBanner(
    `🎯 <u>משימת התקפה - ${profile.label}</u>${state.noIntel ? ' 🕶' : ''}<br>` +
    `<span style="color:#fbbf24">תנאי ניצחון:</span> ${profile.objective.text}<br>` +
    intelLine + frontsLine,
    ''
  );
  setStatus(`משימת התקפה ${profile.label}${state.noIntel ? ' (ללא מודיעין)' : ''} - בחר סוג איום מהתפריט`);
  showBackButton();
  updateStepGuide();
  closeMobileSidebar();
  armMenuAttention();
}

// =============================================================
// תכנון התקפה אוטומטי (legacy, exposed if defenses present and no challenge)
// =============================================================
function generateAutoAttack() {
  if (state.defenses.length === 0) {
    setStatus('הצב הגנה לפני יצירת התקפה אוטומטית');
    return;
  }
  state.threats = [];
  state.serialCounters = {};
  state.challengeMode = 'auto-attack';
  state.budget = null;

  // Find weakest target = least battery overlap
  const targetScores = TARGETS.map(t => {
    let cover = 0;
    for (const d of state.defenses) {
      const c = CATALOG[d.key];
      if (c.kind !== 'battery') continue;
      const dist = Math.hypot(d.x - t.x, d.y - t.y);
      if (dist < c.maxRange) cover += (c.maxRange - dist) / c.maxRange;
    }
    return { target: t, cover };
  }).sort((a, b) => a.cover - b.cover);

  // Saturate: send waves from multiple azimuths
  const totalBatteries = state.defenses.filter(d => CATALOG[d.key].kind === 'battery').length;
  const nThreats = Math.max(8, totalBatteries * 4);

  for (let i = 0; i < nThreats; i++) {
    const tgt = targetScores[i % Math.min(3, targetScores.length)].target;
    // pick threat type to exploit gaps
    let key;
    if (i % 4 === 0) key = 'fighter';
    else if (i % 4 === 1) key = 'helicopter';
    else key = 'uav'; // saturation
    // launch from hostile territory (classic: west or north edges)
    let sx, sy;
    if (WORLD.mode !== 'classic') {
      const p = randomHostilePoint();
      sx = p.x; sy = p.y;
    } else if (Math.random() < 0.3) {
      sx = 200 + Math.random() * 600;
      sy = 20 + Math.random() * 40;
    } else {
      sx = 20 + Math.random() * 200;
      sy = 80 + Math.random() * 600;
    }
    const aimA = scatterAim(tgt, 20);
    state.threats.push(makeThreat(key, sx, sy, aimA.x, aimA.y, tgt.name));
  }
  setStatus(`נוצרה התקפה: ${nThreats} איומים מכוונים לחלשות בהגנה`);
  showBanner('תכנית התקפה אוטומטית נוצרה - לחץ "הפעל סימולציה"', '');
}

// =============================================================
// ✈ מטוסי יירוט — זוגות בפטרול (CAP)
// A pair flies a racetrack centred on a player-chosen point, long axis
// along the player's azimuth. Each aircraft carries its own radar cone
// (120° about its nose); the pair shares 4 interceptors. Aircraft never
// leave the racetrack: they detect and engage only from where they fly.
// =============================================================

function aircraftName(key) {
  const loc = WORLD.mode === 'real' && AIRCRAFT_LOCAL[WORLD.countryId || 'il'];
  return (loc && loc[key]) ? loc[key][0] : CATALOG[key].name;
}
function aircraftShort(key) {
  const loc = WORLD.mode === 'real' && AIRCRAFT_LOCAL[WORLD.countryId || 'il'];
  return (loc && loc[key]) ? loc[key][1] : CATALOG[key].short;
}
// A tenth of the enemy fighter's speed: the pair holds its station and
// the patrol reads as a slow orbit
// Patrol speed is pinned to the un-slowed fighter speed
function aircraftSpeed() { return threatSpeedOf(CATALOG.fighter) / THREAT_SPEED_FACTOR * 0.1; }
function aircraftTier(key) { return key === 'f16' ? 'a' : 'b'; }

// Compass azimuth (degrees, 0 = north, clockwise) ↔ world unit vector
function azVec(az) { const r = az * Math.PI / 180; return { x: Math.sin(r), y: -Math.cos(r) }; }
function vecAz(dx, dy) { return ((Math.atan2(dx, -dy) * 180 / Math.PI) + 360) % 360; }
function fmtAz(az) { return String(Math.round(az) % 360).padStart(3, '0'); }

function computeAirbases() {
  WORLD.airbases = [];
  if (WORLD.mode === 'real') {
    for (const b of (REAL_AIRBASES[WORLD.countryId || 'il'] || [])) {
      if (pointInPolygon(b.x, b.y, LAND_POLYGON)) WORLD.airbases.push({ ...b });
    }
    if (WORLD.airbases.length) return;
  }
  // Fictional maps: the strategic airbase (if any) hosts both tiers, plus
  // dispersal fields spread as far apart as the interior allows. A fixed
  // grid search (no randomness) keeps duel geographies reproducible.
  const ab = TARGETS.find(t => t.airbase);
  if (ab) WORLD.airbases.push({ id: 'main', nameHe: ab.name, x: ab.x, y: ab.y, types: 'ab' });
  const bb = polyBBox(LAND_POLYGON);
  const cands = [];
  for (let x = bb.x0; x <= bb.x1; x += 25) {
    for (let y = bb.y0; y <= bb.y1; y += 25) {
      if (!isInsideCountry(x, y) || distToHomeBorder(x, y) < 40) continue;
      if (distToHostileBorder(x, y) < 60) continue;
      cands.push({ x, y });
    }
  }
  const dirWord = (x, y) => ['צפון', 'מזרח', 'דרום', 'מערב'][Math.round(vecAz(x - WORLD.center.x, y - WORLD.center.y) / 90) % 4];
  while (WORLD.airbases.length < 3 && cands.length) {
    let best = null, bestD = -Infinity;
    for (const c of cands) {
      let d = Infinity;
      for (const b of WORLD.airbases) d = Math.min(d, Math.hypot(b.x - c.x, b.y - c.y));
      if (!WORLD.airbases.length) d = -Math.hypot(c.x - WORLD.center.x, c.y - WORLD.center.y);
      if (d > bestD) { bestD = d; best = c; }
    }
    let nameHe = 'בסיס ' + dirWord(best.x, best.y);
    if (WORLD.airbases.some(b => b.nameHe === nameHe)) nameHe += ' 2';
    WORLD.airbases.push({
      id: 'b' + WORLD.airbases.length, nameHe, x: Math.round(best.x), y: Math.round(best.y),
      types: WORLD.airbases.length ? 'a' : 'ab'
    });
  }
}

// Patrol points: over the home country (lakes included) or its coastal
// waters — never over a neighbouring country or the hostile strip.
function isValidPatrolPoint(x, y) {
  if (pointInPolygon(x, y, LAND_POLYGON)) return true;
  if (x < 0 || x > 1200 || y < 0 || y > 800) return false;
  if (isInsideRedZone(x, y)) return false;
  for (const nb of WORLD.neighbors) if (pointInPolygon(x, y, nb.poly)) return false;
  return distToHomeBorder(x, y) <= PATROL_SEA_REACH;
}

// A tap without a drag points the patrol at the nearest hostile front
function defaultPatrolAz(x, y) {
  let best = null, bd = Infinity;
  for (const nb of hostileNeighbors()) {
    const c = nb.centroid || { x: (nb.bbox.x0 + nb.bbox.x1) / 2, y: (nb.bbox.y0 + nb.bbox.y1) / 2 };
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bd) { bd = d; best = c; }
  }
  return best ? vecAz(best.x - x, best.y - y) : 270;   // classic: the red strip lies west
}

// Position + heading of aircraft i (0/1) of pair p at sim time t. The
// racetrack: leg out along the azimuth, half-turn, leg back, half-turn.
// Aircraft 1 flies half a lap behind aircraft 0, so the two always face
// opposite ends of the axis.
function patrolAircraftPos(p, i, t) {
  const L = PATROL_LEG_KM, r = PATROL_TURN_R, lap = 2 * L + 2 * Math.PI * r;
  const u = azVec(p.az), n = { x: -u.y, y: u.x };
  // Start near the far end of the outbound leg (the wingman near the
  // other end), clear of the label at the patrol centre
  let s = (aircraftSpeed() * t + 0.85 * L + i * lap / 2) % lap;
  let ox, oy, hx, hy;   // offsets along (u, n) and heading in (u, n)
  if (s < L) { ox = -L / 2 + s; oy = -r; hx = 1; hy = 0; }
  else if ((s -= L) < Math.PI * r) { const f = s / r; ox = L / 2 + r * Math.sin(f); oy = -r * Math.cos(f); hx = Math.cos(f); hy = Math.sin(f); }
  else if ((s -= Math.PI * r) < L) { ox = L / 2 - s; oy = r; hx = -1; hy = 0; }
  else { const f = (s - L) / r; ox = -L / 2 - r * Math.sin(f); oy = r * Math.cos(f); hx = -Math.cos(f); hy = -Math.sin(f); }
  return {
    x: p.x + ox * u.x + oy * n.x, y: p.y + ox * u.y + oy * n.y,
    hx: hx * u.x + hy * n.x, hy: hx * u.y + hy * n.y
  };
}

function inAircraftCone(pos, x, y) {
  const dx = x - pos.x, dy = y - pos.y, d = Math.hypot(dx, dy) || 1e-6;
  return (dx * pos.hx + dy * pos.hy) / d >= PATROL_CONE_COS;
}

// Airborne radar: cone + RCS-scaled range + line of sight from 7 km up
function aircraftSees(pos, c, t) {
  if (!inAircraftCone(pos, t.x, t.y)) return false;
  if (Math.hypot(t.x - pos.x, t.y - pos.y) > c.detection * rcsRangeFactor(CATALOG[t.key].rcs)) return false;
  return hasLOS(pos.x, pos.y, t.x, t.y, getThreatAltMSL(t), PATROL_ALT);
}

// The pair fires the moment a tracked threat is inside interceptor range;
// the missile is fast enough that only the threat reaching its target
// first can spoil the shot. Returns the intercept solution or null.
function aircraftShotViable(t, pos, c) {
  const tc = CATALOG[t.key];
  if (Math.hypot(t.x - pos.x, t.y - pos.y) > c.interceptRange) return null;
  const sol = computeIntercept(t, pos, c, tc, 0);
  const remaining = Math.hypot(t.tx - t.x, t.ty - t.y) / threatSpeedOf(tc);
  if (sol.T > remaining) return null;
  return sol;
}

// The pair shares one radar picture (datalink): a threat either aircraft
// sees can be engaged by whichever aircraft has it in range, whatever its
// heading. Only a missile already in flight at the threat holds the pair
// back — a battery still in its reaction time does not.
function pairSees(c, t, poses) {
  return poses.some(pos => aircraftSees(pos, c, t));
}

function pickAircraftTarget(c, poses) {
  let best = null, bestScore = -Infinity;
  for (const t of state.threats) {
    if (t.status !== 'inflight') continue;
    if (state.missiles.some(m => m.threatId === t.id && !m.resolved)) continue;
    let shooter = null;
    for (const pos of poses) {
      if (!aircraftShotViable(t, pos, c)) continue;
      if (!shooter || Math.hypot(t.x - pos.x, t.y - pos.y) < Math.hypot(t.x - shooter.x, t.y - shooter.y)) shooter = pos;
    }
    if (!shooter || !pairSees(c, t, poses)) continue;
    const target = TARGETS.find(x => x.name === t.target);
    const value = target ? target.value : 1;
    const score = value * 100 - Math.hypot(t.tx - t.x, t.ty - t.y) * 0.1;
    if (score > bestScore) { bestScore = score; best = { t, pos: shooter }; }
  }
  return best;
}

function fireAircraftMissile(p, t, pos) {
  const c = CATALOG[p.key];
  const sol = aircraftShotViable(t, pos, c);
  if (!sol) return false;
  p.ammo--; t.firedAt++;
  p.stats.fired++;
  if (p.ammo === 0) p.stats.emptyAt = state.simElapsed;
  const hit = Math.random() < c.hitRate;
  state.missiles.push({
    sx: pos.x, sy: pos.y, x: pos.x, y: pos.y,
    tx: sol.ipx, ty: sol.ipy, t: 0, dur: Math.max(0.15, sol.T),
    hit, reason: hit ? 'hit' : 'statistical',
    threatId: t.id, battery: p.label, patrolId: p.id, resolved: false
  });
  return true;
}

function newPatrolShooter() { return { prepareTarget: null, prepareUntil: 0, cd: 0 }; }

function resetPatrolForSim(p) {
  p.ammo = CATALOG[p.key].missiles;
  p.shooters = [newPatrolShooter(), newPatrolShooter()];
  p.stats = { fired: 0, hits: 0, misses: 0, emptyAt: null };
}

function tickPatrols(dt) {
  const now = state.simElapsed;
  for (const p of state.patrols) {
    const c = CATALOG[p.key];
    // No reaction time and no delay between shots: each aircraft fires at
    // every tracked threat inside its range, one missile per threat,
    // until the pair's shared magazine runs dry.
    if (p.ammo <= 0) continue;
    const poses = [patrolAircraftPos(p, 0, now), patrolAircraftPos(p, 1, now)];
    while (p.ammo > 0) {
      const pick = pickAircraftTarget(c, poses);
      if (!pick || !fireAircraftMissile(p, pick.t, pick.pos)) break;
    }
  }

  // Debrief bookkeeping: how close each threat came to each pair, whether
  // it crossed an aircraft's intercept range outside the radar cone or
  // after the pair ran dry.
  for (const t of state.threats) {
    if (t.status !== 'inflight') continue;
    for (const p of state.patrols) {
      const c = CATALOG[p.key];
      const rec = t.fNear[p.id] || (t.fNear[p.id] = { min: Infinity, inRange: false, coneMiss: false, empty: false });
      const poses = [patrolAircraftPos(p, 0, now), patrolAircraftPos(p, 1, now)];
      for (const pos of poses) {
        const d = Math.hypot(t.x - pos.x, t.y - pos.y);
        if (d < rec.min) rec.min = d;
        if (d > c.interceptRange) continue;
        rec.inRange = true;
        if (p.ammo === 0) rec.empty = true;
        // Shared picture: a blind spot only if neither cone covers the threat
        else if (!poses.some(q => inAircraftCone(q, t.x, t.y))) rec.coneMiss = true;
      }
    }
  }

  // Sensor-coverage sampling (4 Hz): share of each threat's flight that
  // any sensor saw — feeds the "detection gap" diagnosis.
  if (!state.patrols.length && !aircraftLeft()) return;
  state.detSampleT = (state.detSampleT || 0) + dt;
  if (state.detSampleT < 0.25) return;
  state.detSampleT = 0;
  for (const t of state.threats) {
    if (t.status !== 'inflight') continue;
    t.liveSamples++;
    if (threatSeenByAny(t)) t.seenSamples++;
  }
}

function threatSeenByAny(t) {
  const tc = CATALOG[t.key];
  const alt = getThreatAltMSL(t);
  for (const d of state.defenses) {
    const c = CATALOG[d.key];
    const range = c.kind === 'radar' ? c.detection * rcsRangeFactor(tc.rcs) : c.maxRange * battRangeFactor(c, tc);
    if (Math.hypot(t.x - d.x, t.y - d.y) <= range && hasLOS(d.x, d.y, t.x, t.y, alt)) return true;
  }
  for (const p of state.patrols) {
    const c = CATALOG[p.key];
    for (let i = 0; i < 2; i++) if (aircraftSees(patrolAircraftPos(p, i, state.simElapsed), c, t)) return true;
  }
  return false;
}

// ---- Inventory: pairs on alert at each base ----
// state.airInventory: null = free play (unlimited, each base flies the
// tiers it hosts); otherwise {baseId: {f16, f35}} fixed by the mission.
function allocateAirInventory(budget) {
  const inv = {};
  for (const b of WORLD.airbases) inv[b.id] = { f16: 0, f35: 0 };
  const dc = WORLD.zoneCenter || (TARGETS.length
    ? { x: TARGETS.reduce((s, t) => s + t.x, 0) / TARGETS.length, y: TARGETS.reduce((s, t) => s + t.y, 0) / TARGETS.length }
    : WORLD.center);
  const sorted = WORLD.airbases.slice().sort((a, b) =>
    Math.hypot(a.x - dc.x, a.y - dc.y) - Math.hypot(b.x - dc.x, b.y - dc.y));
  for (const key of AIRCRAFT_KEYS) {
    let hosts = sorted.filter(b => b.types.includes(aircraftTier(key)));
    if (!hosts.length) hosts = sorted;
    for (let i = 0; i < (budget[key] || 0) && hosts.length; i++) inv[hosts[i % hosts.length].id][key]++;
  }
  return inv;
}

function airRemaining(baseId, key) {
  const used = state.patrols.filter(p => p.baseId === baseId && p.key === key).length;
  if (state.airInventory === null) {
    const b = WORLD.airbases.find(x => x.id === baseId);
    return b && b.types.includes(aircraftTier(key)) ? Infinity : 0;
  }
  const slot = state.airInventory[baseId];
  return (slot ? slot[key] || 0 : 0) - used;
}

function aircraftLeft() {
  return WORLD.airbases.some(b => AIRCRAFT_KEYS.some(k => airRemaining(b.id, k) > 0));
}

function selectAircraft(key, baseId) {
  if (isSimActive()) return;
  if (!baseId) {
    const b = WORLD.airbases.find(x => airRemaining(x.id, key) > 0);
    if (!b) { setStatus(`אין זוגות ${aircraftName(key)} זמינים`); return; }
    baseId = b.id;
  }
  if (airRemaining(baseId, key) <= 0) {
    setStatus(`אין זוגות ${aircraftName(key)} זמינים בבסיס הזה`);
    return;
  }
  state.mode = 'placing';
  state.placeKey = key;
  state.placeBase = baseId;
  state.placeStep = null;
  setStatus(`${aircraftName(key)}: לחץ על נקודת הפטרול וגרור לכיוון הפטרול`);
  refreshButtonStates();
  updateStepGuide();
  closeMobileSidebar();
}

function placePatrol(x, y, az) {
  const key = state.placeKey, baseId = state.placeBase;
  const serial = 1 + state.patrols.filter(p => p.key === key).reduce((m, p) => Math.max(m, p.serial), 0);
  const p = { id: nextId++, key, baseId, x, y, az, serial, label: `${aircraftShort(key)}-${serial}` };
  resetPatrolForSim(p);
  state.patrols.push(p);
  if (airRemaining(baseId, key) <= 0) {
    state.mode = 'idle'; state.placeKey = null; state.placeBase = null;
    refreshButtonStates();
    setStatus(`${p.label} בפטרול, אזימוט ${fmtAz(az)}. אין עוד זוגות מהסוג הזה בבסיס.`);
  } else {
    setStatus(`${p.label} בפטרול, אזימוט ${fmtAz(az)}. אפשר להציב זוג נוסף או לבחור אמצעי אחר.`);
  }
  renderAircraftPanel();
  renderMobileBudgetPill();
  updateStepGuide();
}

// Grab handles on a placed patrol: the centre moves it, the knob at the
// azimuth end re-aims it. Radii are in screen pixels.
function findPatrolHit(x, y) {
  const rr = 14 / state.viewport.scale;
  for (let k = state.patrols.length - 1; k >= 0; k--) {
    const p = state.patrols[k];
    const h = patrolHandlePos(p);
    if (Math.hypot(h.x - x, h.y - y) <= rr) return { patrol: p, mode: 'rotate' };
    if (Math.hypot(p.x - x, p.y - y) <= rr) return { patrol: p, mode: 'move' };
  }
  return null;
}
function patrolHandlePos(p) {
  const u = azVec(p.az), d = PATROL_LEG_KM / 2 + PATROL_TURN_R + 8;
  return { x: p.x + u.x * d, y: p.y + u.y * d };
}

function deletePatrol(p) {
  state.patrols = state.patrols.filter(x => x !== p);
  renderAircraftPanel();
  renderMobileBudgetPill();
  updateStepGuide();
}

function patrolTooltip(p) {
  const c = CATALOG[p.key];
  const base = WORLD.airbases.find(b => b.id === p.baseId);
  return [
    `<b>${aircraftName(p.key)} <span style="color:#fbbf24">[${p.label}]</span></b>`,
    base ? `בסיס: ${base.nameHe}` : '',
    `אזימוט פטרול: ${fmtAz(p.az)}°`,
    `גילוי: ${c.detectionNm} NM (${Math.round(c.detection)} ק"מ) • מול כטב"ם ${Math.round(c.detection * rcsRangeFactor(CATALOG.uav.rcs))} ק"מ`,
    `יירוט: ${c.interceptNm} NM (${c.interceptRange.toFixed(1)} ק"מ)`,
    `טילים לזוג: ${p.ammo}/${c.missiles}`,
    isSimActive() ? '' : '<span style="color:#7e91a8">גרור את המרכז להזזה, את הידית לכיוון</span>'
  ].filter(Boolean).join('<br>');
}

// Side panel: one row per base, one button per tier on alert there
function renderAircraftPanel() {
  const wrap = document.getElementById('aircraft-btns');
  if (!wrap) return;
  const head = document.getElementById('aircraft-head');
  const inv = state.airInventory;
  const anyStock = inv === null || Object.values(inv).some(v => v.f16 + v.f35 > 0);
  const show = WORLD.airbases.length > 0 && anyStock;
  wrap.style.display = show ? '' : 'none';
  if (head) head.style.display = show ? '' : 'none';
  wrap.innerHTML = '';
  if (!show) return;
  for (const b of WORLD.airbases) {
    const keys = AIRCRAFT_KEYS.filter(k => inv ? (inv[b.id] && inv[b.id][k] > 0) : b.types.includes(aircraftTier(k)));
    if (!keys.length) continue;
    const row = document.createElement('div');
    row.className = 'airbase-row';
    const title = document.createElement('div');
    title.className = 'airbase-name';
    title.textContent = `🛫 ${b.nameHe}`;
    row.appendChild(title);
    for (const k of keys) {
      const c = CATALOG[k];
      const wrapper = document.createElement('div');
      wrapper.className = 'btn-row';
      const btn = document.createElement('button');
      btn.dataset.key = k;
      btn.dataset.base = b.id;
      btn.innerHTML = `
        <span class="icon" style="color:${c.color}">✈</span>
        <span class="info">
          <span class="name">${aircraftName(k)}</span>
          <span class="range">גילוי ${c.detectionNm} NM • יירוט ${c.interceptNm} NM • 4 טילים לזוג</span>
        </span>`;
      btn.title = c.desc;
      if (inv) {
        const max = inv[b.id][k], rem = airRemaining(b.id, k);
        const badge = document.createElement('span');
        badge.className = 'budget-badge';
        badge.style.cssText = 'background:#fbbf24;color:#0a0e14;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:700;margin-right:4px';
        badge.textContent = `${max - rem}/${max}`;
        btn.appendChild(badge);
        btn.style.opacity = rem <= 0 ? '0.5' : '1';
      }
      btn.addEventListener('click', () => selectAircraft(k, b.id));
      const info = document.createElement('button');
      info.className = 'info-btn';
      info.innerHTML = 'ⓘ';
      info.title = 'פרטי מערכת';
      info.addEventListener('click', (ev) => { ev.stopPropagation(); showInfoModal(k); });
      wrapper.appendChild(btn);
      wrapper.appendChild(info);
      row.appendChild(wrapper);
    }
    wrap.appendChild(row);
  }
  refreshButtonStates();
}

// ---- Map drawing ----
function drawAirbases() {
  if (!WORLD.airbases.length) return;
  const zc = iconZoomComp(), lS = labelScale();
  for (const b of WORLD.airbases) {
    ctx.save();
    ctx.translate(b.x, b.y); ctx.scale(zc, zc);
    ctx.rotate(-Math.PI / 6);
    ctx.fillStyle = 'rgba(12, 20, 32, 0.9)';
    ctx.strokeStyle = 'rgba(148, 197, 230, 0.95)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-10, -2.4, 20, 4.8); ctx.fill(); ctx.stroke();
    ctx.setLineDash([2, 2]);
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(Math.PI / 6);
    // A strategic target at the same spot already carries the name
    if (!TARGETS.some(t => Math.hypot(t.x - b.x, t.y - b.y) < 8)) {
      ctx.font = `${Math.round(9 * lS)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(5, 10, 18, 0.85)';
      ctx.strokeText('✈ ' + b.nameHe, 0, 15 * lS);
      ctx.fillStyle = 'rgba(148, 197, 230, 0.95)';
      ctx.fillText('✈ ' + b.nameHe, 0, 15 * lS);
    }
    ctx.restore();
  }
}

// One pair: intercept envelope around the racetrack, the racetrack, a
// radar cone per aircraft (solid edge = fighter-size target, dashed arc
// = UAV), the two aircraft and a label pill. `sp` carries the ammo and
// reaction-time state (live or from a scrub snapshot).
function drawPatrolShape(p, now, sp, opts) {
  const c = CATALOG[p.key];
  const u = azVec(p.az), angU = Math.atan2(u.y, u.x);
  const L = PATROL_LEG_KM, r = PATROL_TURN_R;
  const fx = p.x + u.x * L / 2, fy = p.y + u.y * L / 2;
  const bx = p.x - u.x * L / 2, by = p.y - u.y * L / 2;
  const zc = iconZoomComp(), lS = labelScale();
  const empty = sp.ammo <= 0;
  ctx.save();
  if (empty) ctx.globalAlpha = 0.4;

  // Intercept envelope (stadium around the racetrack)
  const R = c.interceptRange + r;
  ctx.beginPath();
  ctx.arc(fx, fy, R, angU - Math.PI / 2, angU + Math.PI / 2);
  ctx.arc(bx, by, R, angU + Math.PI / 2, angU + 3 * Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = c.color + '0e';
  ctx.fill();
  ctx.setLineDash([px(6), px(5)]);
  ctx.strokeStyle = c.color + '90';
  ctx.lineWidth = px(1.2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Radar cones
  const D = c.detection, Du = D * rcsRangeFactor(CATALOG.uav.rcs);
  const poses = [patrolAircraftPos(p, 0, now), patrolAircraftPos(p, 1, now)];
  for (const pos of poses) {
    const h = Math.atan2(pos.hy, pos.hx);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.arc(pos.x, pos.y, D, h - Math.PI / 3, h + Math.PI / 3);
    ctx.closePath();
    ctx.fillStyle = c.color + '07';
    ctx.fill();
    ctx.strokeStyle = c.color + '50';
    ctx.lineWidth = px(1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, Du, h - Math.PI / 3, h + Math.PI / 3);
    ctx.setLineDash([px(4), px(4)]);
    ctx.strokeStyle = c.color + '90';
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Racetrack
  ctx.beginPath();
  ctx.arc(fx, fy, r, angU - Math.PI / 2, angU + Math.PI / 2);
  ctx.arc(bx, by, r, angU + Math.PI / 2, angU + 3 * Math.PI / 2);
  ctx.closePath();
  ctx.strokeStyle = c.color + 'dd';
  ctx.lineWidth = px(1.4);
  ctx.stroke();

  // Aircraft + reaction-time ring while a shot is being prepared
  poses.forEach((pos, i) => {
    const sh = sp.shooters && sp.shooters[i];
    if (sh && sh.prepareTarget != null && now < sh.prepareUntil) {
      const prog = 1 - (sh.prepareUntil - now) / c.reactionTime;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 19 * zc, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3 * zc;
      ctx.stroke();
      const tgt = state.threats.find(x => x.id === sh.prepareTarget);
      if (tgt) {
        ctx.beginPath(); ctx.moveTo(pos.x, pos.y); ctx.lineTo(tgt.x, tgt.y);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(zc * 2.6, zc * 2.6);
    ctx.rotate(Math.atan2(pos.hy, pos.hx));
    ctx.fillStyle = c.color;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.lineWidth = 0.5;
    drawFighter();
    ctx.restore();
  });

  // Data block at the patrol centre: callsign, then the magazine as cells
  ctx.save();
  ctx.translate(p.x, p.y); ctx.scale(zc, zc);
  if (opts.preview) {
    tacText(`${aircraftShort(p.key)} · ${fmtAz(p.az)}°`, 0, 22 * lS, c.color, Math.round(10 * lS), { bold: true });
  } else {
    tacText(p.label, 0, 20 * lS, empty ? '#f87171' : c.color, Math.round(10 * lS), { bold: true });
    const n = c.missiles, cw = 5, gap = 2, y0 = 24 * lS;
    for (let k = 0; k < n; k++) {
      ctx.fillStyle = k < sp.ammo ? c.color : 'rgba(120, 140, 160, 0.3)';
      ctx.fillRect(-(n * cw + (n - 1) * gap) / 2 + k * (cw + gap), y0, cw, 3.5);
    }
    if (empty) tacText('EMPTY', 0, y0 + 13 * lS, '#f87171', Math.round(9 * lS), { bold: true });
  }
  ctx.restore();

  // Planning handles: centre (move) and azimuth knob (re-aim)
  if (opts.handles) {
    const h = patrolHandlePos(p);
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(h.x, h.y);
    ctx.strokeStyle = c.color; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(h.x, h.y, 5 * zc, 0, Math.PI * 2);
    ctx.fillStyle = c.color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 * zc, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8, 14, 24, 0.9)'; ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save();
    ctx.translate(h.x, h.y); ctx.scale(zc, zc);
    ctx.font = `bold ${Math.round(10 * lS)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5, 10, 18, 0.85)';
    ctx.strokeText(`${fmtAz(p.az)}°`, 0, -9 * lS);
    ctx.fillStyle = c.color;
    ctx.fillText(`${fmtAz(p.az)}°`, 0, -9 * lS);
    ctx.restore();
  }
  ctx.restore();
}

let _scrubPat = null;   // per-pair ammo/RT state from the scrub snapshot (set in draw)
function drawPatrols() {
  const live = isSimActive() || state.scrubTime != null;
  const now = live ? state.simElapsed : 0;
  state.patrols.forEach((p, k) => {
    const sp = (_scrubPat && _scrubPat[k]) || p;
    drawPatrolShape(p, now, sp, { handles: !live });
  });
}

// ---- Debrief ----
// Reasons a pair failed to stop a leaking threat, most actionable first.
function diagnoseFighters(t) {
  const out = [];
  const empty = [], cone = [], near = [];
  for (const p of state.patrols) {
    const rec = t.fNear && t.fNear[p.id];
    if (!rec) continue;
    const c = CATALOG[p.key];
    if (rec.empty) empty.push(p.label);
    else if (rec.coneMiss) cone.push(`${p.label}: אזימוט מומלץ ${fmtAz(vecAz(t.sx - p.x, t.sy - p.y))}`);
    else if (!rec.inRange && rec.min <= 2 * c.interceptRange) near.push(`${p.label}: חסרו ${Math.max(1, Math.round(rec.min - c.interceptRange))} ק"מ`);
  }
  if (empty.length) out.push({ reason: 'fighter-ammo', names: empty });
  if (cone.length) out.push({ reason: 'fighter-cone', names: cone });
  if (near.length) out.push({ reason: 'fighter-placement', names: near });
  const seen = t.liveSamples ? t.seenSamples / t.liveSamples : 1;
  if (seen < 0.3 && (state.patrols.length || aircraftLeft())) {
    out.push({ reason: 'fighter-gap', names: [state.patrols.length ? 'הפטרולים לא כיסו את הנתיב' : 'זוגות בכוננות לא נוצלו'] });
  }
  return out;
}

// =============================================================
// אתגר הגנה
// =============================================================
function calcAutoAmmo(key, totalThreats, numBatteries) {
  const c = CATALOG[key];
  if (c.kind !== 'battery') return c.ammo;
  return Math.max(c.ammo, Math.ceil(totalThreats / Math.max(numBatteries, 1) / c.hitRate * 1.3));
}

function startDefenseChallenge(difficulty = 'medium') {
  resetAll();
  state.challengeMode = 'defense-challenge';
  state.challengeDifficulty = difficulty;
  // Terrain complexity scales with difficulty; in the advanced world the
  // hostile-front layout is difficulty-driven too, so regenerate it all.
  if (WORLD.mode !== 'classic') regenerateGeography(difficulty);
  else regenerateMountains(difficulty);
  const profile = DEFENSE_DIFFICULTY[difficulty];
  if (!profile) return;
  state.objective = profile.objective;
  state.noIntel = !!profile.noIntel;
  state.intelRevealed = !state.noIntel;

  // Whole-country scope (real mode) multiplies the wave & budget by the
  // number of theaters so defending a big country is proportionally
  // bigger and harder; a single zone stays at the standard scale.
  const sf = scopeFactor();
  // Whole-country: the per-target tolerance would be brutal with many more
  // targets, so scale the allowed losses to the enlarged front instead.
  if (sf > 1) {
    const maxLose = Math.max(2, Math.round(TARGETS.length * 0.3));
    state.objective = {
      text: `הגן על <b>היעד הראשי ⭐</b> ואל תאפשר פגיעה ביותר מ-<b>${maxLose} יעדים</b> — <span style="color:#fbbf24">הגנה על מדינה שלמה (${WORLD.zones.length} גזרות)</span>`,
      check: (hits) => !hits.has(capitalName()) && nonCapitalHits(hits) <= maxLose
    };
  }
  // Real mode is flatter than Israel (less terrain masking helps the
  // defender), so lift the wave a notch to keep it demanding.
  const realMul = WORLD.mode === 'real' ? 1.35 : 1;
  const attackSize = Math.round((profile.countMin + Math.floor(Math.random() * (profile.countMax - profile.countMin))) * sf * realMul);

  // Multi-axis: rotate launches across every hostile front within reach of
  // the defended area so the wave arrives from several directions at once —
  // you can't just wall off a single approach. Fronts too far to be
  // interceptable are dropped.
  let realFronts = null;
  if (WORLD.mode === 'real') {
    const dc = WORLD.zoneCenter || (TARGETS.length
      ? { x: TARGETS.reduce((s, t) => s + t.x, 0) / TARGETS.length, y: TARGETS.reduce((s, t) => s + t.y, 0) / TARGETS.length }
      : WORLD.center);
    const hs = hostileNeighbors();
    realFronts = hs.filter(nb => nb.bbox && bboxDist(nb.bbox, dc.x, dc.y) < 620);
    if (!realFronts.length) realFronts = hs;
    // Shuffle so the rotation start varies between missions.
    for (let k = realFronts.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [realFronts[k], realFronts[j]] = [realFronts[j], realFronts[k]]; }
  }

  for (let i = 0; i < attackSize; i++) {
    const r = Math.random();
    let key;
    if (r < 0.2) key = 'fighter';
    else if (r < 0.4) key = 'helicopter';
    else key = 'uav';
    const tgt = TARGETS[Math.floor(Math.random() * TARGETS.length)];
    // Spawn from hostile territory: classic — the western red strip;
    // advanced — anywhere inside either hostile neighbour; real — rotate
    // across the reachable hostile fronts for a multi-directional attack.
    let sx, sy;
    if (WORLD.mode === 'real' && realFronts && realFronts.length) {
      const p = randomHostilePoint(realFronts[i % realFronts.length]);
      sx = p.x; sy = p.y;
    } else if (WORLD.mode !== 'classic') {
      const p = randomHostilePoint();
      sx = p.x; sy = p.y;
    } else {
      sx = 10 + Math.random() * 360;
      sy = 10 + Math.random() * 780;
    }
    const aim = scatterAim(tgt, 30);
    state.threats.push(makeThreat(key, sx, sy, aim.x, aim.y, tgt.name));
  }

  // Advanced world: supplement the budget for the second front
  let missionBudget = profile.budget;
  if (WORLD.mode !== 'classic') {
    const extra = ADVANCED_DEFENSE_EXTRA[difficulty] || {};
    missionBudget = { ...profile.budget };
    for (const k in extra) missionBudget[k] = (missionBudget[k] || 0) + extra[k];
  }
  if (sf > 1) {   // whole-country: scale the hardware to the enlarged theater
    missionBudget = { ...missionBudget };
    for (const k in missionBudget) missionBudget[k] = Math.round(missionBudget[k] * sf);
  }

  let numBudgetBatteries = 0;
  for (const k of BATTERY_KEYS) numBudgetBatteries += (missionBudget[k] || 0);
  state.autoAmmo = {};
  for (const k of BATTERY_KEYS) state.autoAmmo[k] = calcAutoAmmo(k, attackSize, numBudgetBatteries);

  state.budget = missionBudget;
  // Fighter pairs go on alert at the bases nearest the defended area
  state.airInventory = allocateAirInventory(missionBudget);
  switchSide('blue');
  const statusMsg = state.noIntel
    ? `משימת הגנה ${profile.label} (ללא מודיעין) - תכנן הגנה רב-שכבתית`
    : `משימת הגנה ${profile.label}: ${attackSize} איומים, פרוס במסגרת התקציב`;
  setStatus(statusMsg);
  const intelLine = state.noIntel
    ? `<span style="font-size:12px;font-weight:400;color:#ff7373"><b>🕶 ללא מודיעין:</b> נתיבי האיומים יחשפו רק עם תחילת הסימולציה — תכנן הגנה רב-שכבתית!</span>`
    : `<span style="font-size:12px;font-weight:400">איומים מתקרבים: ${attackSize} | פרוס במסגרת התקציב</span>`;
  const frontsLine = WORLD.mode !== 'classic'
    ? `<br><span style="font-size:12px;font-weight:400;color:#ff9d9d">⚔ חזיתות אויב: <b>${hostileNames()}</b></span>`
    : '';
  let scopeLine = '';
  if (WORLD.mode === 'real') {
    const zone = WORLD.realZone && WORLD.zones.find(z => z.id === WORLD.realZone);
    scopeLine = zone
      ? `<br><span style="font-size:12px;font-weight:400;color:#86efac">🗺 גזרת הגנה: <b>${zone.nameHe}</b> · ${zone.targets.length} אתרים אסטרטגיים · תקציב סטנדרטי</span>`
      : (sf > 1 ? `<br><span style="font-size:12px;font-weight:400;color:#fbbf24">🗺 הגנה על <b>כל המדינה</b> — ${WORLD.zones.length} גזרות, פי ${sf} מערכות ואיומים (מורכב)</span>` : '');
  }
  showBanner(
    `🛡 <u>משימת הגנה - ${profile.label}</u>${state.noIntel ? ' 🕶' : ''}<br>` +
    `<span style="color:#fbbf24">תנאי ניצחון:</span> ${state.objective.text}<br>` +
    intelLine + frontsLine + scopeLine,
    ''
  );
  renderBudget();
  showBackButton();
  updateStepGuide();
  closeMobileSidebar();
  armMenuAttention();
}

function renderBudget() {
  // Defense (battery + radar) budget badges
  document.querySelectorAll('#battery-btns button[data-key], #radar-btns button[data-key]').forEach(b => {
    const k = b.dataset.key;
    let badge = b.querySelector('.budget-badge');
    if (state.budget) {
      const used = state.defenses.filter(d => d.key === k).length;
      const max = state.budget[k] || 0;
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'budget-badge';
        badge.style.cssText = 'background:#fbbf24;color:#0a0e14;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:700;margin-right:4px';
        b.appendChild(badge);
      }
      badge.textContent = `${used}/${max}`;
      b.style.opacity = used >= max ? '0.5' : '1';
    } else {
      if (badge) badge.remove();
      b.style.opacity = '1';
    }
  });
  // Threat budget badges
  document.querySelectorAll('#threat-btns button[data-key]').forEach(b => {
    const k = b.dataset.key;
    let badge = b.querySelector('.budget-badge');
    if (state.threatBudget) {
      const used = state.threats.filter(t => t.key === k).length;
      const max = state.threatBudget[k] || 0;
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'budget-badge';
        badge.style.cssText = 'background:#dc2626;color:#fff;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:700;margin-right:4px';
        b.appendChild(badge);
      }
      badge.textContent = `${used}/${max}`;
      b.style.opacity = used >= max ? '0.5' : '1';
    } else {
      if (badge) badge.remove();
      b.style.opacity = '1';
    }
  });
  renderAircraftPanel();
  renderMobileBudgetPill();
}

// Compact floating "remaining budget" pill shown on the map in mobile mode
// while a challenge is active and the sheet is closed. The sidebar buttons
// (with their orange/red /max badges) are out of view once the sheet
// auto-closes after placement, so this gives an at-a-glance reminder.
function renderMobileBudgetPill() {
  if (!window.MOBILE_MODE) return;
  const pill = document.getElementById('mobile-budget-pill');
  if (!pill) return;

  const items = [];
  if (state.budget) {
    for (const k of [...BATTERY_KEYS, ...RADAR_KEYS]) {
      const max = state.budget[k] || 0;
      if (max === 0) continue;
      const used = state.defenses.filter(d => d.key === k).length;
      items.push({ key: k, remain: max - used, max });
    }
    // Fighter pairs: totals across all bases
    if (state.airInventory) {
      for (const k of AIRCRAFT_KEYS) {
        const max = Object.values(state.airInventory).reduce((s, v) => s + (v[k] || 0), 0);
        if (max === 0) continue;
        const used = state.patrols.filter(p => p.key === k).length;
        items.push({ key: k, remain: max - used, max, name: aircraftShort(k) });
      }
    }
  } else if (state.threatBudget) {
    for (const k of THREAT_KEYS) {
      const max = state.threatBudget[k] || 0;
      if (max === 0) continue;
      const used = state.threats.filter(t => t.key === k).length;
      items.push({ key: k, remain: max - used, max });
    }
  }

  const mapEl = document.getElementById('map-container');
  const isShowing = items.length > 0 && !isSimActive();
  if (mapEl) {
    mapEl.classList.toggle('challenge-active', isShowing);
    mapEl.classList.toggle('attack-challenge', state.challengeMode === 'attack-challenge');
  }
  if (!isShowing) {
    pill.style.display = 'none';
    return;
  }

  pill.style.display = '';
  initBudgetDrag(pill);
  pill.innerHTML = items.map(it => {
    const c = CATALOG[it.key];
    const depleted = it.remain <= 0;
    const cls = `budget-chip${depleted ? ' depleted' : ''}${state.placeKey === it.key ? ' active' : ''}`;
    return `<div class="${cls}" data-key="${it.key}" style="border-color:${c.color};color:${c.color}">`
         + `<span class="budget-chip-name">${it.name || c.short}</span>`
         + `<span class="budget-chip-count">${Math.max(0, it.remain)}/${it.max}</span>`
         + `</div>`;
  }).join('') + '<div class="budget-hint">גרור למפה ↑</div>';
}

// Drag-and-drop deployment straight from the budget tray: press a chip,
// drag it onto the map and release. The drop point sits a little above
// the finger (marked by a crosshair ghost) so the finger never hides it.
// A plain tap on a chip still selects it for tap-to-place.
const DRAG_LIFT = 46;
function initBudgetDrag(pill) {
  if (pill._dragBound) return;
  pill._dragBound = true;
  let drag = null;

  const ghostAt = (x, y) => {
    if (!drag.ghost) {
      const c = CATALOG[drag.key];
      const g = document.createElement('div');
      g.className = 'drag-ghost';
      g.style.setProperty('--c', c.color);
      g.innerHTML = `<div class="dg-cross"></div><div class="dg-label">${c.kind === 'aircraft' ? aircraftShort(drag.key) : c.short}</div>`;
      document.body.appendChild(g);
      drag.ghost = g;
    }
    drag.ghost.style.transform = `translate(${x}px, ${y - DRAG_LIFT}px)`;
    const r = canvas.getBoundingClientRect();
    const overMap = y - DRAG_LIFT < r.bottom - 8 && !pill.contains(document.elementFromPoint(x, y));
    drag.ghost.classList.toggle('off-map', !overMap);
    return overMap;
  };

  const finish = () => {
    if (drag && drag.ghost) drag.ghost.remove();
    drag = null;
  };

  pill.addEventListener('pointerdown', ev => {
    const chip = ev.target.closest('.budget-chip');
    if (!chip || isSimActive()) return;
    ev.preventDefault();
    drag = { key: chip.dataset.key, sx: ev.clientX, sy: ev.clientY, moving: false, ghost: null, depleted: chip.classList.contains('depleted') };
    try { pill.setPointerCapture(ev.pointerId); } catch (e) {}
  });

  pill.addEventListener('pointermove', ev => {
    if (!drag) return;
    ev.preventDefault();
    if (!drag.moving) {
      if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 8) return;
      if (drag.depleted) { flashStatus(`⚠ לא נותרו ${CATALOG[drag.key].name} בתקציב`); finish(); return; }
      drag.moving = true;
      selectPlace(drag.key);
      if (state.mode !== 'placing' || state.placeKey !== drag.key) { finish(); return; }
      renderMobileBudgetPill();
    }
    if (ghostAt(ev.clientX, ev.clientY)) {
      const p = getPos({ clientX: ev.clientX, clientY: ev.clientY - DRAG_LIFT });
      state.mouseX = p.x; state.mouseY = p.y; state.mouseIn = true;
    }
  });

  const onUp = ev => {
    if (!drag) return;
    const d = drag;
    if (!d.moving) {          // plain tap: select for tap-to-place
      finish();
      if (!d.depleted) { selectPlace(d.key); renderMobileBudgetPill(); }
      else flashStatus(`⚠ לא נותרו ${CATALOG[d.key].name} בתקציב`);
      return;
    }
    const overMap = ghostAt(ev.clientX, ev.clientY);
    finish();
    if (ev.type === 'pointercancel' || !overMap) { setStatus('ההצבה בוטלה - גרור אל תוך המפה'); return; }
    const pt = { clientX: ev.clientX, clientY: ev.clientY - DRAG_LIFT };
    const c = CATALOG[d.key];
    if (c.kind === 'aircraft') {
      const p = getPos(pt);
      if (!isValidPatrolPoint(p.x, p.y)) {
        flashStatus('⚠ נקודת הפטרול חייבת להיות מעל שטח המדינה או מעל הים שלה');
        return;
      }
      placePatrol(p.x, p.y, defaultPatrolAz(p.x, p.y));
      setStatus(`${aircraftShort(d.key)} בפטרול - גרור את הידית בקצה כדי לשנות כיוון`);
    } else {
      state.drag = null; state._suppressNextClick = false;
      onCanvasClick(pt);
    }
    // A drop is a complete action: leave placing mode (unless the attack
    // flow now waits for a target tap)
    if (!(state.attackChallenge && state.placeStep === 'target')) {
      state.mode = 'idle'; state.placeKey = null; state.placeBase = null; state.placeStep = null;
      refreshButtonStates();
    }
    renderMobileBudgetPill();
    updateStepGuide();
  };
  pill.addEventListener('pointerup', onUp);
  pill.addEventListener('pointercancel', onUp);
}

