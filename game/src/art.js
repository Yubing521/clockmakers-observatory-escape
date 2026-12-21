// All artwork for The Clockmaker's Observatory, drawn in code on canvas.
// No images, no fonts beyond system serif/sans, no network.

import { W, H, COLORS, DIAL_SYMBOLS } from './config.js';
import { formatTime, locksOpen } from './puzzles.js';

const C = COLORS;

// Deterministic pseudo-random so stars/books do not flicker between frames.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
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

function text(ctx, str, x, y, size, color, align = 'center', weight = '600', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Mini constellation patterns, one per dial symbol (unit box -1..1).
const PATTERNS = [
  [[0, -0.8], [-0.5, -0.2], [0.4, -0.3], [0.55, 0.5], [-0.35, 0.65]],            // Lyra
  [[0, -0.85], [0, -0.25], [-0.8, -0.45], [0.8, -0.45], [0, 0.35], [0, 0.85]], // Cygnus cross
  [[-0.6, -0.8], [0.6, -0.8], [-0.2, 0], [0, 0.08], [0.2, 0], [-0.55, 0.85], [0.55, 0.85]], // Orion
  [[-0.8, 0.3], [-0.35, 0.1], [0.05, 0.25], [0.35, -0.15], [0.8, -0.3], [0.75, 0.35], [0.3, 0.45]], // Ursa
  [[0, -0.8], [-0.7, -0.1], [0.7, -0.2], [-0.25, 0.55], [0.3, 0.8]],          // Aquila
  [[-0.7, -0.6], [-0.2, -0.3], [0.25, -0.55], [0.7, -0.1], [0.15, 0.3], [-0.3, 0.8], [0.6, 0.75]], // Perseus
];

export function drawConstellation(ctx, idx, cx, cy, scale, color = '#ffe9a8', line = 'rgba(255,233,168,0.55)') {
  const pts = PATTERNS[idx % PATTERNS.length];
  ctx.strokeStyle = line;
  ctx.lineWidth = Math.max(1, scale * 0.035);
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const x = cx + px * scale, y = cy + py * scale;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  for (const [px, py] of pts) {
    const x = cx + px * scale, y = cy + py * scale;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, scale * 0.07), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.8, scale * 0.03), 0, Math.PI * 2); ctx.fill();
  }
}

// ---------------------------------------------------------------- room
function drawRoom(ctx, s, now) {
  // Wall + floor
  const wall = ctx.createLinearGradient(0, 52, 0, 620);
  wall.addColorStop(0, '#2a3160'); wall.addColorStop(0.7, C.wall); wall.addColorStop(1, C.wallDark);
  ctx.fillStyle = wall; ctx.fillRect(0, 52, W, 568);
  // subtle wallpaper diamonds
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 30; x < W; x += 64) for (let y = 84; y < 470; y += 64) {
    ctx.save(); ctx.translate(x + ((y / 64) % 2) * 32, y); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  }
  // wainscot
  ctx.fillStyle = '#1c2342'; ctx.fillRect(0, 470, W, 62);
  ctx.fillStyle = C.brassDark; ctx.fillRect(0, 468, W, 3);
  // floor
  const floor = ctx.createLinearGradient(0, 532, 0, 620);
  floor.addColorStop(0, '#4a3421'); floor.addColorStop(1, '#2e2013');
  ctx.fillStyle = floor; ctx.fillRect(0, 532, W, 88);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath(); ctx.moveTo(i * 140 - 60, 620); ctx.lineTo(i * 128 + 40, 532); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 566); ctx.lineTo(W, 566); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 596); ctx.lineTo(W, 596); ctx.stroke();

  drawWindow(ctx, now);
  drawChart(ctx);
  drawShelf(ctx, s);
  drawClock(ctx, s);
  drawTelescope(ctx);
  drawRug(ctx);
  drawDesk(ctx, s, now);
  drawDoor(ctx, s, now);
}

function drawWindow(ctx, now) {
  const x = 84, y = 92, w = 290, h = 344;
  // frame + arch
  ctx.fillStyle = C.woodDark;
  ctx.beginPath();
  ctx.moveTo(x - 12, y + h); ctx.lineTo(x - 12, y + 120);
  ctx.quadraticCurveTo(x - 12, y - 18, x + w / 2, y - 18);
  ctx.quadraticCurveTo(x + w + 12, y - 18, x + w + 12, y + 120);
  ctx.lineTo(x + w + 12, y + h); ctx.closePath(); ctx.fill();
  // sky
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 120);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 120);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#060a24'); sky.addColorStop(0.6, '#101a45'); sky.addColorStop(1, '#24306b');
  ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);
  const rand = rng(42);
  for (let i = 0; i < 130; i++) {
    const sx = x + rand() * w, sy = y + rand() * h * 0.92;
    const tw = 0.55 + 0.45 * Math.sin(now / 700 + i * 1.7);
    ctx.fillStyle = `rgba(255,246,214,${0.35 + 0.6 * tw * rand()})`;
    ctx.beginPath(); ctx.arc(sx, sy, rand() * 1.7 + 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // crescent moon
  ctx.fillStyle = '#f7ecc4';
  ctx.beginPath(); ctx.arc(x + 216, y + 84, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a1130';
  ctx.beginPath(); ctx.arc(x + 234, y + 72, 30, 0, Math.PI * 2); ctx.fill();
  // distant hills + a tiny lit tower
  ctx.fillStyle = '#0b1233';
  ctx.beginPath(); ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + 80, y + h - 74, x + 160, y + h - 40);
  ctx.quadraticCurveTo(x + 230, y + h - 84, x + w, y + h - 34);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + 238, y + h - 66, 5, 7);
  ctx.restore();
  // mullions
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 6); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 196); ctx.lineTo(x + w, y + 196); ctx.stroke();
  // curtains
  ctx.fillStyle = '#5d2440';
  for (const side of [0, 1]) {
    const cx = side ? x + w - 6 : x + 6;
    ctx.beginPath();
    ctx.moveTo(cx, y - 6);
    ctx.quadraticCurveTo(cx + (side ? -44 : 44), y + 150, cx + (side ? -18 : 18), y + 300);
    ctx.lineTo(cx + (side ? 16 : -16), y + 300);
    ctx.lineTo(cx + (side ? 16 : -16), y - 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = C.brass; ctx.fillRect(x - 18, y - 14, w + 36, 7);
}

function drawClockFace(ctx, cx, cy, r) {
  ctx.fillStyle = C.cream;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = Math.max(3, r * 0.07); ctx.stroke();
  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    text(ctx, n, cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78, r * 0.2, '#33304a');
  });
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.strokeStyle = '#8a7a55'; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.lineTo(cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97);
    ctx.stroke();
  }
  // Stopped at 11:47 — hour hand just before XII, minute hand on 47.
  const hourA = ((11 + 47 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (47 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#26223c'; ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.09;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hourA) * r * 0.52, cy + Math.sin(hourA) * r * 0.52); ctx.stroke();
  ctx.lineWidth = r * 0.055;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(minA) * r * 0.8, cy + Math.sin(minA) * r * 0.8); ctx.stroke();
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.09, 0, Math.PI * 2); ctx.fill();
}

function drawClock(ctx, s) {
  const x = 442, y = 96, w = 114;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, x + 8, y + 10, w, 508, 10); ctx.fill();
  const body = ctx.createLinearGradient(x, 0, x + w, 0);
  body.addColorStop(0, C.woodDark); body.addColorStop(0.5, C.wood); body.addColorStop(1, C.woodDark);
  ctx.fillStyle = body; rr(ctx, x, y, w, 508, 10); ctx.fill();
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = 2; rr(ctx, x + 6, y + 6, w - 12, 496, 8); ctx.stroke();
  // pediment moon
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 22, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.woodDark;
  ctx.beginPath(); ctx.arc(x + w / 2 + 5, y + 18, 9, 0, Math.PI * 2); ctx.fill();
  drawClockFace(ctx, x + w / 2, y + 92, 46);
  // brass plaque repeating the stopped time — the keypad clue, in plain sight
  ctx.fillStyle = '#2c2416'; rr(ctx, x + 14, y + 152, w - 28, 34, 5); ctx.fill();
  ctx.strokeStyle = C.brass; ctx.lineWidth = 1.6; rr(ctx, x + 14, y + 152, w - 28, 34, 5); ctx.stroke();
  text(ctx, '11 · 47', x + w / 2, y + 170, 21, C.brass, 'center', '700');
  // pendulum cabinet (still: the clock has stopped)
  ctx.fillStyle = '#141a33'; rr(ctx, x + 18, y + 202, w - 36, 238, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(217,168,78,0.5)'; ctx.strokeRect(x + 18, y + 202, w - 36, 238);
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 212); ctx.lineTo(x + w / 2 - 16, y + 398); ctx.stroke();
  const bob = ctx.createRadialGradient(x + w / 2 - 22, y + 404, 2, x + w / 2 - 16, y + 410, 22);
  bob.addColorStop(0, '#ffe2a0'); bob.addColorStop(1, C.brassDark);
  ctx.fillStyle = bob;
  ctx.beginPath(); ctx.arc(x + w / 2 - 16, y + 410, 20, 0, Math.PI * 2); ctx.fill();
  // weights
  for (const dx of [-30, 30]) {
    ctx.strokeStyle = '#6b5a33'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + w / 2 + dx, y + 212); ctx.lineTo(x + w / 2 + dx, y + 330); ctx.stroke();
    ctx.fillStyle = C.brassDark; rr(ctx, x + w / 2 + dx - 7, y + 330, 14, 44, 6); ctx.fill();
  }
  ctx.fillStyle = C.woodDark; rr(ctx, x - 6, y + 470, w + 12, 38, 6); ctx.fill();
}

function drawChart(ctx) {
  const x = 616, y = 102, w = 232, h = 188;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 6, y + 8, w, h, 4); ctx.fill();
  ctx.fillStyle = C.paper; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = '#b39b62'; ctx.lineWidth = 2; rr(ctx, x + 6, y + 6, w - 12, h - 12, 3); ctx.stroke();
  text(ctx, 'THE WATCHER’S CHART', x + w / 2, y + 24, 15, '#4a3b22', 'center', '700');
  text(ctx, 'turn the rings as the sky is written', x + w / 2, y + 44, 11.5, '#7a653c', 'center', '400', 'Georgia, serif');
  // The dial solution, in plain sight: 1 Lyra, 2 Cygnus, 3 Orion.
  const names = ['1 · LYRA', '2 · CYGNUS', '3 · ORION'];
  for (let i = 0; i < 3; i++) {
    const cx = x + 42 + i * 74, cy = y + 104;
    ctx.fillStyle = '#1b2450';
    ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.brassDark; ctx.lineWidth = 1.6; ctx.stroke();
    drawConstellation(ctx, i, cx, cy, 21);
    text(ctx, names[i], cx, y + 152, 12.5, '#4a3b22', 'center', '700');
  }
  text(ctx, '✦', x + 24, y + 66, 13, '#b39b62');
  text(ctx, '✦', x + w - 24, y + 66, 13, '#b39b62');
}

function drawShelf(ctx, s) {
  const x = 892, y = 104, w = 134, h = 318;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, x + 6, y + 8, w, h, 6); ctx.fill();
  ctx.fillStyle = C.woodDark; rr(ctx, x, y, w, h, 6); ctx.fill();
  const rand = rng(7);
  const palette = ['#7a3b3b', '#2e5d5a', '#43548f', '#8a6d2f', '#5d3a6e', '#37502e', '#93502e'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = y + 18 + shelf * 102;
    let bx = x + 12;
    while (bx < x + w - 24) {
      const bw = 12 + rand() * 10, bh = 62 + rand() * 18;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      rr(ctx, bx, sy + 82 - bh, bw, bh, 2); ctx.fill();
      ctx.fillStyle = 'rgba(243,233,210,0.75)';
      ctx.fillRect(bx + 2, sy + 82 - bh + 8, bw - 4, 3);
      bx += bw + 3;
      if (rand() < 0.14) bx += 12;
    }
    ctx.fillStyle = C.wood; ctx.fillRect(x + 6, sy + 82, w - 12, 8);
  }
  // A brass lens resting on the middle shelf, until taken.
  if (!s.inventory.includes('lens')) {
    const cx = x + w - 30, cy = y + 18 + 102 + 58;
    ctx.strokeStyle = C.brass; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(170,220,255,0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.woodLight; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 9, cy + 9); ctx.lineTo(cx + 20, cy + 22); ctx.stroke();
  }
}

function drawTelescope(ctx) {
  ctx.save();
  ctx.translate(238, 512); ctx.rotate(-0.62);
  const tube = ctx.createLinearGradient(0, -20, 0, 20);
  tube.addColorStop(0, '#e8c476'); tube.addColorStop(0.5, C.brass); tube.addColorStop(1, C.brassDark);
  ctx.fillStyle = tube; rr(ctx, -118, -17, 236, 34, 12); ctx.fill();
  ctx.fillStyle = C.woodDark; rr(ctx, -128, -11, 22, 22, 5); ctx.fill();
  ctx.fillStyle = '#9fd4ff'; ctx.beginPath(); ctx.arc(118, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = 4; ctx.stroke();
  for (const dx of [-70, 0, 74]) { ctx.fillStyle = C.woodDark; ctx.fillRect(dx, -19, 9, 38); }
  ctx.restore();
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const [dx, dy] of [[-62, 108], [0, 112], [66, 104]]) {
    ctx.beginPath(); ctx.moveTo(238, 512); ctx.lineTo(238 + dx, 512 + dy); ctx.stroke();
  }
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.arc(238, 512, 13, 0, Math.PI * 2); ctx.fill();
}

function drawRug(ctx) {
  ctx.save();
  ctx.translate(540, 600); ctx.scale(1, 0.16);
  ctx.fillStyle = '#5d2440';
  ctx.beginPath(); ctx.arc(0, 0, 218, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, 196, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(243,233,210,0.5)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(217,168,78,0.8)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 172, Math.sin(a) * 172, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawDesk(ctx, s, now) {
  const x = 600, y = 496, w = 312;
  // lamp glow first, behind everything on the desk
  if (s.lampOn) {
    const glow = ctx.createRadialGradient(642, 428, 8, 642, 428, 240);
    glow.addColorStop(0, 'rgba(255,205,110,0.5)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(400, 190, 500, 430);
  }
  // a stool tucked beside the desk
  ctx.fillStyle = C.woodDark; rr(ctx, 540, 540, 56, 14, 6); ctx.fill();
  ctx.fillStyle = '#5d2440'; rr(ctx, 546, 532, 44, 12, 6); ctx.fill();
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const dx of [548, 588]) {
    ctx.beginPath(); ctx.moveTo(dx, 554); ctx.lineTo(dx - 4, 606); ctx.stroke();
  }
  // desk body
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(ctx, x + 8, y + 12, w, 118, 6); ctx.fill();
  const body = ctx.createLinearGradient(0, y, 0, y + 120);
  body.addColorStop(0, C.wood); body.addColorStop(1, C.woodDark);
  ctx.fillStyle = body; rr(ctx, x, y, w, 118, 6); ctx.fill();
  ctx.fillStyle = C.woodLight; rr(ctx, x - 8, y - 12, w + 16, 18, 5); ctx.fill();
  // left cupboard + right drawer
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  rr(ctx, x + 16, y + 16, 118, 88, 4); ctx.stroke();
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.arc(x + 122, y + 60, 5, 0, Math.PI * 2); ctx.fill();
  const dx = 752, dy = 508, dw = 146, dh = 50;
  if (s.drawerOpen) {
    ctx.fillStyle = '#191008'; rr(ctx, dx, dy, dw, dh, 4); ctx.fill();
    // drawer tray pulled out toward the viewer
    ctx.fillStyle = C.woodLight; rr(ctx, dx - 6, dy + dh - 4, dw + 12, 26, 4); ctx.fill();
    ctx.fillStyle = C.paper; rr(ctx, dx + 16, dy + dh - 1, 52, 18, 2); ctx.fill();
    drawKeyIcon(ctx, dx + 104, dy + dh + 8, 0.85);
    text(ctx, 'the drawer is open', dx + dw / 2, dy + 24, 13, '#cbb27a', 'center', '400', 'Georgia, serif');
  } else {
    ctx.fillStyle = '#68452a'; rr(ctx, dx, dy, dw, dh, 4); ctx.fill();
    ctx.strokeStyle = C.brassDark; rr(ctx, dx + 6, dy + 6, dw - 12, dh - 12, 3); ctx.stroke();
    ctx.fillStyle = C.brass; rr(ctx, dx + dw / 2 - 22, dy + dh / 2 - 4, 44, 8, 4); ctx.fill();
  }
  // papers, inkwell, quill on top
  ctx.save(); ctx.translate(806, 478); ctx.rotate(-0.06);
  ctx.fillStyle = C.paper; rr(ctx, -52, -14, 104, 26, 2); ctx.fill();
  ctx.strokeStyle = 'rgba(74,59,34,0.6)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-42, -6 + i * 7); ctx.lineTo(38 - i * 12, -6 + i * 7); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#1c2342'; rr(ctx, 884, 462, 22, 24, 4); ctx.fill();
  ctx.fillStyle = C.brass; ctx.fillRect(890, 456, 10, 8);
  // lamp
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(642, 486); ctx.quadraticCurveTo(630, 440, 642, 420); ctx.stroke();
  ctx.fillStyle = C.brassDark;
  ctx.beginPath(); ctx.ellipse(642, 490, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  const shade = ctx.createLinearGradient(606, 392, 678, 392);
  shade.addColorStop(0, s.lampOn ? '#2e7d6b' : '#274b43');
  shade.addColorStop(0.5, s.lampOn ? '#45b394' : '#31594f');
  shade.addColorStop(1, s.lampOn ? '#2e7d6b' : '#274b43');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(612, 430); ctx.quadraticCurveTo(642, 378, 672, 430);
  ctx.quadraticCurveTo(642, 442, 612, 430); ctx.closePath(); ctx.fill();
  if (s.lampOn) {
    const flicker = 0.9 + 0.1 * Math.sin(now / 90);
    ctx.fillStyle = `rgba(255,226,150,${flicker})`;
    ctx.beginPath(); ctx.ellipse(642, 432, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawKeyIcon(ctx, cx, cy, scale = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.rotate(-0.5);
  ctx.strokeStyle = C.brass; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-16, 0, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(30, 0); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(20, 11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30, 14); ctx.stroke();
  ctx.restore();
}

function lockLight(ctx, x, y, open) {
  ctx.fillStyle = open ? C.green : C.red;
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2); ctx.fill();
}

function drawDoor(ctx, s, now) {
  const x = 1070, y = 92, w = 170, h = 524;
  ctx.fillStyle = C.woodDark; rr(ctx, x - 12, y - 12, w + 24, h + 12, 8); ctx.fill();
  if (s.escaped) {
    // Dawn through the open doorway.
    ctx.save();
    rr(ctx, x, y, w, h, 4); ctx.clip();
    const dawn = ctx.createLinearGradient(0, y, 0, y + h);
    dawn.addColorStop(0, '#ffe9b8'); dawn.addColorStop(0.55, '#f7c873'); dawn.addColorStop(1, '#e8955a');
    ctx.fillStyle = dawn; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 300, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,221,0.5)';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 300, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a3a';
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 400);
    ctx.quadraticCurveTo(x + 60, y + 350, x + 110, y + 398);
    ctx.quadraticCurveTo(x + 145, y + 428, x + w, y + 392);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3a26';
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 452);
    ctx.quadraticCurveTo(x + 80, y + 416, x + w, y + 458);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.restore();
    // open door swung toward viewer, with panel lines
    ctx.fillStyle = '#64452a';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 74, y + 44); ctx.lineTo(x - 74, y + h - 30); ctx.lineTo(x, y + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.woodDark; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 60); ctx.lineTo(x - 62, y + 92);
    ctx.lineTo(x - 62, y + 250); ctx.lineTo(x - 12, y + 236);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 300); ctx.lineTo(x - 62, y + 292);
    ctx.lineTo(x - 62, y + h - 66); ctx.lineTo(x - 12, y + h - 44);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = C.brass;
    ctx.beginPath(); ctx.arc(x - 58, y + 272, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const body = ctx.createLinearGradient(x, 0, x + w, 0);
  body.addColorStop(0, '#4c3420'); body.addColorStop(0.5, '#64452a'); body.addColorStop(1, '#43301d');
  ctx.fillStyle = body; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
  rr(ctx, x + 14, y + 14, w - 28, 120, 6); ctx.stroke();
  rr(ctx, x + 14, y + 380, w - 28, 120, 6); ctx.stroke();
  text(ctx, '✦  ✦  ✦', x + w / 2, y + 34, 15, 'rgba(217,168,78,0.8)');
  // 1) keypad plate
  ctx.fillStyle = '#20264a'; rr(ctx, x + 30, y + 58, 110, 80, 8); ctx.fill();
  ctx.strokeStyle = C.brassDark; rr(ctx, x + 30, y + 58, 110, 80, 8); ctx.stroke();
  ctx.fillStyle = s.keypadOpen ? '#1d3a24' : '#0d1026'; rr(ctx, x + 42, y + 68, 86, 22, 4); ctx.fill();
  text(ctx, s.keypadOpen ? 'OPEN' : '• • • •', x + w / 2, y + 80, 14, s.keypadOpen ? C.green : '#8fd0ff', 'center', '700', 'ui-monospace, monospace');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    ctx.fillStyle = '#39406e'; rr(ctx, x + 44 + c * 22, y + 98 + r * 13, 17, 9, 2); ctx.fill();
  }
  lockLight(ctx, x + w - 22, y + 70, s.keypadOpen);
  // 2) constellation dial plate
  const dcx = x + w / 2, dcy = y + 240;
  ctx.fillStyle = '#20264a';
  ctx.beginPath(); ctx.arc(dcx, dcy, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.brass; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(217,168,78,0.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(dcx, dcy, 38, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(dcx, dcy, 24, 0, Math.PI * 2); ctx.stroke();
  drawConstellation(ctx, s.dial[0], dcx, dcy - 30, 11);
  drawConstellation(ctx, s.dial[1], dcx - 30, dcy + 22, 11);
  drawConstellation(ctx, s.dial[2], dcx + 30, dcy + 22, 11);
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.arc(dcx, dcy, 7, 0, Math.PI * 2); ctx.fill();
  lockLight(ctx, x + w - 22, dcy - 40, s.dialOpen);
  // 3) brass keyhole plate
  const plate = ctx.createLinearGradient(x + 52, y + 348, x + 118, y + 432);
  plate.addColorStop(0, '#e8c476'); plate.addColorStop(0.55, C.brass); plate.addColorStop(1, C.brassDark);
  ctx.fillStyle = plate; rr(ctx, x + 52, y + 348, 66, 84, 10); ctx.fill();
  ctx.strokeStyle = '#6b4d14'; ctx.lineWidth = 2; rr(ctx, x + 52, y + 348, 66, 84, 10); ctx.stroke();
  for (const [sx, sy] of [[60, 356], [110, 356], [60, 424], [110, 424]]) {
    ctx.fillStyle = '#6b4d14';
    ctx.beginPath(); ctx.arc(x + sx, y + sy, 3, 0, Math.PI * 2); ctx.fill();
  }
  const kx = x + w / 2, ky = y + 384;
  ctx.fillStyle = s.keyholeOpen ? '#1d5c2e' : '#171008';
  ctx.beginPath(); ctx.arc(kx, ky, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(kx - 7, ky + 8); ctx.lineTo(kx + 7, ky + 8); ctx.lineTo(kx + 11, ky + 36); ctx.lineTo(kx - 11, ky + 36);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4d14'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(kx, ky, 17, 0, Math.PI * 2); ctx.stroke();
  lockLight(ctx, x + w - 22, y + 360, s.keyholeOpen);
  // handle
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.arc(x + 26, y + 300, 10, 0, Math.PI * 2); ctx.fill();
  rr(ctx, x + 16, y + 296, 34, 8, 4); ctx.fill();
}

// ---------------------------------------------------------------- HUD
export function hudButtons() {
  return [
    { id: 'hint', label: 'Hint (H)', x: 1006, y: 10, w: 82, h: 32 },
    { id: 'reset', label: 'Reset (R)', x: 1096, y: 10, w: 82, h: 32 },
    { id: 'sound', label: 'Sound (M)', x: 1186, y: 10, w: 84, h: 32 },
  ];
}

function drawHud(ctx, s, muted) {
  ctx.fillStyle = '#12172f'; ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = C.brassDark; ctx.fillRect(0, 52, W, 2);
  text(ctx, '✦ The Clockmaker’s Observatory', 22, 27, 21, C.cream, 'left', '700');
  // lock pips
  const labels = ['Keypad', 'Dial', 'Key'];
  const states = [s.keypadOpen, s.dialOpen, s.keyholeOpen];
  labels.forEach((label, i) => {
    const x = 436 + i * 128;
    ctx.fillStyle = states[i] ? 'rgba(111,191,115,0.2)' : 'rgba(196,85,77,0.16)';
    rr(ctx, x, 11, 120, 30, 15); ctx.fill();
    lockLight(ctx, x + 17, 26, states[i]);
    text(ctx, `${label} ${states[i] ? 'open' : 'locked'}`, x + 70, 27, 13, C.cream);
  });
  text(ctx, formatTime(s.elapsed), 862, 27, 18, '#ffe9a8', 'center', '700', 'ui-monospace, monospace');
  text(ctx, `Moves ${s.moves}`, 948, 27, 15, C.cream);
  for (const b of hudButtons()) {
    ctx.fillStyle = '#232a4a'; rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(217,168,78,0.6)'; ctx.lineWidth = 1.4; rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    text(ctx, b.id === 'sound' && muted ? 'Muted (M)' : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 13.5, C.cream);
  }
}

function drawMessage(ctx, s) {
  ctx.fillStyle = '#12172f'; ctx.fillRect(0, 620, W, 38);
  ctx.fillStyle = 'rgba(217,168,78,0.5)'; ctx.fillRect(0, 620, W, 1.6);
  // simple word wrap, max two lines
  const words = s.message.split(' ');
  const lines = [''];
  ctx.font = '400 16.5px Georgia, serif';
  for (const word of words) {
    const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(trial).width > 1210 && lines.length < 2) lines.push(word);
    else lines[lines.length - 1] = trial;
  }
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, lines.length === 1 ? 640 : 632 + i * 17, 16.5, '#f0e3c2', 'center', '400');
  });
}

export function inventorySlots() {
  return Array.from({ length: 6 }, (_, i) => ({ x: 22 + i * 74, y: 672, w: 64, h: 42 }));
}

const ITEM_NAMES = { key: 'Brass key', note: 'Folded note', lens: 'Brass lens' };

function drawInventory(ctx, s) {
  ctx.fillStyle = '#0d1026'; ctx.fillRect(0, 658, W, 62);
  text(ctx, 'INVENTORY', 22, 664, 10.5, '#9a8a5f', 'left', '700', 'system-ui, sans-serif');
  inventorySlots().forEach((slot, i) => {
    const item = s.inventory[i];
    ctx.fillStyle = item && s.selected === item ? 'rgba(217,168,78,0.28)' : '#1a2040';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8); ctx.fill();
    ctx.strokeStyle = item && s.selected === item ? C.brass : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = item && s.selected === item ? 2.4 : 1.2;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 8); ctx.stroke();
    if (!item) return;
    const cx = slot.x + slot.w / 2, cy = slot.y + 17;
    if (item === 'key') drawKeyIcon(ctx, cx, cy, 0.72);
    if (item === 'note') {
      ctx.fillStyle = C.paper; rr(ctx, cx - 13, cy - 14, 26, 28, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(74,59,34,0.7)'; ctx.lineWidth = 1.4;
      for (let l = 0; l < 3; l++) { ctx.beginPath(); ctx.moveTo(cx - 8, cy - 6 + l * 7); ctx.lineTo(cx + 8, cy - 6 + l * 7); ctx.stroke(); }
    }
    if (item === 'lens') {
      ctx.strokeStyle = C.brass; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(170,220,255,0.35)';
      ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.woodLight; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 5, cy + 5); ctx.lineTo(cx + 15, cy + 15); ctx.stroke();
    }
    text(ctx, ITEM_NAMES[item], cx, slot.y + slot.h - 8, 10.5, C.cream, 'center', '600', 'system-ui, sans-serif');
  });
  const sel = s.selected ? `${ITEM_NAMES[s.selected]} selected — click where to use it` : 'Click an item to select it';
  text(ctx, sel, 486, 690, 14.5, '#cbb27a', 'left', '400');
  text(ctx, 'Click to explore · H hint · R reset · M sound · Esc close', 1258, 690, 13.5, '#8b93b8', 'right', '400', 'system-ui, sans-serif');
}

// ---------------------------------------------------------------- panels
function panelShell(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(5,7,20,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x + 8, y + 10, w, h, 16); ctx.fill();
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, '#2a3160'); bg.addColorStop(1, '#1a2040');
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = C.brass; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, title, x + w / 2, y + 34, 24, C.cream, 'center', '700');
  // close button
  ctx.fillStyle = '#39406e';
  ctx.beginPath(); ctx.arc(x + w - 30, y + 32, 16, 0, Math.PI * 2); ctx.fill();
  text(ctx, '✕', x + w - 30, y + 33, 15, C.cream);
  return { close: { x: x + w - 48, y: y + 14, w: 36, h: 36 } };
}

export const KEYPAD_PANEL = { x: 440, y: 118, w: 400, h: 484 };
export function keypadButtons() {
  const { x, y } = KEYPAD_PANEL;
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
  const buttons = labels.map((label, i) => ({
    id: label,
    x: x + 56 + (i % 3) * 100,
    y: y + 168 + Math.floor(i / 3) * 62,
    w: 88, h: 52,
  }));
  buttons.push({ id: 'enter', label: 'ENTER ↵', x: x + 56, y: y + 420, w: 288, h: 48 });
  return buttons;
}

function drawKeypadPanel(ctx, s) {
  const { x, y, w, h } = KEYPAD_PANEL;
  const shell = panelShell(ctx, x, y, w, h, 'Keypad Lock');
  text(ctx, 'Four digits. The room remembers the time.', x + w / 2, y + 66, 15, '#cbb27a', 'center', '400');
  ctx.fillStyle = '#0d1026'; rr(ctx, x + 56, y + 88, 288, 58, 10); ctx.fill();
  ctx.strokeStyle = s.keypadOpen ? C.green : 'rgba(143,208,255,0.6)';
  ctx.lineWidth = 2; rr(ctx, x + 56, y + 88, 288, 58, 10); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const cx = x + 104 + i * 64;
    const ch = s.keypadOpen ? '✓' : (s.keypadEntry[i] ?? '·');
    text(ctx, ch, cx, y + 118, 34, s.keypadOpen ? C.green : '#8fd0ff', 'center', '700', 'ui-monospace, monospace');
  }
  for (const b of keypadButtons()) {
    const isEnter = b.id === 'enter';
    ctx.fillStyle = isEnter ? '#2e7d6b' : '#39406e';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.2; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text(ctx, isEnter ? b.label : b.id, b.x + b.w / 2, b.y + b.h / 2 + 1, isEnter ? 19 : 24, C.cream, 'center', '700', 'ui-monospace, monospace');
  }
  return shell;
}

export const DIAL_PANEL = { x: 330, y: 108, w: 620, h: 504 };
export function dialButtons() {
  const { x, y } = DIAL_PANEL;
  const buttons = [];
  for (let ring = 0; ring < 3; ring++) {
    const cx = x + 118 + ring * 192;
    buttons.push({ id: `dial-${ring}`, ring, x: cx - 78, y: y + 128, w: 156, h: 156 });
    buttons.push({ id: `prev-${ring}`, ring, x: cx - 78, y: y + 300, w: 72, h: 44 });
    buttons.push({ id: `next-${ring}`, ring, x: cx + 6, y: y + 300, w: 72, h: 44 });
  }
  buttons.push({ id: 'confirm', x: x + 190, y: y + 404, w: 240, h: 54 });
  return buttons;
}

function drawDialPanel(ctx, s) {
  const { x, y, w, h } = DIAL_PANEL;
  const shell = panelShell(ctx, x, y, w, h, 'Constellation Dial');
  text(ctx, 'Three rings. Set them as the star chart is written, then confirm.', x + w / 2, y + 68, 15.5, '#cbb27a', 'center', '400');
  text(ctx, 'Click a ring (or use ← → to choose, ↑ ↓ to turn)', x + w / 2, y + 94, 13.5, '#8b93b8', 'center', '400', 'system-ui, sans-serif');
  for (let ring = 0; ring < 3; ring++) {
    const cx = x + 118 + ring * 192, cy = y + 206;
    const selected = s.dialSelected === ring;
    ctx.fillStyle = '#141a3d';
    ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = selected ? C.brass : 'rgba(217,168,78,0.4)';
    ctx.lineWidth = selected ? 4 : 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.stroke();
    // tick marks for the six positions
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const active = s.dial[ring] === i;
      ctx.fillStyle = active ? C.brass : 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, active ? 4.4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    drawConstellation(ctx, s.dial[ring], cx, cy - 8, 40);
    text(ctx, DIAL_SYMBOLS[s.dial[ring]].toUpperCase(), cx, cy + 52, 16, C.cream, 'center', '700');
    text(ctx, `Ring ${ring + 1}`, cx, y + 122, 13, selected ? C.brass : '#8b93b8', 'center', '700', 'system-ui, sans-serif');
  }
  for (const b of dialButtons()) {
    if (b.id.startsWith('dial-')) continue;
    const isConfirm = b.id === 'confirm';
    ctx.fillStyle = isConfirm ? (s.dialOpen ? '#2e7d6b' : '#8a6d2f') : '#39406e';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.2; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    const label = isConfirm ? (s.dialOpen ? '✓ OPEN' : 'CONFIRM') : (b.id.startsWith('prev') ? '‹' : '›');
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, isConfirm ? 19 : 26, C.cream, 'center', '700');
  }
  return shell;
}

function drawNotePanel(ctx) {
  const x = 400, y = 150, w = 480, h = 420;
  const shell = panelShell(ctx, x, y, w, h, 'Folded Note');
  ctx.save(); ctx.translate(x + w / 2, y + 238); ctx.rotate(-0.015);
  ctx.fillStyle = C.paper; rr(ctx, -196, -140, 392, 280, 6); ctx.fill();
  ctx.strokeStyle = '#b39b62'; rr(ctx, -196, -140, 392, 280, 6); ctx.stroke();
  const lines = [
    'My dear watcher,',
    '',
    'If the door has locked you in, do not panic.',
    'The clock keeps the hour I left.',
    'The chart keeps the order of the sky.',
    'And the little brass key sleeps',
    'where the lamplight falls.',
    '',
    '— E. Vane, clockmaker',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 0, -104 + i * 27, i === 0 || i === lines.length - 1 ? 18 : 16.5, '#4a3b22', 'center', i === 0 ? '700' : '400');
  });
  ctx.restore();
  return shell;
}

function drawChartPanel(ctx) {
  const x = 300, y = 118, w = 680, h = 484;
  const shell = panelShell(ctx, x, y, w, h, 'The Watcher’s Chart');
  ctx.fillStyle = C.paper; rr(ctx, x + 36, y + 76, w - 72, h - 116, 6); ctx.fill();
  ctx.strokeStyle = '#b39b62'; rr(ctx, x + 48, y + 88, w - 96, h - 140, 4); ctx.stroke();
  text(ctx, 'turn the rings as the sky is written', x + w / 2, y + 116, 17, '#7a653c', 'center', '400');
  const names = ['1 · LYRA', '2 · CYGNUS', '3 · ORION'];
  for (let i = 0; i < 3; i++) {
    const cx = x + 150 + i * 190, cy = y + 262;
    ctx.fillStyle = '#1b2450';
    ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.brassDark; ctx.lineWidth = 2.4; ctx.stroke();
    drawConstellation(ctx, i, cx, cy, 54);
    text(ctx, names[i], cx, y + 382, 21, '#4a3b22', 'center', '700');
  }
  text(ctx, 'First the lyre, then the swan, then the hunter.', x + w / 2, y + 436, 16.5, '#7a653c', 'center', '400');
  return shell;
}

function drawClockPanel(ctx) {
  const x = 420, y = 108, w = 440, h = 504;
  const shell = panelShell(ctx, x, y, w, h, 'The Stopped Clock');
  drawClockFace(ctx, x + w / 2, y + 216, 128);
  ctx.fillStyle = '#2c2416'; rr(ctx, x + 130, y + 376, 180, 52, 7); ctx.fill();
  ctx.strokeStyle = C.brass; ctx.lineWidth = 2; rr(ctx, x + 130, y + 376, 180, 52, 7); ctx.stroke();
  text(ctx, '11 · 47', x + w / 2, y + 403, 32, C.brass, 'center', '700');
  text(ctx, 'The pendulum is still. It stopped at eleven forty-seven —', x + w / 2, y + 458, 15.5, '#cbb27a', 'center', '400');
  text(ctx, 'the hour the clockmaker left, engraved in brass.', x + w / 2, y + 482, 15.5, '#cbb27a', 'center', '400');
  return shell;
}

export function playAgainButton() {
  return { id: 'again', x: 520, y: 470, w: 240, h: 56 };
}

function drawWin(ctx, s) {
  ctx.fillStyle = 'rgba(10,10,26,0.55)'; ctx.fillRect(0, 52, W, 568);
  const x = 360, y = 168, w = 560, h = 384;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x + 8, y + 10, w, h, 18); ctx.fill();
  const bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, '#fff6dd'); bg.addColorStop(1, '#f0d9a0');
  ctx.fillStyle = bg; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = C.brassDark; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, '✦', x + w / 2, y + 52, 34, C.brassDark);
  text(ctx, 'You escaped the observatory!', x + w / 2, y + 104, 34, '#3d2c14', 'center', '700');
  text(ctx, 'Dawn is breaking over the hills, and the stopped clock', x + w / 2, y + 146, 16.5, '#6b5326', 'center', '400');
  text(ctx, 'ticks once behind you — as if it were only waiting.', x + w / 2, y + 170, 16.5, '#6b5326', 'center', '400');
  const stats = [
    ['Time', formatTime(s.elapsed)],
    ['Moves', String(s.moves)],
    ['Hints used', String(s.hintsUsed)],
  ];
  stats.forEach(([label, value], i) => {
    const cx = x + 118 + i * 162;
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; rr(ctx, cx - 68, y + 204, 136, 74, 12); ctx.fill();
    text(ctx, value, cx, y + 232, 28, '#3d2c14', 'center', '700', 'ui-monospace, monospace');
    text(ctx, label, cx, y + 260, 13.5, '#6b5326', 'center', '600', 'system-ui, sans-serif');
  });
  const b = playAgainButton();
  ctx.fillStyle = '#2e7d6b'; rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  text(ctx, 'Play again', b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#ffffff', 'center', '700');
}

// ---------------------------------------------------------------- frame
export function draw(ctx, s, hover, now, muted) {
  ctx.clearRect(0, 0, W, H);
  const shaking = now < s.shake;
  ctx.save();
  if (shaking) ctx.translate(Math.sin(now / 18) * 5, 0);
  drawRoom(ctx, s, now);
  ctx.restore();

  // hover highlight + label (only when no panel is open)
  if (hover && !s.panel && !s.escaped) {
    ctx.strokeStyle = 'rgba(255,233,168,0.9)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    rr(ctx, hover.x, hover.y, hover.w, hover.h, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '600 14px system-ui, sans-serif';
    const tw = ctx.measureText(hover.label).width + 22;
    const lx = Math.min(Math.max(hover.x + hover.w / 2 - tw / 2, 8), W - tw - 8);
    const ly = Math.max(hover.y - 34, 58);
    ctx.fillStyle = 'rgba(13,16,38,0.92)'; rr(ctx, lx, ly, tw, 26, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(217,168,78,0.7)'; ctx.lineWidth = 1.2; rr(ctx, lx, ly, tw, 26, 13); ctx.stroke();
    text(ctx, hover.label, lx + tw / 2, ly + 14, 14, C.cream, 'center', '600', 'system-ui, sans-serif');
  }

  drawHud(ctx, s, muted);
  drawMessage(ctx, s);
  drawInventory(ctx, s);

  if (s.escaped) { drawWin(ctx, s); return null; }
  if (s.panel === 'keypad') return drawKeypadPanel(ctx, s);
  if (s.panel === 'dial') return drawDialPanel(ctx, s);
  if (s.panel === 'note') return drawNotePanel(ctx);
  if (s.panel === 'chart') return drawChartPanel(ctx);
  if (s.panel === 'clock') return drawClockPanel(ctx);
  return null;
}

export { locksOpen };
