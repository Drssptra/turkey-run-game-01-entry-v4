// Tom's Thanksgiving Dash — tuning and world constants.
// One clear job: every number the game balances on lives here.
export const CANVAS = { width: 1280, height: 720 };
export const GROUND_Y = 612;
export const PIXELS_PER_METER = 50;
export const TOTAL_DISTANCE_M = 3600;

export const TURKEY = {
  x: 260,
  minX: 110,
  maxX: 880,
  width: 64,
  height: 62,
  duckHeight: 38,
  runSpeed: 300,
  maxSpeed: 560,
  jumpVelocity: -980,
  gravity: 2650,
  dashSpeed: 900,
  dashTime: 0.38,
  dashCooldown: 2.2,
};

export const FARMER = {
  startGap: 240,
  maxGap: 300,
  catchGap: 6,
  // Farmer speeds are offsets above the turkey's own pace, so the chase
  // feels the same in every zone: patrol drifts him away slowly, a
  // suspicious farmer closes in, a hunting farmer sprints.
  patrolOffset: 8,
  suspiciousOffset: 55,
  huntingOffset: 110,
  suspiciousGap: 200,
  huntingGap: 120,
  windedAfter: 1.8,
  windedBonus: 190,
  knifeThrowInterval: 3.2,
};

// Three zones, farmyard to kitchen, each harder than the last.
export const ZONES = [
  {
    name: 'THE FARMYARD',
    start: 0,
    end: 1200,
    sky: ['#ffd98a', '#ffb347', '#ff8f5e'],
    ground: '#8a5a2b',
    grass: '#7fae4c',
    obstacleGap: [360, 620],
    knifeRate: 0,
    label: 'ZONE 1 / 3 — THE FARMYARD',
  },
  {
    name: 'THE BARN',
    start: 1200,
    end: 2400,
    sky: ['#e8a34c', '#c97b2d', '#8f4d1a'],
    ground: '#6b4423',
    grass: '#a8873f',
    obstacleGap: [330, 580],
    knifeRate: 0.3,
    label: 'ZONE 2 / 3 — THE BARN',
  },
  {
    name: 'THE KITCHEN',
    start: 2400,
    end: 3600,
    sky: ['#f7c873', '#e89b4a', '#b85c28'],
    ground: '#7a3f22',
    grass: '#c98f4e',
    obstacleGap: [300, 520],
    knifeRate: 0.85,
    label: 'ZONE 3 / 3 — THE KITCHEN',
  },
];

export const PICKUPS = {
  corn: { score: 50, color: '#ffd23f' },
  feather: { score: 100, color: '#fff3d6' },
  pie: { score: 150, color: '#e2703a' },
  goldenCorn: { score: 250, color: '#ffe95e' },
};

export const OBSTACLES = {
  fence: { width: 46, height: 58, score: 10 },
  haybale: { width: 74, height: 62, score: 10 },
  crate: { width: 64, height: 64, score: 15 },
  pitchfork: { width: 40, height: 70, score: 15 },
  barrel: { width: 58, height: 66, score: 15 },
  oven: { width: 96, height: 92, score: 25 },
  pot: { width: 70, height: 52, score: 20 },
};

export const STEP = 1 / 60;
