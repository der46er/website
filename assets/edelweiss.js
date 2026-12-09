(() => {
// Easter egg: press the name five times quickly and a giant edelweiss takes over the screen.
const name = document.querySelector('main h2');
const de = () => localStorage.getItem('siteLang') === 'de';

// a native dialog still gives Escape as a way out and keeps keyboard focus inside
const dlg = document.createElement('dialog');
dlg.setAttribute('aria-label', 'Edelweiss');
dlg.style.cssText = 'position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:#07080b';
dlg.innerHTML = `
  <canvas tabindex="0" role="img" style="display:block;width:100%;height:100%;touch-action:none;cursor:grab"></canvas>
  <p style="position:absolute;left:0;right:0;bottom:max(16px,env(safe-area-inset-bottom));margin:0;transition:opacity .4s ease;text-align:center;color:#a1a1aa;font:500 13px 'JetBrains Mono',monospace;pointer-events:none"></p>`;
document.body.append(dlg);
const cv = dlg.querySelector('canvas'), ctx = cv.getContext('2d');
dlg.addEventListener('click', e => e.stopPropagation());   // clicks in here must not plant garden flowers
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WORD = 'edelweiss', RAMP = '.·:-=+*';

// ---- the flower: a cloud of surface points, each with a normal ----
const pts = [];
let seed = 46;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function surface(fn, nu, nv, color) {
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv * 2 - 1;
    const p = fn(u, v), a = fn(u + .01, v), b = fn(u, v + .01);
    const x = a.map((c, k) => c - p[k]), y = b.map((c, k) => c - p[k]);
    let n = [x[1]*y[2] - x[2]*y[1], x[2]*y[0] - x[0]*y[2], x[0]*y[1] - x[1]*y[0]];
    const l = Math.hypot(...n) || 1;
    pts.push({ p, n: n.map(c => c / l), c: color(u, v), i: pts.length,
               dir: [rnd() - .5, rnd() - .5, rnd() - .2], delay: rnd() });
  }
}

function petals(count, offset, len, width, lift, base) {
  for (let k = 0; k < count; k++) {
    const ang = offset + k / count * Math.PI * 2 + (rnd() - .5) * .25;
    const L = len * (.82 + rnd() * .32), W = width * (.85 + rnd() * .3), bend = (rnd() - .5) * .22;
    surface((u, v) => {
      const t = Math.max(0, Math.min(1, u));
      const half = W * Math.pow(Math.sin(Math.PI * Math.pow(t * .94 + .03, .75)), .9) * (1 - .35 * t);
      const fuzz = 1 + .13 * Math.sin(t * 61 + v * 7) * Math.abs(v);   // woolly edge
      const r = .12 + t * L, side = v * half * fuzz + bend * t * t;
      const z = base + lift * Math.sin(t * 2.2) + .07 * v * v - .03 * Math.cos(v * 9) * (1 - t);
      return [Math.cos(ang) * r - Math.sin(ang) * side, Math.sin(ang) * r + Math.cos(ang) * side, z];
    }, 70, 20, (u, v) => {
      const green = Math.max(0, 1 - u * 3), rib = Math.abs(v) < .12 ? 14 : 0;
      return [236 - green * 70 - rib, 240 - green * 30 - rib, 232 - green * 90 - rib];
    });
  }
}
petals(9, 0, 1.22, .25, .10, 0);     // long outer bracts
petals(7, .35, .76, .20, .24, .06);  // shorter upper ring

// yellow flower heads in the middle
[[0, 0, .17], ...[...Array(6)].map((_, k) => [Math.cos(k * 1.047) * .29, Math.sin(k * 1.047) * .29, .13])]
  .forEach(([cx, cy, R]) => surface((u, v) => {
    const t = u * 1.5, a = v * Math.PI;
    return [cx + R * Math.sin(t) * Math.cos(a), cy + R * Math.sin(t) * Math.sin(a), .24 + R * Math.cos(t)];
  }, 14, 30, (u) => u > .75 ? [120, 130, 45] : u < .3 ? [255, 225, 90] : [235, 180, 40]));

// ---- view and animation ----
let W, H, cell, cols, rows, depth, hit;
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cell = Math.max(6, Math.min(W, H) / 95);
  cols = Math.ceil(W / cell); rows = Math.ceil(H / (cell * 1.35));
  depth = new Float32Array(cols * rows); hit = new Array(cols * rows);
}
addEventListener('resize', () => dlg.open && resize());

let yaw = 0, pitch = -.65, spin = 0, start = 0, burst = 0, drag = null;
const GROW = 900, SCATTER = 1600, FADE = 600, LOCK = 1500, PAUSE = 600;
let opened = 0, lastTap = 0, leaving = false;
const hint = dlg.querySelector('p');

const fade = (from, to) => dlg.animate([{ opacity: from }, { opacity: to }], { duration: FADE, easing: 'ease', fill: 'forwards' });
function leave() {
  if (leaving) return;
  leaving = true;
  const out = fade(1, 0);
  out.finished.then(() => { dlg.close(); out.cancel(); });
}
dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });   // Escape fades out too
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

function scatter() {
  const now = performance.now(), spamming = now - lastTap < PAUSE;
  lastTap = now;
  if (burst || leaving || spamming || now - opened < LOCK) return;
  if (calm) return leave();
  burst = performance.now();
}
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  yaw += dx * .008; pitch += dy * .008;
  drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
});
cv.addEventListener('pointerup', () => { if (drag && drag.moved < 6) scatter(); drag = null; });
cv.addEventListener('pointercancel', () => drag = null);
cv.addEventListener('keydown', e => {
  const turn = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key];
  if (turn) { yaw += turn[0]; pitch += turn[1]; e.preventDefault(); }
  if (e.key === 'Enter' || e.key === ' ') { scatter(); e.preventDefault(); }
});

function frame(now) {
  if (!dlg.open) return;
  if (burst && now - burst > SCATTER - FADE) leave();   // fade back while the pieces still fly
  hint.style.opacity = now - opened > LOCK ? 1 : 0;      // the hint appears once clicking works
  const age = now - start;
  ctx.fillStyle = '#07080b'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  const grow = ease(age / GROW), out = burst ? (now - burst) / SCATTER : 0;
  if (!calm && !drag) spin += .003;
  const cs = Math.cos(spin), ss = Math.sin(spin), cp = Math.cos(pitch), sp = Math.sin(pitch), cyw = Math.cos(yaw), syw = Math.sin(yaw);
  const rotate = ([x, y, z]) => {
    [x, y] = [x * cs - y * ss, x * ss + y * cs];
    [y, z] = [y * cp - z * sp, y * sp + z * cp];
    return [x * cyw + z * syw, y, z * cyw - x * syw];
  };

  const size = Math.min(W, H) * .3 * grow;
  depth.fill(-1e9); hit.fill(null);
  for (const q of pts) {
    let [x, y, z] = rotate(q.p);
    const fly = Math.max(0, out * 1.4 - q.delay * .4);
    x += q.dir[0] * fly * fly * 4 + fly * fly * 1.5;
    y += q.dir[1] * fly * fly * 4;
    z += q.dir[2] * fly * 2;
    const per = 4 / (4 - Math.min(z, 2));
    const col = Math.floor((W / 2 + x * size * per) / cell), row = Math.floor((H / 2 - y * size * per) / (cell * 1.35));
    if (col < 0 || row < 0 || col >= cols || row >= rows) continue;
    const i = row * cols + col;
    if (z > depth[i]) { depth[i] = z; hit[i] = q; }
  }

  ctx.font = `500 ${cell * 1.35}px 'JetBrains Mono', monospace`;
  for (let i = 0; i < hit.length; i++) {
    const q = hit[i];
    if (!q) continue;
    const n = rotate(q.n);
    const lit = Math.abs(n[0] * -.45 + n[1] * .55 + n[2] * .7);
    const shade = Math.min(1, .22 + lit * .8 + depth[i] * .12);
    const col = i % cols, row = (i / cols) | 0;
    // bright cells spell the word, dim ones use light punctuation
    const head = q.c[2] < 100;   // the yellow flower heads get round glyphs
    const ch = head ? '@o*o'[(col + row) % 4] : shade > .68 ? WORD[(col + row * 3) % WORD.length] : RAMP[Math.max(0, Math.floor(shade * RAMP.length))];
    ctx.globalAlpha = (1 - ease(out) * .9) * Math.min(1, grow * 1.5);
    ctx.fillStyle = `rgb(${q.c.map(c => (c * shade) | 0)})`;
    ctx.fillText(ch, (col + .5) * cell, (row + .5) * cell * 1.35);
  }
  ctx.globalAlpha = 1;

  // soft bloom: the picture added back onto itself, blurred
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = .45;
  ctx.filter = 'blur(10px)';
  ctx.drawImage(cv, 0, 0);
  ctx.restore();

  requestAnimationFrame(frame);
}
function open() {
  yaw = 0; pitch = -.65; burst = 0; drag = null;
  cv.setAttribute('aria-label', de() ? 'Ein Edelweiß aus Textzeichen. Ziehen oder Pfeiltasten zum Drehen, Klick oder Enter zerstreut es und führt zurück.'
                                     : 'An edelweiss made of text characters. Drag or use the arrow keys to turn it. Click or press Enter to scatter it and go back.');
  dlg.querySelector('p').textContent = de() ? 'ziehen zum Drehen · klicken zum Zurückgehen' : 'drag to turn · click to go back';
  leaving = false;
  opened = lastTap = performance.now();
  hint.style.opacity = 0;
  dlg.showModal();
  fade(0, 1);
  resize();
  cv.focus();
  start = performance.now() - (calm ? GROW : 0);
  requestAnimationFrame(frame);
}

if (name) {
  name.setAttribute('role', 'button');
  name.tabIndex = 0;
  name.style.cssText += 'cursor:pointer;width:fit-content;user-select:none;touch-action:manipulation';
  let presses = [];
  const press = () => {
    const now = performance.now();
    presses = [...presses.filter(t => now - t < 2500), now];
    // a small nudge each time, so people notice that pressing does something
    if (!calm) name.animate([{ transform: 'scale(1)' }, { transform: `scale(${1 + presses.length * .06})` }, { transform: 'scale(1)' }], 180);
    if (presses.length >= 5) { presses = []; open(); }
  };
  name.addEventListener('click', e => { e.stopPropagation(); press(); });
  name.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
}
})();
