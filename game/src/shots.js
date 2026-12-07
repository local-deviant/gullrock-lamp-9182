// The screenshot scenes behind ?shot=start|puzzle|dialogue|win. Each one plays the real
// rules forward from a fresh world — the same actNow/useItemNow calls the game uses —
// then freezes the clock at a fixed time, so the frame is what real play looks like and
// the same seed always gives the same frame.
import { say, actNow, createWorld, resetWorld, teleport, useItemNow } from './world.js';
import { showFullLine } from './dialogue.js';

/** Fixed clock per shot, so rain, lightning and glints freeze identically every run. */
const SHOT_TIMES = { start: 2.0, puzzle: 5.0, dialogue: 8.0 };

/** Clear the dialogue queue, then say exactly the lines this shot shows. */
function setDialogue(world, dialogue, lines) {
  world.state.dialogue.length = 0;
  for (let i = 0; i < lines.length; i += 1) say(world, lines[i][0], lines[i][1]);
  dialogue.shown = 0;
  dialogue.done = false;
  showFullLine(dialogue, world);
}

/** Play the puzzle chain through step 6 (oil, key, chest, wick, shutter closed). */
function playChain(world) {
  teleport(world, 1050);
  actNow(world, 'workbench');
  teleport(world, 640);
  useItemNow(world, 'oilcan', 'lamp');
  teleport(world, 220);
  actNow(world, 'portrait');
  teleport(world, 225);
  actNow(world, 'chest');
  teleport(world, 640);
  useItemNow(world, 'wick', 'lamp');
  teleport(world, 640);
  actNow(world, 'window');
}

/**
 * Set `world` to the named scene (start, puzzle, dialogue or win; any other name is
 * start). The world is reset first, so every shot starts from the same fresh state.
 */
export function stageShot(name, world, dialogue) {
  resetWorld(world);
  if (name === 'puzzle') {
    playChain(world);
    world.state.selected = 'flint';
    teleport(world, 560);
    world.state.facing = 1;
    world.state.time = SHOT_TIMES.puzzle;
    setDialogue(world, dialogue, [
      ['Wren', 'Minyak terisi, sumbu terpasang, penutup tertutup. Satu percikan lagi…'],
    ]);
    return;
  }
  if (name === 'dialogue') {
    playChain(world);
    teleport(world, 880);
    useItemNow(world, 'sardine', 'gull');
    world.state.dialogue.length = 0;
    actNow(world, 'gull');
    world.state.time = SHOT_TIMES.dialogue;
    dialogue.shown = 0;
    dialogue.done = false;
    showFullLine(dialogue, world);
    teleport(world, 880);
    world.state.facing = 1;
    return;
  }
  if (name === 'win') {
    playChain(world);
    teleport(world, 560);
    world.state.facing = 1;
    // A real playthrough takes about fourteen clicks and three minutes: stage the
    // win with those numbers, so the banner tells the story instead of zeroes.
    world.state.clicks = 14;
    world.state.time = 187;
    world.state.dialogue.length = 0;
    useItemNow(world, 'flint', 'lamp');
    // Once the lamp burns, Wren throws the shutter open so the light reaches the sea.
    world.state.flags.shutterClosed = false;
    dialogue.shown = 0;
    dialogue.done = false;
    showFullLine(dialogue, world);
    return;
  }
  teleport(world, 420);
  world.state.facing = 1;
  world.state.time = SHOT_TIMES.start;
  dialogue.shown = 0;
  dialogue.done = false;
  showFullLine(dialogue, world);
}
