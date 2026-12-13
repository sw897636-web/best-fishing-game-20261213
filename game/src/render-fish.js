// render-fish.js — drawing each species so it reads as itself at a glance:
// body shape, pattern, fins, and the lanternfish's light.

export function drawFish(ctx, fish, time) {
  const s = fish.species;
  const len = s.length * fish.sizeScale;
  const wag = Math.sin(fish.phase * 3.1) * (fish.mood === 'hooked' ? 0.5 : 0.28);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(fish.dir, 1);
  ctx.rotate(Math.sin(fish.phase * 1.7) * 0.05 + (fish.mood === 'hooked' ? Math.sin(time * 9) * 0.14 : 0));

  if (s.pattern === 'glow') drawGlow(ctx, len, time);
  if (s.pattern === 'eel') drawEelBody(ctx, s, len, wag);
  else drawBody(ctx, s, len, wag);

  // Eye, always near the head, always awake.
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(len * 0.34, -len * 0.07, Math.max(2.2, len * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(len * 0.355, -len * 0.09, Math.max(0.9, len * 0.018), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bodyPath(ctx, len, heightRatio = 0.34) {
  const h = len * heightRatio;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0); // nose
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.18, -h * 0.92, -len * 0.42, -h * 0.28);
  ctx.lineTo(-len * 0.42, h * 0.28);
  ctx.bezierCurveTo(-len * 0.18, h * 0.92, len * 0.28, h, len * 0.5, 0);
  ctx.closePath();
}

function drawBody(ctx, s, len, wag) {
  const h = len * 0.34;

  // Tail fin, wagging from the peduncle.
  ctx.save();
  ctx.translate(-len * 0.4, 0);
  ctx.rotate(wag * 0.7);
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-len * 0.3, -h * 0.95);
  ctx.quadraticCurveTo(-len * 0.2, 0, -len * 0.3, h * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.82);
  ctx.quadraticCurveTo(-len * 0.08, -h * 1.5, -len * 0.3, -h * 0.72);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.95, len * 0.12, -h * 0.82);
  ctx.fill();

  // Body with a pale belly.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, s.body);
  grad.addColorStop(0.62, s.body);
  grad.addColorStop(1, s.belly);
  bodyPath(ctx, len);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,35,50,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.save();
  bodyPath(ctx, len);
  ctx.clip();
  drawPattern(ctx, s, len, h);
  ctx.restore();

  // Pectoral fin, rowing.
  ctx.save();
  ctx.translate(len * 0.16, h * 0.32);
  ctx.rotate(0.5 + wag * 0.8);
  ctx.fillStyle = s.fin;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, len * 0.1, len * 0.07, len * 0.16, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve.
  ctx.strokeStyle = 'rgba(10,35,50,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(len * 0.2, 0, h * 0.72, -1.1, 1.1);
  ctx.stroke();
}

function drawPattern(ctx, s, len, h) {
  if (s.pattern === 'bars') {
    ctx.fillStyle = 'rgba(146,74,18,0.55)';
    for (let i = 0; i < 4; i++) {
      const x = len * (0.22 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.045, h * 1.05, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(38,84,44,0.65)';
    ctx.fillRect(-len * 0.45, -h * 0.16, len * 0.95, h * 0.3);
    ctx.fillStyle = 'rgba(255,244,190,0.8)';
    ctx.fillRect(-len * 0.45, h * 0.2, len * 0.95, h * 0.12);
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = 'rgba(235,248,255,0.85)';
    const spots = [[0.25, -0.4], [0.05, -0.15], [-0.15, -0.45], [-0.3, -0.1], [0.12, 0.25], [-0.08, 0.4]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(len * fx, h * fy, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(70,38,16,0.4)';
    ctx.lineWidth = 1.3;
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath();
        ctx.arc(len * (0.3 - col * 0.13), h * row * 0.34, len * 0.075, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (s.pattern === 'glow') {
    ctx.fillStyle = '#ffe9a3';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.3 - i * 0.16), h * 0.42, len * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawEelBody(ctx, s, len, wag) {
  ctx.strokeStyle = s.body;
  ctx.lineCap = 'round';
  for (let seg = 7; seg >= 0; seg--) {
    const t = seg / 7;
    const x = len * 0.5 - t * len;
    const y = Math.sin(wag * 3 - t * 4.2) * len * 0.09 * t;
    ctx.lineWidth = len * (0.2 - t * 0.13);
    ctx.beginPath();
    ctx.moveTo(x + len * 0.08, Math.sin(wag * 3 - (t - 0.12) * 4.2) * len * 0.09 * Math.max(0, t - 0.12));
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.fillStyle = s.belly;
  ctx.beginPath();
  ctx.ellipse(len * 0.42, len * 0.045, len * 0.11, len * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlow(ctx, len, time) {
  const pulse = 0.75 + Math.sin(time * 2.6) * 0.25;
  const grad = ctx.createRadialGradient(len * 0.2, len * 0.1, 2, len * 0.2, len * 0.1, len * 1.15);
  grad.addColorStop(0, `rgba(255,233,163,${0.5 * pulse})`);
  grad.addColorStop(1, 'rgba(255,233,163,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(len * 0.2, len * 0.1, len * 1.15, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, dangling ahead of the nose.
  ctx.strokeStyle = 'rgba(220,230,255,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(len * 0.42, -len * 0.14);
  ctx.quadraticCurveTo(len * 0.62, -len * 0.3, len * 0.66, -len * 0.08);
  ctx.stroke();
  ctx.fillStyle = '#ffedb0';
  ctx.beginPath();
  ctx.arc(len * 0.66, -len * 0.04, len * 0.075, 0, Math.PI * 2);
  ctx.fill();
}
