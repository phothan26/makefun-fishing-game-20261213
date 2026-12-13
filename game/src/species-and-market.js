// species-and-market.js — every fish, spot, buyer and piece of gear in
// LELANG PASANG, as plain data the rest of the game reads. Original names,
// original harbour: no commercial game's fish, buyers or prices.

export const SPOTS = [
  {
    id: 'mangrove',
    name: 'Mangrove Mouth',
    depth: 'shallow roots',
    x: 0.46,
    tint: '#2e7d6b',
    blurb: 'Sprats hide in the roots. Richest at ebb tide.',
    tideBonus: { EBB: 1.6, RISING: 1.0, FLOOD: 0.55, FALLING: 1.1 },
  },
  {
    id: 'reef',
    name: 'Lantern Reef',
    depth: 'mid-water coral',
    x: 0.66,
    tint: '#3a6ea5',
    blurb: 'Eels and trumpetfish circle the old lantern wreck.',
    tideBonus: { EBB: 0.8, RISING: 1.5, FLOOD: 1.1, FALLING: 0.9 },
  },
  {
    id: 'channel',
    name: 'Deep Channel',
    depth: 'the auction channel',
    x: 0.86,
    tint: '#274b73',
    blurb: 'Groupers and the King Pasang run here at flood.',
    tideBonus: { EBB: 0.45, RISING: 0.9, FLOOD: 1.7, FALLING: 1.2 },
  },
];

// shape: how fish-art.js draws it. rarity 0 common .. 4 legendary.
// base: harbour value in coins before size, tide and auction fever.
export const SPECIES = [
  { id: 'sprat', name: 'Lantern Sprat', shape: 'sprat', rarity: 0, base: 6,
    body: '#f2c14e', belly: '#fff3c4', fin: '#d98a2b', pattern: 'lantern',
    spot: 'mangrove', weight: 30, fight: 0.25, note: 'Glows faintly in a bucket.' },
  { id: 'mullet', name: 'Mangrove Mullet', shape: 'mullet', rarity: 0, base: 9,
    body: '#7fb069', belly: '#e6f4d7', fin: '#4c7a3f', pattern: 'stripes',
    spot: 'mangrove', weight: 24, fight: 0.35, note: 'Tastes of rain and roots.' },
  { id: 'sardine', name: 'Silver Auction Sardine', shape: 'sprat', rarity: 1, base: 16,
    body: '#c9d6df', belly: '#ffffff', fin: '#7d99ae', pattern: 'scales',
    spot: 'reef', weight: 20, fight: 0.4, note: 'Chefs bid before it lands.' },
  { id: 'eel', name: 'Tideglass Eel', shape: 'eel', rarity: 1, base: 22,
    body: '#5ec8c0', belly: '#d9fffa', fin: '#2a9d8f', pattern: 'glass',
    spot: 'reef', weight: 15, fight: 0.55, note: 'You can see the tide through it.' },
  { id: 'trumpet', name: 'Coral Trumpetfish', shape: 'trumpet', rarity: 2, base: 38,
    body: '#ef8354', belly: '#ffe5d4', fin: '#c7512c', pattern: 'spots',
    spot: 'reef', weight: 10, fight: 0.6, note: 'Announces itself. Loudly.' },
  { id: 'catfish', name: 'Moonmilk Catfish', shape: 'catfish', rarity: 2, base: 46,
    body: '#8e7cc3', belly: '#efe9ff', fin: '#5e4b8b', pattern: 'moon',
    spot: 'mangrove', weight: 8, fight: 0.7, note: 'Whiskers that read the current.' },
  { id: 'grouper', name: 'Auctioneer Grouper', shape: 'grouper', rarity: 3, base: 85,
    body: '#b56576', belly: '#f7d6dd', fin: '#6d3b47', pattern: 'gavel',
    spot: 'channel', weight: 5, fight: 0.85, note: 'It has sold lesser fish itself.' },
  { id: 'king', name: 'King Pasang', shape: 'king', rarity: 4, base: 180,
    body: '#ffd700', belly: '#fff8dc', fin: '#b8860b', pattern: 'crown',
    spot: 'channel', weight: 2, fight: 1.0, note: 'Release it and the harbour remembers.' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b8c4ce', '#7fd08a', '#5ec8e6', '#c792ea', '#ffd700'];

// The buyers who crowd the auction shed. appetite: how far past value they
// chase a lot. patience: how long they stay while the price climbs.
export const BUYERS = [
  { name: 'Chef Laras', role: 'tide-table chef', color: '#ef8354', appetite: 1.25, patience: 0.8, loves: ['sprat', 'sardine', 'trumpet'] },
  { name: 'Old Bimo', role: 'smokehouse keeper', color: '#7fb069', appetite: 1.05, patience: 1.3, loves: ['mullet', 'catfish'] },
  { name: 'Madame Sinta', role: 'pearl-hotel buyer', color: '#c792ea', appetite: 1.55, patience: 0.65, loves: ['grouper', 'king', 'eel'] },
  { name: 'Captain Rudi', role: 'ferry canteen', color: '#5ec8e6', appetite: 0.95, patience: 1.1, loves: ['sardine', 'mullet'] },
  { name: 'The Twins', role: 'night-market stall', color: '#f2c14e', appetite: 1.35, patience: 0.9, loves: ['eel', 'trumpet', 'catfish'] },
];

export const GEAR = [
  { id: 'sonar', name: 'Echo Sonar Battery', cost: 40, max: 3,
    blurb: '+2 sonar pings a day, wider echo rings.' },
  { id: 'rod', name: 'Pasang Rod', cost: 55, max: 3,
    blurb: 'Wider green tension zone when reeling.' },
  { id: 'bait', name: 'Moonmilk Bait', cost: 45, max: 3,
    blurb: 'Rare fish bite far more often.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// Pick the species that bites at a spot: spot natives first, tide shifts
// the odds, bait pulls rarities up, a released population fattens the pool.
export function pickSpecies(spot, tide, baitLevel, population, rand) {
  const pool = [];
  for (const s of SPECIES) {
    let w = s.weight;
    if (s.spot === spot.id) w *= 2.2;
    else w *= 0.55;
    w *= spot.tideBonus[tide] || 1;
    if (s.rarity >= 2) w *= 1 + baitLevel * 0.55 + population * 0.02;
    if (s.rarity === 4) w *= 0.22 + population * 0.02; // the King stays rare
    pool.push({ s, w });
  }
  let total = 0;
  for (const p of pool) total += p.w;
  let roll = rand() * total;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) return p.s;
  }
  return pool[0].s;
}

// A caught fish: species plus the size roll that sets its harbour value.
export function rollCatch(species, rand) {
  const size = 0.7 + rand() * 0.9 + species.rarity * 0.08;
  const kg = Math.round(size * (0.4 + species.rarity * 0.9) * 10) / 10;
  const value = Math.max(2, Math.round(species.base * size));
  return { species, size, kg, value };
}
