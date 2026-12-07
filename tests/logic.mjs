// Logic tests for The Keeper's Last Light (Node, no browser): the full puzzle chain
// through the real click-and-walk path, every logical rejection, NPC memory, and
// determinism. Run: node tests/logic.mjs
import { createWorld, actNow, clickHotspot, clickInventory, cancelSelection, hotspotAt, resetWorld, teleport, updateWorld, useItemNow, walkTo } from '../game/src/world.js';
import { hasItem } from '../game/src/inventory.js';
import { createDialogue, advanceDialogue, dialogueOpen } from '../game/src/dialogue.js';
import { fixedValues } from '../game/src/random.js';
import { STEP } from '../game/src/config.js';

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (err) {
    failed += 1;
    failures.push(name);
    console.log(`FAIL ${name}: ${err.message}`);
  }
}

function equal(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function ok(value, what) {
  if (!value) throw new Error(`${what}: expected truthy, got ${JSON.stringify(value)}`);
}

function saidContains(world, fragment, what) {
  const found = world.state.said.some((line) => line.text.indexOf(fragment) !== -1);
  if (!found) throw new Error(`${what}: no dialogue line contains ${JSON.stringify(fragment)}`);
}

/** Step the world until Wren arrives and the pending action has run. */
function stepUntilIdle(world) {
  for (let i = 0; i < 60 * 30; i += 1) {
    updateWorld(world, STEP);
    if (world.state.targetX === null && world.state.pending === null) return;
  }
  throw new Error('Wren never arrived');
}

/** Click a hotspot and wait for the walk + action to finish. */
function clickAndWait(world, id) {
  clickHotspot(world, id);
  stepUntilIdle(world);
}

/** Select an item, then click a hotspot, then wait for the walk + use to finish. */
function useAndWait(world, item, target) {
  clickInventory(world, item);
  clickHotspot(world, target);
  stepUntilIdle(world);
}

/** The full winning chain, through clicks and walks, on a fresh world. */
function playToWin(world) {
  clickAndWait(world, 'lamp');
  clickAndWait(world, 'workbench');
  useAndWait(world, 'oilcan', 'lamp');
  clickInventory(world, 'logbook');
  cancelSelection(world);
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'wick', 'lamp');
  clickAndWait(world, 'window');
  useAndWait(world, 'flint', 'lamp');
}

// --- fresh world ------------------------------------------------------------
test('fresh world starts with lantern and logbook', () => {
  const world = createWorld();
  equal(world.state.inventory.join(','), 'lantern,logbook', 'starting inventory');
  equal(world.state.dialogue.length, 2, 'opening dialogue lines');
  equal(world.state.wrenX, 640, 'Wren starts mid-floor');
  equal(world.state.won, false, 'not won yet');
});

test('hotspotAt finds the lamp and misses empty floor', () => {
  equal(hotspotAt(640, 400).id, 'lamp', 'lamp point');
  equal(hotspotAt(640, 700), null, 'empty floor point');
  equal(hotspotAt(220, 200).id, 'portrait', 'portrait point');
});

// --- the walkthrough, step by step ------------------------------------------
test('examining the lamp reports it cold and empty', () => {
  const world = createWorld();
  clickAndWait(world, 'lamp');
  saidContains(world, 'dingin', 'lamp examine');
  saidContains(world, 'kosong', 'lamp examine');
});

test('taking the oil can at the workbench', () => {
  const world = createWorld();
  clickAndWait(world, 'workbench');
  ok(hasItem(world.state.inventory, 'oilcan'), 'oil can in inventory');
  saidContains(world, 'Kaleng minyak', 'oil can line');
});

test('using the oil can on the lamp fills the oil', () => {
  const world = createWorld();
  clickAndWait(world, 'workbench');
  useAndWait(world, 'oilcan', 'lamp');
  equal(world.state.flags.oil, true, 'oil flag');
  ok(!hasItem(world.state.inventory, 'oilcan'), 'oil can consumed');
  saidContains(world, 'Minyak dituang', 'pour line');
});

test('reading the logbook gives the puzzle hint', () => {
  const world = createWorld();
  clickInventory(world, 'logbook');
  equal(world.state.flags.logbookRead, true, 'logbook read flag');
  saidContains(world, 'Kunci peti di balik potret', 'logbook hint');
});

test('sliding the portrait finds the brass key', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  ok(hasItem(world.state.inventory, 'key'), 'key in inventory');
  saidContains(world, 'kunci kuningan', 'key line');
});

test('opening the chest with the key gives flint, wick and sardines', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  equal(world.state.flags.chestOpen, true, 'chest open');
  ok(hasItem(world.state.inventory, 'flint'), 'flint in inventory');
  ok(hasItem(world.state.inventory, 'wick'), 'wick in inventory');
  ok(hasItem(world.state.inventory, 'sardine'), 'sardine in inventory');
});

test('fitting the wick to the lamp', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'wick', 'lamp');
  equal(world.state.flags.wick, true, 'wick flag');
  ok(!hasItem(world.state.inventory, 'wick'), 'wick consumed');
});

test('closing the storm shutter', () => {
  const world = createWorld();
  clickAndWait(world, 'window');
  equal(world.state.flags.shutterClosed, true, 'shutter closed');
  saidContains(world, 'menutup penutup badai', 'shutter line');
});

test('striking the flint with oil, wick and shutter lights the lamp and wins', () => {
  const world = createWorld();
  playToWin(world);
  equal(world.state.flags.lampLit, true, 'lamp lit');
  equal(world.state.won, true, 'won');
  ok(world.state.winClicks > 0, 'win clicks recorded');
  ok(world.state.winSeconds >= 0, 'win seconds recorded');
  saidContains(world, 'cahaya emas membanjiri ruangan', 'lighting line');
  saidContains(world, 'Fajar menyingsing', 'dawn line');
});

test('the full walkthrough is deterministic across two fresh worlds', () => {
  const a = createWorld();
  const b = createWorld();
  playToWin(a);
  playToWin(b);
  equal(JSON.stringify(a.state), JSON.stringify(b.state), 'identical final state');
});

test('fixed seeded values replay identically', () => {
  equal(JSON.stringify(fixedValues(1, 50)), JSON.stringify(fixedValues(1, 50)), 'same seed, same values');
  ok(JSON.stringify(fixedValues(1, 50)) !== JSON.stringify(fixedValues(2, 50)), 'different seed, different values');
});

// --- logical rejections ------------------------------------------------------
test('flint on a dry lamp is refused', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'flint', 'lamp');
  equal(world.state.won, false, 'not won');
  saidContains(world, 'Lampunya kering', 'dry lamp refusal');
});

test('flint with oil but no wick is refused', () => {
  const world = createWorld();
  clickAndWait(world, 'workbench');
  useAndWait(world, 'oilcan', 'lamp');
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'flint', 'lamp');
  equal(world.state.won, false, 'not won');
  saidContains(world, 'Tidak ada sumbu', 'no wick refusal');
});

test('flint with oil and wick but the shutter open is blown out', () => {
  const world = createWorld();
  clickAndWait(world, 'workbench');
  useAndWait(world, 'oilcan', 'lamp');
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'wick', 'lamp');
  useAndWait(world, 'flint', 'lamp');
  equal(world.state.won, false, 'not won');
  saidContains(world, 'padam tertiup angin', 'wind refusal');
});

test('the chest stays locked without the key', () => {
  const world = createWorld();
  clickAndWait(world, 'chest');
  equal(world.state.flags.chestOpen, false, 'chest still closed');
  saidContains(world, 'Terkunci', 'locked line');
});

test('grabbing the lure before feeding earns a peck and a scolding', () => {
  const world = createWorld();
  clickAndWait(world, 'nest');
  equal(world.state.flags.gullScolded, true, 'scolded flag');
  equal(world.state.flags.lureTaken, false, 'no lure taken');
  saidContains(world, 'mematuk', 'peck line');
});

test('the gull remembers the scolding in later dialogue', () => {
  const world = createWorld();
  clickAndWait(world, 'nest');
  clickAndWait(world, 'gull');
  saidContains(world, 'masih mendengus', 'scolded dialogue');
});

test('feeding the captain wins his trust, a button and a hint', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'sardine', 'gull');
  equal(world.state.flags.fedCaptain, true, 'fed flag');
  ok(hasItem(world.state.inventory, 'button'), 'lucky button given');
  ok(!hasItem(world.state.inventory, 'sardine'), 'sardine consumed');
  saidContains(world, 'Kancing keberuntungan', 'button line');
});

test('the fed gull talks differently and steps aside', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'sardine', 'gull');
  clickAndWait(world, 'gull');
  saidContains(world, 'Kapal itu membawa surat', 'fed hint');
});

test('the lure can be taken once the captain is fed', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'sardine', 'gull');
  clickAndWait(world, 'nest');
  equal(world.state.flags.lureTaken, true, 'lure taken');
  ok(hasItem(world.state.inventory, 'lure'), 'lure in inventory');
});

test('oil on the chest is refused with sense', () => {
  const world = createWorld();
  clickAndWait(world, 'workbench');
  useAndWait(world, 'oilcan', 'chest');
  saidContains(world, 'Minyak tidak membuka gembok', 'oil on chest');
});

test('the key on the lamp is refused with sense', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  useAndWait(world, 'key', 'lamp');
  saidContains(world, 'tidak dikunci', 'key on lamp');
});

test('sardines on the lamp are refused with sense', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'sardine', 'lamp');
  saidContains(world, 'tidak membantu lampu menyala', 'sardine on lamp');
});

test('flint on the window is refused with sense', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'flint', 'window');
  saidContains(world, 'Tidak ada yang perlu dinyalakan di jendela', 'flint on window');
});

test('pouring oil twice is refused', () => {
  const world = createWorld();
  clickAndWait(world, 'workbench');
  useAndWait(world, 'oilcan', 'lamp');
  teleport(world, 640);
  useItemNow(world, 'oilcan', 'lamp');
  saidContains(world, 'sudah penuh', 'oil twice');
});

test('fitting the wick twice is refused', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  useAndWait(world, 'wick', 'lamp');
  teleport(world, 640);
  useItemNow(world, 'wick', 'lamp');
  saidContains(world, 'sudah terpasang', 'wick twice');
});

test('opening the chest twice reports it empty', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'chest');
  clickAndWait(world, 'chest');
  saidContains(world, 'sudah kosong', 'chest twice');
});

test('sliding the portrait twice reports the keeper watching', () => {
  const world = createWorld();
  clickAndWait(world, 'portrait');
  clickAndWait(world, 'portrait');
  saidContains(world, 'Matanya seperti mengawasi', 'portrait twice');
});

// --- walking, selection and dialogue mechanics -------------------------------
test('a click while walking retargets Wren', () => {
  const world = createWorld();
  clickHotspot(world, 'workbench');
  for (let i = 0; i < 10; i += 1) updateWorld(world, STEP);
  ok(world.state.walking, 'still walking to the workbench');
  clickHotspot(world, 'chest');
  stepUntilIdle(world);
  equal(Math.round(world.state.wrenX), 225, 'arrived at the chest instead');
  const oilLines = world.state.said.filter((line) => line.text.indexOf('Kaleng minyak') !== -1);
  equal(oilLines.length, 0, 'the oil can was never taken');
});

test('selecting the same inventory item twice cancels the selection', () => {
  const world = createWorld();
  clickInventory(world, 'lantern');
  equal(world.state.selected, 'lantern', 'selected');
  clickInventory(world, 'lantern');
  equal(world.state.selected, null, 'deselected');
});

test('right-click cancellation clears the selection', () => {
  const world = createWorld();
  clickInventory(world, 'lantern');
  cancelSelection(world);
  equal(world.state.selected, null, 'selection cleared');
});

test('clicking empty floor walks without acting', () => {
  const world = createWorld();
  const saidBefore = world.state.said.length;
  walkTo(world, 300, null);
  stepUntilIdle(world);
  equal(Math.round(world.state.wrenX), 300, 'walked to the floor point');
  equal(world.state.said.length, saidBefore, 'no new dialogue');
});

test('clicks are counted', () => {
  const world = createWorld();
  clickAndWait(world, 'lamp');
  clickAndWait(world, 'workbench');
  equal(world.state.clicks, 2, 'two clicks counted');
});

test('dialogue advances line by line and closes', () => {
  const world = createWorld();
  const dialogue = createDialogue();
  ok(dialogueOpen(world), 'dialogue open at start');
  // Each line takes two clicks: one to show it whole, one to move on.
  for (let i = 0; i < 6 && dialogueOpen(world); i += 1) advanceDialogue(dialogue, world);
  equal(dialogueOpen(world), false, 'dialogue closed after the last line');
});

test('the logbook reads differently the second time', () => {
  const world = createWorld();
  clickInventory(world, 'logbook');
  cancelSelection(world);
  clickInventory(world, 'logbook');
  const hints = world.state.said.filter((line) => line.speaker === 'Logbook');
  equal(hints.length, 2, 'two logbook readings');
  ok(hints[0].text !== hints[1].text, 'second reading is shorter');
});

test('reset restores a fresh world after winning', () => {
  const world = createWorld();
  playToWin(world);
  equal(world.state.won, true, 'won before reset');
  resetWorld(world);
  equal(world.state.won, false, 'not won after reset');
  equal(world.state.inventory.join(','), 'lantern,logbook', 'inventory restored');
  equal(world.state.flags.oil, false, 'oil flag cleared');
});

test('no action runs after the win', () => {
  const world = createWorld();
  playToWin(world);
  const saidBefore = world.state.said.length;
  equal(clickHotspot(world, 'lamp'), 'won', 'click refused after win');
  equal(world.state.said.length, saidBefore, 'no new dialogue after win');
});

console.log(`\nlogic: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log(`failed tests: ${failures.join(', ')}`);
  process.exitCode = 1;
}
