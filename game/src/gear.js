// gear.js — rods, baits and line: the shop. Gear changes the cast itself:
// reach, how fast the hook sinks to the layer, and how much tension the
// line forgives before it parts.

export const RODS = [
  {
    id: 'willow', name: 'Willow Wand', price: 0,
    reach: 0.62, sinkRate: 46, tensionLimit: 1.0,
    blurb: 'casts short, sinks slow, snaps if you bully it',
  },
  {
    id: 'ash', name: 'Ash Longrod', price: 60,
    reach: 0.85, sinkRate: 72, tensionLimit: 1.3,
    blurb: 'reaches the shelf edge, hook drops true',
  },
  {
    id: 'carbon', name: 'Carbon Whisper', price: 170,
    reach: 1.0, sinkRate: 104, tensionLimit: 1.65,
    blurb: 'full-lake cast, fast sink, forgiving line',
  },
];

export const BAITS = [
  {
    id: 'worm', name: 'Garden Worm', price: 0, layer: 'any',
    blurb: 'honest bait; anything may nose it',
  },
  {
    id: 'mayfly', name: 'Mayfly Dry', price: 35, layer: 'warm',
    blurb: 'floats the warm layer; sunperch cannot resist',
  },
  {
    id: 'glowgrub', name: 'Glow Grub', price: 85, layer: 'cold',
    blurb: 'a small light for cold, dark water',
  },
  {
    id: 'layerleech', name: 'Layer Leech', price: 140, layer: 'edge',
    blurb: 'hunts the line itself; bream and worse',
  },
];

export const LINES = [
  { id: 'twine', name: 'Hemp Twine', price: 0, slackGrace: 2.2, blurb: 'goes slack, loses fish' },
  { id: 'braid', name: 'Silk Braid', price: 75, slackGrace: 3.6, blurb: 'keeps contact through the pauses' },
];

export function rodById(id) { return RODS.find((r) => r.id === id); }
export function baitById(id) { return BAITS.find((b) => b.id === id); }
export function lineById(id) { return LINES.find((l) => l.id === id); }

// How keen a fish is on the bait on the hook: matching layer bait pulls
// fish from further away and makes them commit sooner.
export function baitAppeal(bait, species) {
  if (bait.layer === 'any') return 1;
  return bait.layer === species.layer ? 1.9 : 0.45;
}
