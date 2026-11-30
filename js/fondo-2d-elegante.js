(function () {
  const canvas = document.getElementById('bg2d-elegante');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const mobile = matchMedia('(max-width: 768px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Ajustes ----
  const GRAIN = .05;          // intensidad del grano fino (0 = sin grano)
  const TRAIL = mobile ? 28 : 48;   // longitud del hilo dorado
  const GOLD = '255,214,0';

  // Luces: posición base (fracción de pantalla), radio, color, intensidad, velocidad y reacción al ratón
  const orbs = [
    { x: .18, y: .25, r: .55, c: '70,100,255',  a: .38, sx: .11, sy: .09, p: 0,   k: .05 },
    { x: .82, y: .20, r: .50, c: '120,90,235',  a: .28, sx: .08, sy: .12, p: 2,   k: -.04 },
    { x: .55, y: .80, r: .60, c: '60,120,255',  a: .30, sx: .07, sy: .10, p: 4,   k: .03 },
    { x: .35, y: .65, r: .35, c: '143,163,255', a: .16, sx: .13, sy: .08, p: 1,   k: -.06 },
    { x: .75, y: .62, r: .26, c: GOLD,          a: .10, sx: .09, sy: .11, p: 3,   k: .07 }
  ];

  // Anillos finos (centro relativo, radio relativo, velocidad del punteado)
  const RINGS = [
    { x: .90, y: 1.02, r: .30, s:  14 }, { x: .90, y: 1.02, r: .42, s: -10 }, { x: .90, y: 1.02, r: .55, s: 8 },
    { x: .05, y: -.02, r: .26, s: -12 }, { x: .05, y: -.02, r: .38, s: 9 }
  ];
  // Destellos de cuatro puntas que titilan
  const SPARKS = Array.from({ length: mobile ? 14 : 30 }, () => ({
    x: Math.random(), y: Math.random(), s: 3 + Math.random() * 7, p: Math.random() * 6.28,
    f: .6 + Math.random() * 1.2, gold: Math.random() < .35, d: Math.random() }));
  // Polvo de luz que asciende despacio y se aparta del cursor
  const MOTES = Array.from({ length: mobile ? 30 : 70 }, () => ({
    x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .006, vy: -(.008 + Math.random() * .014),
    r: .6 + Math.random() * 1.3, a: .2 + Math.random() * .4, gold: Math.random() < .4 }));

  let W, H, dpr, t = 0;
  const mouse = { x: 0, y: 0, nx: 0, ny: 0, on: false };
  const fol = { x: 0, y: 0 };      // punto suavizado que sigue al ratón
  const trail = [];

  // Textura de grano (se genera una sola vez)
  const gc = document.createElement('canvas'); gc.width = gc.height = 160;
  const gctx = gc.getContext('2d');
  const gd = gctx.createImageData(160, 160);
  for (let i = 0; i < gd.data.length; i += 4) {
    const v = Math.random() * 255;
    gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 255;
  }
  gctx.putImageData(gd, 0, 0);
  let grainPattern;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grainPattern = ctx.createPattern(gc, 'repeat');
    if (!mouse.on) { fol.x = W / 2; fol.y = H / 2; }
    if (reduce) draw();
  }

  function glow(x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + c + ',' + a + ')');
    g.addColorStop(.5, 'rgba(' + c + ',' + (a * .35) + ')');
    g.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const m = Math.max(W, H);

    // 1) Luces suaves a la deriva (se suman entre sí)
    ctx.globalCompositeOperation = 'lighter';
    for (const o of orbs) {
      const x = W * o.x + Math.sin(t * o.sx + o.p) * W * .08 + mouse.nx * W * o.k;
      const y = H * o.y + Math.cos(t * o.sy + o.p) * H * .08 + mouse.ny * H * o.k;
      glow(x, y, m * o.r, o.c, o.a);
    }
    // Luz dorada que acompaña al cursor
    if (mouse.on) glow(fol.x, fol.y, m * .2, GOLD, .13);
    ctx.globalCompositeOperation = 'source-over';

    // Anillos finos con un punto dorado que orbita
    const base = Math.min(W, H) * 1.6;
    RINGS.forEach((g, i) => {
      const cx = W * g.x - mouse.nx * 20, cy = H * g.y - mouse.ny * 14, r = base * g.r;
      ctx.lineWidth = .7;
      ctx.strokeStyle = 'rgba(143,163,255,' + (i % 2 ? .12 : .09) + ')';
      ctx.setLineDash(i % 2 ? [2, 10] : []);
      ctx.lineDashOffset = t * g.s;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      if (i === 1 || i === 3) {
        const a = t * (i === 1 ? .12 : -.1) + i;
        glow(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 12, GOLD, .8);
      }
    });
    ctx.setLineDash([]);

    // Polvo de luz
    for (const m of MOTES) {
      ctx.fillStyle = 'rgba(' + (m.gold ? GOLD : '200,212,255') + ',' + m.a + ')';
      ctx.beginPath(); ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2); ctx.fill();
    }

    // Destellos de cuatro puntas
    for (const s of SPARKS) {
      const tw = .5 + .5 * Math.sin(t * s.f + s.p);
      const x = W * s.x - mouse.nx * 30 * s.d, y = H * s.y - mouse.ny * 20 * s.d, z = s.s * (.4 + .6 * tw);
      ctx.fillStyle = 'rgba(' + (s.gold ? GOLD : '255,255,255') + ',' + (.2 + .65 * tw).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(x, y - z);
      ctx.quadraticCurveTo(x, y, x + z, y);
      ctx.quadraticCurveTo(x, y, x, y + z);
      ctx.quadraticCurveTo(x, y, x - z, y);
      ctx.quadraticCurveTo(x, y, x, y - z);
      ctx.fill();
    }

    // 2) Hilo dorado de luz
    if (mouse.on && trail.length > 2) {
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const k = i / trail.length;
        ctx.strokeStyle = 'rgba(' + GOLD + ',' + (k * k * .7).toFixed(3) + ')';
        ctx.lineWidth = .6 + k * 1.3;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      glow(fol.x, fol.y, 16, GOLD, .55);   // pequeño núcleo brillante
    }

    // 3) Grano fino (cambia de posición para dar vida a la imagen)
    if (GRAIN > 0) {
      ctx.save();
      ctx.globalAlpha = GRAIN;
      ctx.globalCompositeOperation = 'soft-light';
      ctx.translate((Math.random() * 160) | 0, (Math.random() * 160) | 0);
      ctx.fillStyle = grainPattern;
      ctx.fillRect(-160, -160, W + 320, H + 320);
      ctx.restore();
    }

    // 4) Viñeta: oscurece los bordes y centra la atención
    const v = ctx.createRadialGradient(W / 2, H / 2, m * .25, W / 2, H / 2, m * .8);
    v.addColorStop(0, 'rgba(3,5,25,0)');
    v.addColorStop(1, 'rgba(3,5,25,.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);

    // 5) Esquinas doradas tipo marco clásico
    const ins = mobile ? 12 : 26, len = mobile ? 30 : 56;
    [[ins, ins, 1, 1], [W - ins, ins, -1, 1], [ins, H - ins, 1, -1], [W - ins, H - ins, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.strokeStyle = 'rgba(' + GOLD + ',.42)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + sx * len, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * len); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + GOLD + ',.2)';
      ctx.beginPath(); ctx.moveTo(x + sx * (len - 16), y + sy * 7); ctx.lineTo(x + sx * 7, y + sy * 7); ctx.lineTo(x + sx * 7, y + sy * (len - 16)); ctx.stroke();
      ctx.fillStyle = 'rgba(' + GOLD + ',.75)';           // pequeño rombo en la esquina
      ctx.beginPath(); ctx.moveTo(x + sx * 14, y + sy * 14 - 3); ctx.lineTo(x + sx * 14 + 3, y + sy * 14);
      ctx.lineTo(x + sx * 14, y + sy * 14 + 3); ctx.lineTo(x + sx * 14 - 3, y + sy * 14); ctx.closePath(); ctx.fill();
    });
  }

  // Movimiento del polvo de luz (sube despacio y se aparta del cursor)
  function updateMotes(dt) {
    for (const m of MOTES) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (mouse.on) {
        const dx = m.x * W - mouse.x, dy = m.y * H - mouse.y, d = Math.hypot(dx, dy);
        if (d < 150 && d > 1) { const f = (1 - d / 150) * 140 * dt; m.x += dx / d * f / W; m.y += dy / d * f / H; }
      }
      if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -.02) m.x = 1.02; else if (m.x > 1.02) m.x = -.02;
    }
  }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => {
    if (!mouse.on) { fol.x = e.clientX; fol.y = e.clientY; }
    mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY;
  });
  document.addEventListener('pointerleave', () => { mouse.on = false; trail.length = 0; });
  resize();

  if (reduce) { draw(); return; }

  let running = true, last = performance.now(), tx = 0, ty = 0;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    t += dt;
    if (mouse.on) {
      fol.x += (mouse.x - fol.x) * .09; fol.y += (mouse.y - fol.y) * .09;
      tx = mouse.x / W - .5; ty = mouse.y / H - .5;
    }
    mouse.nx += (tx - mouse.nx) * .03; mouse.ny += (ty - mouse.ny) * .03;
    updateMotes(dt);
    trail.push({ x: fol.x, y: fol.y });
    if (trail.length > TRAIL) trail.shift();
    draw();
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
})();
