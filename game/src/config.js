// GOBBLE RUN — tuning and stage definitions.
// Every number that shapes how the game feels lives here, so tuning is one file.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612; // y of the ground line

// The escape: 2400 m across four stages of 600 m each.
export const TOTAL_DISTANCE = 2400;
export const STAGE_LENGTH = 600;

export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    from: 0,
    sky: ['#ffb347', '#ff8c42', '#e86a5a'],
    ground: '#a9713d',
    grass: '#7fae4c',
    dark: false,
    hazards: ['fence', 'puddle', 'haybale'],
    hides: ['haystack'],
    spawnGap: [420, 700],
  },
  {
    id: 'barn',
    name: 'BARN',
    from: 600,
    sky: ['#c96f3f', '#8e4a3a', '#5d2f33'],
    ground: '#7d5a34',
    grass: '#6d8a44',
    dark: false,
    hazards: ['crate', 'lantern', 'haybale'],
    hides: ['crate'],
    spawnGap: [380, 640],
  },
  {
    id: 'kitchen',
    name: 'KITCHEN',
    from: 1200,
    sky: ['#f7c873', '#e8a04c', '#c97e33'],
    ground: '#8a5a2e',
    grass: '#b98a4a',
    dark: false,
    hazards: ['oven', 'pot', 'knife'],
    hides: ['pot'],
    spawnGap: [340, 600],
  },
  {
    id: 'moonlight',
    name: 'MOONLIGHT YARD',
    from: 1800,
    sky: ['#1d2b53', '#2c3e6b', '#4a3a6b'],
    ground: '#4a3524',
    grass: '#3d5a34',
    dark: true,
    hazards: ['fence', 'puddle', 'fallingpot'],
    hides: ['haystack'],
    spawnGap: [320, 560],
  },
];

// Turkey physics (pixels, seconds).
export const TURKEY = {
  x: 300, // fixed screen x; the world scrolls past
  w: 86,
  h: 96,
  runSpeed: 340, // world scroll speed (px/s) at base pace
  gravity: 2600,
  jumpVel: -980,
  doubleJumpVel: -820,
  slideTime: 0.55,
  dashTime: 0.28,
  dashBoost: 520,
  dashCost: 34, // meter 0..100
  dashRegen: 16, // per second
  hideRange: 130, // px from a hide spot to duck behind it
};

// Farmer chase tuning.
export const FARMER = {
  startGap: 260, // px behind the turkey at run start
  catchGap: 46, // px: closer than this and he grabs the turkey
  baseSpeed: 310, // px/s, slower than the turkey's run: he falls behind
  sprintSpeed: 440, // when the eye meter is full (SPOTTED burst)
  searchSpeed: 150, // slow walk while searching
  cornerSpeed: 430, // lunge when he corners you at a hide spot
  catchShove: 190, // px he is pushed back after a catch
};

// Scoring.
export const SCORE = {
  perMetre: 4,
  corn: 100,
  feather: 25,
  closeCall: 50,
  comboStep: 0.25, // +25% per combo step, capped at x2
  comboMax: 2,
  rushMultiplier: 2,
  rushSeconds: 10,
};

// How fast the run ramps up.
export const DIFFICULTY = {
  speedPerMetre: 0.045, // +px/s of scroll per metre run
  maxExtraSpeed: 130,
  gapShrinkPerMetre: 0.02, // farmer gains a little as you tire
};

export const LIVES = 3;

// Hard mode ("Thanksgiving Eve"), unlocked after the first escape.
export const HARD_MODE = {
  speedBonus: 70,
  gapPenalty: 60, // farmer starts closer
  spawnTighten: 0.82, // spawn gaps multiplied by this
  scoreBonus: 1.5,
};
