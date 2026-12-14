// render-scene.js — the lake in cross-section: sky, surface, the glowing
// thermocline band, dock and angler, line and bobber. The interface lives
// in the ledger; the water stays water.

import { VIEW, bandYAt, depthMetres, clamp, lerp } from './world.js';
import { ROD_TIP } from './angling.js';
import { drawFish } from './render-fish.js';

const SKY_KEYS = [
  { hour: 6, top: '#7fb2d9', mid: '#f6c98b', low: '#ffe3b3', sun: '#fff3c4', sunY: 128, waterTop: '#3d8fa8', waterMid: '#1d5f7d', waterDeep: '#0d3350' },
  { hour: 9, top: '#5ea9dd', mid: '#a8d8ee', low: '#e8f6f2', sun: '#fff8d8', sunY: 62, waterTop: '#45a3b8', waterMid: '#216b8c', waterDeep: '#0e3a5c' },
  { hour: 13, top: '#4f9fd8', mid: '#9fd4ec', low: '#eafaf4', sun: '#ffffff', sunY: 40, waterTop: '#4aaabd', waterMid: '#23738f', waterDeep: '#0f4066' },
  { hour: 16.5, top: '#6a9fd0', mid: '#f2c184', low: '#ffd9a0', sun: '#ffe9b0', sunY: 92, waterTop: '#3f93a8', waterMid: '#1f6484', waterDeep: '#0d3656' },
  { hour: 19, top: '#3d4a7e', mid: '#c96a5e', low: '#f4a261', sun: '#ffb37a', sunY: 146, waterTop: '#2e6b84', waterMid: '#174a68', waterDeep: '#08263f' },
  { hour: 20, top: '#232c52', mid: '#5e4a72', low: '#b96a5e', sun: '#f49a6a', sunY: 160, waterTop: '#24566e', waterMid: '#123c58', waterDeep: '#061e33' },
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

export function paletteAt(hour) {
  const h = clamp(hour, 6, 20);
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1].hour < h) i++;
  const a = SKY_KEYS[i];
  const b = SKY_KEYS[i + 1];
  const t = clamp((h - a.hour) / (b.hour - a.hour), 0, 1);
  const out = { sunY: lerp(a.sunY, b.sunY, t) };
  for (const k of ['top', 'mid', 'low', 'sun', 'waterTop', 'waterMid', 'waterDeep']) {
    out[k] = mixHex(a[k], b[k], t);
  }
  return out;
}

export function drawScene(ctx, state) {
  const pal = paletteAt(state.hour);
  drawSky(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawThermoclineBand(ctx, state);
  drawLakebed(ctx, state);
  for (const fish of state.fish) drawFish(ctx, fish, state.time);
  drawLineAndHook(ctx, state);
  drawDockAndAngler(ctx, state, pal);
  drawSurfaceEffects(ctx, state);
  drawDepthGauge(ctx, state);
  drawSceneHud(ctx, state);
}

function drawSky(ctx, state, pal) {
  const w = VIEW.sceneWidth;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.surfaceY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, VIEW.surfaceY);

  // Sun with a halo, low at the day's edges.
  const sunX = 640;
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 4, sunX, pal.sunY, 120);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, 'rgba(255,240,200,0.55)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 130, pal.sunY - 130, 260, 260);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, pal.sunY, 27, 0, Math.PI * 2);
  ctx.fill();

  // Far shore hills, two receding ridges.
  ridge(ctx, w, VIEW.surfaceY, 52, 'rgba(52,96,110,0.55)', 3.1);
  ridge(ctx, w, VIEW.surfaceY, 30, 'rgba(34,74,88,0.8)', 7.7);

  // Birds, far off.
  ctx.strokeStyle = 'rgba(30,55,75,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const bx = 430 + i * 90 + Math.sin(state.time * 0.3 + i) * 8;
    const by = 52 + i * 16 + Math.sin(state.time * 1.7 + i * 2) * 3;
    const flap = Math.sin(state.time * 6 + i * 2.1) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
}

function ridge(ctx, w, baseY, height, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= w; x += 24) {
    const y = baseY - height * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0016 + seed * 2)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, state, pal) {
  const w = VIEW.sceneWidth;
  const grad = ctx.createLinearGradient(0, VIEW.surfaceY, 0, VIEW.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, pal.waterMid);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.surfaceY, w, VIEW.height - VIEW.surfaceY);

  // Sun shafts slanting down through the warm layer.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, VIEW.surfaceY, w, VIEW.height - VIEW.surfaceY);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 260 + i * 105 + Math.sin(state.time * 0.4 + i * 1.7) * 14;
    const shaft = ctx.createLinearGradient(x, VIEW.surfaceY, x + 90, VIEW.height);
    shaft.addColorStop(0, 'rgba(255,244,200,0.13)');
    shaft.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY);
    ctx.lineTo(x + 42, VIEW.surfaceY);
    ctx.lineTo(x + 150, VIEW.height);
    ctx.lineTo(x + 60, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Drifting motes and rising bubbles.
  ctx.fillStyle = 'rgba(230,248,255,0.5)';
  for (let i = 0; i < 42; i++) {
    const bx = (i * 173 + state.time * (4 + (i % 5))) % w;
    const by = VIEW.surfaceY + ((i * 97 + state.time * (7 + (i % 4) * 3)) % (VIEW.height - VIEW.surfaceY - 30));
    ctx.beginPath();
    ctx.arc(bx, VIEW.height - (by - VIEW.surfaceY), 1 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Surface skin: a bright wavy line with sparkle.
  ctx.strokeStyle = 'rgba(240,252,255,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 8) {
    const y = VIEW.surfaceY + Math.sin(x * 0.045 + state.time * 2.2) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,250,220,0.75)';
  for (let i = 0; i < 26; i++) {
    const x = 240 + ((i * 131 + state.time * 26) % 600);
    const y = VIEW.surfaceY + 4 + (i % 4) * 3.4;
    ctx.fillRect(x, y, 9 + (i % 3) * 5, 1.7);
  }
}

// The star of the game: a pale, wavy ribbon of water with its name on it.
function drawThermoclineBand(ctx, state) {
  const w = VIEW.sceneWidth;
  const bandY = bandYAt(state.spot, state.hour);
  const wave = (x) => bandY + Math.sin(x * 0.012 + state.time * 0.9) * 6 + Math.sin(x * 0.03 - state.time * 0.6) * 3;

  const grad = ctx.createLinearGradient(0, bandY - 30, 0, bandY + 30);
  grad.addColorStop(0, 'rgba(190,240,250,0)');
  grad.addColorStop(0.5, 'rgba(190,240,250,0.42)');
  grad.addColorStop(1, 'rgba(190,240,250,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, wave(0) - 30);
  for (let x = 0; x <= w; x += 16) ctx.lineTo(x, wave(x) - 30);
  for (let x = w; x >= 0; x -= 16) ctx.lineTo(x, wave(x) + 30);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(220,250,255,0.95)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([13, 8]);
  ctx.beginPath();
  for (let x = 0; x <= w; x += 12) {
    if (x === 0) ctx.moveTo(x, wave(x)); else ctx.lineTo(x, wave(x));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Label pill riding the band, plus warm/cold tags at the left.
  const label = `THERMOCLINE · ${depthMetres(bandY, state.spot).toFixed(1)} m`;
  ctx.font = 'bold 15px Georgia, serif';
  const tw = ctx.measureText(label).width;
  const lx = w - tw - 122;
  const ly = wave(lx + tw / 2) - 32;
  ctx.fillStyle = 'rgba(8,44,64,0.82)';
  roundRect(ctx, lx - 10, ly - 14, tw + 20, 28, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,240,250,0.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#dff6fc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, lx, ly + 1);

  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = 'rgba(255,226,170,0.95)';
  ctx.fillText('WARM 18°', 14, Math.max(VIEW.surfaceY + 22, bandY - 48));
  ctx.fillStyle = 'rgba(170,220,250,0.95)';
  ctx.fillText('COLD 7°', 14, Math.min(VIEW.bottomY - 16, bandY + 52));
}

function drawLakebed(ctx, state) {
  const w = VIEW.sceneWidth;
  ctx.fillStyle = 'rgba(16,44,58,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= w; x += 28) {
    ctx.lineTo(x, VIEW.bottomY + 8 + Math.sin(x * 0.02 + 2) * 7);
  }
  ctx.lineTo(w, VIEW.height);
  ctx.closePath();
  ctx.fill();

  // Rocks, more of them at the rocky spots.
  const rocks = Math.round(4 + state.spot.rockiness * 9);
  for (let i = 0; i < rocks; i++) {
    const x = 210 + ((i * 197) % 620);
    const r = 13 + (i % 4) * 7;
    ctx.fillStyle = i % 2 ? '#33505e' : '#2a4554';
    ctx.beginPath();
    ctx.ellipse(x, VIEW.bottomY + 12, r * 1.35, r * 0.72, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,235,245,0.16)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, VIEW.bottomY + 12 - r * 0.42, r * 0.6, r * 0.22, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weed fronds swaying, denser in the shallows.
  const fronds = Math.round(6 + state.spot.reedDensity * 16);
  ctx.lineCap = 'round';
  for (let i = 0; i < fronds; i++) {
    const x = 190 + ((i * 149) % 650);
    const hgt = 44 + (i % 5) * 17;
    const sway = Math.sin(state.time * 1.1 + i * 1.9) * 9;
    ctx.strokeStyle = i % 2 ? 'rgba(64,150,104,0.85)' : 'rgba(44,122,92,0.85)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.bottomY + 12);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.bottomY + 12 - hgt * 0.6, x + sway, VIEW.bottomY + 12 - hgt);
    ctx.stroke();
  }
}

function drawDockAndAngler(ctx, state, pal) {
  // Dock planks jutting from the left bank.
  const dockY = VIEW.surfaceY - 14;
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(0, dockY, 218, 13);
  ctx.fillStyle = '#7f5836';
  for (let x = 2; x < 214; x += 27) ctx.fillRect(x, dockY + 1.5, 23, 10);
  ctx.fillStyle = '#553a22';
  ctx.fillRect(24, dockY + 13, 12, 58);
  ctx.fillRect(178, dockY + 13, 12, 72);
  // Creel basket on the dock with today's fish tails showing.
  ctx.fillStyle = '#a97c46';
  ctx.beginPath();
  ctx.moveTo(26, dockY - 26);
  ctx.lineTo(74, dockY - 26);
  ctx.lineTo(67, dockY);
  ctx.lineTo(33, dockY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,54,26,0.7)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(28 + i * 2, dockY - 19 + i * 7);
    ctx.lineTo(72 - i * 2, dockY - 19 + i * 7);
    ctx.stroke();
  }
  const tails = Math.min(4, state.creel.length);
  for (let i = 0; i < tails; i++) {
    ctx.fillStyle = ['#f2b544', '#7fa8c9', '#c96f3b', '#8fbf6f'][i];
    ctx.save();
    ctx.translate(38 + i * 9, dockY - 27);
    ctx.rotate(-0.5 + i * 0.34);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-7, -13);
    ctx.lineTo(6, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // The angler: hat, coat, boots — a silhouette with a job.
  const ax = 128;
  const ay = dockY;
  const lean = state.phase === 'fight' ? -state.tension * 7 : state.phase === 'charging' ? 5 : 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(-9, -46, 10, 46); // legs
  ctx.fillRect(4, -46, 10, 46);
  ctx.fillStyle = '#1d2b38';
  ctx.fillRect(-12, -6, 16, 7); // boots
  ctx.fillRect(2, -6, 16, 7);
  ctx.rotate(lean * Math.PI / 180);
  ctx.fillStyle = '#b3543e'; // rust-red coat
  ctx.beginPath();
  ctx.moveTo(-13, -44);
  ctx.quadraticCurveTo(-16, -86, -4, -96);
  ctx.lineTo(13, -96);
  ctx.quadraticCurveTo(19, -70, 14, -44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b48c'; // head
  ctx.beginPath();
  ctx.arc(5, -106, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5c15c'; // straw hat
  ctx.beginPath();
  ctx.ellipse(5, -113, 21, 5.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5, -117, 11.5, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#b3543e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, -88);
  ctx.lineTo(38, -72);
  ctx.stroke();
  ctx.strokeStyle = '#9c4834';
  ctx.beginPath();
  ctx.moveTo(6, -80);
  ctx.lineTo(30, -64);
  ctx.stroke();
  ctx.restore();

  // Rod, bending under tension.
  const grip = { x: ax + 34, y: ay - 70 };
  const bend = state.phase === 'fight' ? state.tension * 34 : state.phase === 'charging' ? -state.castPower * 26 : 4;
  const tip = { x: ROD_TIP.x, y: ROD_TIP.y + bend * 0.55 };
  state.rodTipNow = tip;
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 14, ay - 56);
  ctx.quadraticCurveTo(grip.x + 42, grip.y - 44 + bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,200,150,0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ax + 14, ay - 58);
  ctx.quadraticCurveTo(grip.x + 42, grip.y - 47 + bend * 0.3, tip.x, tip.y - 2);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#31424f';
  ctx.beginPath();
  ctx.arc(grip.x + 2, grip.y + 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d6de';
  ctx.beginPath();
  ctx.arc(grip.x + 2, grip.y + 8, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Reeds at the bank edge.
  const reeds = Math.round(5 + state.spot.reedDensity * 11);
  for (let i = 0; i < reeds; i++) {
    const x = 6 + i * 13 + (i % 3) * 4;
    const hgt = 66 + (i % 4) * 22;
    const sway = Math.sin(state.time * 1.3 + i * 2.2) * 5;
    ctx.strokeStyle = i % 2 ? '#4a7d4f' : '#3c6b45';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.surfaceY + 26);
    ctx.quadraticCurveTo(x + sway * 0.5, VIEW.surfaceY - hgt * 0.5, x + sway, VIEW.surfaceY - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6e4a2c';
      ctx.beginPath();
      ctx.ellipse(x + sway, VIEW.surfaceY - hgt + 12, 3.6, 11, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLineAndHook(ctx, state) {
  const hook = state.hook;
  const tip = state.rodTipNow ?? ROD_TIP;
  const active = ['casting', 'waiting', 'nibble', 'bite', 'fight'].includes(state.phase);

  if (state.phase === 'charging') {
    // Dotted preview of where this much power lands.
    const reach = state.rod.reach;
    const landX = 300 + (VIEW.sceneWidth - 360) * reach * state.castPower;
    ctx.strokeStyle = 'rgba(255,244,200,0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([3, 9]);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = lerp(tip.x, landX, t);
      const y = lerp(tip.y, VIEW.surfaceY, t) - Math.sin(t * Math.PI) * 150;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,244,200,0.9)';
    ctx.beginPath();
    ctx.ellipse(landX, VIEW.surfaceY + 3, 17, 4.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!active) {
    // Line hanging slack from the tip, hook dangling.
    ctx.strokeStyle = 'rgba(245,250,252,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16, tip.y + 52, tip.x + 8, tip.y + 96);
    ctx.stroke();
    drawHook(ctx, tip.x + 8, tip.y + 100, state);
    return;
  }

  // Main line: rod tip to bobber (or straight to the fish in a fight).
  const bobber = { x: hook.x, y: state.phase === 'casting' ? hook.y : hook.bobberY };
  const sag = state.phase === 'fight' ? clamp(26 - state.tension * 30, -4, 26) : 34;
  const surging = state.phase === 'fight' && state.fight?.surging > 0;
  // A surge turns the whole line alarm-red and thick, readable in a still
  // frame: this is the moment to let go, not to reel harder.
  if (surging) {
    ctx.strokeStyle = 'rgba(255,75,51,0.35)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bobber.x) / 2, Math.max(tip.y, bobber.y) + sag, bobber.x, bobber.y);
    ctx.stroke();
  }
  ctx.strokeStyle = surging
    ? '#ff4b33'
    : state.phase === 'fight' && state.tension > state.rod.tensionLimit * 0.85
      ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,252,0.92)';
  ctx.lineWidth = surging ? 3.4 : state.phase === 'fight' ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bobber.x) / 2, Math.max(tip.y, bobber.y) + sag, bobber.x, bobber.y);
  ctx.stroke();

  if (state.phase !== 'casting') {
    // Leader from bobber down to the hook, with a depth tick at the band.
    ctx.strokeStyle = 'rgba(230,245,250,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bobber.x, bobber.y + 4);
    ctx.quadraticCurveTo(bobber.x + 5, (bobber.y + hook.y) / 2, hook.x, hook.y);
    ctx.stroke();
    drawBobber(ctx, bobber.x, bobber.y, state);
    drawHook(ctx, hook.x, hook.y, state);
  } else {
    drawBobber(ctx, hook.x, hook.y, state);
  }
}

function drawBobber(ctx, x, y, state) {
  ctx.save();
  ctx.translate(x, y);
  if (state.phase === 'bite') ctx.rotate(Math.sin(state.time * 24) * 0.3);
  ctx.fillStyle = '#e2483d';
  ctx.beginPath();
  ctx.arc(0, 0, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdf6ec';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,0.5)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#31424f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -19);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, -21, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHook(ctx, x, y, state) {
  // Bait glow when the glow grub is on.
  if (state.bait.id === 'glowgrub') {
    const grad = ctx.createRadialGradient(x, y, 1, x, y, 34);
    grad.addColorStop(0, 'rgba(190,255,190,0.65)');
    grad.addColorStop(1, 'rgba(190,255,190,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#dfe9ee';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x, y + 3);
  ctx.quadraticCurveTo(x, y + 11, x + 7, y + 8);
  ctx.stroke();
  // The bait itself, coloured by kind.
  const baitColors = { worm: '#c96a7a', mayfly: '#e8e0b0', glowgrub: '#b8ffb0', layerleech: '#7a4a8c' };
  ctx.fillStyle = baitColors[state.bait.id] ?? '#c96a7a';
  ctx.beginPath();
  ctx.ellipse(x + 1, y + 4, 4.6, 6.4, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSurfaceEffects(ctx, state) {
  for (const r of state.ripples) {
    if (r.age < 0) continue;
    const alpha = clamp(0.75 * (1 - r.age / 1.6), 0, 0.75);
    ctx.strokeStyle = `rgba(235,250,255,${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,252,255,0.9)';
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The bite, readable in a still frame: a shout over the bobber.
  if (state.phase === 'bite') {
    const x = state.hook.x + 42;
    const y = VIEW.surfaceY - 36 + Math.sin(state.time * 10) * 4;
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(120,30,20,0.9)';
    ctx.strokeText('!', x, y);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('!', x, y);
  } else if (state.phase === 'nibble') {
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,244,200,0.95)';
    ctx.fillText('…?', state.hook.x, VIEW.surfaceY - 40);
  }
}

// A slim gauge at the water's right edge: where the band is, where the hook is.
function drawDepthGauge(ctx, state) {
  const x = VIEW.sceneWidth - 26;
  const top = VIEW.surfaceY + 8;
  const bottom = VIEW.bottomY - 6;
  const bandY = bandYAt(state.spot, state.hour);
  ctx.fillStyle = 'rgba(8,40,60,0.55)';
  roundRect(ctx, x - 7, top - 6, 15, bottom - top + 12, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,110,0.85)';
  ctx.fillRect(x - 3, top, 7, Math.max(0, bandY - top));
  ctx.fillStyle = 'rgba(110,180,230,0.9)';
  ctx.fillRect(x - 3, bandY, 7, Math.max(0, bottom - bandY));
  ctx.fillStyle = '#eafcff';
  ctx.fillRect(x - 5, bandY - 1.5, 11, 3);
  if (state.hook.inWater) {
    const hy = clamp(state.hook.y, top, bottom);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(x - 13, hy);
    ctx.lineTo(x - 5, hy - 5);
    ctx.lineTo(x - 5, hy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(`${depthMetres(state.hook.y, state.spot).toFixed(1)} m`, x - 17, hy + 4);
  }
}

function drawSceneHud(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (state.phase === 'charging') {
    bar(ctx, 330, 664, 300, 17, state.castPower, '#ffd94d', 'CAST POWER');
  }
  if (state.phase === 'fight') {
    const limit = state.rod.tensionLimit;
    const frac = clamp(state.tension / (limit * 1.25), 0, 1);
    const surging = state.fight?.surging > 0;
    const color = surging || state.tension > limit ? '#ff4b33' : state.tension > limit * 0.75 ? '#ffb03c' : '#7fd08a';
    bar(ctx, 300, 664, 360, 19, frac, color, surging ? 'SURGE — let go!' : 'LINE TENSION');
    if (surging) {
      // Pulsing alarm frame around the bar, so a frozen frame still shouts.
      const pulse = 0.65 + Math.abs(Math.sin(state.time * 9)) * 0.35;
      ctx.strokeStyle = `rgba(255,75,51,${pulse})`;
      ctx.lineWidth = 3.4;
      roundRect(ctx, 290, 636, 380, 62, 12);
      ctx.stroke();
    }
    // Safe-zone tick at the limit.
    const tickX = 300 + 360 * (limit / (limit * 1.25));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tickX - 1.5, 660, 3, 27);
  }

  const prompt = promptFor(state);
  if (prompt) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 21px Georgia, serif';
    const tw = ctx.measureText(prompt).width;
    ctx.fillStyle = 'rgba(10,38,56,0.78)';
    roundRect(ctx, VIEW.sceneWidth / 2 - tw / 2 - 16, 58, tw + 32, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#fdf3d8';
    ctx.fillText(prompt, VIEW.sceneWidth / 2, 78);
  }

  if ((state.phase === 'message' || state.phase === 'landed') && state.message) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px Georgia, serif';
    const tw = ctx.measureText(state.message).width;
    ctx.fillStyle = 'rgba(10,38,56,0.85)';
    roundRect(ctx, VIEW.sceneWidth / 2 - tw / 2 - 20, 300, tw + 40, 48, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fdf3d8';
    ctx.fillText(state.message, VIEW.sceneWidth / 2, 325);
  }

  if (state.landingToast) {
    drawLandingToast(ctx, state);
  }
}

function promptFor(state) {
  switch (state.phase) {
    case 'idle': return state.creel.length >= 8
      ? 'Creel full — sell the catch in the ledger'
      : 'Hold SPACE or press the water to cast';
    case 'charging': return 'Release to cast — further is deeper water';
    case 'waiting': return "W/S or wheel: hook depth — match the fish's layer";
    case 'nibble': return 'A nibble… wait for the plunge';
    case 'bite': return 'STRIKE! SPACE or click, now!';
    case 'fight': return state.fight?.surging > 0
      ? 'SURGE — let go!'
      : 'Hold to reel · let go when it surges';
    default: return '';
  }
}

// The landing flourish: for ~1.7 s the catch itself fills a card over the
// upper water — the fish drawn big, with its name, weight and coin value —
// clear of the surface above and the ledger to the right. It pops in,
// holds, then fades as the ledger row takes over.
function drawLandingToast(ctx, state) {
  const toast = state.landingToast;
  const c = toast.catch;
  const elapsed = toast.duration - toast.timer;
  const pop = 0.82 + 0.18 * Math.min(1, elapsed / 0.22);
  const alpha = toast.timer < 0.35 ? Math.max(0, toast.timer / 0.35) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW.sceneWidth / 2, 272);
  ctx.scale(pop, pop);

  ctx.fillStyle = 'rgba(253,246,230,0.97)';
  roundRect(ctx, -232, -86, 464, 172, 16);
  ctx.fill();
  ctx.strokeStyle = '#a97c46';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,77,0.85)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, -224, -78, 448, 156, 12);
  ctx.stroke();

  // The fish itself, enlarged to trophy size whatever the species,
  // clipped to the card so fins never spill past its edge.
  const trophyScale = 170 / toast.species.length;
  ctx.save();
  roundRect(ctx, -224, -78, 448, 156, 12);
  ctx.clip();
  drawFish(ctx, {
    species: toast.species,
    x: 0, y: -14, dir: 1,
    sizeScale: trophyScale,
    phase: state.time * 2,
    mood: 'landed',
  }, state.time);
  ctx.restore();

  const headline = `LANDED · ${c.name} · ${c.weightKg.toFixed(2)} kg · ${c.value}c`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#243b4a';
  ctx.font = 'bold 25px Georgia, serif';
  const tw = ctx.measureText(headline).width;
  if (tw > 432) ctx.font = `bold ${Math.floor(25 * 432 / tw)}px Georgia, serif`;
  ctx.fillText(headline, 0, 44);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#5a6b74';
  ctx.fillText(`${c.layer} layer · catch #${state.dayLog.length} today — in the creel it goes`, 0, 68);
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(8,36,54,0.78)';
  roundRect(ctx, x - 8, y - 24, w + 16, h + 34, 10);
  ctx.fill();
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6fa';
  ctx.fillText(label, x, y - 11);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2);
    ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}
