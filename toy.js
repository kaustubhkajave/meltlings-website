// The first screen: drop friends on the table, and two of a kind melt into the next one.
const room = document.querySelector('.room'), canvas = document.getElementById('toy'), ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const RADII = [.27, .36, .47, .58, .71, .85, 1, 1.17, 1.36], TOP = RADII.length - 1, STEP = 1 / 120;
const pictures = RADII.map((_, i) => { const im = new Image(); im.src = `img/friends/${i}.webp`; return im; });
let W, H, floor, unit, limit, friends = [], puffs = [], running = false, seen = true, last = 0, debt = 0, turn = 0;

const size = (tier) => unit * RADII[tier] ** .72;
function measure() {
  const old = W; W = room.clientWidth; H = room.clientHeight; const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  floor = H - document.querySelector('.table').offsetHeight + 16; unit = Math.min(84, 34 + W * .052); limit = W * H * .2;
  for (const f of friends) { if (old) f.x *= W / old; f.r = size(f.tier); f.y = Math.min(f.y, floor - f.r); }
}
const add = (tier, x, y, grow = 1) => { const r = size(tier), f = { tier, r, x: Math.max(r, Math.min(W - r, x)), y, vx: 0, vy: 0, tilt: 0, spin: 0, squash: 0, wobble: 0, grow, gone: 0 }; friends.push(f); return f; };

function step() {
  for (const f of friends) {
    f.vy += 2300 * STEP; f.vx *= .994; f.x += f.vx * STEP; f.y += f.vy * STEP;
    f.grow += (1 - f.grow) * .09;
    f.wobble += (-f.squash * 420 - f.wobble * 13) * STEP; f.squash += f.wobble * STEP;            // jelly
    f.spin += (f.vx / f.r * 3 - f.tilt * 60 - f.spin * 9) * STEP; f.tilt += f.spin * STEP;         // leans, then stands up again
  }
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < friends.length; i++) for (let j = i + 1; j < friends.length; j++) {
      const a = friends[i], b = friends[j], dx = b.x - a.x, dy = b.y - a.y, ra = a.r * a.grow, rb = b.r * b.grow, gap = Math.hypot(dx, dy) || 1, over = ra + rb - gap;
      if (over <= 0) continue;
      if (a.tier === b.tier && a.tier < TOP && a.grow > .8 && b.grow > .8) { melt(a, b); return; }
      const nx = dx / gap, ny = dy / gap, ma = a.r ** 2, mb = b.r ** 2, share = mb / (ma + mb), push = over * .5;
      a.x -= nx * push * share; a.y -= ny * push * share; b.x += nx * push * (1 - share); b.y += ny * push * (1 - share);
      const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (speed < 0) { const hit = -speed * 1.12; a.vx -= nx * hit * share; a.vy -= ny * hit * share; b.vx += nx * hit * (1 - share); b.vy += ny * hit * (1 - share); if (speed < -130) { a.wobble -= speed * .004; b.wobble -= speed * .004; } }
    }
    for (const f of friends) {
      const r = f.r * f.grow;
      if (f.y > floor - r) { f.y = floor - r; if (f.vy > 0) { if (f.vy > 130) f.wobble += Math.min(f.vy, 1400) * .005; f.vy *= -.16; } f.vx *= .985; }
      if (f.x < r) { f.x = r; f.vx = Math.abs(f.vx) * .3; } else if (f.x > W - r) { f.x = W - r; f.vx = -Math.abs(f.vx) * .3; }
    }
  }
}
function melt(a, b) {
  friends = friends.filter((f) => f !== a && f !== b);
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, f = add(a.tier + 1, x, y, .72); f.wobble = 3.4; f.vy = -190;
  for (const from of [a, b]) puffs.push({ tier: a.tier, r: from.r, x: from.x, y: from.y, to: f, age: 0 });
}
function picture(tier, x, y, r, tilt = 0, squash = 0) {
  const im = pictures[tier]; if (!im.complete || !im.naturalWidth) return;
  const s = r / .322, k = Math.max(-.16, Math.min(.2, squash));
  ctx.save(); ctx.translate(x, y + r); ctx.scale(1 + k, 1 - k); ctx.translate(0, -r); ctx.rotate(Math.max(-.5, Math.min(.5, tilt))); ctx.drawImage(im, -s / 2, -s * .515, s, s); ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  for (const f of friends) {
    const up = Math.max(0, floor - f.y - f.r), a = .24 * Math.max(0, 1 - up / 150); if (!a) continue;
    const g = ctx.createRadialGradient(0, 0, f.r * .35, 0, 0, f.r); g.addColorStop(0, `rgb(90 24 64 / ${a * 1.7})`); g.addColorStop(1, 'rgb(90 24 64 / 0)');
    ctx.save(); ctx.translate(f.x, floor); ctx.scale(1.08 + up / 300, .2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, f.r, 0, 7); ctx.fill(); ctx.restore();
  }
  for (const p of puffs) { const t = p.age / .16; ctx.globalAlpha = 1 - t; picture(p.tier, p.x + (p.to.x - p.x) * t, p.y + (p.to.y - p.y) * t, p.r); } ctx.globalAlpha = 1;
  for (const f of friends) { ctx.globalAlpha = 1 - f.gone; picture(f.tier, f.x, f.y, f.r * f.grow * (1 - f.gone * .4), f.tilt, f.squash); } ctx.globalAlpha = 1;
}
const resting = () => !puffs.length && friends.every((f) => !f.gone && Math.hypot(f.vx, f.vy) < 26 && Math.abs(f.squash) < .004 && Math.abs(f.tilt) < .01 && f.grow > .995);
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; debt += dt;
  while (debt > STEP) { step(); debt -= STEP; }
  for (const p of puffs) p.age += dt; puffs = puffs.filter((p) => p.age < .16);
  for (const f of friends) if (f.gone) f.gone += dt * 4; friends = friends.filter((f) => f.gone < 1);
  draw(); still = resting() ? still + dt : 0; if (seen && still < .6) requestAnimationFrame(frame); else running = false;
}
let still = 0;
function wake() {
  if (calm.matches) { for (let i = 0; i < 900; i++) step(); puffs = []; friends = friends.filter((f) => !f.gone); for (const f of friends) f.squash = f.tilt = 0; draw(); return; }
  still = 0; if (!running && seen) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
const NEXT = [2, 0, 3, 1, 2, 4, 1, 3, 0, 4];
function drop(x) {
  const tier = NEXT[turn++ % NEXT.length]; add(tier, x, -size(tier));
  const here = friends.filter((f) => !f.gone); if (here.reduce((sum, f) => sum + f.r ** 2 * 3.6, 0) > limit) here.slice(0, -1).sort((a, b) => b.tier - a.tier)[0].gone = .01;  // make room
  wake();
}
room.addEventListener('click', (e) => { if (e.target.closest('a, button')) return; drop(e.clientX - room.getBoundingClientRect().left); });
document.getElementById('drop').addEventListener('click', () => drop(W * (.22 + .56 * Math.random())));
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(room);
new ResizeObserver(() => { measure(); draw(); wake(); }).observe(room);

measure();
const wide = W >= 760, start = wide ? [[7, .15], [2, .27], [5, .36], [0, .46], [4, .56], [1, .65], [6, .75], [3, .89]] : [[6, .2], [1, .42], [5, .8], [3, .56], [0, .3]];
Promise.all(pictures.map((im) => im.decode().catch(() => {}))).then(() => { start.forEach(([tier, x], i) => add(tier, W * x, -100 - i * 150)); wake(); });
for (const b of document.querySelectorAll('.shelf button')) b.addEventListener('click', () => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); });
