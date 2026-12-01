// Fondo interactivo de la página Stands: un plano de feria de noche en azul oscuro.
// Abajo, un suelo de cuadrícula en perspectiva que avanza hacia el horizonte, con
// "visitantes" (puntos amarillos y blancos) recorriendo los pasillos. Arriba flotan
// siluetas de stands unidas entre sí como una red. El ratón mueve el punto de fuga,
// ilumina los stands cercanos y los une con el cursor; al hacer clic sobre el suelo
// sale una onda y aparecen nuevos visitantes.
(function () {
  var c = document.getElementById('fondo-stands');
  if (!c) return;
  var ctx = c.getContext('2d');
  var reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var AMARILLO = '255,230,0', BLANCO = '255,255,255', AZUL = '84,104,255';

  var W, H, dpr, fondo, horizonte, escala;
  var stands = [], visitantes = [], ondas = [], estrellas = [];
  var raton = { x: -9999, y: -9999, sx: 0, sy: 0, activo: false };
  var fuga = 0, desplaz = 0, scroll = 0, t0 = performance.now(), ultimo = t0;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Preparación ---------- */
  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    horizonte = H * 0.46;
    escala = Math.max(W, 700) * 0.09;        // separación de los pasillos
    fuga = raton.sx = W / 2;
    raton.sy = H / 2;

    // Degradado de fondo dibujado una sola vez
    fondo = document.createElement('canvas');
    fondo.width = c.width; fondo.height = c.height;
    var f = fondo.getContext('2d');
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = f.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#050a24');
    g.addColorStop(0.46, '#101a5c');
    g.addColorStop(0.47, '#0b1347');
    g.addColorStop(1, '#060b2a');
    f.fillStyle = g;
    f.fillRect(0, 0, W, H);
    // Resplandor del horizonte
    var r = f.createRadialGradient(W / 2, horizonte, 0, W / 2, horizonte, W * 0.6);
    r.addColorStop(0, 'rgba(84,104,255,0.35)');
    r.addColorStop(1, 'rgba(84,104,255,0)');
    f.fillStyle = r;
    f.fillRect(0, 0, W, H);

    var pequeno = W < 700;
    estrellas = [];
    for (var i = 0; i < (pequeno ? 50 : 110); i++) {
      estrellas.push({ x: rnd(0, W), y: rnd(0, horizonte * 0.95), r: rnd(0.4, 1.3), f: rnd(0, 6.28) });
    }
    stands = [];
    for (var j = 0; j < (pequeno ? 9 : 18); j++) {
      stands.push({
        x: rnd(0, W), y: rnd(H * 0.06, horizonte - 30),
        tam: rnd(16, 30), vx: rnd(-0.12, 0.12), vy: rnd(-0.06, 0.06),
        fase: rnd(0, 6.28), amarillo: Math.random() < 0.35, brillo: 0
      });
    }
    visitantes = [];
    for (var k = 0; k < (pequeno ? 14 : 28); k++) visitantes.push(nuevoVisitante(true));
  }

  function nuevoVisitante(enCualquierSitio, x, z) {
    return {
      x: x !== undefined ? x : Math.round(rnd(-8, 8)),   // pasillo (las líneas de la cuadrícula)
      z: z !== undefined ? z : (enCualquierSitio ? rnd(1.1, 22) : 1.05),
      v: rnd(0.6, 1.4),
      amarillo: Math.random() < 0.6
    };
  }

  /* ---------- Proyección del suelo en perspectiva ---------- */
  function proyectar(x, z) {
    return { x: fuga + (x * escala) / z, y: horizonte + (H - horizonte) / z, k: 1 / z };
  }
  function alSuelo(px, py) {
    if (py <= horizonte + 4) return null;
    var z = (H - horizonte) / (py - horizonte);
    return { x: ((px - fuga) * z) / escala, z: z };
  }

  /* ---------- Dibujo ---------- */
  function dibujarSuelo() {
    // Líneas horizontales que avanzan hacia el horizonte
    for (var i = 0; i < 26; i++) {
      var z = 1 + i - (desplaz % 1);
      if (z < 1) continue;
      var y = horizonte + (H - horizonte) / z;
      var a = Math.min(0.55, 0.65 / z + 0.04);
      ctx.strokeStyle = 'rgba(' + AZUL + ',' + a + ')';
      ctx.lineWidth = Math.max(0.6, 2.2 / z);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // Pasillos que convergen en el punto de fuga
    var n = Math.ceil((W / escala) * 1.2) + 6;
    for (var x = -n; x <= n; x++) {
      var abajo = proyectar(x, 1);
      ctx.strokeStyle = x === 0 ? 'rgba(' + AMARILLO + ',0.45)' : 'rgba(' + AZUL + ',0.32)';
      ctx.lineWidth = x === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(abajo.x, abajo.y);
      ctx.lineTo(fuga, horizonte);
      ctx.stroke();
    }
    // Línea del horizonte
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(255,230,0,0)');
    g.addColorStop(0.5, 'rgba(255,230,0,0.7)');
    g.addColorStop(1, 'rgba(255,230,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, horizonte - 1, W, 2);
  }

  function dibujarStand(s, alfa) {
    var w = s.tam, h = s.tam * 0.8, x = s.x - w / 2, y = s.y - h / 2;
    var col = s.amarillo ? AMARILLO : BLANCO;
    ctx.globalAlpha = alfa;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgb(' + col + ')';
    // Caseta
    ctx.strokeRect(x, y + h * 0.3, w, h * 0.7);
    // Toldo a rayas
    ctx.fillStyle = 'rgb(' + AMARILLO + ')';
    for (var i = 0; i < 4; i++) {
      if (i % 2 === 0) ctx.fillRect(x + (w / 4) * i, y, w / 4, h * 0.3);
    }
    ctx.strokeRect(x, y, w, h * 0.3);
    // Mostrador
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, y + h * 0.72);
    ctx.lineTo(x + w * 0.8, y + h * 0.72);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function frame(ahora) {
    var dt = Math.min((ahora - ultimo) / 1000, 0.05), t = (ahora - t0) / 1000;
    ultimo = ahora;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fondo, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Suavizar el ratón y mover el punto de fuga con él
    raton.sx += ((raton.activo ? raton.x : W / 2) - raton.sx) * 0.06;
    raton.sy += ((raton.activo ? raton.y : H / 2) - raton.sy) * 0.06;
    fuga = W / 2 + (raton.sx - W / 2) * 0.25;
    desplaz += dt * 0.35 + 0;
    var desplazTotal = desplaz + scroll * 0.004;

    // Estrellas
    estrellas.forEach(function (e) {
      ctx.globalAlpha = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.3 + e.f));
      ctx.fillStyle = '#fff';
      ctx.fillRect(e.x, e.y, e.r, e.r);
    });
    ctx.globalAlpha = 1;

    var guardado = desplaz;
    desplaz = desplazTotal;
    dibujarSuelo();
    desplaz = guardado;

    // Visitantes que recorren los pasillos hacia el horizonte
    ctx.globalCompositeOperation = 'lighter';
    for (var i = visitantes.length - 1; i >= 0; i--) {
      var v = visitantes[i];
      v.z += dt * v.v * (0.4 + v.z * 0.12);
      if (v.z > 24) {
        if (v.extra) { visitantes.splice(i, 1); continue; }
        visitantes[i] = v = nuevoVisitante(false);
      }
      var p = proyectar(v.x, v.z), r = Math.max(1, 7 * p.k);
      var col = v.amarillo ? AMARILLO : BLANCO;
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      g.addColorStop(0, 'rgba(' + col + ',0.55)');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r * 4, p.y - r * 4, r * 8, r * 8);
      ctx.fillStyle = 'rgba(' + col + ',0.95)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 6.283);
      ctx.fill();
    }

    // Ondas al hacer clic en el suelo
    for (var o = ondas.length - 1; o >= 0; o--) {
      var on = ondas[o];
      on.r += dt * 2.2;
      on.vida -= dt * 0.7;
      if (on.vida <= 0) { ondas.splice(o, 1); continue; }
      ctx.strokeStyle = 'rgba(' + AMARILLO + ',' + on.vida + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var a = 0; a <= 48; a++) {
        var ang = (a / 48) * 6.283, z = on.z + Math.sin(ang) * on.r * 0.6;
        if (z < 1.02) z = 1.02;
        var q = proyectar(on.x + Math.cos(ang) * on.r, z);
        if (a === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Stands flotando en el cielo, unidos como una red
    stands.forEach(function (s) {
      s.x += s.vx; s.y += s.vy + Math.sin(t * 0.6 + s.fase) * 0.05;
      if (s.x < -40) s.x = W + 40; if (s.x > W + 40) s.x = -40;
      if (s.y < H * 0.04 || s.y > horizonte - 25) s.vy *= -1;
      var d = Math.hypot(s.x - raton.x, s.y - raton.y);
      var objetivo = raton.activo && d < 220 ? 1 - d / 220 : 0;
      s.brillo += (objetivo - s.brillo) * 0.12;
    });
    ctx.lineWidth = 1;
    for (var m = 0; m < stands.length; m++) {
      for (var n = m + 1; n < stands.length; n++) {
        var dd = Math.hypot(stands[m].x - stands[n].x, stands[m].y - stands[n].y);
        if (dd < 190) {
          var al = (1 - dd / 190) * (0.12 + Math.max(stands[m].brillo, stands[n].brillo) * 0.45);
          ctx.strokeStyle = 'rgba(' + BLANCO + ',' + al + ')';
          ctx.beginPath();
          ctx.moveTo(stands[m].x, stands[m].y);
          ctx.lineTo(stands[n].x, stands[n].y);
          ctx.stroke();
        }
      }
    }
    stands.forEach(function (s) {
      if (s.brillo > 0.05) {
        ctx.strokeStyle = 'rgba(' + AMARILLO + ',' + s.brillo * 0.6 + ')';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(raton.x, raton.y);
        ctx.stroke();
      }
      dibujarStand(s, 0.35 + s.brillo * 0.65);
    });

    if (!reducir && !document.hidden) requestAnimationFrame(frame);
  }

  /* ---------- Eventos ---------- */
  redimensionar();
  addEventListener('resize', function () { redimensionar(); if (reducir) frame(performance.now()); });

  if (reducir) {                              // sin animaciones: un único fotograma fijo
    frame(performance.now());
    return;
  }
  addEventListener('pointermove', function (e) {
    raton.x = e.clientX; raton.y = e.clientY; raton.activo = true;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { raton.activo = false; raton.x = raton.y = -9999; });
  addEventListener('scroll', function () { scroll = scrollY; }, { passive: true });
  addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#mapa-3d, dialog')) return;   // no molestar en el mapa 3D
    var p = alSuelo(e.clientX, e.clientY);
    if (!p) return;
    ondas.push({ x: p.x, z: p.z, r: 0.2, vida: 1 });
    for (var i = 0; i < 4; i++) {
      var v = nuevoVisitante(false, Math.round(p.x) + i - 2, p.z);
      v.extra = true; v.amarillo = true;
      visitantes.push(v);
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { ultimo = performance.now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();
