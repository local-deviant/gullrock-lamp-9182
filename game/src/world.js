// The world: every rule of The Keeper's Last Light, with no DOM and no browser in it,
// so the logic tests can drive a full playthrough in Node. The renderer and the input
// handler only read this state and call these actions.
//
// The puzzle chain, each step with a story reason:
//   1. Examine the Great Lamp: cold, no oil, no wick, no spark.
//   2. Take the Oil Can from the workbench, use it on the Lamp: oil filled.
//   3. Read the Logbook: the key hides behind the Portrait, the flint is in the Sea-chest,
//      and the Captain guards shiny things — feed him.
//   4. Slide the Portrait, take the Brass Key, open the Sea-chest: Flint Striker, Wick,
//      Sardine Tin.
//   5. Fit the Wick to the Lamp.
//   6. Close the storm shutter on the Window, or the wind kills the spark.
//   7. (Optional) Give the Sardine Tin to Captain: he steps aside, gives a Lucky Button
//      and a hint. Grabbing his Fishing Lure first earns a peck and a scolding he remembers.
//   8. Strike the Flint on the Lamp (oil + wick + shutter closed): the light is lit, dawn
//      breaks, the ship answers, WIN.
import { CANVAS_WIDTH, FLOOR_Y, HOTSPOTS, SEED, WALK_SPEED } from './config.js';
import { addItem, createInventory, hasItem, removeItem } from './inventory.js';

export const EVENT_LIT = 1;

/** A fresh world, ready for a new game. */
export function createWorld(seed) {
  const world = {
    seed: seed === undefined ? SEED : seed,
    state: freshState(),
  };
  say(world, 'Wren', 'Badai terburuk tahun ini, dan lampunya padam tepat saat kapal itu mendekat.');
  say(world, 'Wren', 'Aku harus menyalakan lagi Great Lamp sebelum fajar. Mulai dari memeriksa lampunya.');
  return world;
}

/** The starting state of a game, before the opening lines are said. */
function freshState() {
  return {
    time: 0,
    clicks: 0,
    wrenX: CANVAS_WIDTH / 2,
    targetX: null,
    facing: -1,
    bob: 0,
    walking: false,
    pending: null,
    flags: {
      oil: false,
      wick: false,
      shutterClosed: false,
      chestOpen: false,
      keyTaken: false,
      oilCanTaken: false,
      flintTaken: false,
      wickTaken: false,
      sardineTaken: false,
      fedCaptain: false,
      gullScolded: false,
      lureTaken: false,
      buttonTaken: false,
      lampLit: false,
      logbookRead: false,
    },
    inventory: createInventory(),
    selected: null,
    dialogue: [],
    said: [],
    won: false,
    winClicks: 0,
    winSeconds: 0,
    helpOpen: false,
    muted: false,
    lastSound: null,
  };
}

/** Reset the world to a fresh game (R after winning, or a new run). */
export function resetWorld(world) {
  world.state = freshState();
  say(world, 'Wren', 'Badai terburuk tahun ini, dan lampunya padam tepat saat kapal itu mendekat.');
  say(world, 'Wren', 'Aku harus menyalakan lagi Great Lamp sebelum fajar. Mulai dari memeriksa lampunya.');
}

/** Queue a dialogue line and remember it in the full log. */
export function say(world, speaker, text) {
  const line = { speaker, text };
  world.state.dialogue.push(line);
  world.state.said.push(line);
}

/** The hotspot at canvas point (x, y), or null. Checked in HOTSPOTS order. */
export function hotspotAt(x, y) {
  for (let i = 0; i < HOTSPOTS.length; i += 1) {
    const h = HOTSPOTS[i];
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) return h;
  }
  return null;
}

/** The hotspot definition for an id, or null. */
export function hotspotById(id) {
  for (let i = 0; i < HOTSPOTS.length; i += 1) {
    if (HOTSPOTS[i].id === id) return HOTSPOTS[i];
  }
  return null;
}

/** Move Wren instantly (shots and tests); the real game walks. */
export function teleport(world, x) {
  world.state.wrenX = Math.max(90, Math.min(CANVAS_WIDTH - 90, x));
  world.state.targetX = null;
  world.state.walking = false;
}

/** Walk toward `x`; when Wren arrives, run `pending` (an action or null). */
export function walkTo(world, x, pending) {
  const state = world.state;
  state.targetX = Math.max(90, Math.min(CANVAS_WIDTH - 90, x));
  state.pending = pending === undefined ? null : pending;
}

/** Advance the world by `dt` seconds: walking, bobbing, and the game clock. */
export function updateWorld(world, dt) {
  const state = world.state;
  if (!state.won) state.time += dt;
  if (state.targetX === null) {
    state.walking = false;
    return;
  }
  const distance = state.targetX - state.wrenX;
  const step = WALK_SPEED * dt;
  state.facing = distance < 0 ? -1 : 1;
  if (Math.abs(distance) <= step) {
    state.wrenX = state.targetX;
    state.targetX = null;
    state.walking = false;
    state.bob = 0;
    const pending = state.pending;
    state.pending = null;
    if (pending !== null) runPending(world, pending);
  } else {
    state.wrenX += distance > 0 ? step : -step;
    state.walking = true;
    state.bob += dt * 10;
  }
}

/** Run a pending action once Wren has walked to its hotspot. */
function runPending(world, pending) {
  if (pending.kind === 'act') actNow(world, pending.hotspot);
  else if (pending.kind === 'use') useItemNow(world, pending.item, pending.hotspot);
}

/**
 * A click on a hotspot: Wren walks there, then the default action runs. With an item
 * selected, the item is used on the hotspot instead. Returns the pending kind.
 */
export function clickHotspot(world, id) {
  const state = world.state;
  if (state.won) return 'won';
  state.clicks += 1;
  const hotspot = hotspotById(id);
  if (hotspot === null) return 'none';
  if (state.selected !== null) {
    const item = state.selected;
    state.selected = null;
    walkTo(world, hotspot.walkX, { kind: 'use', item, hotspot: id });
    return 'use';
  }
  walkTo(world, hotspot.walkX, { kind: 'act', hotspot: id });
  return 'act';
}

/** Select an inventory item (click again to cancel the selection). */
export function clickInventory(world, id) {
  const state = world.state;
  if (state.won) return 'won';
  if (!hasItem(state.inventory, id)) return 'none';
  state.clicks += 1;
  if (state.selected === id) {
    state.selected = null;
    return 'deselected';
  }
  state.selected = id;
  if (id === 'logbook') readLogbook(world);
  return 'selected';
}

/** Cancel the selected item (right-click or Esc). */
export function cancelSelection(world) {
  world.state.selected = null;
}

/** The default action for a hotspot, run the moment Wren reaches it. */
export function actNow(world, id) {
  const state = world.state;
  const flags = state.flags;
  if (id === 'lamp') {
    state.lastSound = 'click';
    if (flags.lampLit) {
      say(world, 'Wren', 'Lampunya menyala terang. Cahayanya menembus badai sampai ke kapal.');
    } else if (flags.oil && flags.wick && flags.shutterClosed) {
      say(world, 'Wren', 'Semuanya siap. Satu percikan lagi dan lampunya menyala.');
    } else if (flags.oil && flags.wick) {
      say(world, 'Wren', 'Minyak ada, sumbu ada. Tapi angin badai akan mematikan percikan apa pun — tutup dulu penutup jendelanya.');
    } else if (flags.oil) {
      say(world, 'Wren', 'Minyak sudah terisi. Sekarang butuh sumbu.');
    } else if (flags.wick) {
      say(world, 'Wren', 'Sumbunya terpasang, tapi tangkinya kering.');
    } else {
      say(world, 'Wren', 'Lampunya dingin. Tangkinya kosong, sumbunya hilang, dan tak ada percikan.');
    }
    return;
  }
  if (id === 'workbench') {
    if (!flags.oilCanTaken) {
      flags.oilCanTaken = true;
      addItem(state.inventory, 'oilcan');
      state.lastSound = 'pickup';
      say(world, 'Wren', 'Kaleng minyak. Masih penuh — syukurlah.');
    } else {
      say(world, 'Wren', 'Perkakas penjaga: kunci inggris, kain lap, dan debu.');
    }
    return;
  }
  if (id === 'chest') {
    if (flags.chestOpen) {
      say(world, 'Wren', 'Petinya sudah kosong. Hanya bau garam dan minyak.');
      return;
    }
    if (!hasItem(state.inventory, 'key')) {
      state.lastSound = 'locked';
      say(world, 'Wren', 'Terkunci. Gembok kuningan ini butuh kunci yang pas.');
      return;
    }
    flags.chestOpen = true;
    flags.flintTaken = true;
    flags.wickTaken = true;
    flags.sardineTaken = true;
    addItem(state.inventory, 'flint');
    addItem(state.inventory, 'wick');
    addItem(state.inventory, 'sardine');
    state.lastSound = 'pickup';
    say(world, 'Wren', 'Kuncinya cocok! Di dalam peti: Flint Striker, sumbu baru, dan kaleng sarden.');
    return;
  }
  if (id === 'portrait') {
    if (!flags.keyTaken) {
      flags.keyTaken = true;
      addItem(state.inventory, 'key');
      state.lastSound = 'pickup';
      say(world, 'Wren', 'Di balik potret ada ceruk kecil — dan kunci kuningan!');
    } else {
      say(world, 'Wren', 'Potret penjaga pertama Gullrock. Matanya seperti mengawasi.');
    }
    return;
  }
  if (id === 'window') {
    if (flags.shutterClosed) {
      flags.shutterClosed = false;
      state.lastSound = 'shutter';
      say(world, 'Wren', 'Wren membuka penutupnya. Angin badai langsung menerobos masuk.');
    } else {
      flags.shutterClosed = true;
      state.lastSound = 'shutter';
      say(world, 'Wren', 'Wren menutup penutup badai. Angin di luar meraung, tapi di sini tenang.');
    }
    return;
  }
  if (id === 'gull') {
    state.lastSound = 'squawk';
    if (flags.fedCaptain) {
      say(world, 'Captain', 'Kraa! Kraa! — dia mengangguk puas, lalu menoleh ke laut.');
      say(world, 'Captain', "'Kapal itu membawa surat dari daratan,' katanya. 'Nyalakan lampunya, Nak.'");
    } else if (flags.gullScolded) {
      say(world, 'Captain', "Kraa! — dia masih mendengus. Nadanya jelas: minta maaf dengan sarden.");
    } else {
      say(world, 'Captain', "Kraa. — dia menatapmu dengan satu mata tajam, seolah berkata: jangan sentuh barang berkilauku.");
    }
    return;
  }
  if (id === 'nest') {
    if (!flags.fedCaptain) {
      flags.gullScolded = true;
      state.lastSound = 'squawk';
      say(world, 'Captain', 'KRAA! — tanganmu mendekat dan dia mematuk! Barang berkilau itu miliknya!');
      say(world, 'Wren', 'Aduh! Baiklah, baiklah. Camar ini tidak main-main.');
      return;
    }
    if (!flags.lureTaken) {
      flags.lureTaken = true;
      addItem(state.inventory, 'lure');
      state.lastSound = 'pickup';
      say(world, 'Wren', 'Umpan berkilau itu akhirnya boleh kauambil. Captain pura-pura tidak melihat.');
    } else {
      say(world, 'Wren', 'Sarangnya kosong sekarang, hanya jerami dan sehelai bulu putih.');
    }
    return;
  }
}

/** Read the logbook: the hint that drives the whole puzzle chain. */
export function readLogbook(world) {
  const state = world.state;
  state.lastSound = 'page';
  if (!state.flags.logbookRead) {
    state.flags.logbookRead = true;
    say(world, 'Logbook', "'Kunci peti di balik potret. Flint di peti laut. Beri makan sang kapten — dia menjaga barang berkilau.'");
  } else {
    say(world, 'Logbook', "'Kunci peti di balik potret. Flint di peti laut. Beri makan sang kapten.' — begitu tulisannya.");
  }
}

/** Use an inventory item on a hotspot, the moment Wren reaches it. */
export function useItemNow(world, item, target) {
  const state = world.state;
  const flags = state.flags;
  if (item === 'logbook') {
    readLogbook(world);
    return;
  }
  if (item === 'lantern') {
    say(world, 'Wren', 'Cahaya lentera saku terlalu kecil untuk lampu sebesar ini.');
    return;
  }
  if (target === 'lamp') {
    if (item === 'oilcan') {
      if (flags.oil) {
        say(world, 'Wren', 'Tangkinya sudah penuh.');
        return;
      }
      flags.oil = true;
      removeItem(state.inventory, 'oilcan');
      state.lastSound = 'pour';
      say(world, 'Wren', 'Minyak dituang ke tangki. Sekarang butuh sumbu.');
      return;
    }
    if (item === 'wick') {
      if (flags.wick) {
        say(world, 'Wren', 'Sumbunya sudah terpasang.');
        return;
      }
      flags.wick = true;
      removeItem(state.inventory, 'wick');
      state.lastSound = 'pickup';
      say(world, 'Wren', 'Sumbu baru terpasang rapi di tempatnya.');
      return;
    }
    if (item === 'flint') {
      if (!flags.oil) {
        state.lastSound = 'spark';
        say(world, 'Wren', 'Lampunya kering — percikan takkan menyala.');
        return;
      }
      if (!flags.wick) {
        state.lastSound = 'spark';
        say(world, 'Wren', 'Tidak ada sumbu untuk dinyalakan. Percikan akan mati sia-sia.');
        return;
      }
      if (!flags.shutterClosed) {
        state.lastSound = 'spark';
        say(world, 'Wren', 'Percikan menyala — lalu padam tertiup angin badai. Tutup dulu penutup jendelanya!');
        return;
      }
      flags.lampLit = true;
      state.won = true;
      state.winClicks = state.clicks;
      state.winSeconds = Math.floor(state.time);
      state.lastSound = 'win';
      say(world, 'Wren', 'Percikan menangkap sumbu — api menjalar, kaca memanas, dan cahaya emas membanjiri ruangan!');
      say(world, 'Wren', 'Fajar menyingsing di Gullrock. Kapal itu melihat cahayamu — dan pulang dengan selamat.');
      return;
    }
    if (item === 'key') {
      say(world, 'Wren', 'Lampu ini tidak dikunci. Kunci ini untuk peti laut.');
      return;
    }
    if (item === 'sardine') {
      say(world, 'Wren', 'Sarden tidak membantu lampu menyala. Captain yang lapar mungkin suka.');
      return;
    }
    if (item === 'lure') {
      say(world, 'Wren', 'Umpan berkilau bukan bahan bakar lampu.');
      return;
    }
    if (item === 'button') {
      say(world, 'Wren', 'Kancing keberuntungan tidak menyalakan lampu. Tapi siapa tahu — mungkin membawa hoki.');
      return;
    }
    say(world, 'Wren', 'Itu tidak berhasil di sini.');
    return;
  }
  if (target === 'chest') {
    if (item === 'key') {
      actNow(world, 'chest');
      return;
    }
    if (item === 'oilcan') {
      say(world, 'Wren', 'Minyak tidak membuka gembok.');
      return;
    }
    say(world, 'Wren', 'Itu tidak membuka peti.');
    return;
  }
  if (target === 'gull') {
    if (item === 'sardine') {
      if (flags.fedCaptain) {
        say(world, 'Wren', 'Captain sudah kenyang. Dia mengangguk sopan dan menolak.');
        return;
      }
      flags.fedCaptain = true;
      flags.buttonTaken = true;
      removeItem(state.inventory, 'sardine');
      addItem(state.inventory, 'button');
      state.lastSound = 'squawk';
      say(world, 'Captain', 'Kraa! — dia melahap sarden itu, lalu minggir dari sarang dengan sopan.');
      say(world, 'Captain', "'Untukmu,' katanya, menjatuhkan kancing kecil berkilau di kakimu. 'Kancing keberuntungan.'");
      return;
    }
    if (item === 'lantern') {
      say(world, 'Wren', 'Captain tidak tertarik pada cahaya kecilmu. Dia menjaga barang berkilau.');
      return;
    }
    say(world, 'Wren', 'Captain menatap barang itu, lalu menatapmu. Tidak tertarik.');
    return;
  }
  if (target === 'window') {
    if (item === 'flint') {
      say(world, 'Wren', 'Tidak ada yang perlu dinyalakan di jendela.');
      return;
    }
    say(world, 'Wren', 'Itu tidak berguna di jendela.');
    return;
  }
  if (target === 'portrait') {
    say(world, 'Wren', 'Potret itu hanya butuh digeser, bukan dipakai barang.');
    return;
  }
  if (target === 'workbench') {
    say(world, 'Wren', 'Meja kerja itu sudah memberimu yang kau butuhkan.');
    return;
  }
  if (target === 'nest') {
    say(world, 'Wren', 'Sarang itu dijaga Captain. Beri dia makan dulu, baru bicara soal umpan.');
    return;
  }
  say(world, 'Wren', 'Itu tidak berhasil di sini.');
}

/** One-line summary of the lamp's state, for the win screen and tests. */
export function lampSummary(world) {
  const flags = world.state.flags;
  return { oil: flags.oil, wick: flags.wick, shutterClosed: flags.shutterClosed, lit: flags.lampLit };
}
