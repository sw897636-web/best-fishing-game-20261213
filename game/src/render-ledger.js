// render-ledger.js — the dockside ledger: a wooden board beside the water
// holding the day's log, the creel count, what the day is worth, the spots,
// and the tackle shop. The interface stays off the water.

import { VIEW, SPOTS, formatClock, dayPartAt } from './world.js';
import { RODS, BAITS, LINES } from './gear.js';
import { roundRect } from './render-scene.js';

const X0 = VIEW.sceneWidth;
const W = VIEW.width - X0;

export function drawLedger(ctx, state) {
  state.zones = [];
  drawBoard(ctx, state);
  drawTitle(ctx, state);
  if (state.ledgerTab === 'shop') drawShop(ctx, state);
  else drawLog(ctx, state);
  drawTabs(ctx, state);
}

function drawBoard(ctx, state) {
  ctx.fillStyle = '#5d3f24';
  ctx.fillRect(X0, 0, W, VIEW.height);
  for (let i = 0; i < 6; i++) {
    const x = X0 + i * (W / 6);
    ctx.fillStyle = i % 2 ? '#66462a' : '#5a3c22';
    ctx.fillRect(x + 1.5, 0, W / 6 - 3, VIEW.height);
    ctx.strokeStyle = 'rgba(40,24,12,0.35)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 5; g++) {
      const gx = x + 8 + ((i * 31 + g * 17) % 52);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 3, 200, gx - 3, 480, gx + 2, VIEW.height);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(X0, 0, 5, VIEW.height);
  // Brass screws in the corners.
  for (const [sx, sy] of [[X0 + 16, 16], [VIEW.width - 16, 16], [X0 + 16, VIEW.height - 16], [VIEW.width - 16, VIEW.height - 16]]) {
    ctx.fillStyle = '#c9a24d';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,20,0.8)';
    ctx.beginPath();
    ctx.moveTo(sx - 3.4, sy);
    ctx.lineTo(sx + 3.4, sy);
    ctx.stroke();
  }
}

function drawTitle(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f7e3b8';
  ctx.font = 'bold 37px Georgia, serif';
  ctx.fillText('THERMOCLINE', X0 + W / 2, 40);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#e8cf9e';
  ctx.fillText('read the layer · land the fish', X0 + W / 2, 68);
  // A little band glyph under the title.
  ctx.strokeStyle = 'rgba(190,240,250,0.9)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(X0 + 70, 88);
  ctx.quadraticCurveTo(X0 + W / 2, 80, X0 + W - 70, 88);
  ctx.stroke();
  ctx.setLineDash([]);
}

function paper(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, x + 4, y + 6, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Pin.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 11, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(x + w / 2 - 2, y + 9, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawLog(ctx, state) {
  const x = X0 + 26;
  const w = W - 52;
  paper(ctx, x, 104, w, 356);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#243b4a';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(`DAY ${state.day}`, x + 20, 140);
  ctx.textAlign = 'right';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(formatClock(state.hour), x + w - 20, 140);
  ctx.textAlign = 'left';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#6a7a72';
  ctx.fillText(`${state.spot.name} · ${dayPartAt(state.hour)}`, x + 20, 166);

  // The catch counter, big enough to read across the lake.
  ctx.fillStyle = '#243b4a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`KEPT ${state.creel.length} / 8`, x + 20, 204);
  for (let i = 0; i < 8; i++) {
    drawMiniFish(ctx, x + 196 + i * 20, 198, i < state.creel.length ? '#2e7d6b' : 'rgba(36,59,74,0.18)');
  }

  ctx.strokeStyle = '#e0cfa8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 20, 226);
  ctx.lineTo(x + w - 20, 226);
  ctx.stroke();

  // The day's log, newest first.
  ctx.font = '17px Georgia, serif';
  const rows = [...state.dayLog].reverse().slice(0, 6);
  if (rows.length === 0) {
    ctx.fillStyle = '#8a948c';
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillText('Nothing kept yet. The layer is waiting…', x + 20, 256);
  }
  rows.forEach((c, i) => {
    const y = 252 + i * 25;
    ctx.fillStyle = '#243b4a';
    ctx.font = '17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${state.dayLog.length - i}. ${c.name}`, x + 20, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${c.weightKg.toFixed(2)} kg`, x + w - 86, y);
    ctx.fillStyle = '#a8741a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`${c.value}c`, x + w - 20, y);
  });

  const worth = state.creel.reduce((sum, c) => sum + c.value, 0);
  const best = state.dayLog.reduce((a, c) => (!a || c.weightKg > a.weightKg ? c : a), null);
  const footY = 104 + 356 - 52;
  ctx.strokeStyle = '#e0cfa8';
  ctx.beginPath();
  ctx.moveTo(x + 20, footY - 18);
  ctx.lineTo(x + w - 20, footY - 18);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#243b4a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`Day's worth: ${worth} coins`, x + 20, footY + 8);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#6a7a72';
  ctx.fillText(best ? `best today: ${best.name} ${best.weightKg.toFixed(2)} kg` : 'best today: —', x + 20, footY + 34);

  drawSpotButtons(ctx, state, 476);
  drawActionRow(ctx, state, 540);
  drawHelp(ctx, state, 636);
}

function drawSpotButtons(ctx, state, y) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f7e3b8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('FISHING SPOT', X0 + 26, y - 8);
  const bw = (W - 52 - 16) / 3;
  SPOTS.forEach((spot, i) => {
    const x = X0 + 26 + i * (bw + 8);
    const active = state.spot.id === spot.id;
    ctx.fillStyle = active ? '#2e7d6b' : 'rgba(253,246,227,0.14)';
    roundRect(ctx, x, y + 4, bw, 52, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#bfe8d8' : 'rgba(247,227,184,0.5)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#ffffff' : '#f7e3b8';
    ctx.font = 'bold 14.5px Georgia, serif';
    const words = spot.name.split(' ');
    ctx.fillText(words.slice(0, -1).join(' ') || spot.name, x + bw / 2, y + 24);
    ctx.fillText(words[words.length - 1], x + bw / 2, y + 43);
    state.zones.push({ x, y: y + 4, w: bw, h: 52, action: 'spot', data: spot.id });
  });
}

function drawActionRow(ctx, state, y) {
  const worth = state.creel.reduce((sum, c) => sum + c.value, 0);
  button(ctx, state, X0 + 26, y, 176, 48, `SELL CATCH · ${worth}c`, 'sell', worth > 0);
  button(ctx, state, X0 + 218, y, 176, 48, state.hour >= 19.9 ? 'SLEEP → NEXT DAY' : 'END DAY →', 'nextDay', true);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f7e3b8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`Purse: ${state.coins} coins`, X0 + 26, y + 72);
  ctx.textAlign = 'right';
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#e8cf9e';
  ctx.fillText(`${state.rod.name} · ${state.bait.name}`, X0 + W - 26, y + 72);
}

function button(ctx, state, x, y, w, h, label, action, enabled, data) {
  ctx.fillStyle = enabled ? '#a8542e' : 'rgba(253,246,227,0.12)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = enabled ? '#f0c8a0' : 'rgba(247,227,184,0.35)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = enabled ? '#fff6e8' : 'rgba(247,227,184,0.55)';
  ctx.font = 'bold 16.5px Georgia, serif';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (enabled) state.zones.push({ x, y, w, h, action, data });
}

function drawHelp(ctx, state, y) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(247,227,184,0.85)';
  ctx.font = '13.5px Georgia, serif';
  const lines = [
    'SPACE / press water: cast · strike · reel · W/S: depth',
    '1/2/3: spot · B: shop · R: reel in · M: sound',
  ];
  lines.forEach((line, i) => ctx.fillText(line, X0 + 26, y + i * 19));
}

function drawTabs(ctx, state) {
  const y = VIEW.height - 52;
  const tabs = [
    { id: 'log', label: 'DAY LOG' },
    { id: 'shop', label: 'TACKLE SHOP' },
  ];
  tabs.forEach((tab, i) => {
    const x = X0 + 26 + i * 186;
    const active = state.ledgerTab === tab.id;
    ctx.fillStyle = active ? '#fdf6e3' : 'rgba(253,246,227,0.16)';
    roundRect(ctx, x, y, 178, 38, 9);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#243b4a' : '#f7e3b8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(tab.label, x + 89, y + 20);
    state.zones.push({ x, y, w: 178, h: 38, action: 'tab', data: tab.id });
  });
}

function drawShop(ctx, state) {
  const x = X0 + 26;
  const w = W - 52;
  paper(ctx, x, 104, w, 540);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#243b4a';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('TACKLE SHOP', x + 20, 138);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a8741a';
  ctx.fillText(`${state.coins} coins`, x + w - 20, 138);
  ctx.textAlign = 'left';
  ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillStyle = '#6a7a72';
  ctx.fillText('Gear changes the cast: reach, sink, forgiveness.', x + 20, 162);

  let y = 182;
  ctx.fillStyle = '#7a4a26';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('RODS — cast arc shows reach', x + 20, y);
  y += 10;
  for (const rod of RODS) {
    y = shopRow(ctx, state, x + 14, y, w - 28, {
      name: rod.name, blurb: rod.blurb, price: rod.price,
      owned: state.owned.rods.includes(rod.id),
      equipped: state.rod.id === rod.id,
      action: 'buyRod', data: rod.id, arc: rod.reach,
    });
  }
  y += 8;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a4a26';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('BAITS — each fishes one layer', x + 20, y);
  y += 10;
  for (const bait of BAITS) {
    y = shopRow(ctx, state, x + 14, y, w - 28, {
      name: bait.name, blurb: bait.blurb, price: bait.price,
      owned: state.owned.baits.includes(bait.id),
      equipped: state.bait.id === bait.id,
      action: 'buyBait', data: bait.id, layer: bait.layer,
    });
  }
  y += 8;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a4a26';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('LINE', x + 20, y);
  y += 10;
  for (const line of LINES) {
    y = shopRow(ctx, state, x + 14, y, w - 28, {
      name: line.name, blurb: line.blurb, price: line.price,
      owned: state.owned.lines.includes(line.id),
      equipped: state.line.id === line.id,
      action: 'buyLine', data: line.id,
    });
  }
}

function shopRow(ctx, state, x, y, w, item) {
  const h = 40;
  ctx.fillStyle = item.equipped ? 'rgba(46,125,107,0.16)' : 'rgba(36,59,74,0.05)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  if (item.equipped) {
    ctx.strokeStyle = '#2e7d6b';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  // Cast-arc diagram for rods; layer chip for baits.
  if (item.arc !== undefined) {
    ctx.strokeStyle = '#2e7d6b';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const px = x + 12 + t * 58 * item.arc;
      const py = y + h - 9 - Math.sin(t * Math.PI) * 20;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#2e7d6b';
    ctx.beginPath();
    ctx.arc(x + 12 + 58 * item.arc, y + h - 9, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.layer) {
    const colors = { any: '#8a948c', warm: '#e09a3c', cold: '#4a86b8', edge: '#2e9d8f' };
    ctx.fillStyle = colors[item.layer];
    roundRect(ctx, x + 10, y + 11, 52, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.layer.toUpperCase(), x + 36, y + 21);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#243b4a';
  ctx.font = 'bold 16.5px Georgia, serif';
  ctx.fillText(item.name, x + 80, y + 16);
  ctx.font = 'italic 12.5px Georgia, serif';
  ctx.fillStyle = '#6a7a72';
  ctx.fillText(item.blurb, x + 80, y + 33);
  ctx.textAlign = 'right';
  if (item.equipped) {
    ctx.fillStyle = '#2e7d6b';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('IN HAND ✓', x + w - 12, y + 21);
  } else if (item.owned) {
    ctx.fillStyle = '#a8542e';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('USE →', x + w - 12, y + 21);
    state.zones.push({ x, y, w, h, action: item.action, data: item.data });
  } else {
    const afford = state.coins >= item.price;
    ctx.fillStyle = afford ? '#a8741a' : 'rgba(106,122,114,0.6)';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${item.price}c`, x + w - 12, y + 21);
    if (afford) state.zones.push({ x, y, w, h, action: item.action, data: item.data });
  }
  return y + h + 5;
}

function drawMiniFish(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x - 13, y - 5);
  ctx.lineTo(x - 13, y + 5);
  ctx.closePath();
  ctx.fill();
}
