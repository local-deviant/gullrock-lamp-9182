// The inventory: a plain list of item ids with a selected one. Pure functions over the
// world's state, so the logic tests can drive them without a browser.
import { ITEMS, STARTING_ITEMS } from './config.js';

/** The starting inventory: Wren's lantern and the keeper's logbook. */
export function createInventory() {
  return STARTING_ITEMS.slice();
}

/** The item definition for an id, or null when it is not an item. */
export function itemDef(id) {
  return Object.prototype.hasOwnProperty.call(ITEMS, id) ? ITEMS[id] : null;
}

/** True when `inventory` holds `id`. */
export function hasItem(inventory, id) {
  return inventory.indexOf(id) !== -1;
}

/** Add `id` to `inventory` when it is not already there. */
export function addItem(inventory, id) {
  if (!hasItem(inventory, id)) inventory.push(id);
  return inventory;
}

/** Remove `id` from `inventory` when it is there. */
export function removeItem(inventory, id) {
  const at = inventory.indexOf(id);
  if (at !== -1) inventory.splice(at, 1);
  return inventory;
}
