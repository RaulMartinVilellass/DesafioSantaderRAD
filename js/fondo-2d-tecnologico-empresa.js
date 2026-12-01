(function () {
  const canvas = document.getElementById('bg2d-tech');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const mobile = matchMedia('(max-width: 768px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Ajustes ----
  const G = mobile ? 34 : 46;            // tamaño de la cuadrícula del circuito
  const PATHS = mobile ? 16 : 36;        // nº de pistas
  const REVEAL_R = mobile ? 150 : 230;   // radio de luz alrededor del cursor
  const BLUE = '143,163,255', LIGHT = '205,217,255', GOLD = '255,214,0';

  const DIRS = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];   // 8 direcciones (giros de 45°)
  let W, H, dpr, t = 0;
  let paths = [], pulses = [], ripples = [];
  let dim, bright, tmp, tctx;
  const mouse = { x: -999, y: -999, on: false };

  // ---------- Generación del circuito ----------
  function build() {
    paths = []; pulses = [];
    const cols = Math.floor(W / G), rows = Math.floor(H / G);
    for (let n = 0, tries = 0; n < PATHS && tries < PATHS * 6; tries++) {
      let gx = (Math.random() * cols) | 0, gy = (Math.random() * rows) | 0;
      let d = ((Math.random() * 4) | 0) * 2;                    // empieza en recto
      const pts = [[gx * G, gy * G]];
      const segs = 5 + ((Math.random() * 7) | 0);
      for (let s = 0; s < segs; s++) {
        const len = d % 2 ? 1 + (Math.random() < .4 ? 1 : 0) : 1 + ((Math.random() * 4) | 0);
        const nx = gx + DIRS[d][0] * len, ny = gy + DIRS[d][1] * len;
        if (nx < 0 || ny < 0 || nx > cols || ny > rows) break;
        gx = nx; gy = ny; pts.push([gx * G, gy * G]);
        if (d % 2 || Math.random() > .25) d = (d + (Math.random() < .5 ? 1 : 7)) % 8;   // giro de 45°
      }
      if (pts.length < 4) continue;
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
      const p = { pts, cum, total: cum[cum.length - 1], chip: Math.random() < .35 ? 1 + ((Math.random() * (pts.length - 2)) | 0) : -1 };
      paths.push(p); n++;
      const count = Math.random() < .35 ? 2 : 1;
      for (let k = 0; k < count; k++) pulses.push({
        p, d: reduce ? Math.random() * p.total : -Math.random() * p.total,
        v: 55 + Math.random() * 70, gold: Math.random() < .28 });
    }
  }

  // Dibuja el circuito completo (capa tenue y capa brillante usan la misma función)
  function paint(x, rgb, a, lw) {
    x.clearRect(0, 0, W, H);
    x.lineJoin = 'round'; x.lineWidth = lw;
    x.strokeStyle = 'rgba(' + rgb + ',' + a + ')';
    paths.forEach(p => {
      x.beginPath();
      p.pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]));
      x.stroke();
      // extremos: pequeños "pads"
      [p.pts[0], p.pts[p.pts.length - 1]].forEach(q => {
        x.beginPath(); x.arc(q[0], q[1], 3.5, 0, Math.PI * 2); x.stroke();
        x.fillStyle = 'rgba(' + rgb + ',' + a * 1.3 + ')';
        x.beginPath(); x.arc(q[0], q[1], 1.1, 0, Math.PI * 2); x.fill();
      });
      // chip: cuadradito con núcleo
      if (p.chip > 0) {
        const q = p.pts[p.chip];
        x.strokeRect(q[0] - 6, q[1] - 6, 12, 12);
        x.fillStyle = 'rgba(' + rgb + ',' + a * 1.2 + ')';
        x.fillRect(q[0] - 2, q[1] - 2, 4, 4);
      }
    });
    // cruces de registro cada 4 celdas
    x.strokeStyle = 'rgba(' + rgb + ',' + a * .55 + ')';
    for (let i = 0; i <= W / G; i += 4) for (let j = 0; j <= H / G; j += 4) {
      const cx = i * G, cy = j * G;
      x.beginPath(); x.moveTo(cx - 4, cy); x.lineTo(cx + 4, cy); x.moveTo(cx, cy - 4); x.lineTo(cx, cy + 4); x.stroke();
    }
  }

  function pointAt(p, d) {
    d = Math.max(0, Math.min(d, p.total));
    for (let i = 1; i < p.cum.length; i++) if (d <= p.cum[i]) {
      const f = (d - p.cum[i-1]) / (p.cum[i] - p.cum[i-1]);
      return [p.pts[i-1][0] + (p.pts[i][0] - p.pts[i-1][0]) * f, p.pts[i-1][1] + (p.pts[i][1] - p.pts[i-1][1]) * f];
    }
    return p.pts[p.pts.length - 1];
  }

  function glow(x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + c + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // ---------- Tamaño ----------
  function layer() {
    const c = document.createElement('canvas');
    c.width = W * dpr; c.height = H * dpr;
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [c, x];
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    let dx, bx;
    [dim, dx] = layer(); [bright, bx] = layer(); [tmp, tctx] = layer();
    paint(dx, BLUE, .13, .7);
    paint(bx, LIGHT, .6, 1);
    if (reduce) draw(0);
  }

  // ---------- Dibujo ----------
  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(dim, 0, 0, W, H);

    // Barrido lento de luz (scan)
    const sy = (t * 45) % (H + 240) - 120;
    const sg = ctx.createLinearGradient(0, sy - 80, 0, sy + 80);
    sg.addColorStop(0, 'rgba(' + BLUE + ',0)'); sg.addColorStop(.5, 'rgba(' + BLUE + ',.045)'); sg.addColorStop(1, 'rgba(' + BLUE + ',0)');
    ctx.fillStyle = sg; ctx.fillRect(0, sy - 80, W, 160);

    // El circuito se ilumina alrededor del cursor
    if (mouse.on) {
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, W, H);
      tctx.drawImage(bright, 0, 0, W, H);
      tctx.globalCompositeOperation = 'destination-in';
      const rg = tctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, REVEAL_R);
      rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.fillStyle = rg; tctx.fillRect(0, 0, W, H);
      ctx.drawImage(tmp, 0, 0, W, H);
    }

    // Pulsos de datos
    ctx.lineCap = 'round';
    const TAIL = 14, STEP = 8;
    for (const q of pulses) {
      q.d += q.v * dt;
      if (q.d - TAIL * STEP > q.p.total) { q.d = -Math.random() * 320; q.v = 55 + Math.random() * 70; }
      const c = q.gold ? GOLD : LIGHT;
      for (let i = 0; i < TAIL; i++) {
        const d0 = q.d - i * STEP, d1 = d0 - STEP;
        if (d0 <= 0 || d1 >= q.p.total) continue;
        const a = pointAt(q.p, d0), b = pointAt(q.p, d1);
        ctx.strokeStyle = 'rgba(' + c + ',' + ((1 - i / TAIL) * .85).toFixed(3) + ')';
        ctx.lineWidth = 1.3 - i * .04;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      if (q.d > 0 && q.d < q.p.total) { const h = pointAt(q.p, q.d); glow(h[0], h[1], 9, c, .55); }
    }

    // Ondas de clic
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.r += 260 * dt;
      if (r.r > 320) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = 'rgba(' + GOLD + ',' + ((1 - r.r / 320) * .45).toFixed(3) + ')';
      ctx.lineWidth = .8;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }

    // Viñeta suave
    const m = Math.max(W, H);
    const v = ctx.createRadialGradient(W / 2, H / 2, m * .3, W / 2, H / 2, m * .8);
    v.addColorStop(0, 'rgba(2,4,22,0)'); v.addColorStop(1, 'rgba(2,4,22,.45)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; });
  document.addEventListener('pointerleave', () => { mouse.on = false; });
  addEventListener('pointerdown', e => { if (ripples.length < 4) ripples.push({ x: e.clientX, y: e.clientY, r: 0 }); });
  resize();

  if (reduce) return;

  let running = true, last = performance.now();
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    t += dt;
    draw(dt);
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
})();
