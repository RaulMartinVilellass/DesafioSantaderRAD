// Fondo interactivo de la página Concurso: un escenario de gala en azul oscuro.
// Dos focos amarillos barren la pantalla, flotan iconos de redes sociales
// (play, corazones, estrellas y #) en blanco y amarillo, el ratón lleva un foco
// de luz que ilumina y aparta los iconos y los une con líneas (como una red),
// y al hacer clic sale una explosión de "me gusta".
(function () {
  var c = document.getElementById('fondo-concurso');
  if (!c) return;
  var ctx = c.getContext('2d');
  var reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var AMARILLO = '255,230,0', BLANCO = '255,255,255';
  var TIPOS = ['play', 'corazon', 'estrella', 'hash'];

  var W, H, dpr, fondo, iconos = [], estrellas = [], chispas = [];
  var raton = { x: -9999, y: -9999, sx: -9999, sy: -9999, activo: false };
  var scroll = 0, t0 = performance.now();

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Preparación ---------- */
  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // El degradado de fondo se dibuja una vez y luego solo se copia
    fondo = document.createElement('canvas');
    fondo.width = c.width; fondo.height = c.height;
    var f = fondo.getContext('2d');
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = f.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    g.addColorStop(0, '#16206a');
    g.addColorStop(0.45, '#0c1449');
    g.addColorStop(1, '#050a24');
    f.fillStyle = g;
    f.fillRect(0, 0, W, H);

    var pequeno = W < 700;
    estrellas = [];
    for (var i = 0; i < (pequeno ? 70 : 150); i++) {
      estrellas.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.4, 1.4), f: rnd(0, 6.28), v: rnd(0.5, 2) });
    }
    iconos = [];
    for (var j = 0; j < (pequeno ? 14 : 30); j++) iconos.push(nuevoIcono(true));
  }

  function nuevoIcono(enCualquierSitio) {
    var z = rnd(0.35, 1);
    return {
      tipo: TIPOS[Math.floor(Math.random() * TIPOS.length)],
      x: rnd(0, W), y: enCualquierSitio ? rnd(0, H) : H + 40,
      z: z,                                   // profundidad: cerca = más grande y rápido
      tam: rnd(14, 26) * (0.6 + z * 0.6),
      vy: -rnd(0.15, 0.45) * z,
      fase: rnd(0, 6.28),
      giro: rnd(-0.4, 0.4),
      amarillo: Math.random() < 0.38,
      empujeX: 0, empujeY: 0
    };
  }

  /* ---------- Dibujo de los iconos ---------- */
  function trazar(tipo, s) {
    ctx.beginPath();
    if (tipo === 'play') {
      var r = s * 0.28;
      ctx.moveTo(-s / 2 + r, -s / 2);
      ctx.arcTo(s / 2, -s / 2, s / 2, s / 2, r);
      ctx.arcTo(s / 2, s / 2, -s / 2, s / 2, r);
      ctx.arcTo(-s / 2, s / 2, -s / 2, -s / 2, r);
      ctx.arcTo(-s / 2, -s / 2, s / 2, -s / 2, r);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, -s * 0.2);
      ctx.lineTo(s * 0.22, 0);
      ctx.lineTo(-s * 0.12, s * 0.2);
      ctx.closePath();
      ctx.fill();
    } else if (tipo === 'corazon') {
      var k = s / 2;
      ctx.moveTo(0, k * 0.75);
      ctx.bezierCurveTo(-k * 1.3, -k * 0.1, -k * 0.55, -k * 1.05, 0, -k * 0.4);
      ctx.bezierCurveTo(k * 0.55, -k * 1.05, k * 1.3, -k * 0.1, 0, k * 0.75);
      ctx.closePath();
      ctx.stroke();
    } else if (tipo === 'estrella') {
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.22 : s * 0.52;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      var h = s * 0.42;
      ctx.moveTo(-h * 0.35, -h); ctx.lineTo(-h * 0.6, h);
      ctx.moveTo(h * 0.6, -h); ctx.lineTo(h * 0.35, h);
      ctx.moveTo(-h, -h * 0.35); ctx.lineTo(h, -h * 0.35);
      ctx.moveTo(-h, h * 0.35); ctx.lineTo(h, h * 0.35);
      ctx.stroke();
    }
  }

  function dibujarIcono(p, x, y, alfa, t) {
    var col = p.amarillo ? AMARILLO : BLANCO;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.6 + p.fase) * 0.25 + p.giro);
    ctx.globalAlpha = alfa;
    ctx.strokeStyle = 'rgb(' + col + ')';
    ctx.fillStyle = 'rgb(' + col + ')';
    ctx.lineWidth = 1.4 + p.z * 1.2;
    ctx.lineJoin = ctx.lineCap = 'round';
    trazar(p.tipo, p.tam);
    ctx.restore();
  }

  /* ---------- Focos del escenario ---------- */
  function foco(xBase, angulo, color, alfa) {
    var largo = H * 1.5, ancho = 0.16;
    var x1 = xBase + Math.sin(angulo - ancho) * largo, y1 = H - Math.cos(angulo - ancho) * largo;
    var x2 = xBase + Math.sin(angulo + ancho) * largo, y2 = H - Math.cos(angulo + ancho) * largo;
    var g = ctx.createLinearGradient(xBase, H, xBase + Math.sin(angulo) * largo, H - Math.cos(angulo) * largo);
    g.addColorStop(0, 'rgba(' + color + ',' + alfa + ')');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(xBase, H + 10);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
  }

  /* ---------- Bucle ---------- */
  function frame(ahora) {
    var t = (ahora - t0) / 1000;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fondo, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Estrellas que parpadean
    estrellas.forEach(function (e) {
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * e.v + e.f));
      ctx.fillStyle = '#fff';
      ctx.fillRect(e.x, e.y, e.r, e.r);
    });
    ctx.globalAlpha = 1;

    // Focos amarillos y blancos que barren desde abajo
    ctx.globalCompositeOperation = 'lighter';
    foco(W * 0.12, Math.sin(t * 0.35) * 0.45 + 0.25, AMARILLO, 0.13);
    foco(W * 0.88, Math.sin(t * 0.3 + 2) * 0.45 - 0.25, AMARILLO, 0.13);
    foco(W * 0.5, Math.sin(t * 0.22 + 1) * 0.35, BLANCO, 0.06);

    // Foco del ratón
    raton.sx += (raton.x - raton.sx) * 0.12;
    raton.sy += (raton.y - raton.sy) * 0.12;
    if (raton.activo) {
      var g = ctx.createRadialGradient(raton.sx, raton.sy, 0, raton.sx, raton.sy, 240);
      g.addColorStop(0, 'rgba(255,230,0,0.20)');
      g.addColorStop(0.45, 'rgba(255,230,0,0.06)');
      g.addColorStop(1, 'rgba(255,230,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(raton.sx - 240, raton.sy - 240, 480, 480);
    }
    ctx.globalCompositeOperation = 'source-over';

    // Iconos: suben despacio, se balancean y el ratón los aparta
    var pos = [];
    iconos.forEach(function (p, i) {
      p.y += p.vy;
      if (p.y < -60) iconos[i] = p = nuevoIcono(false);
      var x = p.x + Math.sin(t * 0.5 + p.fase) * 18 * p.z;
      var y = p.y - (scroll * 0.15 * p.z) % (H + 120);
      if (y < -60) y += H + 120;

      var dx = x - raton.sx, dy = y - raton.sy, d = Math.hypot(dx, dy), cerca = 0;
      if (raton.activo && d < 170) {
        cerca = 1 - d / 170;
        p.empujeX += (dx / (d || 1)) * cerca * 1.6;
        p.empujeY += (dy / (d || 1)) * cerca * 1.6;
      }
      p.empujeX *= 0.9; p.empujeY *= 0.9;
      x += p.empujeX * 6; y += p.empujeY * 6;

      pos.push({ x: x, y: y, cerca: cerca });
      dibujarIcono(p, x, y, 0.18 + p.z * 0.35 + cerca * 0.45, t);
    });

    // Líneas entre los iconos cercanos al ratón (como una red social)
    if (raton.activo) {
      ctx.lineWidth = 1;
      for (var a = 0; a < pos.length; a++) {
        if (!pos[a].cerca) continue;
        for (var b = a + 1; b < pos.length; b++) {
          var dd = Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y);
          if (dd < 220) {
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 * pos[a].cerca * (1 - dd / 220)) + ')';
            ctx.beginPath();
            ctx.moveTo(pos[a].x, pos[a].y);
            ctx.lineTo(pos[b].x, pos[b].y);
            ctx.stroke();
          }
        }
      }
    }

    // Explosión de "me gusta" al hacer clic
    for (var k = chispas.length - 1; k >= 0; k--) {
      var s = chispas[k];
      s.vida -= 0.016;
      if (s.vida <= 0) { chispas.splice(k, 1); continue; }
      s.vx *= 0.96; s.vy = s.vy * 0.96 - 0.04;
      s.x += s.vx; s.y += s.vy;
      dibujarIcono(s, s.x, s.y, Math.min(1, s.vida * 1.4), t);
    }

    if (!reducir && !document.hidden) requestAnimationFrame(frame);
  }

  function explosion(x, y) {
    for (var i = 0; i < 12; i++) {
      var a = rnd(0, 6.28), v = rnd(2, 5.5);
      chispas.push({
        tipo: Math.random() < 0.6 ? 'corazon' : 'estrella',
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        tam: rnd(12, 22), z: 1, fase: rnd(0, 6.28), giro: 0,
        amarillo: Math.random() < 0.65, vida: rnd(0.8, 1.2)
      });
    }
  }

  /* ---------- Eventos ---------- */
  redimensionar();
  addEventListener('resize', function () { redimensionar(); if (reducir) frame(performance.now()); });

  if (reducir) {                              // sin animaciones: un único fotograma fijo
    frame(performance.now());
    return;
  }
  addEventListener('pointermove', function (e) {
    raton.x = e.clientX; raton.y = e.clientY;
    if (!raton.activo) { raton.sx = raton.x; raton.sy = raton.y; }
    raton.activo = true;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { raton.activo = false; });
  addEventListener('scroll', function () { scroll = scrollY; }, { passive: true });
  addEventListener('click', function (e) {
    if (document.querySelector('dialog[open]')) return;   // no molestar con una ventana abierta
    explosion(e.clientX, e.clientY);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) requestAnimationFrame(frame);
  });
  requestAnimationFrame(frame);
})();
