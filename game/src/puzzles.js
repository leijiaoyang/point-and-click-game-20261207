// The puzzles: what happens when Wren reaches a hotspot, with or without an item
// in hand. Every effect is written here — dialogue, items, flags, score, sounds —
// and the world only applies the returned { go, win, keypad } afterwards, so this
// module never has to know how scenes change or how the game is won.
import { NOTE_LINES, PUZZLE_POINTS, SAFE_CODE } from './config.js';
import { sayDialogue } from './dialogue.js';
import { invAdd, invHas, invRemove } from './inventory.js';

/** Award one solved puzzle: points and a count the win screen shows. */
function awardPuzzle(world) {
  world.score += PUZZLE_POINTS;
  world.puzzlesSolved += 1;
}

/** Say something, then queue a second speaker to follow when the box closes. */
function sayThen(world, speaker, lines, nextSpeaker, nextLines) {
  sayDialogue(world.dialogue, speaker, lines);
  if (nextSpeaker) world.afterDialogue = { speaker: nextSpeaker, lines: nextLines };
}

/** Tick's talk: he remembers everything Wren has done, and says so. */
export function tickLines(world) {
  const f = world.flags;
  if (!f.keyFound) {
    return ['Tick', ['Caw. The master hid things where feet don\'t look.', 'Under, little wren. Under.']];
  }
  if (!f.drawerOpen) {
    return ['Tick', ['You found his key. The desk keeps his secrets —', 'the drawer, the drawer.']];
  }
  if (!f.wound) {
    return ['Tick', ['Crank in hand. The regulator drinks oil, then turns.', 'Oil first, then crank.']];
  }
  if (!f.safeOpen) {
    return ['Tick', ['Three chimes. Eleven on the dial. Three-one-one, little wren.', 'The safe knows it.']];
  }
  if (!f.gearInstalled) {
    return ['Tick', ['The heart! Take it up the stairs —', 'the Great Clock is waiting.']];
  }
  return ['Tick', ['Pull the lever, little wren.', 'Pull it and hear the town wake.']];
}

/** Tick's hint for the next unsolved step (H key): it costs score, so it stings a little. */
export function hintFor(world) {
  const f = world.flags;
  if (!f.keyFound) return 'Tick hops to the rug and pecks at its corner. Under, little wren. Under.';
  if (!f.drawerOpen) return 'Tick rattles the desk drawer with his beak. The brass key opens it — select the key, then click the drawer.';
  if (!f.oiled) return 'Tick pecks the shelf where the oil can sits. Rust drinks oil, little wren.';
  if (!f.wound) return 'Tick taps the regulator\'s winding square. Oil first, then the crank.';
  if (!f.safeOpen) return 'Tick croaks: three-one-one. The chimes, then the hour. Three-one-one.';
  if (!f.gearInstalled) return 'Tick flaps toward the stairs. Up, little wren. The Great Clock is waiting.';
  return 'Tick points his beak at the lever. Pull it. Pull it!';
}

/**
 * Run the interaction for a hotspot Wren has just reached. `itemId` is the item in
 * hand, or null. Returns { go, win, keypad } for the world to act on.
 */
export function interact(world, hotspotId, itemId, audio) {
  const f = world.flags;
  const wrong = (line) => {
    audio.error();
    sayDialogue(world.dialogue, 'Wren', [line]);
    return {};
  };

  switch (hotspotId) {
    // ---- The workshop ----
    case 'rug': {
      if (!f.keyFound) {
        f.keyFound = true;
        invAdd(world.inv, 'key');
        audio.pickup();
        awardPuzzle(world);
        sayDialogue(world.dialogue, 'Wren', [
          'The rug is loose at the corner. Something glints beneath it —',
          'a brass key! Small, warm, recently oiled.',
        ]);
        return {};
      }
      sayDialogue(world.dialogue, 'Wren', ['The rug hides nothing more. Just dust, and the smell of old clocks.']);
      return {};
    }
    case 'shelf': {
      if (!f.oilTaken) {
        f.oilTaken = true;
        invAdd(world.inv, 'oil');
        audio.pickup();
        sayDialogue(world.dialogue, 'Wren', ['An oil can, still half full. Horace oiled every clock in this town.']);
        return {};
      }
      sayDialogue(world.dialogue, 'Wren', ['Jars of gears and screws. Nothing else I need.']);
      return {};
    }
    case 'workbench': {
      sayDialogue(world.dialogue, 'Wren', [
        'Gears, springs, a half-finished cuckoo. And a tray with one gear-shaped gap —',
        'the size of a heart.',
      ]);
      return {};
    }
    case 'wallclocks': {
      sayDialogue(world.dialogue, 'Wren', ['Every clock on the wall stopped at 11:47. Whatever stopped the Great Clock stopped them all.']);
      return {};
    }
    case 'window': {
      sayDialogue(world.dialogue, 'Wren', ['The town sleeps under the moon. Every window dark — every clock stopped. They are all waiting on me.']);
      return {};
    }
    case 'regulator': {
      if (itemId === 'oil' && !f.oiled) {
        f.oiled = true;
        audio.pickup();
        sayDialogue(world.dialogue, 'Wren', ['One drop... there. The rust gives way. The winding square turns freely now.']);
        return {};
      }
      if (itemId === 'crank' && !f.oiled) {
        return wrong('The crank won\'t turn — the square is rusted fast. This clock needs oil first.');
      }
      if (itemId === 'crank' && f.oiled && !f.wound) {
        f.wound = true;
        f.heardCode = true;
        awardPuzzle(world);
        audio.chime(3);
        sayThen(world, 'Wren',
          ['It takes... it takes! The pendulum swings — the regulator ticks again!'],
          'Tick',
          ['Three chimes, little wren. Three.', 'And the hands stopped at eleven. Remember that.']);
        return {};
      }
      if (itemId) return wrong('That doesn\'t fit the regulator.');
      if (f.wound) {
        sayDialogue(world.dialogue, 'Wren', ['The regulator ticks again, steady as a heartbeat. Three chimes, right on cue.']);
      } else if (f.oiled) {
        sayDialogue(world.dialogue, 'Wren', ['The regulator is oiled and ready. It wants its crank.']);
      } else {
        sayDialogue(world.dialogue, 'Wren', ['The regulator. Stopped at 11:47, its pendulum still. The winding square is rusted shut — it needs oil first.']);
      }
      return {};
    }
    case 'raven': {
      const [speaker, lines] = tickLines(world);
      audio.click();
      sayDialogue(world.dialogue, speaker, lines);
      return {};
    }
    case 'door-study': {
      audio.drawer();
      return { go: 'study' };
    }
    case 'stairs': {
      audio.step();
      return { go: 'belfry' };
    }

    // ---- The study ----
    case 'desk': {
      sayDialogue(world.dialogue, 'Wren', ['Horace\'s desk. Ink, papers, a drawer that sticks. The lamp still smells of green glass and late nights.']);
      return {};
    }
    case 'drawer': {
      if (!f.drawerOpen) {
        if (itemId === 'key') {
          f.drawerOpen = true;
          invAdd(world.inv, 'crank');
          invAdd(world.inv, 'note');
          audio.drawer();
          awardPuzzle(world);
          sayDialogue(world.dialogue, 'Wren', [
            'The drawer gives way. A winding crank —',
            'and a note, in Horace\'s hand.',
          ]);
          return {};
        }
        if (invHas(world.inv, 'key')) {
          return wrong('Locked. I have the key — I should select it first, then click the drawer.');
        }
        return wrong('Locked. The keyhole is small and brass. A key like the one under the rug would fit.');
      }
      sayDialogue(world.dialogue, 'Wren', ['The drawer is empty now. Just the smell of cedar and old paper.']);
      return {};
    }
    case 'portrait': {
      if (!f.portraitOpen) {
        f.portraitOpen = true;
        audio.thud();
        sayDialogue(world.dialogue, 'Wren', ['The portrait swings aside on a hidden hinge — a safe, set into the wall.']);
        return {};
      }
      sayDialogue(world.dialogue, 'Wren', ['Horace glares down at me. Behind him, the safe waits.']);
      return {};
    }
    case 'safe': {
      if (!f.portraitOpen) {
        sayDialogue(world.dialogue, 'Wren', ['A portrait hangs here. It looks... loose at one corner.']);
        return {};
      }
      if (f.safeOpen) {
        sayDialogue(world.dialogue, 'Wren', ['The safe stands open. Its heart is gone — up the stairs with it.']);
        return {};
      }
      if (!f.heardCode) {
        sayDialogue(world.dialogue, 'Wren', [
          'A safe, with a three-digit dial. The code is the chimes, then the hour the clock stopped —',
          'but I haven\'t heard the chimes yet. The regulator must be wound first.',
        ]);
        return {};
      }
      return { keypad: true };
    }
    case 'bookshelf': {
      sayDialogue(world.dialogue, 'Wren', [
        'Horace\'s library: "On Escapements", "The Care of Turret Clocks",',
        'and one very chewed copy of "Mice: A Field Guide". Tick\'s doing, no doubt.',
      ]);
      return {};
    }
    case 'gramophone': {
      audio.success();
      sayDialogue(world.dialogue, 'Wren', ['The gramophone crackles to life — a waltz, thin and brave, for an empty room.']);
      return {};
    }
    case 'fireplace': {
      sayDialogue(world.dialogue, 'Wren', ['Cold ashes. Horace banked this fire the night he left — three days ago, by the dust.']);
      return {};
    }
    case 'door-workshop': {
      audio.drawer();
      return { go: 'workshop' };
    }

    // ---- The belfry ----
    case 'greatclock': {
      if (f.gearInstalled) {
        sayDialogue(world.dialogue, 'Wren', ['The heart turns, slow and sure. The hands tremble. One pull of the lever and the town wakes.']);
        return {};
      }
      if (itemId === 'gear') {
        f.gearInstalled = true;
        invRemove(world.inv, 'gear');
        audio.success();
        awardPuzzle(world);
        sayDialogue(world.dialogue, 'Wren', [
          'The Heart Gear slots home with a click that runs up my spine.',
          'The clock shudders — it wants to run.',
        ]);
        return {};
      }
      if (itemId) return wrong('That doesn\'t belong in the Great Clock.');
      sayDialogue(world.dialogue, 'Wren', [
        'The Great Clock. Its face is dark, its hands frozen at 11:47.',
        'Below, an open panel — a gear-shaped hollow where its heart should be.',
      ]);
      return {};
    }
    case 'lever': {
      if (!f.gearInstalled) {
        return wrong('The lever is locked fast. The clock has no heart — nothing to wake.');
      }
      return { win: true };
    }
    case 'rope': {
      sayDialogue(world.dialogue, 'Wren', ['The bell rope. The bell above is silent — it only rings when the clock runs.']);
      return {};
    }
    case 'moon': {
      sayDialogue(world.dialogue, 'Wren', ['The whole town below, dark and waiting. Every clock stopped at 11:47.']);
      return {};
    }
    case 'stairs-down': {
      audio.step();
      return { go: 'workshop' };
    }
    default: {
      return {};
    }
  }
}

/**
 * Try the safe's code. Returns true when the safe opens.
 * Called by the world when the player presses Enter on the keypad.
 */
export function trySafeCode(world, digits, audio) {
  const f = world.flags;
  if (digits === SAFE_CODE) {
    f.safeOpen = true;
    world.keypad = null;
    invAdd(world.inv, 'gear');
    audio.success();
    awardPuzzle(world);
    sayDialogue(world.dialogue, 'Wren', [
      'The safe clicks open. Inside, wrapped in oilcloth —',
      'the Heart Gear. The missing heart of the Great Clock.',
    ]);
    return true;
  }
  audio.error();
  sayDialogue(world.dialogue, 'Wren', ['Wrong. The dial spins back. Three digits: the chimes, then the hour.']);
  return false;
}

/** The note's text, for the dialogue box when Wren reads it. */
export function noteText() {
  return NOTE_LINES;
}
