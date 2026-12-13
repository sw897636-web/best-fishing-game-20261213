// fish.js — fish as agents. Each holds its layer, cruises, and only leaves
// it for a hook that is actually presented in its water, with bait it wants.

import { VIEW, layerY, layerOfY, clamp } from './world.js';
import { speciesForSpot } from './species.js';
import { baitAppeal } from './gear.js';
import { range, chance } from './rng.js';

export function stockLake(state) {
  const table = speciesForSpot(state.spot.id, state.dayPart);
  const totalWeight = table.reduce((sum, row) => sum + row.weight, 0);
  state.fish = [];
  for (let i = 0; i < 15; i++) {
    let roll = state.rng() * totalWeight;
    let species = table[0].species;
    for (const row of table) {
      roll -= row.weight;
      if (roll <= 0) { species = row.species; break; }
    }
    state.fish.push(makeFish(state, species));
  }
}

export function makeFish(state, species, x) {
  const homeY = layerY(species, state.spot, state.hour);
  return {
    species,
    x: x ?? range(state.rng, 240, VIEW.sceneWidth - 60),
    y: homeY + range(state.rng, -16, 16),
    homeY,
    dir: chance(state.rng, 0.5) ? 1 : -1,
    speed: range(state.rng, 14, 30) * (species.length / 60),
    phase: range(state.rng, 0, Math.PI * 2),
    sizeScale: range(state.rng, 0.8, 1.25),
    mood: 'cruise', // cruise | curious | nibbling | hooked | fleeing
    interest: 0,
    nibbleTimer: 0,
  };
}

// The hook's layer decides who even looks. Returns the fish closest to
// committing, so the bite logic can read it.
export function updateFish(state, dt) {
  const hook = state.hook;
  const hookLayer = hook.inWater ? layerOfY(hook.y, state.spot, state.hour) : null;
  let best = null;

  for (const fish of state.fish) {
    fish.phase += dt * (2.2 + fish.speed * 0.05);
    fish.homeY = layerY(fish.species, state.spot, state.hour);

    if (fish.mood === 'hooked') continue; // the fight drives it

    if (fish.mood === 'fleeing') {
      fish.x += fish.dir * 190 * dt;
      fish.y += (fish.homeY - fish.y) * dt * 1.5;
      if (fish.x < 150 || fish.x > VIEW.sceneWidth - 20) fish.mood = 'cruise';
      continue;
    }

    const wantsHook = hook.inWater
      && state.phase === 'waiting'
      && (hookLayer === fish.species.layer || (hookLayer === 'edge' && fish.species.layer !== 'warm'))
      && Math.abs(fish.x - hook.x) < 300 * baitAppeal(state.bait, fish.species);

    if (wantsHook) {
      fish.mood = 'curious';
      const appeal = baitAppeal(state.bait, fish.species);
      fish.interest = Math.min(1, fish.interest + dt * 0.34 * appeal);
      const dx = hook.x - fish.x;
      const dy = hook.y - fish.y;
      const dist = Math.hypot(dx, dy) || 1;
      const approach = 34 + fish.interest * 60;
      if (dist > fish.species.length * 0.42) {
        fish.x += (dx / dist) * approach * dt;
        fish.y += (dy / dist) * approach * dt;
        fish.dir = dx >= 0 ? 1 : -1;
      } else if (fish.interest > 0.55) {
        fish.mood = 'nibbling';
      }
      if (!best || fish.interest > best.interest) best = fish;
    } else {
      fish.mood = 'cruise';
      fish.interest = Math.max(0, fish.interest - dt * 0.5);
      fish.x += fish.dir * fish.speed * dt;
      fish.y += (fish.homeY + Math.sin(fish.phase * 0.7) * 7 - fish.y) * dt * 1.2;
      if (fish.x < 170) fish.dir = 1;
      if (fish.x > VIEW.sceneWidth - 46) fish.dir = -1;
      fish.x = clamp(fish.x, 150, VIEW.sceneWidth - 24);
    }
  }
  return best;
}

export function scatterFish(state, except) {
  for (const fish of state.fish) {
    if (fish === except) continue;
    if (Math.abs(fish.x - state.hook.x) < 220) {
      fish.mood = 'fleeing';
      fish.dir = fish.x < state.hook.x ? -1 : 1;
      fish.interest = 0;
    }
  }
}
