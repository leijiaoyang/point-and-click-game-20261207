// The rooms and their hotspots: where a thing is, where Wren stands to use it, and
// whether it glints. The rectangles match the painted art in art.js; the order in
// each list is the hit-test order, so a small hotspot inside a big one comes first.
import { BELFRY_FLOOR_Y, FLOOR_Y } from './config.js';

/**
 * A hotspot: { id, label, x, y, w, h, sx, sparkle }.
 * (x, y, w, h) is the clickable rectangle; sx is where Wren stands on the floor
 * to use it; sparkle marks the hotspots that glint so the player can spot them.
 */
export const SCENES = {
  workshop: {
    name: 'The Workshop',
    floorY: FLOOR_Y,
    entryX: 620,
    hotspots: [
      { id: 'raven', label: 'Tick the raven', x: 812, y: 128, w: 72, h: 70, sx: 880, sparkle: true },
      { id: 'regulator', label: 'Regulator clock', x: 698, y: 190, w: 124, h: 330, sx: 820, sparkle: true },
      { id: 'shelf', label: 'Shelf of jars', x: 300, y: 236, w: 220, h: 76, sx: 410, sparkle: true },
      { id: 'wallclocks', label: 'Wall of clocks', x: 300, y: 86, w: 230, h: 112, sx: 420, sparkle: false },
      { id: 'workbench', label: 'Workbench', x: 240, y: 436, w: 300, h: 60, sx: 390, sparkle: false },
      { id: 'rug', label: 'Worn rug', x: 560, y: 600, w: 240, h: 74, sx: 680, sparkle: true },
      { id: 'window', label: 'Moonlit window', x: 52, y: 84, w: 190, h: 250, sx: 150, sparkle: false },
      { id: 'door-study', label: 'Door to the study', x: 1060, y: 300, w: 110, h: 348, sx: 1090, sparkle: false },
      { id: 'stairs', label: 'Stairs to the belfry', x: 1180, y: 330, w: 100, h: 180, sx: 1200, sparkle: false },
    ],
  },
  study: {
    name: 'The Study',
    floorY: FLOOR_Y,
    entryX: 1180,
    hotspots: [
      { id: 'safe', label: 'Wall safe', x: 1022, y: 196, w: 136, h: 144, sx: 1090, sparkle: true },
      { id: 'portrait', label: 'Portrait of Horace', x: 1012, y: 172, w: 156, h: 192, sx: 1090, sparkle: true },
      { id: 'drawer', label: 'Desk drawer', x: 560, y: 494, w: 160, h: 96, sx: 640, sparkle: true },
      { id: 'desk', label: 'Horace\u2019s desk', x: 470, y: 420, w: 340, h: 80, sx: 640, sparkle: false },
      { id: 'bookshelf', label: 'Bookshelf', x: 60, y: 90, w: 300, h: 420, sx: 210, sparkle: false },
      { id: 'gramophone', label: 'Gramophone', x: 864, y: 460, w: 122, h: 80, sx: 920, sparkle: false },
      { id: 'fireplace', label: 'Fireplace', x: 980, y: 380, w: 220, h: 268, sx: 1090, sparkle: false },
      { id: 'door-workshop', label: 'Door to the workshop', x: 1180, y: 300, w: 84, h: 348, sx: 1200, sparkle: false },
    ],
  },
  belfry: {
    name: 'The Belfry',
    floorY: BELFRY_FLOOR_Y,
    entryX: 110,
    hotspots: [
      { id: 'lever', label: 'Brass lever', x: 1010, y: 420, w: 60, h: 180, sx: 1010, sparkle: true },
      { id: 'greatclock', label: 'The Great Clock', x: 472, y: 150, w: 336, h: 460, sx: 640, sparkle: true },
      { id: 'rope', label: 'Bell rope', x: 160, y: 380, w: 40, h: 90, sx: 180, sparkle: false },
      { id: 'moon', label: 'Moon over the town', x: 990, y: 60, w: 140, h: 130, sx: 1060, sparkle: false },
      { id: 'stairs-down', label: 'Stairs down', x: 52, y: 440, w: 100, h: 140, sx: 110, sparkle: false },
    ],
  },
};

/** True when a hotspot is visible right now (the safe hides behind its portrait). */
export function hotspotVisible(world, hotspot) {
  if (hotspot.id === 'safe') return world.flags.portraitOpen;
  if (hotspot.id === 'portrait') return true;
  return true;
}

/**
 * The topmost hotspot under a point in a scene, or null. Hotspots later in the
 * list never win over an earlier one that also covers the point.
 */
export function hotspotAt(sceneId, world, x, y) {
  const scene = SCENES[sceneId];
  if (!scene) return null;
  for (const h of scene.hotspots) {
    if (!hotspotVisible(world, h)) continue;
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) return h;
  }
  return null;
}
