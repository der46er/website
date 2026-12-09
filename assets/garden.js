// Big ASCII flowers behind the page. Each click adds one; once the screen is full, the next click blows them all apart.
(() => {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100lvh;z-index:-1;pointer-events:none';
  document.body.prepend(cv);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const CW = 5, CH = 7.5, FONT = "500 8.5px 'JetBrains Mono', ui-monospace, monospace";
  const DETAIL = .55;
  const ALNUM = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- 3D shapes: clouds of surface points. z is the flower's own axis ----
  function surface(out, fn, nu, nv, color) {
    // fewer points than the shapes ask for: still enough to fill every character cell, and much faster to build
    nu = Math.ceil(nu * DETAIL); nv = Math.ceil(nv * DETAIL);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv * 2 - 1;
      const p = fn(u, v), a = fn(u + .01, v), b = fn(u, v + .01);
      const s = a.map((c, k) => c - p[k]), t = b.map((c, k) => c - p[k]);
      const n = [s[1]*t[2] - s[2]*t[1], s[2]*t[0] - s[0]*t[2], s[0]*t[1] - s[1]*t[0]];
      const l = Math.hypot(...n) || 1;
      out.push({ p, n: n.map(c => c / l), c: color(u, v) });
    }
  }
  // a petal wrapped around the axis: angle, half-width in radians, radius and height along its length
  const wrap = (angle, half, radius, height) => (u, v) => {
    const t = clamp(u, 0, 1), a = angle + v * half(t), r = radius(t, v);
    return [Math.cos(a) * r, Math.sin(a) * r, height(t, v)];
  };

  // A point's tone is 0 (petal base) to 1 (tip), RIM for the lit edge, HEART for the middle.
  const RIM = 2, HEART = 3;

  // a flat-ish ring of petals around the middle
  function ring(out, { count, offset = 0, len, width, lift, base = 0, round = false, rim = .94 }) {
    for (let k = 0; k < count; k++) {
      const ang = offset + k / count * Math.PI * 2, L = len * (k % 2 ? .9 : 1.04);
      surface(out, (u, v) => {
        const t = clamp(u, 0, 1);
        const half = width * (round ? Math.pow(t, .45) * Math.sqrt(1 - Math.pow(t, 4) * .93)
                                    : Math.pow(Math.sin(Math.PI * Math.pow(t * .94 + .03, .75)), .9) * (1 - .35 * t));
        const r = .1 + t * L, side = v * half * (1 + .08 * Math.sin(t * 61 + v * 7) * Math.abs(v));
        return [Math.cos(ang) * r - Math.sin(ang) * side, Math.sin(ang) * r + Math.cos(ang) * side,
                base + lift * Math.sin(t * 2.2) + .09 * v * v];
      }, 70, 30, (u, v) => Math.abs(v) > rim || u > .97 ? RIM : u);
    }
  }
  function dome(out, cx, cy, z, R) {
    surface(out, (u, v) => [cx + R * Math.sin(u * 1.5) * Math.cos(v * Math.PI), cy + R * Math.sin(u * 1.5) * Math.sin(v * Math.PI), z + R * .7 * Math.cos(u * 1.5)],
            24, 48, () => HEART);
  }

  const WHITE = [[190, 200, 215], [245, 246, 250], [255, 255, 255]];
  // each palette: petal base, petal tip, rim, middle
  const P = {
    red:    [[95, 8, 30], [235, 35, 65], [255, 130, 150], [250, 200, 60]],
    pink:   [[190, 40, 110], [255, 135, 190], [255, 210, 230], [255, 215, 70]],
    orange: [[200, 55, 20], [255, 150, 40], [255, 215, 130], [120, 60, 20]],
    yellow: [[225, 120, 10], [255, 220, 50], [255, 245, 170], [130, 75, 25]],
    violet: [[60, 25, 130], [165, 100, 245], [215, 185, 255], [255, 210, 60]],
    blue:   [[25, 45, 150], [70, 135, 255], [170, 210, 255], [255, 235, 140]],
    cyan:   [[10, 90, 130], [60, 215, 225], [190, 250, 250], [255, 225, 90]],
    coral:  [[200, 40, 60], [255, 125, 100], [255, 195, 170], [255, 215, 80]],
    white:  [...WHITE, [250, 195, 45]]
  };

  const SHAPES = {
    edelweiss: {
      tilt: -.6, colors: [[[166, 210, 142], [236, 240, 232], [246, 248, 242], [250, 200, 55]]],
      points(out) {
        ring(out, { count: 9, len: 1.22, width: .25, lift: .10, rim: 2 });
        ring(out, { count: 7, offset: .35, len: .76, width: .20, lift: .24, base: .06, rim: 2 });
        for (let k = 0; k < 7; k++) dome(out, k ? Math.cos(k * 1.047) * .29 : 0, k ? Math.sin(k * 1.047) * .29 : 0, .24, k ? .13 : .17);
      }
    },
    rose: {
      tilt: -.55, colors: [P.red, P.pink, P.coral, P.violet, P.yellow, P.white],
      points(out) {
        // rings from the tight heart outwards: petals, radius, height, flare, twist
        [[3, .22, .66, 0, 0], [3, .38, .62, .04, 1.1], [4, .58, .52, .12, .4], [5, .82, .36, .24, 1.0], [5, 1.04, .14, .34, .3]]
          .forEach(([count, R, H, flare, twist]) => {
            for (let k = 0; k < count; k++)
              surface(out, wrap(twist + k / count * Math.PI * 2,
                  t => (Math.PI / count) * 1.3 * Math.sqrt(1 - Math.pow(t, 6) * .75),
                  (t, v) => R * Math.sin(t * 1.5) + flare * Math.pow(t, 4) - .035 * v,
                  (t, v) => H * t - flare * .5 * Math.pow(t, 5) - .13 * v * v * t),
                44, 60, (u, v) => u > .9 || Math.abs(v) > .92 ? RIM : u);
          });
      }
    },
    dahlia: {
      tilt: -.5, colors: [P.orange, P.pink, P.violet, P.red, P.coral],
      points(out) {
        [[16, 1.18, .17, .08], [13, .94, .16, .2], [11, .7, .14, .32], [8, .46, .12, .42], [6, .26, .09, .5]]
          .forEach(([count, len, width, lift], i) => ring(out, { count, offset: i * .21, len, width, lift, base: i * .05, rim: .86 }));
      }
    },
    lotus: {
      tilt: -.75, colors: [P.pink, P.white, P.cyan, P.violet],
      points(out) {
        ring(out, { count: 9, len: 1.15, width: .3, lift: .22, rim: .9 });
        ring(out, { count: 8, offset: .35, len: .86, width: .26, lift: .5, rim: .9 });
        ring(out, { count: 6, offset: .1, len: .52, width: .2, lift: .66, rim: .9 });
        dome(out, 0, 0, .4, .22);
      }
    },
    sunflower: {
      tilt: -.4, colors: [P.yellow, P.orange],
      points(out) {
        ring(out, { count: 20, len: 1.2, width: .15, lift: .1, rim: .9 });
        ring(out, { count: 18, offset: .16, len: .98, width: .14, lift: .18, rim: .9 });
        dome(out, 0, 0, .18, .55);
      }
    },
    anemone: {
      tilt: -.45, colors: [P.blue, P.red, P.violet, P.white, P.coral, P.cyan],
      points(out) {
        ring(out, { count: 5, len: 1.05, width: .72, lift: .2, round: true });
        ring(out, { count: 5, offset: .63, len: .8, width: .52, lift: .3, base: .05, round: true });
        dome(out, 0, 0, .3, .27);
      }
    },
    tulip: {                                    // seen from above, fully open
      tilt: -.6, colors: [P.orange, P.pink, P.yellow, P.violet, P.red],
      points(out) {
        for (let k = 0; k < 6; k++) {
          const outer = k % 2 === 0, grow = outer ? 1.22 : 1.02;
          surface(out, wrap(k * Math.PI / 3,
              t => .66 * Math.pow(1 - Math.pow(t, 3), .6) + .02,
              (t, v) => grow * (.1 + .8 * Math.pow(Math.sin(Math.min(1, t * 1.1) * 1.6), .8)) - .06 * v * v,
              (t, v) => -.2 + t * (outer ? .8 : 1) - .12 * v * v * t),
            60, 44, (u, v) => Math.abs(v) > .9 ? RIM : u);
        }
        dome(out, 0, 0, -.05, .2);
      }
    }
  };

  // pages with <body data-garden="red"> grow every kind of flower, all in shades of red
  const RED = document.body.dataset.garden === 'red';
  const REDS = [
    [[120, 6, 24], [232, 22, 48], [255, 95, 100], [255, 190, 90]],     // scarlet
    [[75, 0, 20], [180, 8, 45], [230, 60, 90], [250, 175, 70]],        // crimson
    [[160, 30, 15], [255, 62, 40], [255, 145, 110], [255, 215, 110]],  // vermilion
    [[130, 8, 55], [235, 35, 95], [255, 135, 165], [255, 210, 90]]     // rose red
  ];

  function colourOf([base, tip, rim, heart], tone) {
    if (tone === RIM) return rim;
    if (tone === HEART) return heart;
    return base.map((c, i) => c + (tip[i] - c) * Math.min(1, tone * 1.25));
  }

  // ---- turn a cloud into characters once, and keep both the picture and the glyphs ----
  // The 3D work: which point of the flower lands in which character cell, and how lit it is.
  // Done once per flower type and size; colours are applied afterwards.
  function project(kind, points, radius) {
    const tilt = SHAPES[kind].tilt, spin = .3, cs = Math.cos(spin), ss = Math.sin(spin), cp = Math.cos(tilt), sp = Math.sin(tilt);
    const turn = ([x, y, z]) => {
      [x, y] = [x * cs - y * ss, x * ss + y * cs];
      return [x, y * cp - z * sp, y * sp + z * cp];
    };
    const size = radius * 2.9, cols = Math.ceil(size / CW), rows = Math.ceil(size / CH), cells = new Array(cols * rows);
    for (const q of points) {
      const [x, y, z] = turn(q.p);
      const col = Math.floor((size / 2 + x * radius) / CW), row = Math.floor((size / 2 - y * radius) / CH);
      if (col < 0 || row < 0 || col >= cols || row >= rows) continue;
      const i = row * cols + col;
      if (!cells[i] || z > cells[i].z) cells[i] = { z, q };
    }
    const glyphs = [];
    cells.forEach((cell, i) => {
      const n = turn(cell.q.n), col = i % cols, row = (i / cols) | 0;
      const shade = Math.min(1.12, .52 + Math.abs(n[0] * -.45 + n[1] * .55 + n[2] * .7) * .56 + cell.z * .14);
      glyphs.push({
        x: (col + .5) * CW - size / 2, y: (row + .5) * CH - size / 2, tone: cell.q.c, shade,
        ch: shade > .62 ? kind[(col + row * 3) % kind.length] : '.:-=+*'[clamp(Math.floor(shade * 8) - 1, 0, 5)]
      });
    });
    return { size, glyphs };
  }

  // Colour a projected flower into a picture
  function bloom(shape, palette) {
    const { size } = shape;
    const glyphs = shape.glyphs.map(g => ({ x: g.x, y: g.y, color: `rgb(${colourOf(palette, g.tone).map(c => Math.min(255, c * g.shade) | 0)})` }));
    const img = document.createElement('canvas'), c = img.getContext('2d');
    img.width = img.height = size * dpr;
    c.scale(dpr, dpr); c.font = FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    shape.glyphs.forEach((g, i) => { c.fillStyle = glyphs[i].color; c.fillText(g.ch, g.x + size / 2, g.y + size / 2); });
    return { img, size, glyphs };
  }

  // ---- the garden ----
  // the stripes of the MLM pride flag, for the starting garden
  const FLAG = [[7, 141, 112], [38, 206, 170], [152, 232, 193], [255, 255, 255], [123, 173, 226], [80, 73, 204], [100, 45, 170]]
    .map(c => [c.map(v => v * .8), c.map(v => Math.min(255, v * 1.12)), c.map(v => v + (255 - v) * .45), c[0] === 255 ? [152, 232, 193] : [240, 248, 245]]);
  const EXTENT = 1.35;   // how far the widest flower reaches from its middle, in flower radii

  let busyUntil = 0, swayFrom = 0, lastDraw = 0;
  let W, H, big, spots, flowers = [], bits = [], boom = 0, season = 0;
  let order = (Math.random() * 7) | 0, stripe = 0;
  const clouds = {}, shapes = {}, sprites = {};

  // computed the first time a flower is needed, then reused. Two sizes only, to keep memory small
  function sprite(kind, palette, size) {
    const reach = Math.round(big);   // one size per flower picture; smaller ones are drawn scaled down
    return sprites[[kind, palette, reach]] ||= (() => {
      if (!clouds[kind]) SHAPES[kind].points(clouds[kind] = []);
      const shape = shapes[[kind, reach]] ||= project(kind, clouds[kind], reach / EXTENT);
      return Object.assign(bloom(shape, palette), { reach });
    })();
  }
  const paint = f => f.sprite = sprite(f.kind, f.starter && !RED ? FLAG[f.flag] : f.palette, f.size);

  // random places that barely touch: big circles first, smaller ones fill every gap that is left
  function layout() {
    const found = [];
    for (const size of [1, .76, .58, .45, .36].map(k => Math.round(big * k)))
      for (let i = 0; i < 5000; i++) {
        const x = rand(0, W), y = rand(0, H);
        if (found.every(o => Math.hypot(o.x - x, o.y - y) >= (o.size + size) * (RED ? .64 : .86))) found.push({ x, y, size });
      }
    return found.sort(() => Math.random() - .5);
  }

  function build() {
    performance.mark('g-build');
    W = innerWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    big = clamp(Math.min(W, H) * .16, 70, 170);
    [shapes, sprites].forEach(o => Object.keys(o).forEach(k => delete o[k]));   // sizes depend on the screen
    bits = []; boom = 0;
    defaults();
  }

  function defaults() {
    season++; flowers = [];
    spots = layout();
    // prepare every picture up front, so they all appear together instead of trickling in
    spots.forEach(spot => add(spot.x, spot.y, spot.size, true));
    const now = performance.now();
    flowers.forEach(f => f.born = now + rand(0, 250));
    busyUntil = now + 1300;
    performance.mark('g-ready');
  }

  function add(x, y, size, starter = false) {
    const kinds = Object.keys(SHAPES), kind = kinds[order++ % kinds.length];
    const f = { x, y, size, kind, starter, palette: RED ? REDS[(Math.random() * REDS.length) | 0] : SHAPES[kind].colors[(Math.random() * SHAPES[kind].colors.length) | 0],
                flag: stripe++ % FLAG.length, born: performance.now(), phase: rand(0, 6.3), lean: rand(-.25, .25) };
    busyUntil = Math.max(busyUntil, f.born + 1000);
    paint(f);
    flowers.push(f);
  }

  // the screen cut into small squares, each with how many flowers lie on it
  function layers() {
    const found = [];
    for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40)
      found.push({ x, y, n: flowers.reduce((n, f) => n + (Math.hypot(f.x - x, f.y - y) < f.size * .8), 0) });
    return found;
  }
  // full means practically everywhere has flowers on top of each other
  const full = () => { const all = layers(); return all.filter(c => c.n < 2).length <= all.length * .06; };

  // a click grows three flowers at random places, always where the garden is thinnest
  function plant() {
    for (let i = 0; i < 3; i++) {
      const all = layers(), least = Math.min(...all.map(c => c.n)), thin = all.filter(c => c.n === least);
      const spot = thin[(Math.random() * thin.length) | 0];
      add(spot.x + rand(-20, 20), spot.y + rand(-20, 20), big * rand(.7, 1));
    }
  }

  function explode(x, y) {
    boom = performance.now();
    season++;   // drops any default flower still waiting to grow
    const total = flowers.reduce((n, f) => n + f.sprite.glyphs.length, 0), step = Math.max(1, Math.ceil(total / 7000));
    bits = [];
    let i = 0;
    for (const f of flowers) {
      const k = f.size / f.sprite.reach;
      for (; i < f.sprite.glyphs.length; i += step) {
        const g = f.sprite.glyphs[i], px = f.x + g.x * k, py = f.y + g.y * k;
        const away = Math.atan2(py - y, px - x) + rand(-.5, .5), speed = rand(80, 620);
        bits.push({ x: px, y: py, vx: Math.cos(away) * speed, vy: Math.sin(away) * speed - rand(0, 220), color: g.color, ch: ALNUM[(Math.random() * ALNUM.length) | 0] });
      }
      i -= f.sprite.glyphs.length;
    }
    flowers = [];
  }

  // fast clicks on the background would otherwise select the title or footer text
  addEventListener('mousedown', e => { if (e.detail > 1 && !e.target.closest('.glass-box, input, textarea')) e.preventDefault(); });

  addEventListener('click', e => {
    // clicks on boxes, links, buttons and photos keep their own job
    if ('stillGarden' in document.body.dataset) return;   // pages that only want the flowers as a background
    if (!spots || boom || e.target.closest('a, button, input, img, .glass-box, #hero-title, #gallery-grid, #lightbox-modal, #cookie-banner')) return;
    if (full()) calm ? defaults() : explode(e.clientX, e.clientY);
    else plant();
    if (calm) draw(performance.now() + 9999);
  });

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    for (const f of flowers) {
      const k = f.size / f.sprite.reach;
      // ease in over 2 s: starting at full strength would make every flower jump to its angle at once
      const sway = swayFrom ? Math.sin(now / 1800 + f.phase) * .05 * clamp((now - swayFrom) / 2000, 0, 1) : 0;
      ctx.save();
      ctx.translate(f.x, f.y);
      {
        // the same spin and bounce for starting flowers and clicked ones
        const t = clamp((now - f.born) / 900, 0, 1), grow = 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);   // small overshoot
        ctx.rotate(f.lean + sway + (1 - t) * -1.2);
        ctx.globalAlpha = .92 * t;
        const s = f.sprite.size * k * Math.max(0, grow);
        ctx.drawImage(f.sprite.img, -s / 2, -s / 2, s, s);
      }
      ctx.restore();
    }
    if (boom) {
      const age = (now - boom) / 1000, dt = 1 / 60;
      ctx.font = FONT.replace('8.5px', '11px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = clamp(2.2 - age, 0, 1);
      for (const b of bits) {
        b.vy += 520 * dt; b.vx *= .99; b.x += b.vx * dt; b.y += b.vy * dt;
        ctx.fillStyle = b.color; ctx.fillText(b.ch, b.x, b.y);
      }
      if (age > 2.2) { boom = 0; bits = []; defaults(); draw(now); }
    }
    ctx.globalAlpha = 1;
  }

  // Redraw only while something moves. A still canvas lets the browser keep the frosted boxes' blur
  // instead of recomputing it every frame, which is what made the page lag.
  function loop(now) {
    // gentle swaying starts once the starting garden has grown in, and is redrawn at most
    // 30 times a second: each redraw makes the browser blur the frosted boxes again
    if (!swayFrom && !calm && now > busyUntil && flowers.length) swayFrom = now;
    if (boom || now < busyUntil || (swayFrom && now - lastDraw > 32)) { draw(now); lastDraw = now; }
    requestAnimationFrame(loop);
  }
  // only rebuild on width changes, so mobile browser bars do not replant the garden
  addEventListener('resize', () => { if (innerWidth !== W) { build(); if (calm) draw(performance.now() + 9999); } });
  document.fonts.load(FONT).finally(() => { build(); calm ? draw(performance.now() + 9999) : requestAnimationFrame(loop); });
})();
