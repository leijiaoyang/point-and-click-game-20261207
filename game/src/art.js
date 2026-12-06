// The painting: every background, character and object is drawn with canvas paths,
// so the game ships no image files at all. Painters take the world (its flags decide
// what is open, wound, installed or missing) and a time value for gentle motion.
// Deterministic decoration (stars, dust, book spines) comes from a coordinate hash,
// so the same scene paints identically on every load.
import { BELFRY_FLOOR_Y, FLOOR_Y, VIEW_H, VIEW_W } from './config.js';

/** A deterministic 0..1 value from any integer — stable decoration, no stored state. */
export function hash01(n) {
  let t = (n * 2654435761) >>> 0;
  t ^= t >>> 13;
  t = Math.imul(t, 0x5bd1e995);
  t ^= t >>> 15;
  return (t >>> 0) / 4294967296;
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

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

/** A clock face: brass rim, cream dial, ticks, numerals, hands for hour/minute. */
export function drawClockFace(ctx, x, y, r, hour, minute, running) {
  ctx.save();
  ctx.translate(x, y);
  // Brass rim and dial.
  ctx.fillStyle = '#8a6a1f';
  ellipse(ctx, 0, 0, r + 7, r + 7);
  ctx.fill();
  ctx.fillStyle = '#f3e7c6';
  ellipse(ctx, 0, 0, r, r);
  ctx.fill();
  ctx.strokeStyle = '#3a2a16';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Hour ticks and numerals at 12, 3, 6, 9.
  ctx.fillStyle = '#241a12';
  ctx.strokeStyle = '#241a12';
  ctx.font = `bold ${Math.round(r * 0.28)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const inner = r * 0.82;
    const outer = r * 0.94;
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * inner, -Math.cos(a) * inner);
    ctx.lineTo(Math.sin(a) * outer, -Math.cos(a) * outer);
    ctx.stroke();
  }
  ctx.fillText('12', 0, -r * 0.62);
  ctx.fillText('3', r * 0.62, 2);
  ctx.fillText('6', 0, r * 0.62);
  ctx.fillText('9', -r * 0.62, 2);
  // Hands. A stopped clock rests at 11:47; a running one sweeps slowly.
  const hAngle = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
  const mAngle = (minute / 60) * Math.PI * 2;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.sin(hAngle) * r * 0.5, -Math.cos(hAngle) * r * 0.5);
  ctx.stroke();
  ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.sin(mAngle) * r * 0.78, -Math.cos(mAngle) * r * 0.78);
  ctx.stroke();
  if (running) {
    const sAngle = ((Date.now() % 60000) / 60000) * Math.PI * 2;
    ctx.strokeStyle = '#a44a24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(sAngle) * r * 0.85, -Math.cos(sAngle) * r * 0.85);
    ctx.stroke();
    ctx.strokeStyle = '#241a12';
  }
  ctx.fillStyle = '#c9a227';
  ellipse(ctx, 0, 0, Math.max(3, r * 0.08), Math.max(3, r * 0.08));
  ctx.fill();
  ctx.restore();
}

/** Wren, the apprentice: teal coat, brown cap, apron, and a lantern that glows. */
export function drawWren(ctx, x, y, dir, walkPhase, moving, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const bob = moving ? Math.sin(walkPhase) * 3 : Math.sin(t * 1.6) * 1.2;
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ellipse(ctx, 0, 2, 26, 7);
  ctx.fill();
  // Legs: two boots stepping when walking.
  const step = moving ? Math.sin(walkPhase) * 9 : 0;
  ctx.fillStyle = '#2b1d12';
  rr(ctx, -12 + step, -26, 10, 26, 4);
  ctx.fill();
  rr(ctx, 3 - step, -26, 10, 26, 4);
  ctx.fill();
  // Coat: a long teal trapezoid with brass buttons and a cream apron.
  ctx.fillStyle = '#2f6f6a';
  ctx.beginPath();
  ctx.moveTo(-20, -78 + bob);
  ctx.quadraticCurveTo(0, -86 + bob, 20, -78 + bob);
  ctx.lineTo(24, -24);
  ctx.lineTo(-24, -24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.beginPath();
  ctx.moveTo(-8, -74 + bob);
  ctx.lineTo(8, -74 + bob);
  ctx.lineTo(11, -30);
  ctx.lineTo(-11, -30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  for (const by of [-64, -52, -40]) {
    ellipse(ctx, 0, by + bob, 2.5, 2.5);
    ctx.fill();
  }
  // Arm forward, holding the lantern; it swings gently.
  const swing = Math.sin(t * 1.3) * 4;
  ctx.strokeStyle = '#2f6f6a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -66 + bob);
  ctx.lineTo(26, -46 + bob + swing * 0.3);
  ctx.stroke();
  // Lantern: brass frame, warm glass, a halo of light.
  const lx = 30;
  const ly = -42 + bob + swing * 0.3;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46);
  glow.addColorStop(0, 'rgba(255,184,92,0.5)');
  glow.addColorStop(1, 'rgba(255,184,92,0)');
  ctx.fillStyle = glow;
  ellipse(ctx, lx, ly, 46, 46);
  ctx.fill();
  ctx.fillStyle = '#8a6a1f';
  rr(ctx, lx - 8, ly - 12, 16, 24, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, lx - 5, ly - 8, 10, 16, 2);
  ctx.fill();
  // Head: skin, brown cap with a brim, a wisp of hair.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -92 + bob, 13, 14);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.arc(0, -96 + bob, 13.5, Math.PI, 0);
  ctx.fill();
  rr(ctx, -14, -100 + bob, 28, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ellipse(ctx, 7, -93 + bob, 1.8, 2.4);
  ctx.fill();
  ctx.restore();
}

/** Tick the raven, perched: black feathers, a gold beak, one bright eye. */
export function drawRaven(ctx, x, y, t, talking) {
  ctx.save();
  ctx.translate(x, y);
  const tilt = Math.sin(t * 0.9) * 0.08 + (talking ? Math.sin(t * 9) * 0.12 : 0);
  // Tail and body.
  ctx.fillStyle = '#17120e';
  ctx.beginPath();
  ctx.moveTo(-16, 6);
  ctx.lineTo(-30, 26);
  ctx.lineTo(-18, 24);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 0, 0, 20, 15);
  ctx.fill();
  // Wing with a sheen.
  ctx.fillStyle = '#2b2438';
  ellipse(ctx, -2, -2, 13, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,160,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.quadraticCurveTo(0, -2, 10, -6);
  ctx.stroke();
  // Head, tilted while it talks.
  ctx.save();
  ctx.translate(10, -14);
  ctx.rotate(tilt);
  ellipse(ctx, 0, 0, 11, 10);
  ctx.fillStyle = '#17120e';
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.moveTo(9, -2);
  ctx.lineTo(22, 2);
  ctx.lineTo(9, talking ? 7 : 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ellipse(ctx, 4, -3, 2.2, 2.2);
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ellipse(ctx, 4.6, -3, 1.1, 1.4);
  ctx.fill();
  ctx.restore();
  // Feet gripping the perch.
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(-6, 20);
  ctx.moveTo(6, 14);
  ctx.lineTo(6, 20);
  ctx.stroke();
  ctx.restore();
}

/** A pulsing four-point star: the mark on a hotspot that can be used. */
export function drawSparkle(ctx, x, y, t, scale = 1) {
  const s = (7 + Math.sin(t * 3) * 2.5) * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(232,200,90,0.95)';
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.22, -s * 0.22, s, 0);
  ctx.quadraticCurveTo(s * 0.22, s * 0.22, 0, s);
  ctx.quadraticCurveTo(-s * 0.22, s * 0.22, -s, 0);
  ctx.quadraticCurveTo(-s * 0.22, -s * 0.22, 0, -s);
  ctx.fill();
  ctx.restore();
}

/** The icon of a carried item, drawn in a slot of side `s` centred at (x, y). */
export function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  const u = s / 48;
  ctx.lineWidth = 2.4 * u;
  ctx.strokeStyle = '#8a6a1f';
  if (id === 'key') {
    ctx.fillStyle = '#e8c85a';
    ctx.strokeStyle = '#8a6a1f';
    ellipse(ctx, -6 * u, -4 * u, 8 * u, 8 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f3e7c6';
    ellipse(ctx, -6 * u, -4 * u, 3.4 * u, 3.4 * u);
    ctx.fill();
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(1 * u, 1 * u);
    ctx.lineTo(16 * u, 14 * u);
    ctx.stroke();
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo(10 * u, 8 * u);
    ctx.lineTo(14 * u, 4 * u);
    ctx.moveTo(13 * u, 11 * u);
    ctx.lineTo(17 * u, 7 * u);
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7fa8c9';
    rr(ctx, -10 * u, -6 * u, 20 * u, 22 * u, 5 * u);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7fa8c9';
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.moveTo(8 * u, -4 * u);
    ctx.lineTo(18 * u, -14 * u);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    rr(ctx, -4 * u, -13 * u, 8 * u, 8 * u, 2 * u);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'crank') {
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(-14 * u, -12 * u);
    ctx.lineTo(2 * u, -12 * u);
    ctx.lineTo(2 * u, 10 * u);
    ctx.lineTo(14 * u, 10 * u);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    ellipse(ctx, -14 * u, -12 * u, 5 * u, 5 * u);
    ctx.fill();
    ctx.fillStyle = '#8a6a1f';
    ellipse(ctx, 14 * u, 10 * u, 4 * u, 4 * u);
    ctx.fill();
  } else if (id === 'note') {
    ctx.fillStyle = '#f5e6c8';
    ctx.strokeStyle = '#8a6a1f';
    rr(ctx, -11 * u, -15 * u, 22 * u, 30 * u, 2 * u);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 1.6 * u;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-7 * u, (-8 + i * 6) * u);
      ctx.lineTo((i === 3 ? 0 : 7) * u, (-8 + i * 6) * u);
      ctx.stroke();
    }
  } else if (id === 'gear') {
    ctx.fillStyle = '#e8c85a';
    ctx.strokeStyle = '#8a6a1f';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const a2 = a + Math.PI / 8;
      ctx.lineTo(Math.cos(a) * 20 * u, Math.sin(a) * 20 * u);
      ctx.lineTo(Math.cos(a2) * 14 * u, Math.sin(a2) * 14 * u);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a2417';
    ellipse(ctx, 0, 0, 6 * u, 6 * u);
    ctx.fill();
  }
  ctx.restore();
}

function woodWall(ctx, top, bottom, base) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, '#4a2f1c');
  g.addColorStop(1, base);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, VIEW_W, bottom - top);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 80; x < VIEW_W; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
}

function plankFloor(ctx, top) {
  ctx.fillStyle = '#6b4426';
  ctx.fillRect(0, top, VIEW_W, VIEW_H - top);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = top + 26; y < VIEW_H; y += 34) ctx.fillRect(0, y, VIEW_W, 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = ((i * 173 + 60) % VIEW_W);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x - 40, VIEW_H);
    ctx.stroke();
  }
  // Warm lamplight pooling on the boards.
  const glow = ctx.createRadialGradient(640, top + 40, 20, 640, top + 40, 520);
  glow.addColorStop(0, 'rgba(255,184,92,0.10)');
  glow.addColorStop(1, 'rgba(255,184,92,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, top, VIEW_W, VIEW_H - top);
}

function moonWindow(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.fillStyle = '#101a30';
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 18);
  ctx.clip();
  ctx.fillStyle = '#f3e7c6';
  ellipse(ctx, x + w * 0.68, y + h * 0.3, 26, 26);
  ctx.fill();
  ctx.fillStyle = '#101a30';
  ellipse(ctx, x + w * 0.6, y + h * 0.24, 22, 22);
  ctx.fill();
  ctx.fillStyle = '#fff8dd';
  for (let i = 0; i < 14; i++) {
    const sx = x + hash01(i * 7 + 3) * w;
    const sy = y + hash01(i * 11 + 5) * h * 0.7;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.5 + i);
    ctx.globalAlpha = 0.4 + 0.6 * tw;
    ctx.fillRect(sx, sy, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
  // Rooftops below.
  ctx.fillStyle = '#0a1226';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.82);
  ctx.lineTo(x + w * 0.3, y + h * 0.7);
  ctx.lineTo(x + w * 0.45, y + h * 0.8);
  ctx.lineTo(x + w * 0.62, y + h * 0.68);
  ctx.lineTo(x + w * 0.8, y + h * 0.8);
  ctx.lineTo(x + w, y + h * 0.72);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Frame and crossbars.
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = 8;
  rr(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.restore();
}

function dustMotes(ctx, top, t) {
  ctx.fillStyle = 'rgba(245,230,200,0.35)';
  for (let i = 0; i < 26; i++) {
    const x = hash01(i * 13 + 1) * VIEW_W;
    const y = top + hash01(i * 29 + 2) * (FLOOR_Y - top - 40);
    const drift = Math.sin(t * 0.4 + i * 1.7) * 8;
    ctx.globalAlpha = 0.12 + 0.2 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect(x + drift, y, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
}

/** The workshop: wall of clocks, the tall regulator, workbench, rug, doors. */
export function paintWorkshop(ctx, w, t) {
  woodWall(ctx, 0, FLOOR_Y, '#3a2417');
  plankFloor(ctx, FLOOR_Y);
  // Window with the moon, left.
  moonWindow(ctx, 52, 84, 190, 250, t);
  // Wall of small clocks, each stopped at its own hour.
  const small = [[330, 150, 34, 4, 20], [420, 120, 28, 7, 40], [500, 158, 24, 9, 5]];
  for (const [x, y, r, h, m] of small) drawClockFace(ctx, x, y, r, h, m, false);
  // Shelf with jars and the oil can.
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(300, 300, 220, 12);
  ctx.fillStyle = '#7fa8c9';
  rr(ctx, 320, 258, 34, 42, 6);
  ctx.fill();
  ctx.fillStyle = '#a44a24';
  rr(ctx, 368, 264, 30, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  rr(ctx, 416, 252, 36, 48, 6);
  ctx.fill();
  if (!w.flags.oilTaken) {
    ctx.fillStyle = '#7fa8c9';
    rr(ctx, 466, 246, 26, 54, 6);
    ctx.fill();
    ctx.fillStyle = '#e8c85a';
    rr(ctx, 472, 236, 14, 12, 3);
    ctx.fill();
  }
  // The tall regulator clock, centre-right: the room's focal point.
  const rx = 760;
  ctx.fillStyle = '#2b1d12';
  rr(ctx, rx - 62, 190, 124, 458, 10);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  rr(ctx, rx - 52, 200, 104, 448, 8);
  ctx.fill();
  // Glass door over the pendulum, swinging when wound.
  ctx.fillStyle = 'rgba(200,220,255,0.10)';
  rr(ctx, rx - 40, 330, 80, 190, 6);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx, 340);
  ctx.lineTo(rx + (w.flags.wound ? Math.sin(t * 2.2) * 22 : 0), 470);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ellipse(ctx, rx + (w.flags.wound ? Math.sin(t * 2.2) * 22 : 0), 478, 16, 20);
  ctx.fill();
  drawClockFace(ctx, rx, 268, 46, 11, 47, w.flags.wound);
  // Winding square glints once the clock is oiled.
  if (w.flags.oiled && !w.flags.wound) {
    ctx.fillStyle = '#e8c85a';
    ctx.fillRect(rx - 4, 318, 8, 8);
  }
  // Tick the raven, perched on the regulator.
  ctx.fillStyle = '#8a6a1f';
  ctx.fillRect(rx - 70, 182, 140, 10);
  drawRaven(ctx, rx + 84, 168, t, w.dialogue.active && w.dialogue.speaker === 'Tick');
  // Workbench, left-centre, scattered with gears.
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(240, 470, 300, 22);
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(252, 492, 16, 156);
  ctx.fillRect(512, 492, 16, 156);
  ctx.fillStyle = '#c9a227';
  for (let i = 0; i < 4; i++) {
    const gx = 280 + i * 52;
    const gy = 452 + (i % 2) * 8;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + i;
      ctx.lineTo(gx + Math.cos(a) * 13, gy + Math.sin(a) * 13);
      const a2 = a + Math.PI / 8;
      ctx.lineTo(gx + Math.cos(a2) * 8, gy + Math.sin(a2) * 8);
    }
    ctx.closePath();
    ctx.fill();
  }
  // The rug: a red pattern Wren can lift.
  ctx.fillStyle = w.flags.keyFound ? '#7a2a20' : '#8e2f24';
  rr(ctx, 560, 600, 240, 74, 8);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  rr(ctx, 572, 610, 216, 54, 6);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  for (let i = 0; i < 5; i++) {
    ellipse(ctx, 600 + i * 40, 637, 7, 7);
    ctx.fill();
  }
  // Door to the study, right; stairs to the belfry, far right.
  ctx.fillStyle = '#2b1d12';
  rr(ctx, 1060, 300, 110, 348, 40);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 1070, 312, 90, 336, 32);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ellipse(ctx, 1140, 480, 5, 5);
  ctx.fill();
  ctx.fillStyle = '#3a2417';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(1196 - i * 2, 470 - i * 34, 84 + i * 2, 16);
  }
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('STUDY', 1115, 288);
  ctx.fillText('BELFRY', 1232, 318);
  // Hanging lamp over the bench, clear of the wall clocks.
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(255, 0);
  ctx.lineTo(255, 96);
  ctx.stroke();
  const lampGlow = ctx.createRadialGradient(255, 130, 4, 255, 130, 130);
  lampGlow.addColorStop(0, 'rgba(255,184,92,0.4)');
  lampGlow.addColorStop(1, 'rgba(255,184,92,0)');
  ctx.fillStyle = lampGlow;
  ellipse(ctx, 255, 130, 130, 130);
  ctx.fill();
  ctx.fillStyle = '#8a6a1f';
  rr(ctx, 237, 96, 36, 44, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, 243, 104, 24, 28, 4);
  ctx.fill();
  dustMotes(ctx, 60, t);
}

/** The study: bookshelf, desk with drawer, portrait hiding the safe, fireplace. */
export function paintStudy(ctx, w, t) {
  woodWall(ctx, 0, FLOOR_Y, '#2c3a2a');
  plankFloor(ctx, FLOOR_Y);
  // Bookshelf, left, with seeded spines.
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(60, 90, 300, 420);
  const spineColors = ['#a44a24', '#2f6f6a', '#c9a227', '#7fa8c9', '#8e2f24', '#5a3a22'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 110 + shelf * 130;
    let x = 72;
    while (x < 336) {
      const bw = 14 + hash01(shelf * 31 + x) * 16;
      ctx.fillStyle = spineColors[Math.floor(hash01(shelf * 17 + x) * spineColors.length)];
      ctx.fillRect(x, y, bw, 108);
      x += bw + 3;
    }
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(66, y + 108, 288, 10);
  }
  // Fireplace, right, with a cold glow (or a warm one once the clock runs).
  ctx.fillStyle = '#4a4a4a';
  rr(ctx, 980, 380, 220, 268, 10);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  rr(ctx, 1020, 440, 140, 208, 8);
  ctx.fill();
  const fire = w.flags.wound ? 0.8 : 0.25;
  const fg = ctx.createRadialGradient(1090, 600, 4, 1090, 600, 110);
  fg.addColorStop(0, `rgba(255,140,60,${0.5 * fire + 0.15})`);
  fg.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = fg;
  ellipse(ctx, 1090, 600, 110, 110);
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(1030, 600, 120, 16);
  ctx.fillRect(1052, 584, 76, 14);
  // Portrait of Master Horace above the fireplace; it swings open to the safe.
  ctx.save();
  ctx.translate(1090, 268);
  if (w.flags.portraitOpen) ctx.rotate(-1.1);
  ctx.fillStyle = '#8a6a1f';
  rr(ctx, -78, -96, 156, 192, 6);
  ctx.fill();
  ctx.fillStyle = '#2c3a2a';
  rr(ctx, -68, -86, 136, 172, 4);
  ctx.fill();
  // Horace: stern, white-bearded, brass spectacles.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -18, 30, 36);
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.beginPath();
  ctx.moveTo(-24, 4);
  ctx.quadraticCurveTo(0, 78, 24, 4);
  ctx.quadraticCurveTo(0, 22, -24, 4);
  ctx.fill();
  ctx.fillStyle = '#3a2417';
  ctx.beginPath();
  ctx.arc(0, -40, 30, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2.5;
  ellipse(ctx, -12, -18, 10, 10);
  ctx.stroke();
  ellipse(ctx, 12, -18, 10, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.lineTo(2, -18);
  ctx.stroke();
  ctx.fillStyle = '#241a12';
  ellipse(ctx, -12, -18, 2, 2);
  ctx.fill();
  ellipse(ctx, 12, -18, 2, 2);
  ctx.fill();
  ctx.restore();
  // The safe behind the portrait.
  if (w.flags.portraitOpen) {
    ctx.fillStyle = '#3a3a3a';
    rr(ctx, 1022, 196, 136, 144, 8);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    rr(ctx, 1022, 196, 136, 144, 8);
    ctx.stroke();
    if (w.flags.safeOpen) {
      ctx.fillStyle = '#101010';
      rr(ctx, 1034, 208, 112, 120, 4);
      ctx.fill();
      drawItemIcon(ctx, 'gear', 1090, 268, 64);
    } else {
      ctx.fillStyle = '#c9a227';
      ellipse(ctx, 1090, 268, 26, 26);
      ctx.fill();
      ctx.fillStyle = '#3a3a3a';
      ellipse(ctx, 1090, 268, 12, 12);
      ctx.fill();
      ctx.fillStyle = '#f5e6c8';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('HORACE & SON', 1090, 322);
    }
  }
  // The desk, centre, with its drawer and a green banker's lamp.
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(470, 470, 340, 24);
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(486, 494, 18, 154);
  ctx.fillRect(776, 494, 18, 154);
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 560, 494, 160, 90, 6);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  rr(ctx, 560, 494, 160, 90, 6);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ellipse(ctx, 640, 540, 6, 6);
  ctx.fill();
  if (w.flags.drawerOpen) {
    ctx.fillStyle = '#3a2417';
    ctx.fillRect(566, 590, 148, 46);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('— empty now —', 640, 620);
  }
  ctx.fillStyle = '#2f6f6a';
  rr(ctx, 730, 420, 60, 34, 12);
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(756, 454, 8, 18);
  const lampGlow = ctx.createRadialGradient(760, 440, 4, 760, 440, 120);
  lampGlow.addColorStop(0, 'rgba(120,220,170,0.22)');
  lampGlow.addColorStop(1, 'rgba(120,220,170,0)');
  ctx.fillStyle = lampGlow;
  ellipse(ctx, 760, 440, 120, 120);
  ctx.fill();
  // Papers and an inkwell on the desk.
  ctx.fillStyle = '#f5e6c8';
  ctx.save();
  ctx.translate(530, 452);
  ctx.rotate(-0.08);
  ctx.fillRect(0, 0, 64, 20);
  ctx.restore();
  ctx.fillStyle = '#1a1210';
  ellipse(ctx, 700, 462, 10, 8);
  ctx.fill();
  // Gramophone on its side table.
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(880, 540, 80, 108);
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(864, 528, 112, 14);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.moveTo(920, 528);
  ctx.lineTo(986, 470);
  ctx.lineTo(986, 528);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ellipse(ctx, 920, 524, 26, 6);
  ctx.fill();
  // Door back to the workshop.
  ctx.fillStyle = '#2b1d12';
  rr(ctx, 1180, 300, 84, 348, 30);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 1188, 312, 68, 336, 24);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WORKSHOP', 1222, 288);
  dustMotes(ctx, 60, t);
}

/** The belfry: night sky, rooftops, and the stopped Great Clock. */
export function paintBelfry(ctx, w, t) {
  // Night sky through the great arch.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0a1226');
  sky.addColorStop(0.7, '#1b2a4a');
  sky.addColorStop(1, '#101a30');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff8dd';
  for (let i = 0; i < 60; i++) {
    const sx = hash01(i * 7 + 11) * VIEW_W;
    const sy = hash01(i * 13 + 17) * 420;
    ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillRect(sx, sy, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f3e7c6';
  ellipse(ctx, 1060, 130, 44, 44);
  ctx.fill();
  ctx.fillStyle = '#0a1226';
  ellipse(ctx, 1044, 118, 38, 38);
  ctx.fill();
  // Town rooftops far below.
  ctx.fillStyle = '#0a1226';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, 700);
  for (let x = 0; x < VIEW_W; x += 90) {
    ctx.lineTo(x + 45, 690 - hash01(x) * 40);
    ctx.lineTo(x + 90, 700);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // A few lit windows in the town.
  ctx.fillStyle = 'rgba(255,200,110,0.85)';
  for (let i = 0; i < 18; i++) {
    const wx = hash01(i * 23 + 5) * VIEW_W;
    const wy = 706 + hash01(i * 31 + 9) * 50;
    ctx.fillRect(wx, wy, 5, 7);
  }
  plankFloor(ctx, BELFRY_FLOOR_Y);
  // Timber beams framing the clock.
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(0, 0, 46, VIEW_H);
  ctx.fillRect(VIEW_W - 46, 0, 46, VIEW_H);
  ctx.save();
  ctx.translate(640, 0);
  ctx.rotate(0.5);
  ctx.fillRect(-22, -40, 44, 420);
  ctx.restore();
  ctx.save();
  ctx.translate(640, 0);
  ctx.rotate(-0.5);
  ctx.fillRect(-22, -40, 44, 420);
  ctx.restore();
  // The Great Clock: a huge brass face, stopped at 11:47.
  const cx = 640;
  const cy = 330;
  ctx.fillStyle = '#2b1d12';
  ellipse(ctx, cx, cy + 210, 260, 34);
  ctx.fill();
  drawClockFace(ctx, cx, cy, 168, 11, 47, w.flags.gearInstalled);
  ctx.fillStyle = '#8a6a1f';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HORACE & SON — MDCCCLXXXVII', cx, cy + 210);
  // The open movement panel below the face: an empty socket, or the heart gear.
  ctx.fillStyle = '#3a2417';
  rr(ctx, cx - 110, cy + 150, 220, 120, 8);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  rr(ctx, cx - 110, cy + 150, 220, 120, 8);
  ctx.stroke();
  if (w.flags.gearInstalled) {
    drawItemIcon(ctx, 'gear', cx, cy + 210, 84);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('the heart turns', cx, cy + 252);
  } else {
    ctx.strokeStyle = 'rgba(232,200,90,0.6)';
    ctx.setLineDash([6, 6]);
    ellipse(ctx, cx, cy + 210, 34, 34);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('a gear-shaped hollow', cx, cy + 252);
  }
  // The brass lever on the right wall.
  ctx.fillStyle = '#2b1d12';
  rr(ctx, 1010, 420, 60, 150, 8);
  ctx.fill();
  const leverDown = w.screen === 'win';
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1040, 500);
  ctx.lineTo(1040 + (leverDown ? 34 : -30), 500 - (leverDown ? 60 : 70));
  ctx.stroke();
  ctx.fillStyle = '#a44a24';
  ellipse(ctx, 1040 + (leverDown ? 34 : -30), 500 - (leverDown ? 60 : 70), 12, 12);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('PULL', 1040, 596);
  // The bell rope, left.
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(180, 0);
  ctx.lineTo(180, 430);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ellipse(ctx, 180, 448, 12, 18);
  ctx.fill();
  // Scattered gears on the floor.
  ctx.fillStyle = 'rgba(201,162,39,0.8)';
  for (let i = 0; i < 5; i++) {
    const gx = 300 + i * 44 + hash01(i * 3) * 20;
    const gy = BELFRY_FLOOR_Y + 8 + hash01(i * 5) * 20;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.lineTo(gx + Math.cos(a) * 11, gy + Math.sin(a) * 11);
      const a2 = a + Math.PI / 8;
      ctx.lineTo(gx + Math.cos(a2) * 7, gy + Math.sin(a2) * 7);
    }
    ctx.closePath();
    ctx.fill();
  }
  // Stairs back down, far left.
  ctx.fillStyle = '#3a2417';
  for (let i = 0; i < 4; i++) ctx.fillRect(52, 560 - i * 30, 90 + i * 8, 14);
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DOWN', 110, 540);
}

/** Paint the room the world is in. */
export function paintScene(ctx, w, t) {
  if (w.scene === 'study') paintStudy(ctx, w, t);
  else if (w.scene === 'belfry') paintBelfry(ctx, w, t);
  else paintWorkshop(ctx, w, t);
}
