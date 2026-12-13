// tide-and-sonar.js — the two systems that make a cast a decision:
// a tide clock that rewrites which spot is rich, and sonar echo pings
// that reveal hidden fish before you commit the line.

export const TIDE_PHASES = ['EBB', 'RISING', 'FLOOD', 'FALLING'];
export const TIDE_SECONDS = 26; // one phase; a full cycle is ~104 seconds

export function tideAt(elapsedSeconds) {
  const cycle = ((elapsedSeconds % (TIDE_SECONDS * 4)) + TIDE_SECONDS * 4) % (TIDE_SECONDS * 4);
  const index = Math.floor(cycle / TIDE_SECONDS);
  const within = (cycle - index * TIDE_SECONDS) / TIDE_SECONDS;
  // Water level 0..1: low at ebb, high at flood, smooth between.
  const level = 0.5 - 0.5 * Math.cos((cycle / (TIDE_SECONDS * 4)) * Math.PI * 2);
  return {
    phase: TIDE_PHASES[index],
    next: TIDE_PHASES[(index + 1) % 4],
    within,
    level,
    secondsLeft: Math.ceil(TIDE_SECONDS * (1 - within)),
  };
}

export function tideArrow(phase) {
  if (phase === 'RISING') return '▲ rising';
  if (phase === 'FALLING') return '▼ falling';
  if (phase === 'FLOOD') return '● high water';
  return '● low water';
}

// Ambient fish that live under the surface whether or not you cast.
// Sonar reveals them; a good cast lands near one.
export function makeSchool(rand, count = 14) {
  const school = [];
  for (let i = 0; i < count; i++) {
    school.push({
      x: 0.34 + rand() * 0.62,
      y: 0.52 + rand() * 0.4,
      dir: rand() < 0.5 ? -1 : 1,
      speed: 0.008 + rand() * 0.02,
      size: 0.5 + rand() * 1.1,
      speciesIndex: Math.floor(rand() * 8),
      wobble: rand() * Math.PI * 2,
      revealed: 0, // seconds of sonar reveal left
    });
  }
  return school;
}

export function swimSchool(school, dt, t) {
  for (const f of school) {
    f.x += f.dir * f.speed * dt;
    if (f.x < 0.33) { f.x = 0.33; f.dir = 1; }
    if (f.x > 0.98) { f.x = 0.98; f.dir = -1; }
    f.wobble += dt * 3;
    if (f.revealed > 0) f.revealed = Math.max(0, f.revealed - dt);
    f.bobY = Math.sin(t * 1.4 + f.wobble) * 0.008;
  }
}

// Fire one sonar ping from the boat: an expanding echo ring. Fish the ring
// touches stay revealed (silhouette + depth) for a few seconds.
export function fireSonar(state) {
  state.pings.push({ r: 0.02, alpha: 0.9 });
  state.sonarLeft -= 1;
}

export function updateSonar(state, dt, boatX, boatY, revealSeconds) {
  for (const ping of state.pings) {
    ping.r += dt * 0.34;
    ping.alpha = Math.max(0, 0.9 - ping.r * 0.85);
    for (const f of state.school) {
      const dx = f.x - boatX;
      const dy = (f.y - boatY) * 1.6;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dist - ping.r) < 0.035) f.revealed = revealSeconds;
    }
  }
  state.pings = state.pings.filter((p) => p.alpha > 0.02);
}

export function revealedCount(school) {
  return school.filter((f) => f.revealed > 0).length;
}

// Seeded random so screenshot modes and tests are deterministic.
export function seededRandom(seed) {
  let a = seed >>> 0 || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
