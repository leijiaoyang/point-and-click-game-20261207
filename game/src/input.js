// Pointer and keyboard input, translated into the game's 1280x800 logical space.
// The canvas is scaled by CSS to fill the window, so every client coordinate is
// mapped back through the canvas box before the world ever sees it.
import { VIEW_H, VIEW_W } from './config.js';

/** Wire the canvas and window; the world drains the queues once a frame. */
export function createInput(canvas) {
  const pointer = { x: 0, y: 0, inside: false };
  const clicks = []; // {x, y, button} in logical space, oldest first
  const keys = []; // key strings, oldest first

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    return {
      x: (clientX - rect.left) * (VIEW_W / w),
      y: (clientY - rect.top) * (VIEW_H / h),
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    clicks.push({ x: p.x, y: p.y, button: e.button });
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
    keys.push(e.key);
  });

  return {
    pointer,
    clicks,
    keys,
    takeClick() { return clicks.shift(); },
    takeKey() { return keys.shift(); },
  };
}
