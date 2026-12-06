// The world: one state object, and the functions that move it. The world owns the
// screen (title, play, paused, win, midnight), the room, Wren's walk, the clock to
// midnight, the keypad, and the routing of every click and key. The puzzles own what
// an interaction does; this module only decides when one runs and applies its result.
import {
  BELFRY_FLOOR_Y, BEST_KEY, FLOOR_Y, HINT_COST, MINUTE_SECONDS, START_MINUTES,
  TIME_BONUS, VIEW_W, WALK_SPEED,
} from './config.js';
import { advanceDialogue, createDialogue, sayDialogue, updateDialogue } from './dialogue.js';
import { createInventory, invToggle, itemName, slotAt } from './inventory.js';
import { hintFor, interact, noteText, trySafeCode } from './puzzles.js';
import { hotspotAt, SCENES } from './scenes.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_MIDNIGHT = 'midnight';

/** The safe keypad's geometry, shared with render.js so clicks and paint agree. */
export const KEYPAD = {
  x: 440, y: 170, w: 400, h: 430,
  buttons: ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'],
  bw: 104, bh: 62, gap: 12, ox: 464, oy: 296,
};

/** The mute button's rectangle, shared with render.js. */
export const MUTE_BUTTON = { x: 1208, y: 14, w: 58, h: 36 };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** The floor line of the room the world is in. */
export function floorY(world) {
  return world.scene === 'belfry' ? BELFRY_FLOOR_Y : FLOOR_Y;
}

/** A fresh world, on the title screen, waiting for the player to begin. */
export function createWorld(seed) {
  return {
    seed,
    time: 0,
    screen: SCREEN_TITLE,
    scene: 'workshop',
    player: { x: 620, y: FLOOR_Y, tx: 620, dir: 1, walking: false, walkPhase: 0, stepTimer: 0 },
    flags: {
      keyFound: false, oilTaken: false, drawerOpen: false, portraitOpen: false,
      safeOpen: false, oiled: false, wound: false, heardCode: false, gearInstalled: false,
    },
    inv: createInventory(),
    dialogue: createDialogue(),
    afterDialogue: null,
    keypad: null,
    hover: null,
    pointer: { x: 0, y: 0, inside: false },
    pending: null,
    score: 0,
    puzzlesSolved: 0,
    hintsUsed: 0,
    minutesLeft: START_MINUTES,
    minuteClock: 0,
    tickTimer: 0,
    tickHigh: false,
    best: readBest(),
    winStats: null,
    announce: null,
  };
}

/** Reset the world in place (keeps the object main.js and playtests hold). */
export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function say(world, message) {
  if (typeof world.announce === 'function') world.announce(message);
}

/** Begin (or begin again): fresh world, intro lines, the clock running. */
export function startGame(world, audio) {
  resetWorld(world, Math.floor(Math.random() * 4294967296));
  world.screen = SCREEN_PLAY;
  audio.unlock();
  sayDialogue(world.dialogue, 'Wren', [
    'Master Horace is gone, and the Great Clock stopped at 11:47.',
    'Find his heart. Wind the town\'s time. Before midnight.',
  ]);
  say(world, 'Playing. The Great Clock stopped at 11:47. Find its heart before midnight.');
}

/** Midnight struck with the clock still stopped: keep everything, reset the night. */
export function retryMidnight(world) {
  world.screen = SCREEN_PLAY;
  world.minutesLeft = START_MINUTES;
  world.minuteClock = 0;
  sayDialogue(world.dialogue, 'Wren', [
    'Midnight. The last chime dies — but the night is young, and so am I.',
    'Again. The clock can still be saved.',
  ]);
}

/** The lever is pulled with the heart installed: the clock turns again. */
export function winGame(world, audio) {
  const bonus = world.minutesLeft * TIME_BONUS;
  world.score += bonus;
  world.winStats = {
    score: world.score, puzzles: world.puzzlesSolved, hints: world.hintsUsed,
    minutesLeft: world.minutesLeft, bonus,
  };
  if (world.score > world.best) {
    world.best = world.score;
    saveBest(world.best);
  }
  world.screen = SCREEN_WIN;
  world.keypad = null;
  world.dialogue.active = false;
  audio.win();
  say(world, `You win. Score ${world.score}. Best ${world.best}.`);
}

/** The clock to midnight has run out. */
function strikeMidnight(world, audio) {
  world.screen = SCREEN_MIDNIGHT;
  world.dialogue.active = false;
  world.keypad = null;
  audio.thud();
  say(world, 'Midnight. The clock stopped. Click to try again.');
}

/** Move Wren to another room, entering at that room's door. */
export function goScene(world, sceneId) {
  const scene = SCENES[sceneId];
  if (!scene) return;
  world.scene = sceneId;
  world.player.x = scene.entryX;
  world.player.tx = scene.entryX;
  world.player.y = floorY(world);
  world.player.walking = false;
  world.pending = null;
  world.hover = null;
  say(world, `You are in ${scene.name}.`);
}

/** Run the pending interaction now that Wren has arrived. */
function runPending(world, audio) {
  const pending = world.pending;
  world.pending = null;
  if (!pending) return;
  const result = interact(world, pending.id, pending.item, audio);
  if (result.go) goScene(world, result.go);
  if (result.keypad) world.keypad = { digits: '' };
  if (result.win) winGame(world, audio);
}

/** Ask Tick for a hint about the next unsolved step. It costs score. */
function askHint(world, audio) {
  if (world.dialogue.active) return;
  world.hintsUsed += 1;
  world.score = Math.max(0, world.score - HINT_COST);
  audio.click();
  sayDialogue(world.dialogue, 'Tick', [hintFor(world)]);
}

/** One key press, by screen. */
function handleKey(world, key, audio) {
  if (key === 'm' || key === 'M') {
    audio.toggleMute();
    return;
  }
  if (world.screen === SCREEN_TITLE) {
    if (key === 'Enter' || key === ' ') startGame(world, audio);
    return;
  }
  if (world.screen === SCREEN_WIN) {
    if (key === 'Enter' || key === ' ' || key === 'r' || key === 'R') startGame(world, audio);
    return;
  }
  if (world.screen === SCREEN_MIDNIGHT) {
    if (key === 'Enter' || key === ' ') retryMidnight(world);
    else if (key === 'r' || key === 'R') startGame(world, audio);
    return;
  }
  if (world.screen === SCREEN_PAUSED) {
    if (key === 'p' || key === 'P' || key === 'Escape' || key === 'Enter' || key === ' ') {
      world.screen = SCREEN_PLAY;
    }
    return;
  }
  // Playing.
  if (key === 'p' || key === 'P' || key === 'Escape') {
    world.screen = SCREEN_PAUSED;
    return;
  }
  if (key === 'h' || key === 'H') {
    askHint(world, audio);
    return;
  }
  if (key === 'r' || key === 'R') {
    startGame(world, audio);
    return;
  }
  if (key === 'Enter' || key === ' ') {
    if (world.dialogue.active) advanceDialogue(world.dialogue);
  }
}

/** Which keypad button a point falls on, or null. */
function keypadButtonAt(x, y) {
  for (let i = 0; i < KEYPAD.buttons.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = KEYPAD.ox + col * (KEYPAD.bw + KEYPAD.gap);
    const by = KEYPAD.oy + row * (KEYPAD.bh + KEYPAD.gap);
    if (x >= bx && x < bx + KEYPAD.bw && y >= by && y < by + KEYPAD.bh) return KEYPAD.buttons[i];
  }
  return null;
}

/** One click while the safe keypad is open. */
function handleKeypadClick(world, x, y, audio) {
  const label = keypadButtonAt(x, y);
  if (!label) {
    // Clicked outside the keypad's buttons: close it, unless it was the panel itself.
    if (x < KEYPAD.x || x > KEYPAD.x + KEYPAD.w || y < KEYPAD.y || y > KEYPAD.y + KEYPAD.h) {
      world.keypad = null;
    }
    return;
  }
  audio.click();
  if (label === 'CLR') {
    world.keypad.digits = '';
    return;
  }
  if (label === 'OK') {
    if (world.keypad.digits.length === 3) {
      trySafeCode(world, world.keypad.digits, audio);
      if (!world.flags.safeOpen) world.keypad.digits = '';
    } else {
      audio.error();
    }
    return;
  }
  if (world.keypad.digits.length < 3) world.keypad.digits += label;
}

/** One click, by screen. */
function handleClick(world, click, audio) {
  const { x, y, button } = click;
  audio.unlock();
  if (world.screen === SCREEN_TITLE) {
    startGame(world, audio);
    return;
  }
  if (world.screen === SCREEN_WIN) {
    startGame(world, audio);
    return;
  }
  if (world.screen === SCREEN_MIDNIGHT) {
    retryMidnight(world);
    return;
  }
  if (world.screen === SCREEN_PAUSED) {
    world.screen = SCREEN_PLAY;
    return;
  }
  // Playing.
  if (world.dialogue.active) {
    advanceDialogue(world.dialogue);
    return;
  }
  if (world.keypad) {
    handleKeypadClick(world, x, y, audio);
    return;
  }
  if (button === 2) {
    world.inv.selected = null;
    return;
  }
  const m = MUTE_BUTTON;
  if (x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h) {
    audio.toggleMute();
    return;
  }
  const slot = slotAt(x, y);
  if (slot >= 0 && slot < world.inv.items.length) {
    const id = world.inv.items[slot];
    if (id === 'note') {
      sayDialogue(world.dialogue, 'Wren', noteText());
      world.inv.selected = id;
    } else {
      invToggle(world.inv, id);
    }
    audio.click();
    return;
  }
  const hotspot = hotspotAt(world.scene, world, x, y);
  if (hotspot) {
    audio.click();
    world.pending = { id: hotspot.id, item: world.inv.selected };
    world.player.tx = hotspot.sx;
    world.player.dir = hotspot.sx >= world.player.x ? 1 : -1;
    world.player.walking = true;
    if (Math.abs(hotspot.sx - world.player.x) < 8) {
      world.player.x = hotspot.sx;
      world.player.walking = false;
      runPending(world, audio);
    }
    return;
  }
  // The bare floor: walk there (and drop whatever was planned).
  if (y > floorY(world) - 90) {
    world.pending = null;
    world.player.tx = Math.max(60, Math.min(VIEW_W - 60, x));
    world.player.dir = world.player.tx >= world.player.x ? 1 : -1;
    world.player.walking = true;
  }
}

/** One fixed step of the game, driven by main.js sixty times a second. */
export function updateWorld(world, dt, input, audio) {
  world.time += dt;
  let key;
  while ((key = input.takeKey())) handleKey(world, key, audio);

  if (world.screen === SCREEN_TITLE || world.screen === SCREEN_WIN || world.screen === SCREEN_MIDNIGHT) {
    let click;
    while ((click = input.takeClick())) handleClick(world, click, audio);
    return;
  }
  if (world.screen === SCREEN_PAUSED) {
    let click;
    while ((click = input.takeClick())) handleClick(world, click, audio);
    return;
  }

  // Playing.
  world.pointer.x = input.pointer.x;
  world.pointer.y = input.pointer.y;
  world.pointer.inside = input.pointer.inside;

  // The clock to midnight: one game-minute per MINUTE_SECONDS of play.
  world.minuteClock += dt;
  while (world.minuteClock >= MINUTE_SECONDS) {
    world.minuteClock -= MINUTE_SECONDS;
    world.minutesLeft -= 1;
    if (world.minutesLeft <= 0) {
      world.minutesLeft = 0;
      strikeMidnight(world, audio);
      return;
    }
  }
  // The tick-tock, one beat a second, alternating high and low.
  world.tickTimer += dt;
  if (world.tickTimer >= 1) {
    world.tickTimer -= 1;
    world.tickHigh = !world.tickHigh;
    audio.tickTock(world.tickHigh);
  }

  updateDialogue(world.dialogue, dt);

  // Walking: move toward the target, then run what was planned on arrival.
  const p = world.player;
  if (p.walking) {
    const dx = p.tx - p.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      p.x = p.tx;
      p.walking = false;
      runPending(world, audio);
    } else {
      p.x += Math.sign(dx) * step;
      p.dir = Math.sign(dx);
      p.walkPhase += dt * 11;
      p.stepTimer += dt;
      if (p.stepTimer > 0.34) {
        p.stepTimer = 0;
        audio.step();
      }
    }
  }

  // Hover: the hotspot under the pointer, if any (not while talking or dialling).
  if (world.pointer.inside && !world.dialogue.active && !world.keypad) {
    const h = hotspotAt(world.scene, world, world.pointer.x, world.pointer.y);
    world.hover = h ? { id: h.id, x: world.pointer.x, y: world.pointer.y } : null;
  } else {
    world.hover = null;
  }

  let click;
  while ((click = input.takeClick())) handleClick(world, click, audio);

  // A line queued to follow the one that just closed (Tick answering Wren).
  if (!world.dialogue.active && world.afterDialogue) {
    const next = world.afterDialogue;
    world.afterDialogue = null;
    sayDialogue(world.dialogue, next.speaker, next.lines);
  }
}
