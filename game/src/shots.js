// shots.js — deterministic poses for the entry screenshots, reached with
// ?shot=cover|bite|shop|dusk. Each pose drives the real game state into a
// moment worth showing, then freezes time so the render is repeatable.

import { VIEW, bandYAt } from './world.js';
import { makeFish } from './fish.js';
import { speciesById } from './species.js';
import { rodById, baitById } from './gear.js';

function seedCreel(state, rows) {
  state.creel = rows.map(([id, weightKg, value]) => ({
    speciesId: id, name: speciesById(id).name, weightKg, value,
    layer: speciesById(id).layer, hour: state.hour,
  }));
  state.dayLog = [...state.creel];
}

function placeFish(state, id, x, y, dir = -1, scale = 1.15) {
  const fish = makeFish(state, speciesById(id), x);
  fish.y = y;
  fish.homeY = y;
  fish.dir = dir;
  fish.sizeScale = scale;
  fish.phase = 1.3;
  state.fish.push(fish);
  return fish;
}

export function applyShot(state, name) {
  state.frozen = true;
  state.time = 7.4;
  state.day = 3;
  state.coins = 148;

  if (name === 'cover') {
    // Mid-fight on the shelf, caught at the surge: an ember bream hooked
    // right on the layer line, line alarm-red, six fish already in the creel.
    state.spot = state.spots.shelf;
    state.hour = 17.4;
    state.rod = rodById('ash');
    state.bait = baitById('layerleech');
    seedCreel(state, [
      ['sunperch', 0.52, 7], ['reedling', 0.31, 4], ['frostfin', 1.24, 21],
      ['ember-bream', 1.46, 19], ['glassling', 0.14, 3], ['frostfin', 0.98, 17],
    ]);
    const bandY = bandYAt(state.spot, state.hour);
    state.fish = [];
    placeFish(state, 'sunperch', 420, VIEW.surfaceY + 74, 1, 1.1);
    placeFish(state, 'glassling', 640, VIEW.surfaceY + 44, -1, 1.2);
    placeFish(state, 'reedling', 300, bandY - 92, 1, 1.05);
    placeFish(state, 'frostfin', 690, bandY + 128, -1, 1.15);
    placeFish(state, 'slate-eel', 520, VIEW.bottomY - 64, 1, 1.0);
    const hero = placeFish(state, 'ember-bream', 545, bandY + 6, -1, 1.35);
    hero.mood = 'hooked';
    state.hookedFish = hero;
    state.phase = 'fight';
    state.tension = 0.82;
    state.fight = { distance: 330, stamina: 0.62, surgeTimer: 2, surging: 0.9, overTension: 0, slackTime: 0, reelClick: 0 };
    state.hook = { x: hero.x - 42, y: hero.y - 4, inWater: true, targetDepthY: bandY, bobberY: VIEW.surfaceY + 8 };
    state.ripples = [
      { x: state.hook.x, y: VIEW.surfaceY + 2, r: 30, age: 0.5 },
      { x: state.hook.x, y: VIEW.surfaceY + 2, r: 16, age: 0.2 },
    ];
  } else if (name === 'bite') {
    // The plunge: bobber down, rings spreading, a frostfin on the hook
    // below the band and the strike prompt up.
    state.spot = state.spots.shelf;
    state.hour = 8.2;
    state.bait = baitById('glowgrub');
    seedCreel(state, [['sunperch', 0.44, 6], ['ember-bream', 1.12, 15]]);
    const bandY = bandYAt(state.spot, state.hour);
    state.fish = [];
    placeFish(state, 'sunperch', 360, VIEW.surfaceY + 66, 1, 1.1);
    placeFish(state, 'glassling', 700, VIEW.surfaceY + 40, -1, 1.15);
    placeFish(state, 'ember-bream', 300, bandY - 6, 1, 1.1);
    const biter = placeFish(state, 'frostfin', 566, bandY + 96, -1, 1.3);
    biter.mood = 'nibbling';
    state.bitingFish = biter;
    state.phase = 'bite';
    state.biteTimer = 0.7;
    state.hook = { x: 512, y: bandY + 92, inWater: true, targetDepthY: bandY + 92, bobberY: VIEW.surfaceY + 23 };
    state.ripples = [
      { x: 512, y: VIEW.surfaceY + 2, r: 52, age: 0.9 },
      { x: 512, y: VIEW.surfaceY + 2, r: 34, age: 0.55 },
      { x: 512, y: VIEW.surfaceY + 2, r: 17, age: 0.22 },
    ];
  } else if (name === 'shop') {
    // The tackle shop open, cast arcs drawn, a quiet line in the water.
    state.spot = state.spots.shelf;
    state.hour = 11.5;
    state.ledgerTab = 'shop';
    state.owned.rods = ['willow', 'ash'];
    state.owned.baits = ['worm', 'mayfly', 'glowgrub'];
    state.rod = rodById('ash');
    state.bait = baitById('mayfly');
    seedCreel(state, [['sunperch', 0.58, 8], ['reedling', 0.26, 4], ['ember-bream', 1.31, 18]]);
    const bandY = bandYAt(state.spot, state.hour);
    state.fish = [];
    placeFish(state, 'sunperch', 470, VIEW.surfaceY + 70, -1, 1.2);
    placeFish(state, 'glassling', 650, VIEW.surfaceY + 42, 1, 1.1);
    placeFish(state, 'frostfin', 600, bandY + 120, -1, 1.1);
    placeFish(state, 'ember-bream', 330, bandY + 2, 1, 1.15);
    state.phase = 'waiting';
    state.hook = { x: 520, y: VIEW.surfaceY + 78, inWater: true, targetDepthY: VIEW.surfaceY + 78, bobberY: VIEW.surfaceY };
    state.ripples = [{ x: 520, y: VIEW.surfaceY + 2, r: 22, age: 0.4 }];
  } else if (name === 'dusk') {
    // Last light over the Deep Cold Hole: the band risen, lanternfish lit,
    // one of them hooked and glowing on the line.
    state.spot = state.spots.hole;
    state.hour = 19.3;
    state.rod = rodById('carbon');
    state.bait = baitById('glowgrub');
    seedCreel(state, [
      ['frostfin', 1.41, 23], ['slate-eel', 1.87, 27], ['lanternfish', 0.72, 24],
      ['ember-bream', 1.58, 20], ['frostfin', 1.05, 18],
    ]);
    const bandY = bandYAt(state.spot, state.hour);
    state.fish = [];
    placeFish(state, 'glassling', 430, VIEW.surfaceY + 52, 1, 1.1);
    placeFish(state, 'lanternfish', 700, bandY + 150, -1, 1.05);
    placeFish(state, 'lanternfish', 330, bandY + 210, 1, 0.95);
    placeFish(state, 'slate-eel', 620, VIEW.bottomY - 58, -1, 1.05);
    const hero = placeFish(state, 'lanternfish', 540, bandY + 88, -1, 1.4);
    hero.mood = 'hooked';
    state.hookedFish = hero;
    state.phase = 'fight';
    state.tension = 0.64;
    state.fight = { distance: 325, stamina: 0.5, surgeTimer: 2, surging: 0, overTension: 0, slackTime: 0, reelClick: 0 };
    state.hook = { x: hero.x - 34, y: hero.y - 4, inWater: true, targetDepthY: bandY + 88, bobberY: VIEW.surfaceY + 6 };
    state.ripples = [{ x: state.hook.x, y: VIEW.surfaceY + 2, r: 26, age: 0.45 }];
  }
  state.dayPart = state.hour < 9 ? 'dawn' : state.hour < 16.5 ? 'day' : 'dusk';
}
