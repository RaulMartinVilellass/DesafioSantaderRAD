/* ═══════════════════════════════════════════════
   ranking-bg.js  –  Fondo interactivo Ranking (versión clara)
   • Degradado claro con manchas de luz amarilla y azul
   • Rayos de luz que giran despacio detrás del podio
   • Confeti azul, amarillo y blanco cayendo; el ratón lo aparta
   • Al hacer clic sale una explosión de confeti (celebración)
═══════════════════════════════════════════════ */

(function () {
  'use strict';

  const canvas = document.getElementById('canvas-rank');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const COLORES = ['#2a3a9c', '#5468ff', '#ffd400', '#ffe600', '#10153d', '#8fa0ff', '#ffffff'];
  let W, H, dpr, fondo, confeti = [], destellos = [];
  const raton = { x: -9999, y: -9999, activo: false };
  let scroll = 0, ultimo = performance.now();

  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ── Preparación ── */
  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;

    // Fondo fijo: degradado claro + manchas de color suaves
    fondo = document.createElement('canvas');
    fondo.width = canvas.width; fondo.height = canvas.height;
    const f = fondo.getContext('2d');
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = f.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fbfbff');
    g.addColorStop(0.55, '#eef1ff');
    g.addColorStop(1, '#e2e7ff');
    f.fillStyle = g;
    f.fillRect(0, 0, W, H);
    [
      [0.12, 0.18, 0.45, '255,230,0', 0.28],
      [0.88, 0.22, 0.5, '84,104,255', 0.18],
      [0.5, 0.95, 0.6, '143,160,255', 0.22],
      [0.92, 0.85, 0.35, '255,212,0', 0.16]
    ].forEach(([x, y, r, col, a]) => {
      const rad = Math.max(W, H) * r;
      const m = f.createRadialGradient(W * x, H * y, 0, W * x, H * y, rad);
      m.addColorStop(0, `rgba(${col},${a})`);
      m.addColorStop(1, `rgba(${col},0)`);
      f.fillStyle = m;
      f.fillRect(0, 0, W, H);
    });
    // Patrón de puntitos muy suave
    f.fillStyle = 'rgba(42,58,156,0.07)';
    for (let y = 12; y < H; y += 26) {
      for (let x = (y / 26) % 2 ? 12 : 25; x < W; x += 26) f.fillRect(x, y, 2, 2);
    }

    const n = W < 700 ? 45 : 90;
    confeti = [];
    for (let i = 0; i < n; i++) confeti.push(nuevoConfeti(true));
    destellos = [];
    for (let i = 0; i < (W < 700 ? 10 : 22); i++) {
      destellos.push({ x: rnd(0, W), y: rnd(0, H), t: rnd(10, 22), f: rnd(0, 6.28), v: rnd(0.8, 1.8) });
    }
  }

  function nuevoConfeti(enCualquierSitio, x, y, vx, vy) {
    const tipo = Math.random();
    return {
      x: x !== undefined ? x : rnd(0, W),
      y: y !== undefined ? y : (enCualquierSitio ? rnd(-H, H) : rnd(-60, -10)),
      vx: vx !== undefined ? vx : rnd(-0.3, 0.3),
      vy: vy !== undefined ? vy : rnd(0.4, 1.1),
      w: rnd(6, 12), h: rnd(10, 18),
      forma: tipo < 0.55 ? 'rect' : tipo < 0.8 ? 'circulo' : 'estrella',
      color: COLORES[Math.floor(Math.random() * COLORES.length)],
      giro: rnd(0, 6.28), vGiro: rnd(-0.06, 0.06),
      volteo: rnd(0, 6.28), vVolteo: rnd(0.03, 0.09),
      extra: false, vida: 1
    };
  }

  /* ── Dibujo ── */
  function rayos(t) {
    // Rayos de luz centrados en el podio (que se queda fijo arriba al bajar)
    const podio = document.getElementById('podio');
    let cx = W / 2, cy = Math.min(H * 0.42, 380);
    if (podio && !podio.hidden) {
      const r = podio.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height * 0.45;
    }
    const alfa = 1;
    const largo = Math.max(W, H) * 0.9;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(reducir ? 0 : t * 0.05);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      const g = ctx.createLinearGradient(0, 0, largo, 0);
      g.addColorStop(0, `rgba(255,230,0,${0.22 * alfa})`);
      g.addColorStop(1, 'rgba(255,230,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(largo, -largo * 0.09);
      ctx.lineTo(largo, largo * 0.09);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Halo central
    const h = ctx.createRadialGradient(cx, cy, 0, cx, cy, 260);
    h.addColorStop(0, `rgba(255,255,255,${0.9 * alfa})`);
    h.addColorStop(0.5, `rgba(255,245,170,${0.35 * alfa})`);
    h.addColorStop(1, 'rgba(255,245,170,0)');
    ctx.fillStyle = h;
    ctx.fillRect(cx - 260, cy - 260, 520, 520);
  }

  function estrella(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }

  function dibujarConfeti(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.giro);
    ctx.scale(1, Math.cos(c.volteo));          // efecto de papel que da vueltas
    ctx.globalAlpha = Math.max(0, Math.min(1, c.vida));
    ctx.fillStyle = c.color;
    if (c.forma === 'rect') {
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    } else if (c.forma === 'circulo') {
      ctx.beginPath(); ctx.arc(0, 0, c.w * 0.5, 0, 6.283); ctx.fill();
    } else {
      estrella(0, 0, c.w * 0.8); ctx.fill();
    }
    if (c.color === '#ffffff') {                // el blanco lleva borde para verse sobre el fondo claro
      ctx.strokeStyle = 'rgba(42,58,156,0.35)';
      ctx.lineWidth = 1;
      if (c.forma === 'rect') ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h); else ctx.stroke();
    }
    ctx.restore();
  }

  function destello(d, t) {
    const a = 0.5 + 0.5 * Math.sin(t * d.v + d.f);
    const s = d.t * (0.5 + a * 0.5);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.globalAlpha = 0.25 + a * 0.6;
    ctx.fillStyle = '#ffd400';
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s);
    ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
    ctx.fill();
    ctx.restore();
  }

  function frame(ahora) {
    const dt = Math.min((ahora - ultimo) / 16.7, 3), t = ahora / 1000;
    ultimo = ahora;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fondo, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    rayos(t);
    destellos.forEach((d) => destello(d, reducir ? 0 : t));

    for (let i = confeti.length - 1; i >= 0; i--) {
      const c = confeti[i];
      if (!reducir) {
        // El ratón aparta el confeti
        const dx = c.x - raton.x, dy = c.y - raton.y, d = Math.hypot(dx, dy);
        if (raton.activo && d < 130 && d > 0) {
          const f = (1 - d / 130) * 0.6;
          c.vx += (dx / d) * f; c.vy += (dy / d) * f;
        }
        c.vx *= c.extra ? 0.985 : 0.97;
        c.vy = c.vy * (c.extra ? 0.985 : 0.97) + (c.extra ? 0.12 : 0.03);
        if (!c.extra) c.vy = Math.max(c.vy, 0.35);
        c.x += (c.vx + Math.sin(t + c.volteo) * 0.25) * dt;
        c.y += c.vy * dt;
        c.giro += c.vGiro * dt;
        c.volteo += c.vVolteo * dt;
        if (c.extra) c.vida -= 0.006 * dt;
      }
      if (c.y > H + 30 || c.vida <= 0 || c.x < -60 || c.x > W + 60) {
        if (c.extra) { confeti.splice(i, 1); continue; }
        confeti[i] = nuevoConfeti(false);
        continue;
      }
      dibujarConfeti(c);
    }

    if (!reducir && !document.hidden) requestAnimationFrame(frame);
  }

  /* ── Eventos ── */
  redimensionar();
  addEventListener('resize', () => { redimensionar(); if (reducir) frame(performance.now()); });
  if (reducir) { frame(performance.now()); return; }

  addEventListener('pointermove', (e) => { raton.x = e.clientX; raton.y = e.clientY; raton.activo = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { raton.activo = false; });
  addEventListener('scroll', () => { scroll = scrollY; }, { passive: true });
  addEventListener('click', (e) => {
    if (document.querySelector('dialog[open]')) return;
    for (let i = 0; i < 36; i++) {
      const a = rnd(-Math.PI, 0), v = rnd(3, 9);
      const c = nuevoConfeti(false, e.clientX, e.clientY, Math.cos(a) * v, Math.sin(a) * v);
      c.extra = true;
      confeti.push(c);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { ultimo = performance.now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();
