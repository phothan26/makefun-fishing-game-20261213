// fish-art.js — every fish drawn procedurally on canvas, shaped like its
// species: eels ribbon, trumpetfish point, groupers gape, the King Pasang
// wears a crown. No image assets anywhere in the game.

function bodyPath(ctx, len, h, shape) {
  ctx.beginPath();
  if (shape === 'eel') {
    ctx.moveTo(-len * 0.5, 0);
    ctx.bezierCurveTo(-len * 0.2, -h * 0.55, len * 0.15, h * 0.4, len * 0.5, -h * 0.1);
    ctx.bezierCurveTo(len * 0.15, h * 0.75, -len * 0.25, -h * 0.1, -len * 0.5, h * 0.22);
  } else if (shape === 'trumpet') {
    ctx.moveTo(-len * 0.5, -h * 0.18);
    ctx.lineTo(len * 0.28, -h * 0.3);
    ctx.lineTo(len * 0.52, -h * 0.05); // the trumpet snout
    ctx.lineTo(len * 0.52, h * 0.1);
    ctx.lineTo(len * 0.26, h * 0.32);
    ctx.lineTo(-len * 0.5, h * 0.2);
  } else if (shape === 'grouper' || shape === 'king') {
    ctx.moveTo(-len * 0.5, 0);
    ctx.bezierCurveTo(-len * 0.25, -h * 0.95, len * 0.3, -h * 0.9, len * 0.5, -h * 0.15);
    ctx.bezierCurveTo(len * 0.42, h * 0.55, -len * 0.2, h * 0.95, -len * 0.5, h * 0.25);
  } else if (shape === 'catfish') {
    ctx.moveTo(-len * 0.5, -h * 0.1);
    ctx.bezierCurveTo(-len * 0.1, -h * 0.8, len * 0.35, -h * 0.6, len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.3, h * 0.7, -len * 0.2, h * 0.6, -len * 0.5, h * 0.18);
  } else {
    // sprat / mullet: classic streamlined fish
    ctx.moveTo(-len * 0.5, 0);
    ctx.bezierCurveTo(-len * 0.15, -h * 0.75, len * 0.3, -h * 0.55, len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.3, h * 0.6, -len * 0.15, h * 0.7, -len * 0.5, h * 0.12);
  }
  ctx.closePath();
}

function tailFin(ctx, len, h, wag) {
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.72, -h * 0.75 + wag, -len * 0.78, -h * 0.85 + wag);
  ctx.quadraticCurveTo(-len * 0.62, wag * 0.5, -len * 0.78, h * 0.8 + wag);
  ctx.quadraticCurveTo(-len * 0.7, h * 0.6 + wag, -len * 0.48, h * 0.14);
  ctx.closePath();
}

function pattern(ctx, species, len, h, t) {
  ctx.save();
  bodyPath(ctx, len, h, species.shape);
  ctx.clip();
  ctx.globalAlpha = 0.55;
  if (species.pattern === 'stripes' || species.pattern === 'scales') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.5, h * 0.07);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.16, 0, h * 0.55, -1.1, 1.1);
      ctx.stroke();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'moon') {
    ctx.fillStyle = species.belly;
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.35 + (i % 4) * len * 0.2;
      const y = (i % 2 === 0 ? -1 : 1) * h * 0.22;
      ctx.beginPath(); ctx.arc(x, y, h * 0.11, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'lantern' || species.pattern === 'glass') {
    const glow = ctx.createRadialGradient(len * 0.05, 0, 2, len * 0.05, 0, len * 0.45);
    glow.addColorStop(0, 'rgba(255,240,180,0.95)');
    glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len * 0.5, -h, len, h * 2);
  } else if (species.pattern === 'crown' || species.pattern === 'gavel') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(2, h * 0.1);
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, -h * 0.25);
    ctx.bezierCurveTo(0, -h * 0.55, len * 0.25, -h * 0.4, len * 0.45, -h * 0.1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Draw one fish centred at (x, y), facing dir (+1 right, -1 left).
// opts: {alpha, silhouette, t, hooked}
export function drawFish(ctx, species, x, y, len, dir = 1, opts = {}) {
  const t = opts.t || 0;
  const h = len * (species.shape === 'eel' ? 0.22 : species.shape === 'grouper' || species.shape === 'king' ? 0.52 : 0.38);
  const wag = Math.sin(t * 7 + x * 0.02) * h * 0.28;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha == null ? 1 : opts.alpha;
  const body = opts.silhouette ? 'rgba(10,30,45,0.75)' : species.body;
  const fin = opts.silhouette ? 'rgba(10,30,45,0.75)' : species.fin;
  // tail
  ctx.fillStyle = fin;
  tailFin(ctx, len, h, wag);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.95, len * 0.22, -h * 0.4);
  ctx.closePath();
  ctx.fill();
  // body with belly gradient
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, body);
  grad.addColorStop(0.65, body);
  grad.addColorStop(1, opts.silhouette ? body : species.belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, len, h, species.shape);
  ctx.fill();
  if (!opts.silhouette) pattern(ctx, species, len, h, t);
  // pectoral fin, flapping
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(len * 0.12, h * 0.18);
  ctx.rotate(0.5 + Math.sin(t * 9) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, h * 0.22, len * 0.09, h * 0.3, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!opts.silhouette) {
    // gill curve + eye + mouth
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1.2, h * 0.05);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.42, -1.2, 1.2);
    ctx.stroke();
    ctx.fillStyle = '#10222e';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(2, h * 0.1), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.18, Math.max(0.8, h * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    if (opts.hooked) ctx.arc(len * 0.47, h * 0.05, h * 0.12, 0, Math.PI * 2);
    else { ctx.moveTo(len * 0.42, h * 0.08); ctx.quadraticCurveTo(len * 0.5, h * 0.02, len * 0.5, -h * 0.06); }
    ctx.stroke();
    if (species.shape === 'catfish') {
      ctx.strokeStyle = species.belly;
      ctx.lineWidth = Math.max(1.2, h * 0.045);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, h * 0.05);
        ctx.quadraticCurveTo(len * 0.68, h * 0.05 + s * h * 0.3, len * 0.8, h * 0.1 + s * h * 0.5);
        ctx.stroke();
      }
    }
    if (species.shape === 'king') {
      // the crown of the Pasang
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 1.5;
      const cx = len * 0.3; const cy = -h * 0.52; const w = len * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy);
      ctx.lineTo(cx - w / 2, cy - h * 0.28);
      ctx.lineTo(cx - w / 6, cy - h * 0.1);
      ctx.lineTo(cx, cy - h * 0.38);
      ctx.lineTo(cx + w / 6, cy - h * 0.1);
      ctx.lineTo(cx + w / 2, cy - h * 0.28);
      ctx.lineTo(cx + w / 2, cy);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}
