// Dialogue: a queue of lines from one speaker, typed out letter by letter.
// Clicking (or Enter) finishes the line on screen, then steps to the next; when the
// last line is done the box closes and the game resumes.

/** A fresh, closed dialogue box. */
export function createDialogue() {
  return { active: false, speaker: '', lines: [], index: 0, shown: 0 };
}

/** Open the box with a speaker and one line, or a list of lines in order. */
export function sayDialogue(d, speaker, lines) {
  d.active = true;
  d.speaker = speaker;
  d.lines = Array.isArray(lines) ? lines : [lines];
  d.index = 0;
  d.shown = 0;
}

/** True when no dialogue is open. */
export function dialogueDone(d) {
  return !d.active;
}

/**
 * Advance the box one step: finish the line on screen, or step to the next line.
 * Returns true when the box has just closed.
 */
export function advanceDialogue(d) {
  if (!d.active) return true;
  const line = d.lines[d.index] ?? '';
  if (d.shown < line.length) {
    d.shown = line.length;
    return false;
  }
  d.index += 1;
  d.shown = 0;
  if (d.index >= d.lines.length) d.active = false;
  return !d.active;
}

/** Type the current line out, about 42 characters a second. */
export function updateDialogue(d, dt) {
  if (!d.active) return;
  const line = d.lines[d.index] ?? '';
  d.shown = Math.min(line.length, d.shown + dt * 42);
}

/** The part of the current line that has been typed so far. */
export function dialogueText(d) {
  const line = d.lines[d.index] ?? '';
  return line.slice(0, Math.floor(d.shown));
}

/** True while the current line is still being typed. */
export function dialogueTyping(d) {
  const line = d.lines[d.index] ?? '';
  return d.shown < line.length;
}
