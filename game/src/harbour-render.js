// harbour-render.js — the whole harbour in one canvas: dusk sky, mangrove
// shore, the fisher's boat, a split waterline so the judge sees water,
// line and fish at once, plus HUD, auction shed and ledger panels.

import { SPECIES, SPOTS, RARITY_NAMES, RARITY_COLORS, GEAR } from './species-and-market.js';
import { drawFish } from './fish-art.js';
import { tideArrow } from './tide-and-sonar.js';
import { currentLot, auctionTotal } from './auction-house.js';

export const W = 1280;
export const H = 720;
export const BOAT = { x: 215, deckY: 292 };

export function waterlineY(state) {
  return 306 - state.tide.level * 26;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(8, 28, 42, ${alpha})`;
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff8e7', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function skyAndShore(ctx, state) {
  const t = state.t;
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, '#1d3557');
  sky.addColorStop(0.45, '#457b9d');
  sky.addColorStop(0.78, '#f4a261');
  sky.addColorStop(1, '#ffd166');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 330);
  // low sun with halo
  const sunX = 1010; const sunY = 238;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
  halo.addColorStop(0.25, 'rgba(255, 183, 94, 0.55)');
  halo.addColorStop(1, 'rgba(255, 183, 94, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe8a3';
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  // clouds drifting
  ctx.fillStyle = 'rgba(255, 240, 220, 0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + t * (6 + i * 2)) % (W + 300)) - 150;
    const cy = 52 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // distant headland + lighthouse
  ctx.fillStyle = '#264653';
  ctx.beginPath();
  ctx.moveTo(760, 306);
  ctx.quadraticCurveTo(950, 196, 1120, 252);
  ctx.quadraticCurveTo(1220, 282, W, 296);
  ctx.lineTo(W, 330); ctx.lineTo(760, 330);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9f5ec';
  ctx.fillRect(1146, 176, 20, 66);
  ctx.fillStyle = '#e76f51';
  ctx.fillRect(1146, 192, 20, 12); ctx.fillRect(1146, 216, 20, 12);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(1156, 168, 9, 0, Math.PI * 2); ctx.fill();
  const beam = ctx.createLinearGradient(1156, 168, 760, 250);
  beam.addColorStop(0, 'rgba(255, 230, 150, 0.4)');
  beam.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1156, 160); ctx.lineTo(740, 226); ctx.lineTo(740, 286); ctx.lineTo(1156, 178);
  ctx.closePath(); ctx.fill();
  // mangrove shore, left
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 44;
    const sway = Math.sin(t * 0.8 + i) * 3;
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, 322);
    ctx.quadraticCurveTo(x + 8, 268, x + sway, 226 - (i % 3) * 16);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, 322);
      ctx.quadraticCurveTo(x + s * 18, 306, x + s * 26, 330);
      ctx.stroke();
    }
    const canopy = ctx.createRadialGradient(x + sway, 208 - (i % 3) * 16, 6, x + sway, 208 - (i % 3) * 16, 58);
    canopy.addColorStop(0, '#40916c');
    canopy.addColorStop(1, '#1b4332');
    ctx.fillStyle = canopy;
    ctx.beginPath();
    ctx.ellipse(x + sway, 208 - (i % 3) * 16, 56, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(20, 40, 60, 0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = 420 + i * 90 + Math.sin(t * 0.5 + i * 2) * 18;
    const by = 84 + (i % 2) * 34 + Math.cos(t * 1.3 + i) * 5;
    const flap = Math.sin(t * 6 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function underwater(ctx, state) {
  const wy = waterlineY(state);
  const water = ctx.createLinearGradient(0, wy, 0, H);
  water.addColorStop(0, '#2a9d8f');
  water.addColorStop(0.35, '#1d6f7a');
  water.addColorStop(1, '#0b2e4f');
  ctx.fillStyle = water;
  ctx.fillRect(0, wy, W, H - wy);
  // god rays
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#ffe8a3';
  for (let i = 0; i < 6; i++) {
    const x = 430 + i * 150 + Math.sin(state.t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, wy);
    ctx.lineTo(x + 54, wy);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // sandy bed with rocks and coral
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 668);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 662 + Math.sin(x * 0.011) * 14);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(11, 46, 79, 0.35)';
  ctx.fillRect(0, 664, W, H - 664);
  for (let i = 0; i < 12; i++) {
    const x = 390 + i * 76;
    const sway = Math.sin(state.t * 1.6 + i * 1.3) * 7;
    ctx.strokeStyle = i % 3 === 0 ? '#ef8354' : '#2a9d8f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 692);
    ctx.quadraticCurveTo(x + sway, 648, x + sway * 1.6, 612 - (i % 4) * 13);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.6, 652);
    ctx.quadraticCurveTo(x + 20 + sway, 632, x + 30 + sway, 606 - (i % 3) * 10);
    ctx.stroke();
  }
  // bubbles
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const bx = 360 + ((i * 173) % 880);
    const by = H - ((state.t * (14 + (i % 5) * 5) + i * 67) % 380);
    ctx.beginPath(); ctx.arc(bx + Math.sin(state.t * 2 + i) * 4, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
  // surface sparkle line
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = wy + Math.sin(x * 0.03 + state.t * 3) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function spotMarkers(ctx, state) {
  const wy = waterlineY(state);
  SPOTS.forEach((spot, i) => {
    const x = spot.x * W;
    const selected = i === state.spotIndex;
    const bonus = spot.tideBonus[state.tide.phase];
    // buoy
    const bob = Math.sin(state.t * 2.2 + i * 2) * 4;
    ctx.fillStyle = selected ? '#ffd166' : '#e76f51';
    ctx.beginPath();
    ctx.moveTo(x - 13, wy + bob);
    ctx.lineTo(x + 13, wy + bob);
    ctx.lineTo(x + 6, wy - 20 + bob);
    ctx.lineTo(x - 6, wy - 20 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(x - 2, wy - 34 + bob, 4, 15);
    ctx.beginPath(); ctx.arc(x, wy - 38 + bob, 5, 0, Math.PI * 2);
    ctx.fillStyle = selected ? '#ffe66d' : '#ffb703';
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, wy + 8, 74 + Math.sin(state.t * 3) * 6, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const label = `${spot.name} ${bonus >= 1.4 ? '★ RICH' : bonus <= 0.6 ? '· quiet' : ''}`;
    text(ctx, label, i === 2 ? x - 78 : x, wy - 58 + bob, selected ? 21 : 17, selected ? '#ffe66d' : 'rgba(255,248,231,0.85)', 'center');
  });
}

function boatAndFisher(ctx, state) {
  const wy = waterlineY(state);
  const bob = Math.sin(state.t * 1.8) * 4;
  const x = BOAT.x;
  const deck = wy - 14 + bob;
  // hull
  const hull = ctx.createLinearGradient(x - 130, deck, x + 130, deck + 70);
  hull.addColorStop(0, '#9c6644');
  hull.addColorStop(1, '#5e3a1e');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(x - 138, deck);
  ctx.lineTo(x + 142, deck);
  ctx.quadraticCurveTo(x + 104, deck + 58, x + 30, deck + 66);
  ctx.lineTo(x - 78, deck + 62);
  ctx.quadraticCurveTo(x - 124, deck + 44, x - 138, deck);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7f5539';
  ctx.fillRect(x - 138, deck - 8, 280, 12);
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 120 + i * 8, deck + 14 + i * 12);
    ctx.lineTo(x + 118 - i * 14, deck + 14 + i * 12);
    ctx.stroke();
  }
  // name on hull + lantern post + crate of kept fish
  text(ctx, 'PASANG', x - 62, deck + 34, 22, '#ffe8a3', 'center');
  ctx.strokeStyle = '#3d2b1f';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 112, deck - 6); ctx.lineTo(x - 112, deck - 84); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(x - 112, deck - 92, 2, x - 112, deck - 92, 52);
  lampGlow.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
  lampGlow.addColorStop(1, 'rgba(255, 220, 130, 0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(x - 166, deck - 146, 108, 108);
  ctx.fillStyle = '#ffd166';
  rr(ctx, x - 122, deck - 104, 20, 26, 5); ctx.fill();
  ctx.fillStyle = '#6d4c2f';
  rr(ctx, x - 96, deck - 34, 58, 30, 4); ctx.fill();
  ctx.strokeStyle = '#3d2b1f'; ctx.lineWidth = 2; ctx.stroke();
  state.kept.slice(-3).forEach((fish, i) => {
    drawFish(ctx, fish.species, x - 82 + i * 16, deck - 36, 34, 1, { t: state.t + i });
  });
  // fisher: legs, coat, head, hat, arms to the rod
  const fx = x + 38;
  const fy = deck - 6;
  ctx.strokeStyle = '#264653';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy - 44); ctx.lineTo(fx - 12, fy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx, fy - 44); ctx.lineTo(fx + 16, fy); ctx.stroke();
  const coat = ctx.createLinearGradient(fx, fy - 112, fx, fy - 40);
  coat.addColorStop(0, '#e76f51');
  coat.addColorStop(1, '#bc4749');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(fx - 17, fy - 40);
  ctx.quadraticCurveTo(fx - 20, fy - 96, fx - 4, fy - 108);
  ctx.lineTo(fx + 16, fy - 104);
  ctx.quadraticCurveTo(fx + 22, fy - 70, fx + 18, fy - 40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath(); ctx.arc(fx + 5, fy - 122, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(fx + 5, fy - 133, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(fx + 5, fy - 140, 15, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
  // rod: angle follows phase (aim up, reel bent)
  const bend = state.phase === 'reel' ? state.tension * 46 : state.phase === 'charge' ? -state.power * 26 : 8;
  const handX = fx + 24; const handY = fy - 84;
  const tipX = fx + 168; const tipY = fy - 168 + bend;
  ctx.strokeStyle = '#f1c27d';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(fx + 10, fy - 96); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.strokeStyle = '#3d2b1f';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 16);
  ctx.quadraticCurveTo(fx + 96, fy - 150 + bend * 0.4, tipX, tipY);
  ctx.stroke();
  state.rodTip = { x: tipX, y: tipY };
  ctx.lineCap = 'butt';
}

function schoolAndSonar(ctx, state) {
  const wy = waterlineY(state);
  for (const ping of state.pings) {
    ctx.strokeStyle = `rgba(140, 240, 255, ${ping.alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(BOAT.x + 60, wy + 30, ping.r * W, ping.r * W * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(140, 240, 255, ${ping.alpha * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(BOAT.x + 60, wy + 30, ping.r * W * 0.82, ping.r * W * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const f of state.school) {
    const species = SPECIES[f.speciesIndex];
    const x = f.x * W;
    const y = f.y * H + (f.bobY || 0) * H;
    if (f.revealed > 0) {
      drawFish(ctx, species, x, y, 58 * f.size, f.dir, { t: state.t });
      ctx.strokeStyle = 'rgba(140, 240, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 40 * f.size, 0, Math.PI * 2); ctx.stroke();
      text(ctx, `${Math.round((y - wy) / 38)}m`, x, y - 44 * f.size, 15, '#aef3ff', 'center');
    } else {
      drawFish(ctx, species, x, y, 58 * f.size, f.dir, { t: state.t, silhouette: true, alpha: 0.34 });
    }
  }
}

function lineAndHook(ctx, state) {
  if (!state.rodTip) return;
  const tip = state.rodTip;
  const wy = waterlineY(state);
  if (state.phase === 'aim' || state.phase === 'charge') {
    // aim arc to the selected spot
    const spot = SPOTS[state.spotIndex];
    const tx = spot.x * W;
    ctx.strokeStyle = 'rgba(255, 248, 231, 0.55)';
    ctx.setLineDash([7, 9]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, Math.min(tip.y, wy) - 120 - state.power * 60, tx, wy + 4);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  if (!state.bobber) return;
  const b = state.bobber;
  const sag = state.phase === 'reel' ? 6 : 42;
  ctx.strokeStyle = state.phase === 'reel' && state.tension > 0.82 ? '#ff6b6b' : 'rgba(255,248,231,0.95)';
  ctx.lineWidth = state.phase === 'reel' ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, (tip.y + b.y) / 2 + sag, b.x, b.y);
  ctx.stroke();
  if (state.phase === 'wait' || state.phase === 'bite' || state.phase === 'castfly') {
    // bobber
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(b.x, b.y, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 16 + ((state.t * 26 + i * 17) % 46);
      ctx.globalAlpha = 1 - r / 70;
      ctx.beginPath(); ctx.ellipse(b.x, wy + 5, r, r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (state.phase === 'bite') {
      text(ctx, '!', b.x, b.y - 52 + Math.sin(state.t * 14) * 5, 54, '#ffe66d', 'center');
      text(ctx, 'SPACE — HOOK IT!', b.x, b.y - 96, 26, '#ffffff', 'center');
    }
  }
  if (state.phase === 'reel' && state.hooked) {
    const fish = state.hooked;
    const fx = b.x + Math.sin(state.t * 5.2) * 16;
    const fy = b.y + Math.cos(state.t * 6.1) * 9;
    // splash crown where the line meets the water
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.15 + i * 0.12);
      ctx.beginPath();
      ctx.moveTo(b.x, wy + 4);
      ctx.lineTo(b.x + Math.cos(a) * (26 + (i % 3) * 12), wy + 4 + Math.sin(a) * 34);
      ctx.stroke();
    }
    drawFish(ctx, fish.species, fx, fy, 128 * fish.size, -1, { t: state.t * 1.7, hooked: true });
    text(ctx, `${fish.species.name} on the line!`, fx, fy + 96, 27, RARITY_COLORS[fish.species.rarity], 'center');
  }
}

function hud(ctx, state) {
  panel(ctx, 14, 12, 1252, 58, 0.82);
  text(ctx, 'LELANG PASANG', 32, 41, 27, '#ffd166');
  text(ctx, `Day ${state.day}/3`, 292, 41, 22);
  text(ctx, `Casts ${state.castsLeft}`, 392, 41, 22);
  text(ctx, `Catch ${state.catchCount}`, 512, 41, 22, '#aef3ff');
  text(ctx, `Kept ${state.kept.length}`, 632, 41, 22);
  text(ctx, `Released ${state.releasedTotal}`, 742, 41, 22, '#7fd08a');
  text(ctx, `Coins ${state.coins}`, 918, 41, 24, '#ffe66d');
  text(ctx, `Sonar ${'●'.repeat(Math.max(0, state.sonarLeft))}${'○'.repeat(Math.max(0, state.sonarMax - state.sonarLeft))}`, 1052, 41, 20, '#8cf0ff');
  if (state.phase === 'auction' || state.phase === 'ledger') return;
  // tide gauge, right side
  const gx = 1196; const gy = 104; const gh = 190;
  panel(ctx, gx - 34, gy - 34, 76, gh + 86, 0.8);
  text(ctx, 'TIDE', gx + 4, gy - 14, 17, '#ffd166', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, gx - 11, gy + 8, 30, gh, 8); ctx.fill();
  const fill = gh * state.tide.level;
  const grad = ctx.createLinearGradient(0, gy + 8 + gh - fill, 0, gy + 8 + gh);
  grad.addColorStop(0, '#5ec8e6');
  grad.addColorStop(1, '#1d6f7a');
  ctx.fillStyle = grad;
  rr(ctx, gx - 11, gy + 8 + gh - fill, 30, fill, 8); ctx.fill();
  text(ctx, state.tide.phase, gx + 4, gy + gh + 30, 19, '#aef3ff', 'center');
  text(ctx, tideArrow(state.tide.phase), gx + 4, gy + gh + 52, 14, '#fff8e7', 'center', 'normal');
  // population / conservation meter, left under HUD
  panel(ctx, 14, 80, 252, 54, 0.78);
  text(ctx, `Harbour population ${state.population}`, 28, 99, 17, '#7fd08a');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, 28, 112, 224, 12, 6); ctx.fill();
  ctx.fillStyle = '#7fd08a';
  rr(ctx, 28, 112, Math.min(224, state.population * 22), 12, 6); ctx.fill();
}

function promptBar(ctx, state) {
  if (state.phase === 'title' || state.phase === 'final') return;
  panel(ctx, 140, H - 56, 1000, 44, 0.85);
  text(ctx, state.prompt, W / 2, H - 34, state.prompt.length > 78 ? 19 : 21, '#fff8e7', 'center');
  if (state.phase === 'charge') {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, 440, H - 108, 400, 20, 10); ctx.fill();
    ctx.fillStyle = state.power > 0.85 ? '#ff6b6b' : '#ffd166';
    rr(ctx, 440, H - 108, 400 * state.power, 20, 10); ctx.fill();
    text(ctx, 'CAST POWER', W / 2, H - 126, 17, '#ffe66d', 'center');
  }
  if (state.phase === 'reel') {
    // tension meter: keep the needle in the green
    const mx = 390; const mw = 500; const my = H - 116;
    panel(ctx, mx - 16, my - 40, mw + 32, 78, 0.88);
    text(ctx, 'LINE TENSION — hold SPACE to reel, release to give line', W / 2, my - 18, 18, '#ffd166', 'center');
    ctx.fillStyle = '#3a5064';
    rr(ctx, mx, my, mw, 22, 11); ctx.fill();
    const zone = state.tensionZone; // [lo, hi]
    ctx.fillStyle = '#51cf66';
    rr(ctx, mx + mw * zone[0], my, mw * (zone[1] - zone[0]), 22, 8); ctx.fill();
    ctx.fillStyle = '#ff6b6b';
    rr(ctx, mx + mw * 0.88, my, mw * 0.12, 22, 8); ctx.fill();
    const nx = mx + mw * Math.min(1, state.tension);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, my - 7); ctx.lineTo(nx - 9, my - 20); ctx.lineTo(nx + 9, my - 20);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2.5, my - 4, 5, 30);
    // distance-to-boat progress
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, mx, my + 30, mw, 10, 5); ctx.fill();
    ctx.fillStyle = '#5ec8e6';
    rr(ctx, mx, my + 30, mw * state.reelProgress, 10, 5); ctx.fill();
  }
}

function banner(ctx, state) {
  if (!state.banner || state.bannerT <= 0) return;
  const alpha = Math.min(1, state.bannerT);
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, 440, 92, 600, 64, 0.9);
  text(ctx, state.banner, 740, 124, state.banner.length > 34 ? 26 : 30, '#ffe66d', 'center');
  ctx.restore();
}

function caughtCard(ctx, state) {
  if (state.phase !== 'caught' || !state.lastCatch) return;
  const fish = state.lastCatch;
  panel(ctx, 742, 118, 500, 330, 0.94);
  text(ctx, 'CAUGHT!', 992, 152, 34, '#ffe66d', 'center');
  drawFish(ctx, fish.species, 992, 232, 250 * Math.min(1.25, fish.size), 1, { t: state.t });
  text(ctx, fish.species.name, 992, 312, 32, RARITY_COLORS[fish.species.rarity], 'center');
  text(ctx, `${RARITY_NAMES[fish.species.rarity]} · ${fish.kg} kg · worth ~${fish.value} coins`, 992, 348, 21, '#fff8e7', 'center');
  text(ctx, fish.species.note, 992, 380, 18, '#cfe8ef', 'center', 'italic');
  text(ctx, 'K — keep for tonight’s auction', 992, 410, 20, '#ffd166', 'center');
  text(ctx, 'R — release: +population, richer prices', 992, 434, 20, '#7fd08a', 'center');
}

function auctionPanel(ctx, state) {
  if (state.phase !== 'auction' || !state.auction) return;
  const a = state.auction;
  const lot = currentLot(a);
  panel(ctx, 470, 92, 780, 520, 0.95);
  text(ctx, '🏮 THE LAST FISH AUCTION 🏮', 860, 128, 34, '#ffd166', 'center');
  text(ctx, `Day ${state.day} · population ${state.population} · fever ×${a.fever.toFixed(2)}`, 860, 162, 19, '#cfe8ef', 'center', 'normal');
  if (lot) {
    text(ctx, `Lot ${a.lotIndex + 1} of ${a.lots.length}`, 860, 196, 20, '#aef3ff', 'center');
    drawFish(ctx, lot.species, 700, 266, 185 * Math.min(1.2, lot.size), 1, { t: state.t });
    text(ctx, lot.species.name, 700, 348, 28, RARITY_COLORS[lot.species.rarity], 'center');
    text(ctx, `${lot.kg} kg · honest value ~${lot.value}`, 700, 380, 19, '#fff8e7', 'center');
    // price board
    panel(ctx, 880, 216, 330, 150, 0.9);
    text(ctx, 'CURRENT BID', 1045, 244, 18, '#cfe8ef', 'center');
    text(ctx, `${a.price}`, 1045, 292, 64, '#ffe66d', 'center');
    text(ctx, a.leader ? `${a.leader.name} leads` : 'no bids yet', 1045, 336, 20, '#fff8e7', 'center');
    // patience bar
    text(ctx, 'ROOM PATIENCE', 1045, 396, 17, '#ffd166', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, 880, 410, 330, 20, 10); ctx.fill();
    ctx.fillStyle = a.patience > 0.45 ? '#51cf66' : a.patience > 0.22 ? '#ffd166' : '#ff6b6b';
    rr(ctx, 880, 410, 330 * Math.max(0, a.patience), 20, 10); ctx.fill();
    if (a.patience <= 0.22) text(ctx, 'THEY ARE LEAVING!', 1045, 452, 22, '#ff6b6b', 'center');
  } else {
    text(ctx, 'Every lot sold!', 860, 270, 36, '#ffe66d', 'center');
  }
  text(ctx, a.message, 860, 492, 22, '#fff8e7', 'center');
  // buyers row
  const buyers = state.buyersRow;
  buyers.forEach((b, i) => {
    const x = 560 + i * 150;
    const leading = a.leader === b;
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(x, 540, leading ? 27 : 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath(); ctx.arc(x, 532, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, b.name, x, 578, 15, leading ? '#ffe66d' : '#cfe8ef', 'center');
    if (leading) text(ctx, '✋', x + 26, 512, 24, '#ffffff', 'center');
  });
  text(ctx, `Sold so far: ${auctionTotal(a)} coins`, 860, 600, 20, '#7fd08a', 'center');
}

function ledgerPanel(ctx, state) {
  if (state.phase !== 'ledger' || !state.ledger) return;
  panel(ctx, 400, 84, 830, 560, 0.96);
  text(ctx, `DAY ${state.ledger.day} LEDGER — what the day was worth`, 815, 122, 30, '#ffd166', 'center');
  let y = 166;
  for (const line of state.ledger.lines.slice(0, 9)) {
    text(ctx, line.label, 440, y, 19, line.walked ? '#ff9e9e' : '#fff8e7', 'left', 'normal');
    text(ctx, line.amount ? `+${line.amount}` : '♥', 1190, y, 20, line.amount ? '#ffe66d' : '#7fd08a', 'right');
    y += 34;
  }
  ctx.strokeStyle = 'rgba(255,209,102,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(440, y + 2); ctx.lineTo(1190, y + 2); ctx.stroke();
  text(ctx, 'Day total', 440, y + 30, 24, '#fff8e7');
  text(ctx, `${state.ledger.total} coins`, 1190, y + 30, 28, '#ffe66d', 'right');
  text(ctx, `Purse: ${state.coins} coins · Population ${state.population} · Released ${state.releasedTotal}`, 815, y + 66, 20, '#cfe8ef', 'center');
  // gear shop
  const shopY = y + 96;
  text(ctx, 'HARBOUR SHOP — press 1 / 2 / 3 to buy', 815, shopY, 22, '#aef3ff', 'center');
  GEAR.forEach((gear, i) => {
    const x = 448 + i * 262;
    const owned = state.gear[gear.id];
    const maxed = owned >= gear.max;
    panel(ctx, x, shopY + 22, 246, 108, 0.92);
    text(ctx, `${i + 1}. ${gear.name}`, x + 123, shopY + 48, 18, '#ffd166', 'center');
    text(ctx, gear.blurb, x + 123, shopY + 76, 14.5, '#cfe8ef', 'center', 'normal');
    text(ctx, maxed ? 'MAXED' : `${gear.cost} coins`, x + 123, shopY + 104, 20, maxed ? '#7fd08a' : '#ffe66d', 'center');
    text(ctx, '●'.repeat(owned) + '○'.repeat(gear.max - owned), x + 123, shopY + 122, 15, '#8cf0ff', 'center');
  });
}

function titleScreen(ctx, state) {
  if (state.phase !== 'title') return;
  ctx.fillStyle = 'rgba(6, 24, 38, 0.42)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'LELANG PASANG', W / 2, 150, 84, '#ffd166', 'center');
  text(ctx, 'The Last Fish Auction', W / 2, 212, 40, '#fff8e7', 'center', 'italic');
  panel(ctx, 290, 252, 700, 252, 0.9);
  const lines = [
    'Three days. One harbour. A tide that rewrites the fishing.',
    'Sonar the deep, read the tide, hook the bite, reel with care —',
    'then sell every fish at the night auction, hammer in YOUR hand.',
    'Release the rare ones and the harbour grows richer for everyone.',
    '',
    '←→ choose spot · hold SPACE cast · Q sonar ping',
    'SPACE hook & reel · K keep · R release · SPACE hammer',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 292 + i * 32, i >= 5 ? 21 : 22, i >= 5 ? '#aef3ff' : '#fff8e7', 'center', i >= 5 ? 'bold' : 'normal');
  });
  const pulse = 0.75 + Math.sin(state.t * 3.4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press ENTER to fish Day 1', W / 2, 566, 32, '#ffe66d', 'center');
  ctx.restore();
}

function finalScreen(ctx, state) {
  if (state.phase !== 'final') return;
  ctx.fillStyle = 'rgba(6, 24, 38, 0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 96, 620, 520, 0.96);
  text(ctx, 'THE HARBOUR LEDGER', W / 2, 150, 38, '#ffd166', 'center');
  text(ctx, state.rank.title, W / 2, 208, 44, '#ffe66d', 'center');
  const rows = [
    ['Coins earned at auction', `${state.coins}`],
    ['Fish caught', `${state.catchCount}`],
    ['Fish released (population +)', `${state.releasedTotal}`],
    ['Harbour population', `${state.population}`],
    ['Rarest catch', state.rarestName || '—'],
    ['Final score', `${state.rank.score}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 272 + i * 48;
    text(ctx, label, 400, y, 23, '#cfe8ef', 'left', 'normal');
    text(ctx, value, 880, y, 26, '#fff8e7', 'right');
  });
  if (state.rarestSpecies) {
    drawFish(ctx, state.rarestSpecies, W / 2, 566, 170, 1, { t: state.t });
  }
  text(ctx, 'Press R to fish the three days again', W / 2, 636, 24, '#aef3ff', 'center');
}

export function drawScene(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  skyAndShore(ctx, state);
  underwater(ctx, state);
  spotMarkers(ctx, state);
  schoolAndSonar(ctx, state);
  boatAndFisher(ctx, state);
  lineAndHook(ctx, state);
  // splashes / particles
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (state.phase !== 'title') hud(ctx, state);
  caughtCard(ctx, state);
  auctionPanel(ctx, state);
  ledgerPanel(ctx, state);
  banner(ctx, state);
  promptBar(ctx, state);
  titleScreen(ctx, state);
  finalScreen(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(6,24,38,0.6)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — P to resume · M mute', W / 2, H / 2, 36, '#ffe66d', 'center');
  }
}
