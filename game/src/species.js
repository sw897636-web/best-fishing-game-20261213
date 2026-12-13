// species.js — the lake's fish. Every species lives in one layer of the water:
// warm above the thermocline, cold below it, or hunting along its edge.
// `layer` is where the hook must be; `depth` is how far into that layer it sits.

export const SPECIES = [
  {
    id: 'sunperch', name: 'Sunperch', layer: 'warm', depth: 0.35,
    body: '#f2b544', belly: '#ffe3a3', fin: '#d97b2f', pattern: 'bars',
    length: 54, weightKg: [0.2, 0.7], value: 6, fight: 0.35,
    spots: ['reeds', 'shelf'], peak: 'day', note: 'loves the warm shallows',
  },
  {
    id: 'reedling', name: 'Reedling', layer: 'warm', depth: 0.6,
    body: '#8fbf6f', belly: '#e6f2c8', fin: '#5d8f4a', pattern: 'stripe',
    length: 46, weightKg: [0.1, 0.4], value: 4, fight: 0.25,
    spots: ['reeds'], peak: 'dawn', note: 'hides among the reed stems',
  },
  {
    id: 'glassling', name: 'Glassling', layer: 'warm', depth: 0.15,
    body: '#bfe6ef', belly: '#ffffff', fin: '#7fb8c9', pattern: 'plain',
    length: 38, weightKg: [0.05, 0.2], value: 3, fight: 0.15,
    spots: ['reeds', 'shelf', 'hole'], peak: 'day', note: 'a flicker just under the skin of the lake',
  },
  {
    id: 'ember-bream', name: 'Ember Bream', layer: 'edge', depth: 0.5,
    body: '#c96f3b', belly: '#f4c48a', fin: '#8f4520', pattern: 'scales',
    length: 72, weightKg: [0.8, 2.1], value: 16, fight: 0.6,
    spots: ['shelf', 'reeds'], peak: 'dusk', note: 'patrols the warm side of the layer line',
  },
  {
    id: 'frostfin', name: 'Frostfin', layer: 'cold', depth: 0.3,
    body: '#7fa8c9', belly: '#e8f4fb', fin: '#4a7196', pattern: 'spots',
    length: 66, weightKg: [0.6, 1.8], value: 18, fight: 0.7,
    spots: ['shelf', 'hole'], peak: 'dawn', note: 'cold-water hunter, strong first run',
  },
  {
    id: 'slate-eel', name: 'Slate Eel', layer: 'cold', depth: 0.85,
    body: '#64788c', belly: '#b4c6d6', fin: '#3c4c5e', pattern: 'eel',
    length: 96, weightKg: [0.9, 2.6], value: 22, fight: 0.8,
    spots: ['hole', 'shelf'], peak: 'dusk', note: 'all muscle, down where the light gives up',
  },
  {
    id: 'lanternfish', name: 'Dusk Lanternfish', layer: 'cold', depth: 0.45,
    body: '#3d4a7a', belly: '#8fa3d9', fin: '#2a3460', pattern: 'glow',
    length: 58, weightKg: [0.4, 1.1], value: 26, fight: 0.55,
    spots: ['hole'], peak: 'dusk', note: 'carries its own small moon',
  },
  {
    id: 'old-thermos', name: 'Old Thermos', layer: 'edge', depth: 0.9,
    body: '#6a7f5e', belly: '#d8e0b8', fin: '#43543a', pattern: 'scales',
    length: 118, weightKg: [3.2, 5.5], value: 80, fight: 1.25,
    spots: ['hole', 'shelf'], peak: 'dusk', note: 'the one that lives exactly on the line',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Which species can appear at a spot, weighted by how well the hour suits them.
export function speciesForSpot(spotId, dayPart) {
  return SPECIES
    .filter((s) => s.spots.includes(spotId))
    .map((s) => ({ species: s, weight: s.peak === dayPart ? 3 : s.peak === 'day' && dayPart !== 'dusk' ? 1.6 : 0.7 }));
}
