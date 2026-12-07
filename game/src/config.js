// Fixed constants for The Keeper's Last Light: canvas size, floor line, hotspot geometry,
// item definitions and the walk speed. Nothing here changes at run time.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;
export const FLOOR_Y = 600;
export const WALK_SPEED = 240;
export const SEED = 1;
export const STEP = 1 / 60;

/** Hotspot ids, in hit-test order (the lamp is checked before the window behind it). */
export const HOTSPOTS = [
  { id: 'lamp', label: 'Great Lamp', x: 545, y: 300, w: 190, h: 280, walkX: 640, verb: 'Look' },
  { id: 'workbench', label: 'Workbench', x: 960, y: 470, w: 220, h: 130, walkX: 1050, verb: 'Take' },
  { id: 'chest', label: 'Sea-chest', x: 120, y: 510, w: 210, h: 110, walkX: 225, verb: 'Look' },
  { id: 'portrait', label: 'Portrait', x: 150, y: 150, w: 140, h: 150, walkX: 220, verb: 'Look' },
  { id: 'window', label: 'Storm Window', x: 500, y: 110, w: 280, h: 280, walkX: 640, verb: 'Look' },
  { id: 'gull', label: 'Captain the Gull', x: 840, y: 350, w: 120, h: 110, walkX: 880, verb: 'Talk' },
  { id: 'nest', label: "Gull's Nest", x: 820, y: 440, w: 150, h: 50, walkX: 880, verb: 'Take' },
];

/** Items the player can carry. `icon` names the procedural drawing in render.js. */
export const ITEMS = {
  lantern: { id: 'lantern', name: 'Pocket Lantern', desc: 'Lentera saku Wren. Cahayanya kecil tapi setia.', icon: 'lantern' },
  logbook: { id: 'logbook', name: "Keeper's Logbook", desc: 'Catatan penjaga lama. Ada petunjuk di dalamnya.', icon: 'logbook' },
  oilcan: { id: 'oilcan', name: 'Oil Can', desc: 'Kaleng minyak lampu. Berat dan penuh.', icon: 'oilcan' },
  key: { id: 'key', name: 'Brass Key', desc: 'Kunci kuningan kecil.', icon: 'key' },
  flint: { id: 'flint', name: 'Flint Striker', desc: 'Batu api dan baja. Satu percikan cukup.', icon: 'flint' },
  wick: { id: 'wick', name: 'Lamp Wick', desc: 'Sumbu baru, masih bersih.', icon: 'wick' },
  sardine: { id: 'sardine', name: 'Sardine Tin', desc: 'Kaleng sarden. Bau amis yang menggoda camar.', icon: 'sardine' },
  button: { id: 'button', name: 'Lucky Button', desc: 'Kancing keberuntungan dari Captain.', icon: 'button' },
  lure: { id: 'lure', name: 'Fishing Lure', desc: 'Umpan berkilau. Captain menjaganya baik-baik.', icon: 'lure' },
};

/** Items Wren starts with. */
export const STARTING_ITEMS = ['lantern', 'logbook'];

/** Where the inventory strip and dialogue box sit (canvas coordinates). */
export const INVENTORY_BAR = { x: 0, y: 736, w: 1280, h: 64 };
export const DIALOGUE_BOX = { x: 40, y: 606, w: 1200, h: 120 };
