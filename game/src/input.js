// input.js — keyboard, mouse and touch, unified: one held button means
// charge / strike / reel; depth keys and the wheel move the hook between
// layers; ledger clicks go to the shop, spots and tabs.

import { VIEW } from './world.js';
import { pressAction, releaseAction, adjustDepth } from './angling.js';
import { ensureAudio, toggleMute } from './audio.js';

export function makeInput(state, canvas, handlers) {
  const input = { held: false, depthAxis: 0 };
  const keys = new Set();

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function press(event) {
    ensureAudio();
    const p = toGameCoords(event);
    const zone = [...state.zones].reverse().find(
      (z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h,
    );
    if (zone) {
      handlers.onZone(zone);
      return;
    }
    if (p.x < VIEW.sceneWidth) {
      input.held = true;
      pressAction(state);
    }
  }

  function release() {
    if (input.held) {
      input.held = false;
      releaseAction(state);
    }
  }

  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(e); });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    adjustDepth(state, Math.sign(e.deltaY) * 26);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    ensureAudio();
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === ' ' || k === 'enter') {
      e.preventDefault();
      input.held = true;
      pressAction(state);
    } else if (k === '1' || k === '2' || k === '3') {
      handlers.onZone({ action: 'spot', data: ['reeds', 'shelf', 'hole'][Number(k) - 1] });
    } else if (k === 'b') {
      handlers.onZone({ action: 'tab', data: state.ledgerTab === 'shop' ? 'log' : 'shop' });
    } else if (k === 'm') {
      state.muted = toggleMute();
    } else if (k === 'r' && state.phase === 'waiting') {
      handlers.reelIn();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if (k === ' ' || k === 'enter') release();
  });

  input.pollDepth = () => {
    let axis = 0;
    if (keys.has('w') || keys.has('arrowup')) axis -= 1;
    if (keys.has('s') || keys.has('arrowdown')) axis += 1;
    return axis;
  };

  return input;
}
