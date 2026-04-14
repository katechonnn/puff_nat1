// ─── V3: NEON GLOW — STACK EDIT ──────────────────────────────────────────────
// Each click adds more inflation. It slowly bleeds off on its own.
// Stack enough clicks and the whole screen whites out.
// Paste into editor.p5js.org and run.

const WORD        = "NATURAL";
const SAMPLE_STEP = 6;
const MAX_INF     = 4.0;   // how far it can stack
const CLICK_ADD   = 0.38;  // inflation added per click
const DECAY_RATE  = 0.28;  // how fast it bleeds off per second

let pts       = [];
let inflation = 0;

const COLS = [
  [0,   255, 240],
  [255,  30, 200],
  [245, 230,   0],
  [80,  160, 255],
  [255,  90, 130],
];

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(RGB);
  sampleText();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  sampleText();
}

function sampleText() {
  const W  = windowWidth;
  const H  = windowHeight;
  const sz = min(W / (WORD.length * 0.72), 175);

  const c   = document.createElement('canvas');
  c.width   = W;
  c.height  = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle    = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle    = '#fff';
  ctx.font         = `bold ${sz}px Georgia, serif`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(WORD, W / 2, H / 2);

  const px = ctx.getImageData(0, 0, W, H).data;
  pts = [];

  for (let x = 0; x < W; x += SAMPLE_STEP) {
    for (let y = 0; y < H; y += SAMPLE_STEP) {
      const i = (x + y * W) * 4;
      if (px[i] > 128) {
        pts.push({
          x:     x,
          y:     y,
          r:     random(4, 9),
          phase: random(TWO_PI),
          col:   random(COLS),
        });
      }
    }
  }
}

function mousePressed() {
  inflation = min(inflation + CLICK_ADD, MAX_INF);
}

function updateInflation() {
  const dt = deltaTime / 1000;
  inflation = max(inflation - DECAY_RATE * dt, 0);
}

function ease(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

function draw() {
  updateInflation();

  background(4, 2, 16);

  // normalised 0–1 for visual effects, raw value for scale
  const infN = min(inflation / MAX_INF, 1);       // 0–1 normalised
  const inf  = ease(min(inflation, 1));            // eased, capped for petal math
  const t    = frameCount * 0.035;

  // whole-canvas scale grows with stacking
  push();
  translate(width / 2, height / 2);
  scale(1 + infN * 3.5);
  translate(-width / 2, -height / 2);

  blendMode(ADD);

  for (const p of pts) {
    const pulse = 0.82 + sin(t + p.phase) * 0.18;
    const r     = p.r * pulse * lerp(1, 2.4, inf);
    const [cr, cg, cb] = p.col;

    noStroke();

    // wide soft halo — brightens with each stack level
    fill(cr, cg, cb, 12 + infN * 30);
    circle(p.x, p.y, r * 7);

    // mid glow ring
    fill(cr, cg, cb, 35 + infN * 60);
    circle(p.x, p.y, r * 3.2);

    // bright inner
    fill(cr, cg, cb, 180);
    circle(p.x, p.y, r * 1.0);

    // white-hot core — grows with stacking
    fill(255, 255, 255, 150 * infN);
    circle(p.x, p.y, r * (0.35 + infN * 1.4));
  }

  blendMode(BLEND);
  pop();

  // vignette — weakens as it overloads
  const vignAlpha = lerp(0.72, 0.08, infN);
  const g = drawingContext.createRadialGradient(
    width / 2, height / 2, height * 0.25,
    width / 2, height / 2, height * 0.9
  );
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,12,${vignAlpha})`);
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, width, height);

  // stack counter
  if (inflation > 0.05) {
    blendMode(BLEND);
    noStroke();
    fill(0, 255, 240, 160);
    textAlign(LEFT, TOP);
    textFont('Courier New');
    textSize(10);
    const bars = '█'.repeat(floor(inflation / CLICK_ADD));
    text(bars, 18, 18);
  }

  // hint text
  if (inflation < 0.02) {
    noStroke();
    fill(0, 255, 240, abs(sin(frameCount * 0.03)) * 140);
    textAlign(CENTER, CENTER);
    textFont('Courier New');
    textSize(11);
    text('CLICK TO INFLATE', width / 2, height * 0.62);
  }
}