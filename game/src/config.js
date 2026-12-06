// Tuning, palette, item and puzzle constants for The Clockmaker's Last Case.
// One file holds every number a designer would tune, so no other file hard-codes one.

/** Logical canvas size; the page scales it to the window. */
export const VIEW_W = 1280;
export const VIEW_H = 800;
/** Floor line the character walks on in the workshop and study. */
export const FLOOR_Y = 648;
/** Floor line in the belfry (the clock platform sits higher). */
export const BELFRY_FLOOR_Y = 668;
/** Walking speed in pixels per second. */
export const WALK_SPEED = 270;
/** The safe's code: three chimes, and eleven on the stopped dial. */
export const SAFE_CODE = '311';
/** Minutes from 11:15 PM to midnight; one game-minute per MINUTE_SECONDS of play. */
export const START_MINUTES = 45;
export const MINUTE_SECONDS = 10;
/** Points per solved puzzle; the time bonus at the win is minutesLeft * TIME_BONUS. */
export const PUZZLE_POINTS = 100;
export const TIME_BONUS = 5;
/** Score lost per hint from Tick. */
export const HINT_COST = 15;
/** localStorage key for the best score. */
export const BEST_KEY = 'clockmaker-last-case-best';

/** Warm workshop palette: brass, wood, lamplight, midnight blue. */
export const PALETTE = {
  woodDark: '#3a2417',
  wood: '#5a3a22',
  woodLight: '#7d5732',
  brass: '#c9a227',
  brassLight: '#e8c85a',
  cream: '#f5e6c8',
  ink: '#241a12',
  lampGlow: '#ffb85c',
  night: '#1b2a4a',
  nightDeep: '#101a30',
  teal: '#2f6f6a',
  rust: '#a44a24',
};

/** Every object the player can carry: name, blurb, and the colour its icon is drawn in. */
export const ITEMS = {
  key: { name: 'Brass Key', blurb: 'Small, warm, recently oiled. It fits the study desk drawer.', color: '#e8c85a' },
  oil: { name: 'Oil Can', blurb: 'Clock oil. One drop frees a century of rust.', color: '#7fa8c9' },
  crank: { name: 'Winding Crank', blurb: 'Heavy brass. It fits the regulator\'s winding square.', color: '#c9a227' },
  note: { name: 'Horace\'s Note', blurb: 'A note in Master Horace\'s hand. Click it to read.', color: '#f5e6c8' },
  gear: { name: 'Heart Gear', blurb: 'The missing heart of the Great Clock. It hums faintly.', color: '#e8c85a' },
};

/** The note found in the desk drawer, line by line. */
export const NOTE_LINES = [
  'Wren —',
  'If you are reading this, the Great Clock has stopped and I am gone to fetch its heart.',
  'Wind the regulator. Tick counts the chimes. The safe keeps what the clock hides.',
  'The code is the chimes, then the hour the clock stopped.',
  '— H.',
];
