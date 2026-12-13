// main.js — Thermocline's boot and heartbeat: game state, the day cycle,
// shop and spot handling, and the render loop that ties scene to ledger.

import { VIEW, SPOTS, spotById, dayPartAt, clamp } from './world.js';
import { RODS, BAITS, LINES, rodById, baitById, lineById } from './gear.js';
import { makeRng } from './rng.js';
import { stockLake } from './fish.js';
import { updateFish } from './fish.js';
import { resetHook, updateAngling, adjustDepth, endWithMessage } from './angling.js';
import { drawScene } from './render-scene.js';
import { drawLedger } from './render-ledger.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 20261213);

const state = {
  rng: makeRng(seed),
  spots: Object.fromEntries(SPOTS.map((s) => [s.id, s])),
  spot: spotById('shelf'),
  day: 1,
  hour: 7.2,
  dayPart: 'dawn',
  coins: 24,
  creel: [],
  dayLog: [],
  lastCatch: null,
  rod: rodById('willow'),
  bait: baitById('worm'),
  line: lineById('twine'),
  owned: { rods: ['willow'], baits: ['worm'], lines: ['twine'] },
  ledgerTab: 'log',
  zones: [],
  fish: [],
  particles: [],
  ripples: [],
  time: 0,
  frozen: false,
  muted: false,
  bestCandidate: null,
  bitingFish: null,
  advanceClock(hours) {
    state.hour = Math.min(20, state.hour + hours);
    state.dayPart = dayPartAt(state.hour);
  },
};

resetHook(state);
stockLake(state);

const shot = params.get('shot');
if (shot) applyShot(state, shot);

function changeSpot(spotId) {
  if (state.spot.id === spotId) return;
  if (['casting', 'fight', 'bite'].includes(state.phase)) return;
  state.spot = spotById(spotId);
  state.advanceClock(0.5);
  resetHook(state);
  stockLake(state);
  endWithMessage(state, `${state.spot.name}. ${state.spot.blurb}`);
  state.messageTimer = 3.6;
}

function sellCatch() {
  const worth = state.creel.reduce((sum, c) => sum + c.value, 0);
  if (worth <= 0) return;
  state.coins += worth;
  const count = state.creel.length;
  state.creel = [];
  endWithMessage(state, `Sold ${count} fish for ${worth} coins. The purse feels honest.`);
  sfx.coin();
}

function nextDay() {
  const worth = state.creel.reduce((sum, c) => sum + c.value, 0);
  state.coins += worth;
  const caught = state.dayLog.length;
  const best = state.dayLog.reduce((a, c) => (!a || c.weightKg > a.weightKg ? c : a), null);
  state.day += 1;
  state.hour = 6.4;
  state.dayPart = dayPartAt(state.hour);
  state.creel = [];
  state.dayLog = [];
  state.lastCatch = null;
  resetHook(state);
  stockLake(state);
  endWithMessage(
    state,
    caught > 0
      ? `Day ${state.day - 1} done: ${caught} fish, ${worth} coins${best ? `, best ${best.name} ${best.weightKg.toFixed(2)} kg` : ''}. Dawn again.`
      : `A fishless day. The layer keeps its secrets — day ${state.day} begins.`,
  );
  state.messageTimer = 4.5;
  sfx.coin();
}

function buy(kind, id) {
  const catalogs = { buyRod: [RODS, 'rods', rodById, 'rod'], buyBait: [BAITS, 'baits', baitById, 'bait'], buyLine: [LINES, 'lines', lineById, 'line'] };
  const [catalog, ownedKey, byId, slot] = catalogs[kind];
  const item = catalog.find((i) => i.id === id);
  if (!item) return;
  if (!state.owned[ownedKey].includes(id)) {
    if (state.coins < item.price) { sfx.denied(); return; }
    state.coins -= item.price;
    state.owned[ownedKey].push(id);
    endWithMessage(state, `${item.name} is yours. ${item.blurb}.`);
    sfx.coin();
  }
  state[slot] = byId(id);
}

const handlers = {
  onZone(zone) {
    if (zone.action === 'spot') changeSpot(zone.data);
    else if (zone.action === 'tab') state.ledgerTab = zone.data;
    else if (zone.action === 'sell') sellCatch();
    else if (zone.action === 'nextDay') nextDay();
    else if (zone.action.startsWith('buy')) buy(zone.action, zone.data);
  },
  reelIn() {
    resetHook(state);
  },
};

const input = makeInput(state, canvas, handlers);

let last = performance.now();
function frame(now) {
  const dt = state.frozen ? 0 : clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!state.frozen) {
    state.time += dt;
    const axis = input.pollDepth();
    if (axis !== 0 && ['waiting', 'nibble', 'bite'].includes(state.phase)) {
      adjustDepth(state, axis * 150 * dt);
    }
    state.bestCandidate = updateFish(state, dt);
    updateAngling(state, dt, input);
    // The clock creeps while you wait, so dusk really does arrive.
    if (state.phase === 'waiting') state.advanceClock(dt / 240);
    if (state.hour >= 20 && state.phase === 'idle') {
      endWithMessage(state, 'Dark. Sell up or sleep — the ledger tab has both.');
      state.hour = 19.99;
    }
  }
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawScene(ctx, state);
  drawLedger(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
