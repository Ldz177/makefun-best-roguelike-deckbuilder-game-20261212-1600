// particles.js — the living abyss behind the UI: a canvas of god-rays,
// drifting marine snow, rising bubbles and silhouetted drowned ruins, plus
// burst particles (embers, sparks, soul wisps) fired by combat events.
// One rAF loop; deterministic first frame so screenshots always look rich.

let canvas, ctx, W = 1280, H = 800;
let motes = [], bubbles = [], bursts = [];
let running = false;
let t = 0;

export function initBackground(el) {
  canvas = el;
  ctx = canvas.getContext('2d');
  resize();
  seedField();
  if (!running) { running = true; requestAnimationFrame(frame); }
}

function resize() {
  W = canvas.width = 1280;
  H = canvas.height = 800;
}

function seedField() {
  motes = Array.from({ length: 130 }, (_, i) => ({
    x: (i * 173.3) % W, y: (i * 291.7) % H,
    r: 0.8 + (i % 5) * 0.55, speed: 0.08 + (i % 7) * 0.035,
    drift: Math.sin(i * 1.7) * 0.25, warm: i % 9 === 0,
  }));
  bubbles = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 311.9) % W, y: (i * 197.3) % H,
    r: 1.6 + (i % 6) * 1.1, speed: 0.35 + (i % 5) * 0.16, wob: i * 0.9,
  }));
}

// Combat bursts: kind picks colour/gravity — ember rises, spark flies,
// soul drifts up slow, splash falls.
export function burst(x, y, kind = 'ember', count = 22) {
  const palette = {
    ember: ['#ffd98a', '#ff9d4a', '#ff6a3a'],
    spark: ['#ffffff', '#ffe9b0', '#ffc46a'],
    soul: ['#b8ffe9', '#7fe8d4', '#d9fff4'],
    splash: ['#9fd9ff', '#5fb8e8', '#d9f2ff'],
    venom: ['#b8ff9d', '#6ad94a', '#e2ffc4'],
  }[kind] || ['#ffd98a'];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 3.4;
    bursts.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'soul' || kind === 'ember' ? 1.1 : 0.2),
      r: 1.4 + Math.random() * 3.2,
      life: 1, decay: 0.012 + Math.random() * 0.02,
      color: palette[i % palette.length],
      gravity: kind === 'splash' ? 0.09 : kind === 'soul' ? -0.012 : 0.03,
    });
  }
}

function frame() {
  t += 1 / 60;
  drawScene();
  requestAnimationFrame(frame);
}

function drawScene() {
  // Depth gradient: teal shallows above, near-black trench below.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0d2f42');
  grad.addColorStop(0.42, '#082233');
  grad.addColorStop(0.78, '#04121f');
  grad.addColorStop(1, '#02080f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Lantern-warm glow low-left where the keeper stands.
  const glow = ctx.createRadialGradient(215, 520, 30, 215, 520, 560);
  glow.addColorStop(0, 'rgba(255,196,106,0.20)');
  glow.addColorStop(0.5, 'rgba(255,160,70,0.07)');
  glow.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // God-rays slanting from the surface, slowly breathing.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 250 + Math.sin(t * 0.24 + i * 1.9) * 26;
    const alpha = 0.045 + 0.025 * Math.sin(t * 0.4 + i * 2.4);
    const ray = ctx.createLinearGradient(x, 0, x + 190, H);
    ray.addColorStop(0, `rgba(150,220,255,${alpha})`);
    ray.addColorStop(1, 'rgba(150,220,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 88, 0);
    ctx.lineTo(x + 300, H); ctx.lineTo(x + 130, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  drawRuins();

  // Marine snow.
  for (const m of motes) {
    m.y -= m.speed; m.x += m.drift * 0.4 + Math.sin(t + m.y * 0.01) * 0.12;
    if (m.y < -4) { m.y = H + 4; m.x = Math.random() * W; }
    if (m.x < -4) m.x = W + 4; if (m.x > W + 4) m.x = -4;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fillStyle = m.warm ? 'rgba(255,217,138,0.75)' : 'rgba(190,225,245,0.5)';
    ctx.fill();
  }
  // Bubbles.
  for (const b of bubbles) {
    b.y -= b.speed; b.x += Math.sin(t * 2 + b.wob) * 0.35;
    if (b.y < -8) { b.y = H + 8; b.x = Math.random() * W; }
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(180,230,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(230,250,255,0.55)';
    ctx.fill();
  }
  // Combat bursts.
  bursts = bursts.filter((p) => p.life > 0);
  for (const p of bursts) {
    p.x += p.vx; p.y += p.vy; p.vy += p.gravity;
    p.vx *= 0.985; p.life -= p.decay;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life + 0.4, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Vignette to seat the UI.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

// Silhouetted drowned architecture along the trench floor and far wall:
// broken arches, a leaning tower, colonnades — drawn once per frame cheap.
function drawRuins() {
  ctx.fillStyle = 'rgba(4,16,26,0.85)';
  // Far colonnade.
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 148;
    const h = 150 + ((i * 67) % 90);
    ctx.fillRect(x, H - h, 26, h);
    ctx.fillRect(x - 6, H - h - 12, 38, 12);
  }
  ctx.fillRect(0, H - 44, W, 44);
  // Leaning lighthouse tower, right side — the place you are descending.
  ctx.save();
  ctx.translate(1148, H);
  ctx.rotate(0.045);
  ctx.fillStyle = 'rgba(3,12,20,0.92)';
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.lineTo(-34, -430); ctx.lineTo(34, -430); ctx.lineTo(52, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-44, -472, 88, 44);
  ctx.beginPath();
  ctx.moveTo(-52, -472); ctx.lineTo(0, -522); ctx.lineTo(52, -472);
  ctx.closePath(); ctx.fill();
  // Lit windows up the tower.
  ctx.fillStyle = 'rgba(255,205,110,0.75)';
  for (let i = 0; i < 6; i++) ctx.fillRect(-7, -400 + i * 62, 14, 20);
  ctx.fillStyle = 'rgba(255,224,150,0.95)';
  ctx.beginPath(); ctx.arc(0, -450, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Broken arch, left.
  ctx.strokeStyle = 'rgba(4,16,26,0.9)';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(120, H - 60, 130, Math.PI, Math.PI * 1.72);
  ctx.stroke();
}
