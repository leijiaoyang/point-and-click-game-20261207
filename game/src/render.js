// The renderer: one full frame. It paints the room, the glints on usable hotspots,
// Wren, the clock-to-midnight bar, the inventory strip, the dialogue box, the safe's
// keypad, and whichever screen (title, paused, win, midnight) sits on top.
import {
  FLOOR_Y, MINUTE_SECONDS, START_MINUTES, VIEW_H, VIEW_W,
} from './config.js';
import { drawClockFace, drawItemIcon, drawSparkle, drawWren, paintScene } from './art.js';
import { dialogueText, dialogueTyping } from './dialogue.js';
import { itemName, slotRect, STRIP } from './inventory.js';
import { hotspotVisible, SCENES } from './scenes.js';
import { KEYPAD, MUTE_BUTTON } from './world.js';

/** The verb the cursor promises for a hotspot, with or without an item in hand. */
const VERBS = {
  raven: 'Talk to',
  regulator: 'Use',
  shelf: 'Take from',
  rug: 'Look under',
  workbench: 'Look at',
  wallclocks: 'Look at',
  window: 'Look out of',
  'door-study': 'Go to',
  stairs: 'Go to',
  desk: 'Look at',
  drawer: 'Open',
  portrait: 'Look behind',
  safe: 'Open',
  bookshelf: 'Look at',
  gramophone: 'Play',
  fireplace: 'Look at',
  'door-workshop': 'Go to',
  greatclock: 'Use',
  lever: 'Pull',
  rope: 'Look at',
  moon: 'Look at',
  'stairs-down': 'Go to',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The clock's time as "11:32 PM", from the minutes left to midnight. */
export function clockTime(minutesLeft) {
  const total = 23 * 60 + 15 + (START_MINUTES - minutesLeft);
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h12 = ((h24 + 11) % 12) + 1;
  const ampm = h24 < 12 ? 'AM' : 'PM';
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');

  function drawTopBar(world, audio) {
    ctx.fillStyle = 'rgba(12,8,5,0.78)';
    ctx.fillRect(0, 0, VIEW_W, 56);
    ctx.fillStyle = 'rgba(201,162,39,0.5)';
    ctx.fillRect(0, 56, VIEW_W, 2);
    // The time, beside a miniature clock face.
    drawClockFace(ctx, 34, 28, 18, 11, 47, world.flags.wound);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(clockTime(world.minutesLeft), 62, 29);
    // Minutes to midnight, with a draining bar.
    ctx.fillStyle = '#c9a227';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${world.minutesLeft} min to midnight`, 180, 29);
    const barW = 150;
    const frac = world.minutesLeft / START_MINUTES;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, 360, 20, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = frac > 0.3 ? '#c9a227' : '#a44a24';
    if (frac > 0) {
      rr(ctx, 360, 20, Math.max(14, barW * frac), 14, 7);
      ctx.fill();
    }
    // Score and puzzles, right of centre.
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Score ${world.score}  ·  Puzzles ${world.puzzlesSolved}/5`, 1180, 29);
    // Mute button.
    ctx.fillStyle = audio.muted ? 'rgba(164,74,36,0.9)' : 'rgba(201,162,39,0.9)';
    rr(ctx, MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, 6);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(audio.muted ? 'MUTE' : 'SOUND', MUTE_BUTTON.x + MUTE_BUTTON.w / 2, MUTE_BUTTON.y + 19);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function drawInventory(world) {
    ctx.fillStyle = 'rgba(12,8,5,0.85)';
    ctx.fillRect(0, STRIP.y - 14, VIEW_W, VIEW_H - STRIP.y + 14);
    ctx.fillStyle = 'rgba(201,162,39,0.5)';
    ctx.fillRect(0, STRIP.y - 14, VIEW_W, 2);
    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('INVENTORY', STRIP.x, STRIP.y - 4);
    for (let i = 0; i < STRIP.slots; i++) {
      const r = slotRect(i);
      const id = world.inv.items[i];
      const selected = id && world.inv.selected === id;
      ctx.fillStyle = selected ? 'rgba(201,162,39,0.35)' : 'rgba(255,255,255,0.06)';
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#e8c85a' : 'rgba(201,162,39,0.45)';
      ctx.lineWidth = selected ? 3 : 1.5;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
      if (id) drawItemIcon(ctx, id, r.x + r.w / 2, r.y + r.h / 2, 52);
    }
    // The name of the item in hand, or of the slot under the pointer.
    const hovered = world.pointer.inside
      ? world.inv.items[Math.floor((world.pointer.x - STRIP.x) / (STRIP.slot + STRIP.gap))]
      : null;
    const shown = world.inv.selected || (hovered && world.pointer.y >= STRIP.y ? hovered : null);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'left';
    if (shown) {
      ctx.fillText(`${itemName(shown)} — click something to use it`, 640, STRIP.y + 44);
    } else if (world.inv.items.length > 0) {
      ctx.fillStyle = 'rgba(245,230,200,0.55)';
      ctx.fillText('Click an item, then click something to use it on.', 640, STRIP.y + 44);
    } else {
      ctx.fillStyle = 'rgba(245,230,200,0.55)';
      ctx.fillText('Your pockets are empty. The room is full of things to find.', 640, STRIP.y + 44);
    }
  }

  function drawDialogue(world) {
    const d = world.dialogue;
    if (!d.active) return;
    const box = { x: 90, y: 556, w: 1100, h: 132 };
    ctx.fillStyle = 'rgba(16,11,7,0.94)';
    rr(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    rr(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#e8c85a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(d.speaker, box.x + 24, box.y + 30);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '21px Georgia, serif';
    const lines = wrapText(ctx, dialogueText(d), box.w - 48);
    lines.forEach((line, i) => ctx.fillText(line, box.x + 24, box.y + 62 + i * 30));
    ctx.fillStyle = 'rgba(245,230,200,0.6)';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(dialogueTyping(d) ? '…' : 'click ▸', box.x + box.w - 20, box.y + box.h - 14);
    ctx.textAlign = 'left';
  }

  function drawKeypad(world) {
    const k = world.keypad;
    if (!k) return;
    ctx.fillStyle = 'rgba(8,6,4,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#241a12';
    rr(ctx, KEYPAD.x, KEYPAD.y, KEYPAD.w, KEYPAD.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    rr(ctx, KEYPAD.x, KEYPAD.y, KEYPAD.w, KEYPAD.h, 14);
    ctx.stroke();
    ctx.fillStyle = '#e8c85a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The safe', KEYPAD.x + KEYPAD.w / 2, KEYPAD.y + 40);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('Three digits: the chimes, then the hour.', KEYPAD.x + KEYPAD.w / 2, KEYPAD.y + 68);
    // The dial's display.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, KEYPAD.x + 60, KEYPAD.y + 88, KEYPAD.w - 120, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'bold 30px Georgia, serif';
    const shown = k.digits.padEnd(3, '–').split('').join('  ');
    ctx.fillText(shown, KEYPAD.x + KEYPAD.w / 2, KEYPAD.y + 120);
    // The buttons.
    KEYPAD.buttons.forEach((label, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = KEYPAD.ox + col * (KEYPAD.bw + KEYPAD.gap);
      const by = KEYPAD.oy + row * (KEYPAD.bh + KEYPAD.gap);
      ctx.fillStyle = label === 'OK' ? 'rgba(201,162,39,0.85)' : 'rgba(255,255,255,0.08)';
      rr(ctx, bx, by, KEYPAD.bw, KEYPAD.bh, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,39,0.6)';
      ctx.lineWidth = 1.5;
      rr(ctx, bx, by, KEYPAD.bw, KEYPAD.bh, 8);
      ctx.stroke();
      ctx.fillStyle = label === 'OK' ? '#241a12' : '#f5e6c8';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.fillText(label, bx + KEYPAD.bw / 2, by + KEYPAD.bh / 2 + 8);
    });
    ctx.fillStyle = 'rgba(245,230,200,0.55)';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Click outside to walk away.', KEYPAD.x + KEYPAD.w / 2, KEYPAD.y + KEYPAD.h - 16);
  }

  function drawHover(world) {
    const hover = world.hover;
    if (!hover || world.screen !== 'play') return;
    const scene = SCENES[world.scene];
    const h = scene.hotspots.find((s) => s.id === hover.id);
    if (!h) return;
    // A dashed gold outline around the thing under the pointer.
    ctx.save();
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -world.time * 12;
    rr(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10);
    ctx.stroke();
    ctx.restore();
    // The promised action, floating by the pointer.
    const verb = world.inv.selected
      ? `Use ${itemName(world.inv.selected)} on`
      : (VERBS[h.id] || 'Use');
    const label = `${verb} ${h.label}`;
    ctx.font = 'bold 16px Georgia, serif';
    const tw = ctx.measureText(label).width;
    const lx = Math.max(8, Math.min(VIEW_W - tw - 28, hover.x + 18));
    const ly = Math.max(64, hover.y - 18);
    ctx.fillStyle = 'rgba(16,11,7,0.92)';
    rr(ctx, lx, ly - 22, tw + 20, 30, 6);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    rr(ctx, lx, ly - 22, tw + 20, 30, 6);
    ctx.stroke();
    ctx.fillStyle = '#f5e6c8';
    ctx.textAlign = 'left';
    ctx.fillText(label, lx + 10, ly - 1);
  }

  function drawVeil(lines, title, gold) {
    ctx.fillStyle = 'rgba(10,8,5,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = gold || '#e8c85a';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW_W / 2, 250);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '21px Georgia, serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 320 + i * 36));
    ctx.textAlign = 'left';
  }

  function drawTitle(world) {
    drawVeil([
      'Master Horace is gone, and the Great Clock stopped at 11:47.',
      'Search his workshop and study. Ask Tick the raven — he remembers everything.',
      'Restart the Great Clock before midnight, or the town\'s time stops for good.',
      '',
      'Click the floor to walk · Click glowing objects to use them',
      'Click an inventory item, then click something to use it on',
      'H asks Tick for a hint (−15) · P pauses · M mutes',
      '',
      'Click anywhere to begin',
    ], 'The Clockmaker\'s Last Case');
    if (world.best > 0) {
      ctx.fillStyle = '#c9a227';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Best score: ${world.best}`, VIEW_W / 2, 640);
      ctx.textAlign = 'left';
    }
  }

  function drawWin(world) {
    const s = world.winStats || { score: world.score, puzzles: world.puzzlesSolved, hints: world.hintsUsed, minutesLeft: world.minutesLeft, bonus: 0 };
    drawVeil([
      'The lever falls. The Great Clock shudders — and strikes twelve.',
      'Across the town, a hundred stopped clocks wake at once.',
      '',
      `Puzzles solved: ${s.puzzles} / 5`,
      `Hints from Tick: ${s.hints}`,
      `Minutes to spare: ${s.minutesLeft}  ·  time bonus +${s.bonus}`,
      `Score: ${s.score}   ·   Best: ${world.best}`,
      '',
      'Click anywhere to play again',
    ], 'The Clock Turns Again');
  }

  function drawMidnight(world) {
    drawVeil([
      'The last chime dies. The town\'s clocks stand still.',
      'But the night is young, and so are you —',
      'everything you found stays found.',
      '',
      'Click anywhere to try again',
    ], 'Midnight.');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,8,5,0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#e8c85a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', VIEW_W / 2, 380);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '21px Georgia, serif';
    ctx.fillText('P or click to resume', VIEW_W / 2, 430);
    ctx.textAlign = 'left';
  }

  function draw(world, audio) {
    const t = world.time;
    paintScene(ctx, world, t);
    // Glints on the hotspots that can be used.
    if (world.screen === 'play' || world.screen === 'paused') {
      for (const h of SCENES[world.scene].hotspots) {
        if (!h.sparkle || !hotspotVisible(world, h)) continue;
        drawSparkle(ctx, h.x + h.w / 2, h.y + 12, t + h.x);
      }
    }
    drawHover(world);
    if (world.screen === 'play' || world.screen === 'paused') {
      drawTopBar(world, audio);
      drawInventory(world);
      drawDialogue(world);
    }
    // Wren, in front of the dialogue box so the player can always see her:
    // her lines are short and left-aligned, so she never covers the text.
    const p = world.player;
    if (world.screen !== 'win') {
      drawWren(ctx, p.x, p.y, p.dir, p.walkPhase, p.walking, t);
    }
    if (world.screen === 'play' || world.screen === 'paused') {
      drawKeypad(world);
    }
    if (world.screen === 'title') drawTitle(world);
    if (world.screen === 'paused') drawPaused();
    if (world.screen === 'win') drawWin(world);
    if (world.screen === 'midnight') drawMidnight(world);
    // The cursor says what answers back.
    canvas.style.cursor = world.hover ? 'pointer' : (world.inv && world.inv.selected ? 'crosshair' : 'default');
  }

  return { draw };
}
