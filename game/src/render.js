// The renderer: every pixel of Gullrock's lamp room, drawn procedurally on one canvas.
// Stone wall, a round storm window, the great brass lamp, workbench, sea-chest, portrait,
// the gull's nest, Wren and Captain, hotspot labels, the dialogue box and the inventory
// strip. All texture and weather come from fixed seeded values and the world's clock, so
// a frozen time paints a byte-identical frame.
import { CANVAS_HEIGHT, CANVAS_WIDTH, DIALOGUE_BOX, FLOOR_Y, HOTSPOTS, INVENTORY_BAR } from './config.js';
import { itemDef } from './inventory.js';
import { currentLine, visibleText } from './dialogue.js';
import { fixedValues } from './random.js';

/** Fresh renderer state: seeded speckle, rain and glint values for this world. */
export function createRenderer(canvas, seed) {
  const context = canvas.getContext('2d');
  return {
    canvas,
    ctx: context,
    seed,
    speckles: fixedValues(seed + 3, 320),
    rain: fixedValues(seed + 11, 90),
    glints: fixedValues(seed + 23, 24),
  };
}

/** Split `text` into lines that fit `maxWidth` in the context's current font. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i += 1) {
    const trial = line === '' ? words[i] : `${line} ${words[i]}`;
    if (ctx.measureText(trial).width <= maxWidth || line === '') line = trial;
    else {
      lines.push(line);
      line = words[i];
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** A pill label: dark rounded box with light text, centred on (cx, y). */
function pill(ctx, cx, y, text) {
  ctx.font = '600 13px Georgia, serif';
  const width = ctx.measureText(text).width + 18;
  const height = 22;
  ctx.fillStyle = 'rgba(12, 18, 32, 0.82)';
  ctx.strokeStyle = 'rgba(232, 196, 106, 0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - width / 2, y - height / 2, width, height, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2e3b3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 1);
}

/** A four-point glint star at (x, y) with radius r. */
function glint(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

/** Draw one inventory item's icon inside a square centred on (cx, cy) of size `s`. */
export function drawItemIcon(ctx, icon, cx, cy, s) {
  const u = s / 48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2 * u;
  if (icon === 'lantern') {
    ctx.fillStyle = '#e8c46a';
    ctx.strokeStyle = '#8a6a2a';
    ctx.beginPath();
    ctx.roundRect(-9 * u, -14 * u, 18 * u, 24 * u, 4 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, -2 * u, 5 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a2a';
    ctx.beginPath();
    ctx.moveTo(-6 * u, -14 * u);
    ctx.quadraticCurveTo(0, -20 * u, 6 * u, -14 * u);
    ctx.stroke();
  } else if (icon === 'logbook') {
    ctx.fillStyle = '#7a4a2b';
    ctx.strokeStyle = '#4a2a16';
    ctx.beginPath();
    ctx.roundRect(-12 * u, -15 * u, 24 * u, 30 * u, 3 * u);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e8d9b0';
    ctx.lineWidth = 1.5 * u;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-8 * u, (-8 + i * 6) * u);
      ctx.lineTo(8 * u, (-8 + i * 6) * u);
      ctx.stroke();
    }
  } else if (icon === 'oilcan') {
    ctx.fillStyle = '#9aa4ad';
    ctx.strokeStyle = '#4c565e';
    ctx.beginPath();
    ctx.roundRect(-12 * u, -8 * u, 22 * u, 20 * u, 3 * u);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10 * u, -4 * u);
    ctx.lineTo(18 * u, -14 * u);
    ctx.lineTo(18 * u, -8 * u);
    ctx.lineTo(12 * u, 2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4 * u, -8 * u);
    ctx.lineTo(-4 * u, -14 * u);
    ctx.lineTo(2 * u, -14 * u);
    ctx.lineTo(2 * u, -8 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'key') {
    ctx.strokeStyle = '#e8c46a';
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.arc(-8 * u, 0, 6 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2 * u, 0);
    ctx.lineTo(14 * u, 0);
    ctx.moveTo(9 * u, 0);
    ctx.lineTo(9 * u, 6 * u);
    ctx.moveTo(14 * u, 0);
    ctx.lineTo(14 * u, 6 * u);
    ctx.stroke();
  } else if (icon === 'flint') {
    ctx.fillStyle = '#6b7280';
    ctx.strokeStyle = '#3f454d';
    ctx.beginPath();
    ctx.moveTo(-12 * u, 6 * u);
    ctx.lineTo(-4 * u, -10 * u);
    ctx.lineTo(10 * u, -8 * u);
    ctx.lineTo(12 * u, 8 * u);
    ctx.lineTo(0, 12 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    glint(ctx, 12 * u, -12 * u, 5 * u, 0.9);
  } else if (icon === 'wick') {
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.arc(0, 0, 11 * u, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6 * u, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -11 * u);
    ctx.lineTo(14 * u, -14 * u);
    ctx.stroke();
  } else if (icon === 'sardine') {
    ctx.fillStyle = '#b8c4cc';
    ctx.strokeStyle = '#5a646c';
    ctx.beginPath();
    ctx.roundRect(-13 * u, -9 * u, 26 * u, 18 * u, 4 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7fa8c9';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8 * u, 4 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'button') {
    ctx.fillStyle = '#c96a4a';
    ctx.strokeStyle = '#7a3a26';
    ctx.beginPath();
    ctx.arc(0, 0, 11 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5a2418';
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 4 * u, Math.sin(a) * 4 * u, 1.6 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (icon === 'lure') {
    ctx.strokeStyle = '#e8c46a';
    ctx.lineWidth = 2.5 * u;
    ctx.beginPath();
    ctx.arc(0, -2 * u, 7 * u, Math.PI * 0.2, Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(-4 * u, -8 * u, 4 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.arc(4 * u, 6 * u, 3 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The storm sea inside the round window, clipped to the circle. */
function drawSea(ctx, renderer, state, cx, cy, r) {
  const won = state.won;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  if (won) {
    sky.addColorStop(0, '#f7c873');
    sky.addColorStop(0.55, '#e8905a');
    sky.addColorStop(1, '#7a4a6b');
  } else {
    sky.addColorStop(0, '#1c2b45');
    sky.addColorStop(0.55, '#2c4a6b');
    sky.addColorStop(1, '#16283e');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Sun / moon.
  ctx.fillStyle = won ? '#fff3c4' : '#dfe8f2';
  ctx.beginPath();
  ctx.arc(cx + (won ? 40 : -50), cy - 70, won ? 26 : 20, 0, Math.PI * 2);
  ctx.fill();
  // Waves.
  ctx.strokeStyle = won ? 'rgba(255, 220, 150, 0.8)' : 'rgba(160, 200, 230, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    const y = cy + 20 + i * 24;
    const phase = (state.time * 0.7 + i * 1.3) % (Math.PI * 2);
    ctx.beginPath();
    for (let x = cx - r; x <= cx + r; x += 12) {
      const yy = y + Math.sin((x - cx) / 38 + phase) * 6;
      if (x === cx - r) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // A distant ship, growing nearer as the lamp is lit.
  const shipX = cx - 40 + (won ? 30 : 0);
  const shipY = cy + 62;
  ctx.fillStyle = '#101c2c';
  ctx.beginPath();
  ctx.moveTo(shipX - 26, shipY);
  ctx.lineTo(shipX + 26, shipY);
  ctx.lineTo(shipX + 18, shipY + 10);
  ctx.lineTo(shipX - 18, shipY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 2, shipY - 22, 3, 22);
  ctx.beginPath();
  ctx.moveTo(shipX + 1, shipY - 22);
  ctx.lineTo(shipX + 18, shipY - 4);
  ctx.lineTo(shipX + 1, shipY - 4);
  ctx.closePath();
  ctx.fill();
  // Rain, falling diagonally, positions from the fixed seed and the clock.
  if (!won) {
    ctx.strokeStyle = 'rgba(200, 220, 240, 0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < renderer.rain.length; i += 3) {
      const v = renderer.rain[i];
      const speed = 260 + renderer.rain[i + 1] * 160;
      const x = cx - r + v * r * 2 + ((state.time * 40) % 60) - 30;
      const y = cy - r + ((renderer.rain[i + 2] * r * 2 + state.time * speed) % (r * 2));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
    // Lightning: a brief white flash on a fixed 7-second cycle.
    const cycle = state.time % 7;
    if (cycle < 0.18) {
      ctx.fillStyle = `rgba(230, 240, 255, ${(0.18 - cycle) * 2.2})`;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
  ctx.restore();
}

/** Wren, standing (or walking) on the floor line at x. */
function drawWren(ctx, state) {
  const x = state.wrenX;
  const y = FLOOR_Y;
  const bob = state.walking ? Math.abs(Math.sin(state.bob)) * 4 : 0;
  const facing = state.facing;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(1.15, 1.15);
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 4, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Robe: deep blue, flaring to the floor.
  ctx.fillStyle = '#35588f';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-18, -34, -10, -52);
  ctx.lineTo(10, -52);
  ctx.quadraticCurveTo(18, -34, 14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8c46a';
  ctx.fillRect(-14, -8, 28, 3);
  // Head and yellow keeper's hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -60, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c46a';
  ctx.beginPath();
  ctx.ellipse(0, -68, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, -68);
  ctx.quadraticCurveTo(0, -84, 9, -68);
  ctx.closePath();
  ctx.fill();
  // The pocket lantern in the facing hand, glowing.
  const handX = facing * 16;
  ctx.strokeStyle = '#2c4a7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(facing * 8, -44);
  ctx.lineTo(handX, -30);
  ctx.stroke();
  const glow = ctx.createRadialGradient(handX, -26, 1, handX, -26, 16);
  glow.addColorStop(0, 'rgba(255, 230, 150, 0.9)');
  glow.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(handX, -26, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c46a';
  ctx.beginPath();
  ctx.roundRect(handX - 4, -32, 8, 12, 2);
  ctx.fill();
  // Walking legs: two small feet swinging with the bob.
  if (state.walking) {
    const swing = Math.sin(state.bob) * 6;
    ctx.fillStyle = '#1c2b45';
    ctx.fillRect(-8 + swing, -6, 6, 6);
    ctx.fillRect(2 - swing, -6, 6, 6);
  }
  ctx.restore();
}

/** Captain the gull, perched on his nest — or stepped aside once fed. */
function drawCaptain(ctx, state) {
  const fed = state.flags.fedCaptain;
  const x = fed ? 1010 : 895;
  const y = fed ? 596 : 452;
  ctx.save();
  ctx.translate(x, y);
  // Body: white, one leg tucked, orange beak.
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.ellipse(0, -14, 20, 13, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfe6ec';
  ctx.beginPath();
  ctx.ellipse(-8, -20, 14, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath();
  ctx.arc(16, -28, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f28c2a';
  ctx.beginPath();
  ctx.moveTo(23, -30);
  ctx.lineTo(34, -26);
  ctx.lineTo(23, -24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c2b45';
  ctx.beginPath();
  ctx.arc(18, -30, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f28c2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, 4);
  ctx.moveTo(-4, 4);
  ctx.lineTo(4, 4);
  ctx.stroke();
  ctx.restore();
}

/** The great brass lamp, unlit and cold — or burning gold once lit. */
function drawLamp(ctx, state) {
  const cx = 640;
  const flags = state.flags;
  const lit = flags.lampLit;
  // Pedestal.
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.roundRect(cx - 34, 540, 68, 60, 6);
  ctx.fill();
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(cx - 44, 532, 88, 10);
  // Brass column and glass chamber.
  ctx.fillStyle = '#b08d3e';
  ctx.fillRect(cx - 12, 420, 24, 116);
  const glass = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
  if (lit) {
    glass.addColorStop(0, '#f7c873');
    glass.addColorStop(0.5, '#fff3c4');
    glass.addColorStop(1, '#f7c873');
  } else {
    glass.addColorStop(0, '#3a4a5a');
    glass.addColorStop(0.5, '#5a6a7a');
    glass.addColorStop(1, '#3a4a5a');
  }
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.roundRect(cx - 46, 330, 92, 96, 20);
  ctx.fill();
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 4;
  ctx.stroke();
  // A glass highlight, and the dark bulb within while the lamp is unlit.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.roundRect(cx - 38, 338, 12, 80, 6);
  ctx.fill();
  if (!lit) {
    ctx.fillStyle = '#20262e';
    ctx.beginPath();
    ctx.arc(cx, 392, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wick and flame.
  if (flags.wick) {
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 426);
    ctx.lineTo(cx, 402);
    ctx.stroke();
  }
  if (lit) {
    const flicker = Math.sin(state.time * 9) * 3;
    const flame = ctx.createRadialGradient(cx, 392 + flicker, 2, cx, 392 + flicker, 34);
    flame.addColorStop(0, 'rgba(255, 244, 200, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 190, 80, 0.7)');
    flame.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.arc(cx, 392 + flicker, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(cx, 396 + flicker, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Golden light washing the whole room.
    const light = ctx.createRadialGradient(cx, 380, 40, cx, 380, 520);
    light.addColorStop(0, 'rgba(255, 210, 110, 0.28)');
    light.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
  // Cap and oil gauge.
  ctx.fillStyle = '#8a6a2a';
  ctx.beginPath();
  ctx.moveTo(cx - 52, 330);
  ctx.lineTo(cx + 52, 330);
  ctx.lineTo(cx + 30, 306);
  ctx.lineTo(cx - 30, 306);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flags.oil ? '#e8c46a' : '#3a3a3a';
  ctx.beginPath();
  ctx.arc(cx + 58, 350, 6, 0, Math.PI * 2);
  ctx.fill();
}

/** Paint the whole scene for the current world state. */
export function draw(renderer, world, dialogue, input) {
  const { ctx } = renderer;
  const state = world.state;
  const time = state.time;
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Stone wall, arched, with seeded speckles.
  const wall = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  wall.addColorStop(0, '#232c3d');
  wall.addColorStop(0.6, '#2c3648');
  wall.addColorStop(1, '#1c2432');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 60 + row * 92);
    ctx.lineTo(CANVAS_WIDTH, 60 + row * 92);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let i = 0; i < renderer.speckles.length; i += 2) {
    const x = renderer.speckles[i] * CANVAS_WIDTH;
    const y = renderer.speckles[i + 1] * 560;
    ctx.fillRect(x, y, 2, 2);
  }

  // Round storm window with its brass ring.
  ctx.fillStyle = '#8a6a2a';
  ctx.beginPath();
  ctx.arc(640, 250, 152, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2b45';
  ctx.beginPath();
  ctx.arc(640, 250, 140, 0, Math.PI * 2);
  ctx.fill();
  drawSea(ctx, renderer, state, 640, 250, 140);
  // Storm shutter: two panels that cover the window when closed.
  if (state.flags.shutterClosed) {
    ctx.fillStyle = '#4a3626';
    ctx.beginPath();
    ctx.arc(640, 250, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c1e12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(640, 110);
    ctx.lineTo(640, 390);
    ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(510, 150 + i * 22);
      ctx.lineTo(770, 150 + i * 22);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a6a2a';
    ctx.fillRect(636, 236, 8, 28);
  }

  // Portrait of the first keeper (slides aside once the key is taken).
  const portraitX = state.flags.keyTaken ? 210 : 150;
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(portraitX - 6, 144, 152, 162);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(portraitX, 150, 140, 150);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(portraitX + 70, 205, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a7a';
  ctx.beginPath();
  ctx.moveTo(portraitX + 30, 300);
  ctx.quadraticCurveTo(portraitX + 70, 225, portraitX + 110, 300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(portraitX + 70, 200, 20, 0, Math.PI * 2);
  ctx.fill();
  // The first keeper's dark hat, brim low over his eyes.
  ctx.fillStyle = '#232c3d';
  ctx.beginPath();
  ctx.ellipse(portraitX + 70, 184, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(portraitX + 50, 184);
  ctx.quadraticCurveTo(portraitX + 70, 158, portraitX + 90, 184);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(portraitX + 70, 226, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.keyTaken) {
    ctx.fillStyle = '#0c0f16';
    ctx.fillRect(150, 150, 60, 150);
    ctx.fillStyle = '#e8c46a';
    ctx.beginPath();
    ctx.arc(180, 225, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Workbench, right, with the oil can until it is taken.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(960, 520, 220, 18);
  ctx.fillRect(972, 538, 14, 62);
  ctx.fillRect(1154, 538, 14, 62);
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(980, 500, 60, 20);
  ctx.fillStyle = '#9aa4ad';
  ctx.fillRect(1060, 494, 40, 26);
  if (!state.flags.oilCanTaken) {
    ctx.fillStyle = '#9aa4ad';
    ctx.strokeStyle = '#4c565e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(1100, 482, 34, 30, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1134, 490);
    ctx.lineTo(1148, 474);
    ctx.lineTo(1148, 482);
    ctx.lineTo(1136, 496);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Sea-chest, left, lid open once unlocked.
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.roundRect(120, 520, 210, 100, 8);
  ctx.fill();
  ctx.strokeStyle = '#3a2a16';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(215, 556, 20, 26);
  if (state.flags.chestOpen) {
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.moveTo(120, 520);
    ctx.lineTo(96, 452);
    ctx.lineTo(306, 452);
    ctx.lineTo(330, 520);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0c0f16';
    ctx.fillRect(130, 520, 190, 14);
  } else {
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.roundRect(120, 500, 210, 24, 10);
    ctx.fill();
  }

  // The gull's nest on its ledge.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(820, 486, 150, 12);
  ctx.fillStyle = '#a8845a';
  ctx.beginPath();
  ctx.ellipse(895, 478, 62, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(895, 474, 48, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (!state.flags.lureTaken && state.flags.fedCaptain) {
    glint(ctx, 920, 462, 7, 0.9);
  }

  // Wooden floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, 736);
  floor.addColorStop(0, '#6b4a2f');
  floor.addColorStop(1, '#4a3220');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, CANVAS_WIDTH, 136);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y + 18 + i * 17);
    ctx.lineTo(CANVAS_WIDTH, FLOOR_Y + 18 + i * 17);
    ctx.stroke();
  }

  drawLamp(ctx, state);
  drawCaptain(ctx, state);
  drawWren(ctx, state);

  // Hotspot labels: the five story hotspots always, the rest on hover. Glints mark
  // what can be used, on a slow deterministic cycle.
  const alwaysLabelled = ['lamp', 'chest', 'window', 'gull', 'portrait'];
  for (let i = 0; i < HOTSPOTS.length; i += 1) {
    const h = HOTSPOTS[i];
    const cycle = (time * 0.4 + i * 0.7) % 3;
    if (cycle < 0.5) {
      const gx = h.x + h.w * renderer.glints[i % renderer.glints.length];
      const gy = h.y + 14 + renderer.glints[(i + 8) % renderer.glints.length] * 20;
      glint(ctx, gx, gy, 6, 0.9 - cycle);
    }
    const show = alwaysLabelled.indexOf(h.id) !== -1 || (input !== null && input.hoverHotspot !== null && input.hoverHotspot.id === h.id);
    if (show) pill(ctx, h.x + h.w / 2, h.y - 14, h.label);
  }
  if (input !== null && input.hoverHotspot !== null && input.mouseX >= 0) {
    ctx.font = '600 12px Georgia, serif';
    ctx.fillStyle = '#f2e3b3';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${input.hoverVerb}: ${input.hoverHotspot.label}`, input.mouseX + 18, input.mouseY + 4);
  }

  // Title and hints, top corners.
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = 'rgba(242, 227, 179, 0.9)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText("The Keeper's Last Light", 24, 36);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(242, 227, 179, 0.6)';
  ctx.fillText('Gullrock Lighthouse — the storm night', 24, 56);
  ctx.textAlign = 'right';
  ctx.fillText('M mute · H help · Esc cancel', CANVAS_WIDTH - 24, 36);
  if (state.muted) {
    ctx.fillStyle = 'rgba(242, 227, 179, 0.9)';
    ctx.fillText('Muted', CANVAS_WIDTH - 24, 56);
  }
  ctx.textAlign = 'left';

  // Dialogue box above the inventory strip.
  const line = currentLine(world);
  if (line !== null) {
    const box = DIALOGUE_BOX;
    ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
    ctx.strokeStyle = 'rgba(232, 196, 106, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8c46a';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(line.speaker, box.x + 20, box.y + 26);
    ctx.fillStyle = '#f2ead0';
    ctx.font = '17px Georgia, serif';
    const lines = wrapText(ctx, visibleText(dialogue, world), box.w - 40);
    for (let i = 0; i < lines.length; i += 1) ctx.fillText(lines[i], box.x + 20, box.y + 54 + i * 24);
    ctx.fillStyle = 'rgba(242, 227, 179, 0.6)';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('click ▾', box.x + box.w - 16, box.y + box.h - 12);
    ctx.textAlign = 'left';
  }

  // Inventory strip: two objects from the start, more as the story gives them.
  const bar = INVENTORY_BAR;
  ctx.fillStyle = '#141a28';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = 'rgba(232, 196, 106, 0.5)';
  ctx.fillRect(bar.x, bar.y, bar.w, 1);
  ctx.fillStyle = '#e8c46a';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('Inventory', 16, bar.y + 20);
  for (let i = 0; i < state.inventory.length; i += 1) {
    const id = state.inventory[i];
    const def = itemDef(id);
    if (def === null) continue;
    const slotX = 150 + i * 150;
    const selected = state.selected === id;
    const hovered = input !== null && input.hoverItem === id;
    ctx.fillStyle = selected ? 'rgba(232, 196, 106, 0.25)' : hovered ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.roundRect(slotX, bar.y + 8, 138, 48, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8c46a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawItemIcon(ctx, def.icon, slotX + 26, bar.y + 32, 40);
    ctx.fillStyle = '#f2e3b3';
    ctx.font = '600 13px Georgia, serif';
    ctx.fillText(def.name, slotX + 52, bar.y + 28);
    ctx.fillStyle = 'rgba(242, 227, 179, 0.65)';
    ctx.font = '11px Georgia, serif';
    ctx.fillText(selected ? 'Selected' : 'Click to select', slotX + 52, bar.y + 45);
  }

  // Help overlay.
  if (input !== null && input.helpOpen) {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.92)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#f2e3b3';
    ctx.font = '700 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('How to play', CANVAS_WIDTH / 2, 220);
    ctx.font = '18px Georgia, serif';
    const help = [
      'Click a hotspot — Wren walks there, then acts.',
      'Click an inventory item to select it, then click a hotspot to use it.',
      'Right-click or Esc cancels the selection.',
      'Click dialogue to read it at once, then to continue.',
      'M mute · H help · R restart after you win.',
      '',
      'Your task: light the Great Lamp before dawn.',
    ];
    for (let i = 0; i < help.length; i += 1) ctx.fillText(help[i], CANVAS_WIDTH / 2, 270 + i * 32);
    ctx.textAlign = 'left';
  }

  // The win banner: dawn, the ship's horn, the light is lit.
  if (state.won) {
    const glow = ctx.createRadialGradient(640, 380, 20, 640, 380, 700);
    glow.addColorStop(0, 'rgba(255, 215, 120, 0.35)');
    glow.addColorStop(1, 'rgba(255, 215, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = 'rgba(10, 14, 24, 0.88)';
    ctx.beginPath();
    ctx.roundRect(340, 250, 600, 230, 14);
    ctx.fill();
    ctx.strokeStyle = '#e8c46a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e8c46a';
    ctx.font = '700 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE LIGHT IS LIT', 640, 320);
    ctx.fillStyle = '#f2ead0';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Dawn breaks over Gullrock. The ship sees your light', 640, 360);
    ctx.fillText('and sails home safe.', 640, 386);
    ctx.fillStyle = '#e8c46a';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`Wren lit the lamp in ${state.winClicks} clicks and ${state.winSeconds} seconds.`, 640, 428);
    ctx.fillStyle = 'rgba(242, 227, 179, 0.75)';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Press R to play again', 640, 460);
    ctx.textAlign = 'left';
  }

  // Vignette: the room's edges fall into dark.
  const vignette = ctx.createRadialGradient(640, 400, 320, 640, 400, 760);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // The custom cursor: a verb that says what answers back.
  if (input !== null && input.mouseX >= 0 && !state.won) {
    ctx.strokeStyle = '#e8c46a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.mouseX, input.mouseY, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8c46a';
    ctx.beginPath();
    ctx.arc(input.mouseX, input.mouseY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 13px Georgia, serif';
    ctx.fillStyle = '#f2e3b3';
    ctx.fillText(input.hoverVerb, input.mouseX + 16, input.mouseY - 12);
  }
}
