// Dialogue: a queue of {speaker, text} lines on the world, with a fast typewriter.
// Clicking shows the whole line at once, clicking again moves to the next line, so the
// player never waits. Pure logic over the world's queue; the renderer only reads it.
export const TYPEWRITER_CHARS_PER_SECOND = 90;

/** Fresh typewriter state for one dialogue line. */
export function createDialogue() {
  return { shown: 0, done: false };
}

/** The line currently on screen, or null when the queue is empty. */
export function currentLine(world) {
  return world.state.dialogue.length > 0 ? world.state.dialogue[0] : null;
}

/** True when a dialogue line is waiting to be read. */
export function dialogueOpen(world) {
  return world.state.dialogue.length > 0;
}

/** Advance the typewriter by `dt` seconds; returns true when the line just finished. */
export function tickDialogue(dialogue, world, dt) {
  const line = currentLine(world);
  if (line === null) return false;
  if (dialogue.done) return false;
  dialogue.shown += TYPEWRITER_CHARS_PER_SECOND * dt;
  if (dialogue.shown >= line.text.length) {
    dialogue.shown = line.text.length;
    dialogue.done = true;
    return true;
  }
  return false;
}

/** Show the current line in full at once (a click while it is still typing). */
export function showFullLine(dialogue, world) {
  const line = currentLine(world);
  if (line === null) return;
  dialogue.shown = line.text.length;
  dialogue.done = true;
}

/**
 * A click on the dialogue box: finish the typing line, or move to the next line.
 * Returns 'typing' when it only finished the line, 'next' when it advanced, 'closed'
 * when the last line was dismissed.
 */
export function advanceDialogue(dialogue, world) {
  const line = currentLine(world);
  if (line === null) return 'closed';
  if (!dialogue.done) {
    showFullLine(dialogue, world);
    return 'typing';
  }
  world.state.dialogue.shift();
  dialogue.shown = 0;
  dialogue.done = false;
  return world.state.dialogue.length === 0 ? 'closed' : 'next';
}

/** The text of the current line up to the typewriter's position. */
export function visibleText(dialogue, world) {
  const line = currentLine(world);
  if (line === null) return '';
  return line.text.slice(0, Math.floor(dialogue.shown));
}
