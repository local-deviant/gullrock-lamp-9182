// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, the typewriter ticks, sounds play from the world's cues, and the renderer paints
// what is there.
//
// ?shot=start|puzzle|dialogue|win (with &seed=N) stages that scene instead of running
// the loop, freezes the clock, paints it twice and sets window.__shotReady for a
// screenshot. ?seed=N fixes the world seed; without it the seed is always 1.
import { CANVAS_HEIGHT, CANVAS_WIDTH, SEED, STEP } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { createAudio, ensureAudio, playSound, setMuted } from './audio.js';
import { createDialogue, tickDialogue } from './dialogue.js';
import { createInput, eventPoint, handleClick, handleKey, handleRightClick, updateHover } from './input.js';
import { createRenderer, draw } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : SEED;

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const status = document.getElementById('status');
const world = createWorld(seed);
const dialogue = createDialogue();
const renderer = createRenderer(canvas, seed);
const audio = createAudio(seed);

/** The live game, exposed for play-testing: window.__game.world.state tells the truth. */
window.__game = { world, dialogue, input: null, renderer, audio };

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, world, dialogue);
  let painted = 0;
  function paint() {
    draw(renderer, world, dialogue, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  window.__game.input = input;
  let accumulator = 0;
  let last = performance.now();

  canvas.addEventListener('pointermove', (event) => {
    const point = eventPoint(input, event);
    updateHover(input, world, point.x, point.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio(audio);
    const point = eventPoint(input, event);
    updateHover(input, world, point.x, point.y);
    if (event.button === 2) {
      handleRightClick(input, world);
      return;
    }
    handleClick(input, world, dialogue, point.x, point.y, (name) => playSound(audio, name));
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('keydown', (event) => {
    const action = handleKey(input, world, dialogue, event.key);
    if (action === 'mute') {
      ensureAudio(audio);
      world.state.muted = !world.state.muted;
      setMuted(audio, world.state.muted);
    } else if (action === 'restart') announce('A new night begins. Light the lamp before dawn.');
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      updateWorld(world, STEP);
      tickDialogue(dialogue, world, STEP);
      accumulator -= STEP;
    }
    if (world.state.lastSound !== null) {
      playSound(audio, world.state.lastSound);
      world.state.lastSound = null;
    }
    draw(renderer, world, dialogue, input);
  }

  // Leaving the tab pauses nothing (the storm waits), but the clock only runs while
  // the tab is visible: a hidden tab's frames are dropped, not replayed.
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
  });

  announce("The Keeper's Last Light. Click the Great Lamp to begin.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
