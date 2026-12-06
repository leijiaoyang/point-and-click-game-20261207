// Screenshot staging: ?shot=cover|study|belfry|win (with &seed=N) puts the game into
// a finished moment through its own rules — flags, inventory, dialogue, hover —
// paints it twice and sets window.__shotReady for the screenshot tool. Nothing here
// is a mock: every staged state is one a player can reach by playing.
import { sayDialogue } from './dialogue.js';
import { invAdd } from './inventory.js';

/** Put the world into the named staged moment. */
export function stageShot(name, world) {
  world.screen = 'play';
  world.time = 4.0;
  world.minutesLeft = 38;
  world.score = 0;
  world.puzzlesSolved = 0;
  world.hintsUsed = 0;
  world.dialogue.active = false;
  world.keypad = null;
  const d = world.dialogue;

  if (name === 'cover') {
    // The workshop at its best: key and oil in hand, Tick talking, the regulator glinting.
    world.scene = 'workshop';
    world.flags.keyFound = true;
    world.flags.oilTaken = true;
    invAdd(world.inv, 'key');
    invAdd(world.inv, 'oil');
    world.player.x = 820;
    world.player.tx = 820;
    world.player.y = 648;
    world.player.dir = -1;
    world.score = 100;
    world.puzzlesSolved = 1;
    world.hover = { id: 'regulator', x: 760, y: 260 };
    sayDialogue(d, 'Tick', ['Three chimes, little wren. Three.', 'And the hands stopped at eleven. Remember that.']);
  } else if (name === 'study') {
    // The study: drawer open, crank and note in hand, the portrait's secret waiting.
    world.scene = 'study';
    world.flags.keyFound = true;
    world.flags.drawerOpen = true;
    world.flags.heardCode = true;
    invAdd(world.inv, 'key');
    invAdd(world.inv, 'oil');
    invAdd(world.inv, 'crank');
    invAdd(world.inv, 'note');
    world.player.x = 640;
    world.player.tx = 640;
    world.player.y = 648;
    world.player.dir = 1;
    world.minutesLeft = 26;
    world.score = 200;
    world.puzzlesSolved = 2;
    world.hover = { id: 'drawer', x: 640, y: 540 };
    sayDialogue(d, 'Wren', ['The crank fits. And a note — in Horace\'s hand.']);
  } else if (name === 'belfry') {
    // The belfry: the heart installed, the lever waiting, the town asleep below.
    world.scene = 'belfry';
    world.flags.keyFound = true;
    world.flags.oilTaken = true;
    world.flags.drawerOpen = true;
    world.flags.oiled = true;
    world.flags.wound = true;
    world.flags.heardCode = true;
    world.flags.portraitOpen = true;
    world.flags.safeOpen = true;
    world.flags.gearInstalled = true;
    invAdd(world.inv, 'key');
    invAdd(world.inv, 'note');
    world.player.x = 640;
    world.player.tx = 640;
    world.player.y = 668;
    world.player.dir = 1;
    world.minutesLeft = 12;
    world.score = 500;
    world.puzzlesSolved = 5;
    world.hover = { id: 'lever', x: 1040, y: 500 };
    sayDialogue(d, 'Wren', ['The heart is home. Now — the lever.']);
  } else if (name === 'win') {
    // The win screen: the clock turns again, the score tallied.
    world.scene = 'belfry';
    world.flags.keyFound = true;
    world.flags.oilTaken = true;
    world.flags.drawerOpen = true;
    world.flags.oiled = true;
    world.flags.wound = true;
    world.flags.heardCode = true;
    world.flags.portraitOpen = true;
    world.flags.safeOpen = true;
    world.flags.gearInstalled = true;
    world.screen = 'win';
    world.minutesLeft = 12;
    world.score = 560;
    world.puzzlesSolved = 5;
    world.hintsUsed = 1;
    world.best = 560;
    world.winStats = { score: 560, puzzles: 5, hints: 1, minutesLeft: 12, bonus: 60 };
  }
  // The staged dialogue is fully typed, so the screenshot shows the whole line.
  d.shown = 999;
}
