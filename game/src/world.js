// world.js — spots, the clock, and the thermocline itself: the visible band
// where warm surface water gives way to cold. Its depth moves with the spot
// and the hour, and that movement is the game.

export const VIEW = { width: 1280, height: 720, sceneWidth: 860, surfaceY: 168, bottomY: 706 };

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    blurb: 'Warm and weedy. The layer sits deep; small fish, quick bites.',
    baseBand: 0.68, maxDepthM: 6, reedDensity: 1, rockiness: 0.2,
  },
  {
    id: 'shelf', name: 'Thermocline Shelf', key: '2',
    blurb: 'The layer cuts mid-water. Both worlds within one cast.',
    baseBand: 0.46, maxDepthM: 11, reedDensity: 0.35, rockiness: 0.55,
  },
  {
    id: 'hole', name: 'Deep Cold Hole', key: '3',
    blurb: 'Cold water rises close. Big, slow, valuable — if you dare go deep.',
    baseBand: 0.3, maxDepthM: 16, reedDensity: 0.08, rockiness: 1,
  },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id);
}

// The day runs 06:00 to 20:00. dayPart names the light; the band depth is a
// fraction of the water column: dawn shallow, noon pushed deep by the sun,
// dusk rising again as the surface cools.
export function dayPartAt(hour) {
  if (hour < 9) return 'dawn';
  if (hour < 16.5) return 'day';
  return 'dusk';
}

export function bandDepthAt(spot, hour) {
  const sunPush = Math.sin(((hour - 6) / 14) * Math.PI); // 0 at dawn/dusk, 1 at noon
  return clamp(spot.baseBand + sunPush * 0.14 - 0.05, 0.16, 0.82);
}

export function bandYAt(spot, hour) {
  const f = bandDepthAt(spot, hour);
  return VIEW.surfaceY + f * (VIEW.bottomY - VIEW.surfaceY);
}

// Where a fish of this species holds, given the band: warm fish between the
// surface and the band, cold fish below it, edge fish right on the line.
export function layerY(species, spot, hour) {
  const bandY = bandYAt(spot, hour);
  const top = VIEW.surfaceY + 26;
  if (species.layer === 'warm') return top + species.depth * (bandY - top - 14);
  if (species.layer === 'cold') return bandY + 30 + species.depth * (VIEW.bottomY - bandY - 70);
  return bandY + (species.depth - 0.5) * 44;
}

export function layerOfY(y, spot, hour) {
  const bandY = bandYAt(spot, hour);
  if (Math.abs(y - bandY) <= 30) return 'edge';
  return y < bandY ? 'warm' : 'cold';
}

export function depthMetres(y, spot) {
  const f = (y - VIEW.surfaceY) / (VIEW.bottomY - VIEW.surfaceY);
  return Math.max(0, f * spot.maxDepthM);
}

export function formatClock(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
