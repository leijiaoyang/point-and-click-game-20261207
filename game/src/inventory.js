// The inventory: what Wren carries, what is selected, and where the strip sits.
// The strip is drawn by render.js and hit-tested by world.js, both from STRIP here,
// so the two can never disagree about where a slot is.
import { ITEMS } from './config.js';

/** The inventory strip: six slots along the bottom of the screen. */
export const STRIP = { x: 24, y: 706, slot: 78, gap: 10, slots: 6 };

/** A fresh, empty inventory. `selected` is the id of the item in hand, or null. */
export function createInventory() {
  return { items: [], selected: null };
}

/** Carry an item (once); returns true when it was newly added. */
export function invAdd(inv, id) {
  if (inv.items.includes(id)) return false;
  inv.items.push(id);
  return true;
}

/** True when the inventory holds the item. */
export function invHas(inv, id) {
  return inv.items.includes(id);
}

/** Drop an item; it is deselected too when it was the one in hand. */
export function invRemove(inv, id) {
  inv.items = inv.items.filter((i) => i !== id);
  if (inv.selected === id) inv.selected = null;
}

/** Tap a slot's item: pick it up, or put it back when it is already in hand. */
export function invToggle(inv, id) {
  inv.selected = inv.selected === id ? null : id;
}

/** The screen rectangle of slot i (0-based). */
export function slotRect(i) {
  return {
    x: STRIP.x + i * (STRIP.slot + STRIP.gap),
    y: STRIP.y,
    w: STRIP.slot,
    h: STRIP.slot,
  };
}

/** Which slot a point falls in, or -1 when it falls in none. */
export function slotAt(x, y) {
  for (let i = 0; i < STRIP.slots; i++) {
    const r = slotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** The display name of an item id. */
export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
