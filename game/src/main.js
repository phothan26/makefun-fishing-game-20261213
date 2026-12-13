// main.js — LELANG PASANG game loop and state machine.
// Phases: title → aim → charge → castfly → wait → bite → reel → caught
// → (next cast | auction → ledger/shop → next day) → final.
// Screenshot modes (?shot=cover|sonar|auction|ledger&seed=n) set up a
// deterministic mid-game state and freeze it for the camera; they are
// real renders of this same code, never composited images.

import { SPOTS, SPECIES, BUYERS, GEAR, pickSpecies, rollCatch, speciesById } from './species-and-market.js';
import { tideAt, makeSchool, swimSchool, fireSonar, updateSonar, revealedCount, seededRandom } from './tide-and-sonar.js';
import { makeAuction, startLot, auctionBeat, hammerLot, auctionDone, dayLedger, finalRank, currentLot } from './auction-house.js';
import { drawScene, W, H, BOAT, waterlineY } from './harbour-render.js';
import { HarbourSound } from './harbour-sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;
const statusEl = document.getElementById('status');
const sound = new HarbourSound();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rand = seededRandom(seed * 7919 + 13);
const shotMode = params.get('shot');

const CASTS_PER_DAY = 6;

function freshState() {
  return {
    t: 0,
    phase: 'title',
    paused: false,
    day: 1,
    tideClock: 8,
    tide: tideAt(8),
    spotIndex: 1,
    power: 0,
    castsLeft: CASTS_PER_DAY,
    catchCount: 0,
    kept: [],
    releasedToday: [],
    releasedTotal: 0,
    population: 5,
    coins: 30,
    sonarMax: 4,
    sonarLeft: 4,
    gear: { sonar: 0, rod: 0, bait: 0 },
    school: makeSchool(rand),
    pings: [],
    particles: [],
    bobber: null,
    hooked: null,
    lastCatch: null,
    tension: 0.3,
    tensionZone: [0.38, 0.72],
    reelProgress: 0,
    fishRun: 0,
    waitTimer: 0,
    biteTimer: 0,
    castAnim: 0,
    castFrom: null,
    castTo: null,
    auction: null,
    auctionTimer: 0,
    ledger: null,
    buyersRow: BUYERS,
    banner: '',
    bannerT: 0,
    prompt: '',
    rarestRarity: -1,
    rarestName: '',
    rarestSpecies: null,
    rank: { title: '', score: 0 },
    rodTip: null,
    keys: {},
    reelTickT: 0,
  };
}

let state = freshState();

function say(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function banner(msg) {
  state.banner = msg;
  state.bannerT = 2.6;
  say(msg);
}

function splash(x, y, n = 16, color = '#dff6ff') {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: (rand() - 0.5) * 190,
      vy: -60 - rand() * 170,
      r: 2 + rand() * 3.5,
      life: 0.7 + rand() * 0.5,
      color,
    });
  }
}

function startDay(day) {
  state.day = day;
  state.castsLeft = CASTS_PER_DAY;
  state.kept = [];
  state.releasedToday = [];
  state.sonarMax = 4 + state.gear.sonar * 2;
  state.sonarLeft = state.sonarMax;
  state.school = makeSchool(rand);
  state.phase = 'aim';
  banner(`DAY ${day} — ${state.tide.phase} tide. Six casts before the auction!`);
}

function startGame() {
  const keepSound = sound.muted;
  state = freshState();
  sound.muted = keepSound;
  startDay(1);
}

function spotX() {
  return SPOTS[state.spotIndex].x * W;
}

function beginCharge() {
  if (state.phase !== 'aim') return;
  state.phase = 'charge';
  state.power = 0;
}

function releaseCast() {
  if (state.phase !== 'charge') return;
  const wy = waterlineY(state);
  const targetX = spotX() + (state.power - 0.62) * 260;
  state.castFrom = { ...(state.rodTip || { x: BOAT.x + 200, y: 150 }) };
  state.castTo = { x: Math.max(430, Math.min(1240, targetX)), y: wy + 6 };
  state.castAnim = 0;
  state.phase = 'castfly';
  state.castsLeft -= 1;
  sound.cast();
}

function landCast() {
  state.bobber = { x: state.castTo.x, y: state.castTo.y + 26 };
  splash(state.castTo.x, waterlineY(state), 18);
  sound.splash();
  // A revealed fish near the landing spot bites sooner.
  const near = state.school.some(
    (f) => f.revealed > 0 && Math.abs(f.x * W - state.castTo.x) < 150,
  );
  state.waitTimer = near ? 0.9 + rand() * 1.2 : 2.2 + rand() * 3.2;
  state.phase = 'wait';
  if (near) banner('Sonar paid off — something is circling the bait!');
}

function startBite() {
  state.phase = 'bite';
  state.biteTimer = 1.15;
  sound.bite();
  splash(state.bobber.x, waterlineY(state), 10);
}

function hookFish() {
  const spot = SPOTS[state.spotIndex];
  const species = pickSpecies(spot, state.tide.phase, state.gear.bait, state.population, rand);
  state.hooked = rollCatch(species, rand);
  state.phase = 'reel';
  state.tension = 0.42;
  const widen = state.gear.rod * 0.045;
  state.tensionZone = [0.38 - widen, 0.72 + widen];
  state.reelProgress = 0.12;
  state.fishRun = 0;
  banner(`${species.name} hooked! Keep tension in the green!`);
  sound.splash();
}

function loseFish(reason) {
  banner(reason);
  state.hooked = null;
  state.bobber = null;
  nextCastOrAuction();
}

function landFish() {
  const fish = state.hooked;
  state.lastCatch = fish;
  state.catchCount += 1;
  if (fish.species.rarity > state.rarestRarity) {
    state.rarestRarity = fish.species.rarity;
    state.rarestName = fish.species.name;
    state.rarestSpecies = fish.species;
  }
  state.phase = 'caught';
  state.hooked = null;
  splash(BOAT.x + 90, waterlineY(state), 26, '#ffe8a3');
  sound.catchFanfare(fish.species.rarity);
  say(`Caught ${fish.species.name}, ${fish.kg} kg. Press K to keep or R to release.`);
}

function decideCatch(keep) {
  if (state.phase !== 'caught' || !state.lastCatch) return;
  const fish = state.lastCatch;
  if (keep) {
    state.kept.push(fish);
    banner(`${fish.species.name} in the crate for tonight's auction.`);
    sound.coin();
  } else {
    state.releasedToday.push(fish);
    state.releasedTotal += 1;
    const gain = 1 + fish.species.rarity;
    state.population += gain;
    banner(`Released! Population +${gain} — auction fever rises.`);
    sound.release();
    splash(spotX(), waterlineY(state), 22, '#a7f3c9');
  }
  state.lastCatch = null;
  state.bobber = null;
  nextCastOrAuction();
}

function nextCastOrAuction() {
  if (state.castsLeft > 0) {
    state.phase = 'aim';
  } else {
    beginAuction();
  }
}

function beginAuction() {
  state.phase = 'auction';
  state.auction = makeAuction(state.kept.slice(), state.population, rand);
  state.auctionTimer = 0;
  if (state.kept.length === 0) {
    state.auction.message = 'An empty crate. The buyers drift home…';
    state.auctionTimer = -2.2; // brief pause, then ledger
  } else {
    startLot(state.auction);
  }
  banner('🌙 Night falls — the Last Fish Auction begins!');
  sound.gavel();
}

function finishAuction() {
  const total = state.auction.sold.reduce((s, x) => s + x.price, 0);
  state.coins += total;
  state.ledger = dayLedger(state.day, state.auction, state.releasedToday);
  state.phase = 'ledger';
  sound.coin();
}

function nextDayOrFinal() {
  if (state.day >= 3) {
    state.rank = finalRank(state.coins, state.releasedTotal, Math.max(0, state.rarestRarity));
    state.phase = 'final';
    banner('Three days fished. The harbour ledger closes.');
  } else {
    startDay(state.day + 1);
  }
}

function buyGear(index) {
  const gear = GEAR[index];
  if (!gear || state.phase !== 'ledger') return;
  if (state.gear[gear.id] >= gear.max) { banner(`${gear.name} is maxed.`); return; }
  if (state.coins < gear.cost) { banner(`Need ${gear.cost} coins for ${gear.name}.`); return; }
  state.coins -= gear.cost;
  state.gear[gear.id] += 1;
  banner(`${gear.name} level ${state.gear[gear.id]}!`);
  sound.buy();
}

function fireSonarPing() {
  if (!['aim', 'wait'].includes(state.phase)) return;
  if (state.sonarLeft <= 0) { banner('Sonar battery empty — buy a bigger one tonight.'); return; }
  fireSonar(state);
  sound.sonar();
  say('Sonar ping fired.');
}

function updatePrompt() {
  const spot = SPOTS[state.spotIndex];
  const bonus = spot.tideBonus[state.tide.phase];
  const tideWord = bonus >= 1.4 ? 'RICH at this tide ★' : bonus <= 0.6 ? 'quiet at this tide' : 'fair at this tide';
  switch (state.phase) {
    case 'aim':
      state.prompt = `←→ spot: ${spot.name} (${tideWord}) · hold SPACE to cast · Q sonar (${state.sonarLeft} left, ${revealedCount(state.school)} revealed)`;
      break;
    case 'charge': state.prompt = 'Release SPACE to cast — land near a revealed fish!'; break;
    case 'castfly': state.prompt = 'The line sings out over the water…'; break;
    case 'wait': state.prompt = 'Watch the bobber… Q sonar while you wait'; break;
    case 'bite': state.prompt = 'BITE! Press SPACE to hook it!'; break;
    case 'reel': state.prompt = 'Hold SPACE to reel · release when it runs · red = line snaps!'; break;
    case 'caught': state.prompt = 'K keep for auction · R release for population & fever'; break;
    case 'auction':
      state.prompt = currentLot(state.auction)
        ? 'SPACE — drop the hammer! Wait for more, but watch patience…'
        : 'Auction over — SPACE for the ledger';
      break;
    case 'ledger':
      state.prompt = state.day >= 3
        ? '1/2/3 buy gear · ENTER close the ledger'
        : '1/2/3 buy gear · ENTER fish the next day';
      break;
    default: state.prompt = '';
  }
}

function update(dt) {
  state.t += dt;
  state.tideClock += dt;
  const prevPhase = state.tide.phase;
  state.tide = tideAt(state.tideClock);
  if (state.tide.phase !== prevPhase && ['aim', 'wait'].includes(state.phase)) {
    banner(`🌊 Tide turns: ${state.tide.phase}! Spots change value.`);
  }
  if (state.bannerT > 0) state.bannerT -= dt;
  swimSchool(state.school, dt, state.t);
  updateSonar(state, dt, (BOAT.x + 60) / W, (waterlineY(state) + 30) / H, 6 + state.gear.sonar * 2);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.phase === 'charge') {
    state.power = Math.min(1, state.power + dt * 0.85);
  } else if (state.phase === 'castfly') {
    state.castAnim += dt * 1.7;
    const k = Math.min(1, state.castAnim);
    const from = state.castFrom; const to = state.castTo;
    state.bobber = {
      x: from.x + (to.x - from.x) * k,
      y: from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 150,
    };
    if (k >= 1) landCast();
  } else if (state.phase === 'wait') {
    state.waitTimer -= dt;
    if (state.bobber) state.bobber.y = waterlineY(state) + 30 + Math.sin(state.t * 2.6) * 4;
    if (state.waitTimer <= 0) startBite();
  } else if (state.phase === 'bite') {
    state.biteTimer -= dt;
    if (state.bobber) state.bobber.y = waterlineY(state) + 44 + Math.sin(state.t * 16) * 5;
    if (state.biteTimer <= 0) loseFish('It spat the hook… cast again.');
  } else if (state.phase === 'reel' && state.hooked) {
    const fight = state.hooked.species.fight;
    state.fishRun -= dt;
    if (state.fishRun <= -1.6 - rand() * 1.6) state.fishRun = 0.7 + rand() * 0.7; // a run begins
    const running = state.fishRun > 0;
    const holding = !!state.keys[' '];
    if (holding) {
      state.tension += dt * (running ? 0.62 : 0.34) * (0.7 + fight * 0.6);
      state.reelProgress += dt * (running ? 0.015 : 0.11);
      state.reelTickT -= dt;
      if (state.reelTickT <= 0) { sound.reelTick(); state.reelTickT = 0.09; }
    } else {
      state.tension -= dt * 0.5;
      state.reelProgress -= dt * (running ? 0.055 : 0.012);
    }
    if (running) state.tension += dt * 0.16 * fight;
    state.tension = Math.max(0, state.tension);
    state.reelProgress = Math.max(0, Math.min(1, state.reelProgress));
    if (state.bobber) {
      const startX = spotX();
      state.bobber.x = startX + (BOAT.x + 150 - startX) * state.reelProgress
        + Math.sin(state.t * 4.4) * 22 * fight;
      state.bobber.y = waterlineY(state) + 66 - state.reelProgress * 26
        + Math.cos(state.t * 5.3) * 12;
    }
    if (state.tension >= 1) {
      sound.splash();
      loseFish('💥 The line snapped! Too much tension.');
    } else if (state.reelProgress >= 1) {
      landFish();
    } else if (state.reelProgress <= 0 && !holding && running) {
      loseFish('It ran to the deep channel and shook free…');
    }
  } else if (state.phase === 'auction' && state.auction) {
    state.auctionTimer += dt;
    if (state.kept.length === 0 && state.auctionTimer > 0) finishAuction();
    else if (!auctionDone(state.auction) && state.auctionTimer > 0.85) {
      state.auctionTimer = 0;
      const result = auctionBeat(state.auction);
      if (result === 'bid') sound.bid();
      if (result === 'walked') sound.walkAway();
      if (auctionDone(state.auction)) state.auction.message += '  SPACE for the ledger.';
    }
  }
  updatePrompt();
}

// ---- input -------------------------------------------------------------
function pressAction() {
  sound.ensure();
  if (state.phase === 'title') startGame();
  else if (state.phase === 'aim') beginCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'auction' && state.auction) {
    if (currentLot(state.auction)) {
      const sale = hammerLot(state.auction);
      if (sale) { sound.gavel(); sound.coin(); }
      if (auctionDone(state.auction)) state.auction.message += '  SPACE for the ledger.';
    } else finishAuction();
  } else if (state.phase === 'ledger') nextDayOrFinal();
}

window.addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  if (e.repeat) return;
  state.keys[e.key === ' ' ? ' ' : key] = true;
  if (key === 'm') { sound.muted = !sound.muted; banner(sound.muted ? 'Sound off' : 'Sound on'); return; }
  if (key === 'p') { state.paused = !state.paused; return; }
  if (state.paused) return;
  if (e.key === 'ArrowLeft' || key === 'a') {
    if (state.phase === 'aim') state.spotIndex = Math.max(0, state.spotIndex - 1);
  } else if (e.key === 'ArrowRight' || key === 'd') {
    if (state.phase === 'aim') state.spotIndex = Math.min(SPOTS.length - 1, state.spotIndex + 1);
  } else if (e.key === ' ' || e.key === 'Enter') {
    if (state.phase === 'reel') { /* holding handled in update */ }
    else if (e.key === 'Enter' && state.phase === 'aim') beginCharge();
    else pressAction();
  } else if (key === 'q') fireSonarPing();
  else if (key === 'k') decideCatch(true);
  else if (key === 'r') {
    if (state.phase === 'final') startGame();
    else decideCatch(false);
  } else if (['1', '2', '3'].includes(key)) buyGear(Number(key) - 1);
});

window.addEventListener('keyup', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  state.keys[e.key === ' ' ? ' ' : key] = false;
  if (e.key === ' ' && state.phase === 'charge') releaseCast();
});

canvas.addEventListener('pointerdown', () => {
  sound.ensure();
  if (state.paused) return;
  if (state.phase === 'title') startGame();
  else if (state.phase === 'aim') beginCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'reel') state.keys[' '] = true;
  else if (state.phase === 'auction' || state.phase === 'ledger') pressAction();
});
canvas.addEventListener('pointerup', () => {
  state.keys[' '] = false;
  if (state.phase === 'charge') releaseCast();
});

// ---- screenshot setups (deterministic, real renders) -------------------
function setupShot(name) {
  startGame();
  state.t = 12.4;
  state.tideClock = 62; // FLOOD: deep channel rich
  state.tide = tideAt(state.tideClock);
  if (name === 'cover') {
    state.day = 2;
    state.spotIndex = 2;
    state.castsLeft = 3;
    state.catchCount = 4;
    state.coins = 186;
    state.population = 9;
    state.releasedTotal = 2;
    state.kept = [rollCatch(speciesById('sardine'), rand), rollCatch(speciesById('eel'), rand)];
    state.sonarLeft = 3;
    for (const f of state.school.slice(0, 9)) f.revealed = 5;
    state.pings = [{ r: 0.42, alpha: 0.55 }, { r: 0.24, alpha: 0.8 }];
    state.hooked = { species: speciesById('king'), size: 1.25, kg: 5.6, value: 225 };
    state.phase = 'reel';
    state.tension = 0.58;
    state.reelProgress = 0.55;
    state.bobber = { x: 880, y: waterlineY(state) + 52 };
    state.banner = '👑 Keep tension in the green — reel him in!';
    state.bannerT = 3;
  } else if (name === 'sonar') {
    state.spotIndex = 1;
    state.castsLeft = 5;
    state.catchCount = 1;
    state.coins = 74;
    state.sonarLeft = 2;
    for (const f of state.school.slice(0, 11)) f.revealed = 5;
    state.pings = [{ r: 0.55, alpha: 0.4 }, { r: 0.36, alpha: 0.65 }, { r: 0.18, alpha: 0.9 }];
    state.phase = 'aim';
    state.power = 0.55;
    state.banner = '📡 Sonar echo — 11 fish revealed!';
    state.bannerT = 3;
  } else if (name === 'auction') {
    state.day = 1;
    state.castsLeft = 0;
    state.catchCount = 5;
    state.coins = 42;
    state.population = 8;
    state.releasedTotal = 1;
    state.kept = [
      { species: speciesById('grouper'), size: 1.2, kg: 4.1, value: 102 },
      { species: speciesById('trumpet'), size: 1.0, kg: 1.8, value: 38 },
      { species: speciesById('eel'), size: 1.1, kg: 1.4, value: 24 },
    ];
    beginAuction();
    // Run a few honest bidding beats so the board shows a live price.
    for (let i = 0; i < 7; i++) auctionBeat(state.auction);
    state.banner = '';
    state.bannerT = 0;
  } else if (name === 'ledger') {
    state.day = 2;
    state.coins = 264;
    state.population = 11;
    state.releasedTotal = 3;
    state.catchCount = 9;
    state.gear = { sonar: 1, rod: 1, bait: 0 };
    state.kept = [];
    const sold = [
      { fish: { species: speciesById('grouper'), size: 1.2, kg: 4.1, value: 102 }, price: 148, buyer: 'Madame Sinta', walked: false },
      { fish: { species: speciesById('trumpet'), size: 1, kg: 1.8, value: 38 }, price: 52, buyer: 'Chef Laras', walked: false },
      { fish: { species: speciesById('eel'), size: 1.1, kg: 1.4, value: 24 }, price: 31, buyer: 'The Twins', walked: false },
      { fish: { species: speciesById('sardine'), size: 0.9, kg: 0.5, value: 14 }, price: 19, buyer: 'Captain Rudi', walked: false },
    ];
    state.auction = { lots: [], lotIndex: 0, sold, fever: 1.33, message: '', price: 0, leader: null, patience: 1 };
    state.releasedToday = [{ species: speciesById('catfish'), size: 1, kg: 2.2, value: 46 }];
    state.ledger = dayLedger(2, state.auction, state.releasedToday);
    state.phase = 'ledger';
    state.banner = '';
    state.bannerT = 0;
  }
  updatePrompt();
  drawScene(ctx, state);
  window.__shotReady = true;
}

if (shotMode) {
  setupShot(shotMode);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.paused) update(dt);
    drawScene(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Exposed for local play-testing in the browser console.
window.__pasang = { get state() { return state; }, startGame, SPECIES };
