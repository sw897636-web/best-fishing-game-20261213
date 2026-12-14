// angling.js — the act of fishing: charge a cast, present the hook at a
// chosen depth, read the nibble, strike on the take, then play the fish
// against line tension. Mashing loses fish; watching wins them.

import { VIEW, clamp, lerp, layerOfY } from './world.js';
import { scatterFish } from './fish.js';
import { sfx } from './audio.js';
import { range } from './rng.js';

export const ROD_TIP = { x: 196, y: 74 };

export function resetHook(state) {
  state.hook = {
    x: ROD_TIP.x, y: ROD_TIP.y, inWater: false,
    targetDepthY: VIEW.surfaceY + 120, bobberY: VIEW.surfaceY,
  };
  state.phase = 'idle'; // idle | charging | casting | waiting | nibble | bite | fight | landed | message
  state.castPower = 0;
  state.tension = 0;
  state.hookedFish = null;
  state.biteTimer = 0;
  state.nibbleCount = 0;
  state.message = '';
  state.messageTimer = 0;
  state.landingToast = null;
}

export function beginCharge(state) {
  if (state.phase !== 'idle') return;
  state.phase = 'charging';
  state.castPower = 0.12;
  state.castDir = 1;
}

export function releaseCast(state) {
  if (state.phase !== 'charging') return;
  const reach = state.rod.reach;
  const minX = 300;
  const maxX = 300 + (VIEW.sceneWidth - 360) * reach;
  state.castFrom = { x: ROD_TIP.x, y: ROD_TIP.y };
  state.castTo = { x: lerp(minX, maxX, state.castPower), y: VIEW.surfaceY };
  state.castT = 0;
  state.phase = 'casting';
  state.advanceClock(1 / 3); // a cast and a wait is twenty minutes of lake time
  sfx.cast();
}

export function adjustDepth(state, deltaPx) {
  state.hook.targetDepthY = clamp(
    state.hook.targetDepthY + deltaPx,
    VIEW.surfaceY + 24,
    VIEW.bottomY - 26,
  );
}

// The one button: press means cast-charge, strike, or reel depending on phase.
export function pressAction(state) {
  if (state.phase === 'idle' && state.creel.length >= 8) {
    endWithMessage(state, 'Creel full — sell the catch in the ledger first.');
  } else if (state.phase === 'idle') beginCharge(state);
  else if (state.phase === 'bite') strike(state);
  else if (state.phase === 'nibble') strikeTooEarly(state);
  else if (state.phase === 'landed' || state.phase === 'message') resetHook(state);
}

export function releaseAction(state) {
  if (state.phase === 'charging') releaseCast(state);
}

function strike(state) {
  const fish = state.bitingFish;
  if (!fish) return;
  fish.mood = 'hooked';
  state.hookedFish = fish;
  state.phase = 'fight';
  state.fight = {
    distance: Math.max(120, fish.x - 210),
    stamina: 0.55 + fish.species.fight * 0.7,
    surgeTimer: range(state.rng, 1.2, 2.4),
    surging: 0,
    overTension: 0,
    slackTime: 0,
    reelClick: 0,
  };
  state.tension = 0.45;
  scatterFish(state, fish);
  splash(state, state.hook.x, VIEW.surfaceY, 26);
  sfx.strike();
  sfx.splash();
}

function strikeTooEarly(state) {
  const fish = state.bitingFish;
  if (fish) { fish.mood = 'fleeing'; fish.dir = 1; fish.interest = 0; }
  endWithMessage(state, 'Too eager — it felt the twitch and bolted. Wait for the plunge.');
  sfx.snap();
}

export function endWithMessage(state, text) {
  state.message = text;
  state.messageTimer = 3.2;
  state.phase = 'message';
  state.hook.inWater = false;
  state.hookedFish = null;
  state.bitingFish = null;
}

export function splash(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: range(state.rng, -70, 70),
      vy: range(state.rng, -190, -40),
      life: range(state.rng, 0.35, 0.8),
      age: 0,
      kind: 'drop',
    });
  }
  state.ripples.push({ x, y: VIEW.surfaceY + 2, r: 6, age: 0 });
}

export function updateAngling(state, dt, input) {
  const hook = state.hook;

  if (state.phase === 'charging') {
    state.castPower += state.castDir * dt * 0.85;
    if (state.castPower >= 1) { state.castPower = 1; state.castDir = -1; }
    if (state.castPower <= 0.08) { state.castPower = 0.08; state.castDir = 1; }
  }

  if (state.phase === 'casting') {
    state.castT += dt * 1.5;
    const t = Math.min(1, state.castT);
    hook.x = lerp(state.castFrom.x, state.castTo.x, t);
    hook.y = lerp(state.castFrom.y, state.castTo.y, t) - Math.sin(t * Math.PI) * 150;
    if (t >= 1) {
      hook.inWater = true;
      hook.bobberY = VIEW.surfaceY;
      hook.y = VIEW.surfaceY + 10;
      state.phase = 'waiting';
      state.waitTime = 0;
      state.nibbleCount = 0;
      splash(state, hook.x, VIEW.surfaceY, 10);
      sfx.plip();
    }
  }

  if (state.phase === 'waiting' || state.phase === 'nibble' || state.phase === 'bite') {
    // The hook sinks (or is winched up) toward the depth the angler chose.
    const sink = state.rod.sinkRate * dt;
    hook.y += clamp(hook.targetDepthY - hook.y, -sink * 1.6, sink);
    hook.x += Math.sin(state.time * 0.6) * 2.2 * dt;
    state.waitTime += dt;
  }

  if (state.phase === 'waiting') {
    const candidate = state.bestCandidate;
    if (candidate && candidate.mood === 'nibbling') {
      state.bitingFish = candidate;
      state.phase = 'nibble';
      state.nibbleTimer = range(state.rng, 0.7, 1.7);
      state.nibbleCount++;
      state.ripples.push({ x: hook.x, y: VIEW.surfaceY + 2, r: 4, age: 0 });
      sfx.nibble();
    }
  }

  if (state.phase === 'nibble') {
    state.nibbleTimer -= dt;
    hook.bobberY = VIEW.surfaceY + Math.sin(state.time * 26) * 3 + 2;
    if (state.nibbleTimer <= 0) {
      // Some nibbles are only curiosity. The take is unmistakable.
      if (state.rng() < 0.72 || state.nibbleCount >= 3) {
        state.phase = 'bite';
        state.biteTimer = 0.85;
        hook.bobberY = VIEW.surfaceY + 16;
        state.ripples.push({ x: hook.x, y: VIEW.surfaceY + 2, r: 8, age: 0 });
        state.ripples.push({ x: hook.x, y: VIEW.surfaceY + 2, r: 2, age: -0.18 });
        sfx.bite();
      } else {
        state.phase = 'waiting';
        if (state.bitingFish) state.bitingFish.interest = 0.45;
        state.bitingFish = null;
        hook.bobberY = VIEW.surfaceY;
      }
    }
  }

  if (state.phase === 'bite') {
    state.biteTimer -= dt;
    hook.bobberY = VIEW.surfaceY + 16 + Math.sin(state.time * 30) * 2;
    if (state.biteTimer <= 0) {
      if (state.bitingFish) { state.bitingFish.mood = 'fleeing'; state.bitingFish.interest = 0; }
      endWithMessage(state, 'It took the bait and left. Strike when the bobber plunges.');
    }
  }

  if (state.phase === 'fight') updateFight(state, dt, input);

  if (state.landingToast) {
    state.landingToast.timer -= dt;
    if (state.landingToast.timer <= 0) state.landingToast = null;
  }

  if (state.phase === 'message' || state.phase === 'landed') {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) resetHook(state);
  }

  // Particles and ripples live here so every phase can throw spray.
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) { r.age += dt; r.r += dt * 46; }
  state.ripples = state.ripples.filter((r) => r.age < 1.6);
}

function updateFight(state, dt, input) {
  const fish = state.hookedFish;
  const fight = state.fight;
  const hook = state.hook;
  if (!fish || !fight) return;

  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0 && fight.surging <= 0) {
    fight.surging = range(state.rng, 0.7, 1.3);
    fight.surgeTimer = range(state.rng, 1.6, 3.2) / (0.6 + fish.species.fight);
  }
  if (fight.surging > 0) fight.surging -= dt;
  const surge = fight.surging > 0 ? 1 : 0;

  const reeling = input.held;
  if (reeling) {
    fight.distance -= (52 + (1 - fish.species.fight) * 30) * dt;
    fight.stamina -= dt * 0.16;
    state.tension += dt * (0.55 + surge * 1.15 + fish.species.fight * 0.35);
    fight.reelClick -= dt;
    if (fight.reelClick <= 0) { sfx.reel(); fight.reelClick = 0.09; }
  } else {
    fight.distance += dt * (6 + surge * 42 * fish.species.fight);
    fight.stamina = Math.min(1.4, fight.stamina + dt * 0.045);
    state.tension -= dt * (surge ? 0.35 : 0.85);
  }
  state.tension = clamp(state.tension, 0, 1.6);
  const limit = state.rod.tensionLimit;

  if (state.tension > limit) {
    fight.overTension += dt;
    if (fight.overTension > 0.4) {
      fish.mood = 'fleeing';
      fish.dir = 1;
      endWithMessage(state, `The line parted! Ease off when a ${fish.species.name} surges.`);
      sfx.snap();
      return;
    }
  } else {
    fight.overTension = Math.max(0, fight.overTension - dt * 2);
  }

  if (state.tension < 0.06 && !reeling) {
    fight.slackTime += dt;
    if (fight.slackTime > state.line.slackGrace) {
      fish.mood = 'fleeing';
      fish.dir = 1;
      endWithMessage(state, 'Too much slack — it shook the hook free. Keep gentle contact.');
      return;
    }
  } else {
    fight.slackTime = 0;
  }

  // The fish is played toward the dock, rising as it tires.
  const targetX = 215 + fight.distance;
  fish.x += (targetX - fish.x) * Math.min(1, dt * 3.2);
  const tiredLift = clamp(1 - fight.stamina, 0, 1);
  const targetY = lerp(hook.y, VIEW.surfaceY + 46, tiredLift * 0.75)
    + Math.sin(state.time * (3 + surge * 7)) * (5 + surge * 13);
  fish.y += (targetY - fish.y) * Math.min(1, dt * 2.6);
  fish.dir = surge && !reeling ? 1 : -1;
  hook.x = fish.x - fish.species.length * fish.sizeScale * 0.42;
  hook.y = fish.y - 4;
  hook.bobberY = VIEW.surfaceY + state.tension * 10;

  if (fight.distance <= 8 || fight.stamina <= 0) landFish(state, fish);
}

function landFish(state, fish) {
  const [lo, hi] = fish.species.weightKg;
  const weight = lo + state.rng() * (hi - lo) * (0.55 + fish.sizeScale * 0.45);
  const value = Math.round(fish.species.value * (0.7 + weight / hi));
  const catchRecord = {
    speciesId: fish.species.id,
    name: fish.species.name,
    weightKg: Math.round(weight * 100) / 100,
    value,
    layer: fish.species.layer,
    hour: state.hour,
  };
  state.creel.push(catchRecord);
  state.dayLog.push(catchRecord);
  state.lastCatch = catchRecord;
  // The landing flourish: the catch, big and weighed, for a breath —
  // so the moment it lands has a weight you can see, not just a ledger row.
  state.landingToast = {
    species: fish.species,
    sizeScale: fish.sizeScale,
    catch: catchRecord,
    timer: 1.7,
    duration: 1.7,
  };
  state.fish = state.fish.filter((f) => f !== fish);
  splash(state, 225, VIEW.surfaceY, 34);
  state.phase = 'landed';
  state.messageTimer = 3.4;
  state.hook.inWater = false;
  state.hookedFish = null;
  sfx.splash();
  sfx.landed();
}

export function hookLayerName(state) {
  if (!state.hook.inWater) return '';
  return layerOfY(state.hook.y, state.spot, state.hour);
}
