// Fondo interactivo de la página Centros:
// una red de puntos azules y amarillos que se conectan entre sí y con el ratón.
// Al hacer clic salen chispas. También inclina las tarjetas al pasar el ratón.
(function () {
  var c = document.getElementById('fondo-centros');
  if (!c) return;
  var ctx = c.getContext('2d');
  var reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W, H, dpr, puntos = [], chispas = [];
  var raton = { x: -9999, y: -9999, activo: false };

  var AZUL = '42,58,156', AMARILLO = '255,230,0', MARINO = '16,21,61';

  function azar(a, b) { return a + Math.random() * (b - a); }

  function crearPuntos() {
    var n = Math.round(Math.min(110, (W * H) / 14000));
    puntos = [];
    for (var i = 0; i < n; i++) {
      puntos.push({
        x: azar(0, W), y: azar(0, H),
        vx: azar(-0.35, 0.35), vy: azar(-0.35, 0.35),
        r: azar(2, 4.5),
        amarillo: Math.random() < 0.35
      });
    }
  }

  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    crearPuntos();
  }

  addEventListener('resize', redimensionar);
  addEventListener('pointermove', function (e) {
    raton.x = e.clientX; raton.y = e.clientY; raton.activo = true;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { raton.activo = false; raton.x = raton.y = -9999; });
  addEventListener('click', function (e) {
    for (var i = 0; i < 24; i++) {
      var ang = azar(0, Math.PI * 2), vel = azar(1.5, 5);
      chispas.push({
        x: e.clientX, y: e.clientY,
        vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel,
        vida: 1, color: Math.random() < 0.6 ? AMARILLO : AZUL
      });
    }
  });

  function dibujar() {
    ctx.clearRect(0, 0, W, H);
    var DIST = 140, RADIO_RATON = 190;

    // Mover puntos
    for (var i = 0; i < puntos.length; i++) {
      var p = puntos[i];
      if (raton.activo) {
        var dx = p.x - raton.x, dy = p.y - raton.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < RADIO_RATON && d > 0.1) {
          var f = (1 - d / RADIO_RATON) * 0.6;
          p.vx += (dx / d) * f; p.vy += (dy / d) * f;
        }
      }
      p.vx *= 0.96; p.vy *= 0.96;
      // velocidad mínima para que nunca se paren
      if (Math.abs(p.vx) < 0.15) p.vx += azar(-0.05, 0.05);
      if (Math.abs(p.vy) < 0.15) p.vy += azar(-0.05, 0.05);
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      p.x = Math.max(0, Math.min(W, p.x)); p.y = Math.max(0, Math.min(H, p.y));
    }

    // Líneas entre puntos cercanos
    for (var a = 0; a < puntos.length; a++) {
      for (var b = a + 1; b < puntos.length; b++) {
        var pa = puntos[a], pb = puntos[b];
        var ddx = pa.x - pb.x, ddy = pa.y - pb.y, dd = ddx * ddx + ddy * ddy;
        if (dd < DIST * DIST) {
          var al = (1 - Math.sqrt(dd) / DIST) * 0.25;
          ctx.strokeStyle = 'rgba(' + AZUL + ',' + al + ')';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
        }
      }
    }

    // Líneas amarillas desde el ratón
    if (raton.activo) {
      for (var k = 0; k < puntos.length; k++) {
        var q = puntos[k];
        var mx = q.x - raton.x, my = q.y - raton.y, md = Math.sqrt(mx * mx + my * my);
        if (md < RADIO_RATON + 60) {
          ctx.strokeStyle = 'rgba(' + MARINO + ',' + (1 - md / (RADIO_RATON + 60)) * 0.35 + ')';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(raton.x, raton.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      // halo del cursor
      var g = ctx.createRadialGradient(raton.x, raton.y, 0, raton.x, raton.y, RADIO_RATON);
      g.addColorStop(0, 'rgba(' + AMARILLO + ',0.22)');
      g.addColorStop(1, 'rgba(' + AMARILLO + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(raton.x, raton.y, RADIO_RATON, 0, Math.PI * 2); ctx.fill();
    }

    // Puntos
    for (var j = 0; j < puntos.length; j++) {
      var pt = puntos[j];
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      if (pt.amarillo) {
        ctx.fillStyle = 'rgb(' + AMARILLO + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(' + MARINO + ',0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(' + AZUL + ',0.55)'; ctx.fill();
      }
    }

    // Chispas del clic
    for (var s = chispas.length - 1; s >= 0; s--) {
      var ch = chispas[s];
      ch.x += ch.vx; ch.y += ch.vy; ch.vy += 0.08; ch.vx *= 0.97; ch.vida -= 0.02;
      if (ch.vida <= 0) { chispas.splice(s, 1); continue; }
      ctx.fillStyle = 'rgba(' + ch.color + ',' + ch.vida + ')';
      ctx.beginPath(); ctx.arc(ch.x, ch.y, 3 * ch.vida + 1, 0, Math.PI * 2); ctx.fill();
    }

    if (!reducir) requestAnimationFrame(dibujar);
  }

  redimensionar();
  dibujar();

  // Inclinación 3D de las tarjetas y brillo que sigue al ratón
  if (!reducir) {
    document.querySelectorAll('.centro').forEach(function (t) {
      t.addEventListener('pointermove', function (e) {
        var r = t.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        t.style.setProperty('--ry', ((px - 0.5) * 10).toFixed(2) + 'deg');
        t.style.setProperty('--rx', ((0.5 - py) * 10).toFixed(2) + 'deg');
        t.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        t.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      t.addEventListener('pointerleave', function () {
        t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg');
        t.style.setProperty('--mx', '-400px'); t.style.setProperty('--my', '-400px');
      });
    });
  }
})();
