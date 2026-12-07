// Browser tests for The Keeper's Last Light (Playwright, headless Chromium): real
// mouse clicks through to the WIN screen, keyboard and selection behaviour, and the
// four screenshots — real renders of this code, byte-identical across two runs.
// Run: node tests/browser.mjs   (serves game/ on localhost:8901 while it runs)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun/post-x-the-agent-builds-a-game-from-20261201-0800-ours/node_modules/playwright');

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..');
const PORT = 8901;
const SHOTS = [
  ['1-start.jpg', 'start'],
  ['2-puzzle.jpg', 'puzzle'],
  ['3-dialogue.jpg', 'dialogue'],
  ['4-win.jpg', 'win'],
];

let passed = 0;
let failed = 0;
const failures = [];
const pageErrors = [];
const consoleErrors = [];
const externalRequests = [];

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`PASS ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`FAIL ${name}${detail === undefined ? '' : `: ${detail}`}`);
  }
}

/** Width and height of a JPEG buffer, read from its SOF0/SOF2 marker. */
function jpegSize(buffer) {
  let i = 2;
  while (i < buffer.length - 9) {
    if (buffer[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = buffer[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buffer.readUInt16BE(i + 5), width: buffer.readUInt16BE(i + 7) };
    }
    const length = buffer.readUInt16BE(i + 2);
    i += 2 + length;
  }
  return null;
}

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 1200));

let browser = null;
try {
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(`http://localhost:${PORT}`) && !url.startsWith('data:')) externalRequests.push(url);
  });

  const state = () => page.evaluate(() => window.__game.world.state);
  const said = async () => (await state()).said;
  const saidHas = async (fragment) => (await said()).some((line) => line.text.indexOf(fragment) !== -1);

  /** Wait until Wren has arrived and any pending action has run. */
  async function waitIdle() {
    await page.waitForFunction(
      () => window.__game.world.state.targetX === null && window.__game.world.state.pending === null,
      { timeout: 15000 },
    );
  }

  /** Click until the dialogue queue is empty (a click shows a line whole, then moves on). */
  async function dismissDialogue() {
    for (let i = 0; i < 12; i += 1) {
      const open = await page.evaluate(() => window.__game.world.state.dialogue.length);
      if (open === 0) return;
      await page.mouse.click(640, 666);
      await page.waitForTimeout(60);
    }
    throw new Error('dialogue did not close');
  }

  /** Click a hotspot, wait for the walk, then dismiss its dialogue. */
  async function clickHotspot(x, y) {
    await page.mouse.click(x, y);
    await waitIdle();
    await dismissDialogue();
  }

  /** Click an inventory slot by index (slots are 150 px wide from x=150). */
  async function clickSlot(index) {
    await page.mouse.click(150 + index * 150 + 69, 768);
    await page.waitForTimeout(80);
  }

  // --- load and first paint ---------------------------------------------------
  await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  check('page loads with a 1280x800 canvas', await page.evaluate(() => {
    const canvas = document.getElementById('game');
    return canvas !== null && canvas.width === 1280 && canvas.height === 800;
  }));
  check('opening dialogue is on screen', (await state()).dialogue.length === 2);
  const startInventory = (await state()).inventory;
  check('inventory starts with lantern and logbook', startInventory.join(',') === 'lantern,logbook', startInventory.join(','));
  await dismissDialogue();

  // --- hover and cursor ---------------------------------------------------------
  await page.mouse.move(640, 400);
  await page.waitForTimeout(80);
  check('hovering the lamp shows the Look verb', await page.evaluate(() => window.__game.input.hoverVerb) === 'Look');
  await page.mouse.move(219, 768);
  await page.waitForTimeout(80);
  check('hovering the lantern shows the Select verb', await page.evaluate(() => window.__game.input.hoverVerb) === 'Select');

  // --- rejections first, on a fresh game ----------------------------------------
  await clickHotspot(225, 560);
  check('the chest stays locked without the key', await saidHas('Terkunci'));
  await clickHotspot(895, 465);
  check('grabbing the lure earns a peck', await saidHas('mematuk'));
  check('the gull is scolded after the peck', (await state()).flags.gullScolded === true);

  // --- the winning chain, by real clicks ------------------------------------------
  await clickHotspot(640, 400);
  check('examining the lamp reports it cold', await saidHas('dingin'));
  await clickHotspot(1050, 520);
  check('the oil can is taken at the workbench', (await state()).inventory.indexOf('oilcan') !== -1);
  await clickSlot(2);
  await clickHotspot(640, 400);
  check('oil is poured into the lamp', (await state()).flags.oil === true);
  await clickSlot(1);
  await dismissDialogue();
  // Reading the logbook leaves it selected; cancel before the next hotspot click.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  check('the logbook hint is read', await saidHas('Kunci peti di balik potret'));
  await clickHotspot(220, 225);
  check('the brass key is found behind the portrait', (await state()).inventory.indexOf('key') !== -1);
  await clickHotspot(225, 560);
  const afterChest = await state();
  check('the chest opens with flint, wick and sardines', afterChest.flags.chestOpen && afterChest.inventory.indexOf('flint') !== -1 && afterChest.inventory.indexOf('wick') !== -1 && afterChest.inventory.indexOf('sardine') !== -1);
  await clickSlot(4);
  await clickHotspot(640, 400);
  check('the wick is fitted to the lamp', (await state()).flags.wick === true);
  await clickHotspot(640, 200);
  check('the storm shutter is closed', (await state()).flags.shutterClosed === true);
  await clickSlot(3);
  await clickHotspot(640, 400);
  const won = await state();
  check('striking the flint lights the lamp and wins', won.won === true && won.flags.lampLit === true);
  check('the win records clicks and seconds', won.winClicks > 0 && won.winSeconds >= 0, `clicks=${won.winClicks} seconds=${won.winSeconds}`);

  // --- keyboard and selection ------------------------------------------------------
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(200);
  check('R restarts after winning', (await state()).won === false && (await state()).inventory.join(',') === 'lantern,logbook');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(100);
  check('M mutes', (await state()).muted === true);
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(100);
  check('M again unmutes', (await state()).muted === false);
  await page.keyboard.press('KeyH');
  await page.waitForTimeout(100);
  check('H opens help', (await page.evaluate(() => window.__game.input.helpOpen)) === true);
  await page.keyboard.press('KeyH');
  await page.waitForTimeout(100);
  check('H again closes help', (await page.evaluate(() => window.__game.input.helpOpen)) === false);
  // Restart re-queues the opening dialogue; dismiss it before clicking the inventory.
  await dismissDialogue();
  await clickSlot(0);
  check('the lantern selects', (await state()).selected === 'lantern');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check('Esc cancels the selection', (await state()).selected === null);
  await clickSlot(0);
  await page.mouse.click(219, 768, { button: 'right' });
  await page.waitForTimeout(100);
  check('right-click cancels the selection', (await state()).selected === null);

  // --- screenshots: real renders, byte-identical across two runs -------------------
  const shotsDir = join(root, 'screenshots');
  mkdirSync(shotsDir, { recursive: true });
  let shotsDeterministic = true;
  for (const [name, shot] of SHOTS) {
    const first = await page.goto(`http://localhost:${PORT}/index.html?shot=${shot}&seed=1`, { waitUntil: 'networkidle' });
    void first;
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 10000 });
    const bufferA = await page.screenshot({ type: 'jpeg', quality: 85 });
    await page.goto(`http://localhost:${PORT}/index.html?shot=${shot}&seed=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 10000 });
    const bufferB = await page.screenshot({ type: 'jpeg', quality: 85 });
    if (!bufferA.equals(bufferB)) shotsDeterministic = false;
    const path = join(shotsDir, name);
    writeFileSync(path, bufferA);
    const size = statSync(path).size;
    const dims = jpegSize(bufferA);
    check(`screenshot ${name} is 1280x800 and under 256 KiB`, dims !== null && dims.width === 1280 && dims.height === 800 && size <= 262144, `${dims === null ? 'no size' : `${dims.width}x${dims.height}`} ${size} bytes`);
  }
  check('screenshots are byte-identical across two runs', shotsDeterministic);
  check('no external network requests were made', externalRequests.length === 0, externalRequests.join(', '));
  check('zero page errors', pageErrors.length === 0, pageErrors.join(' | '));
  check('zero console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
} finally {
  if (browser !== null) await browser.close();
  server.kill();
}

console.log(`\nbrowser: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log(`failed tests: ${failures.join(', ')}`);
  process.exitCode = 1;
}
