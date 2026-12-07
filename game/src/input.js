// Input: mouse and keyboard on the canvas. A click walks Wren to the point and then
// acts; a click while walking retargets; right-click or Esc cancels the selected item;
// M mutes, H shows help, R restarts after winning. The canvas reports its own size so
// clicks map from CSS pixels to the 1280x800 game coordinates.
import { CANVAS_HEIGHT, CANVAS_WIDTH, INVENTORY_BAR } from './config.js';
import { advanceDialogue, dialogueOpen } from './dialogue.js';
import { cancelSelection, clickHotspot, clickInventory, hotspotAt, resetWorld, walkTo } from './world.js';

export const ACTION_NONE = 0;

/** Fresh input state: hover position, the verb the cursor shows, help visibility. */
export function createInput(canvas) {
  return {
    canvas,
    mouseX: -1,
    mouseY: -1,
    hoverHotspot: null,
    hoverItem: null,
    hoverVerb: 'Walk',
    helpOpen: false,
  };
}

/** Canvas point (x, y) in game coordinates from a pointer event. */
export function eventPoint(input, event) {
  const rect = input.canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
  const y = ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
  return { x, y };
}

/** The inventory slot at game point (x, y), or null. Slots are laid left to right from
 * x=150, each 150 px wide with a 138 px clickable face. */
export function inventorySlotAt(world, x, y) {
  if (y < INVENTORY_BAR.y || y >= INVENTORY_BAR.y + INVENTORY_BAR.h) return null;
  if (x < 150) return null;
  const index = Math.floor((x - 150) / 150);
  if (index < 0 || index >= world.state.inventory.length) return null;
  if (x >= 150 + index * 150 + 138) return null;
  return world.state.inventory[index];
}

/** Refresh the hover state: which hotspot or item the mouse is over, and its verb. */
export function updateHover(input, world, x, y) {
  input.mouseX = x;
  input.mouseY = y;
  const item = inventorySlotAt(world, x, y);
  input.hoverItem = item;
  const hotspot = hotspotAt(x, y);
  input.hoverHotspot = hotspot;
  if (item !== null) input.hoverVerb = world.state.selected === item ? 'Cancel' : 'Select';
  else if (hotspot !== null) {
    if (world.state.selected !== null) input.hoverVerb = 'Use';
    else if (hotspot.id === 'gull') input.hoverVerb = 'Talk';
    else if (hotspot.id === 'workbench' && !world.state.flags.oilCanTaken) input.hoverVerb = 'Take';
    else if (hotspot.id === 'portrait' && !world.state.flags.keyTaken) input.hoverVerb = 'Take';
    else if (hotspot.id === 'nest' && world.state.flags.fedCaptain && !world.state.flags.lureTaken) input.hoverVerb = 'Take';
    else input.hoverVerb = hotspot.verb;
  } else input.hoverVerb = 'Walk';
}

/** Handle a left click at game point (x, y). Returns what happened, for tests. */
export function handleClick(input, world, dialogue, x, y, onSound) {
  // While a line is on screen, any click reads it: show it whole, then move on.
  // Nothing else answers until the dialogue is dismissed, so a click can never act
  // on a hotspot by accident while Wren is still talking. This runs before the
  // won check, so the win lines can still be read after the lamp is lit.
  if (dialogueOpen(world)) {
    advanceDialogue(dialogue, world);
    return 'dialogue';
  }
  if (world.state.won) return 'won';
  const item = inventorySlotAt(world, x, y);
  if (item !== null) {
    const result = clickInventory(world, item);
    if (onSound) onSound('click');
    return result;
  }
  const hotspot = hotspotAt(x, y);
  if (hotspot !== null) {
    const result = clickHotspot(world, hotspot.id);
    if (onSound) onSound('click');
    return result;
  }
  // A click on empty floor: walk there.
  world.state.clicks += 1;
  walkTo(world, x, null);
  return 'walk';
}

/** Handle a right click: cancel the selected item. */
export function handleRightClick(input, world) {
  cancelSelection(world);
  return 'cancelled';
}

/**
 * Handle a key: M mute, H help, R restart after winning, Escape cancel. Returns the
 * action name, or null when the key does nothing here.
 */
export function handleKey(input, world, dialogue, key) {
  if (key === 'm' || key === 'M') return 'mute';
  if (key === 'h' || key === 'H') {
    input.helpOpen = !input.helpOpen;
    return 'help';
  }
  if (key === 'Escape') {
    cancelSelection(world);
    input.helpOpen = false;
    return 'cancel';
  }
  if ((key === 'r' || key === 'R') && world.state.won) {
    resetWorld(world);
    return 'restart';
  }
  if (key === ' ' || key === 'Enter') {
    if (dialogueOpen(world)) {
      advanceDialogue(dialogue, world);
      return 'dialogue';
    }
  }
  return null;
}

/** The verb the custom cursor shows right now. */
export function cursorVerb(input) {
  return input.hoverVerb;
}

/** The label of the hovered hotspot, or null. */
export function hoverLabel(input) {
  return input.hoverHotspot === null ? null : input.hoverHotspot.label;
}
