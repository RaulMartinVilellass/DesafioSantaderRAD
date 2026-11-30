// Fondo interactivo de la página Programa:
// manchas de color que siguen al ratón, figuras geométricas flotando con efecto
// de profundidad, estela amarilla y azul detrás del cursor y onda expansiva al hacer clic.
(function () {
  var c = document.getElementById('fondo-programa');
  if (!c) return;
  var ctx = c.getContext('2d');
  var reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var AZUL = '42,58,156', AMARILLO = '255,230,0', MARINO = '16,21,61', BLANCO = '255,255,255';
  var TIPOS = ['circulo', 'anillo', 'cuadrado', 'cruz', 'triangulo'];

  var W, H, dpr, figuras = [], estela = [], ondas = [];
  var raton = { x: 0, y: 0, sx: 0, sy: 0, activo: false };
  var t = 0;

  function azar(a, b) { return a + Math.random() * (b - a); }

  function crearFiguras() {
    var n = Math.round(Math.min(55, (W * H) / 26000));
    figuras = [];
    for (var i = 0; i < n; i++) {
      figuras.push({
        x: azar(0, W), y: azar(0, H),
        vx: 0, vy: 0,
        sube: azar(0.15, 0.5),          // velocidad de subida
        z: azar(0.3, 1),                // profundidad (parallax)
        tam: azar(8, 26),
        ang: azar(0, Math.PI * 2),
        giro: azar(-0.01, 0.01),
        tipo: TIPOS[i % TIPOS.length]
      });
    }
  }

  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!raton.sx) { raton.x = raton.sx = W / 2; raton.y = raton.sy = H / 2; }
    crearFiguras();
  }

  addEventListener('resize', redimensionar);
  addEventListener('pointermove', function (e) {
    raton.x = e.clientX; raton.y = e.clientY; raton.activo = true;
    estela.push({ x: e.clientX, y: e.clientY, vida: 1, amarillo: estela.length % 2 === 0 });
    if (estela.length > 40) estela.shift();
  }, { passive: true });
  document.addEventListener('pointerleave', function () { raton.activo = false; });
  addEventListener('click', function (e) {
    ondas.push({ x: e.clientX, y: e.clientY, r: 0 });
    // empuja las figuras cercanas
    figuras.forEach(function (f) {
      var dx = f.x - e.clientX, dy = f.y - e.clientY, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 320 && d > 1) {
        var fuerza = (1 - d / 320) * 14;
        f.vx += (dx / d) * fuerza; f.vy += (dy / d) * fuerza; f.giro += azar(-0.15, 0.15);
      }
    });
  });

  // Manchas grandes de color difuminadas
  function manchas() {
    raton.sx += (raton.x - raton.sx) * 0.05;
    raton.sy += (raton.y - raton.sy) * 0.05;
    var lista = [
      { x: raton.sx, y: raton.sy, r: Math.max(W, H) * 0.32, col: AMARILLO, a: 0.25 },
      { x: W * (0.2 + 0.08 * Math.sin(t * 0.004)), y: H * (0.3 + 0.1 * Math.cos(t * 0.005)), r: Math.max(W, H) * 0.4, col: AZUL, a: 0.1 },
      { x: W * (0.85 + 0.06 * Math.cos(t * 0.003)), y: H * (0.75 + 0.08 * Math.sin(t * 0.004)), r: Math.max(W, H) * 0.35, col: AZUL, a: 0.1 },
      { x: W * (0.75 + 0.05 * Math.sin(t * 0.006)), y: H * (0.15 + 0.05 * Math.cos(t * 0.004)), r: Math.max(W, H) * 0.22, col: AMARILLO, a: 0.2 }
    ];
    lista.forEach(function (m) {
      var g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, 'rgba(' + m.col + ',' + m.a + ')');
      g.addColorStop(1, 'rgba(' + m.col + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    });
  }

  function dibujarFigura(f, x, y) {
    var s = f.tam * (0.6 + f.z * 0.6);
    var alfa = 0.35 + f.z * 0.55;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(f.ang);
    ctx.globalAlpha = alfa;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgb(' + MARINO + ')';
    ctx.beginPath();
    switch (f.tipo) {
      case 'circulo':
        ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgb(' + AMARILLO + ')'; ctx.fill(); ctx.stroke();
        break;
      case 'anillo':
        ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgb(' + AZUL + ')'; ctx.stroke();
        break;
      case 'cuadrado':
        ctx.rect(-s / 2, -s / 2, s, s);
        ctx.fillStyle = 'rgb(' + BLANCO + ')'; ctx.fill(); ctx.stroke();
        break;
      case 'cruz':
        ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgb(' + AZUL + ')';
        ctx.moveTo(-s / 2, 0); ctx.lineTo(s / 2, 0); ctx.moveTo(0, -s / 2); ctx.lineTo(0, s / 2);
        ctx.stroke();
        break;
      case 'triangulo':
        ctx.moveTo(0, -s / 2); ctx.lineTo(s / 2, s / 2); ctx.lineTo(-s / 2, s / 2); ctx.closePath();
        ctx.fillStyle = 'rgb(' + AMARILLO + ')'; ctx.fill(); ctx.stroke();
        break;
    }
    ctx.restore();
  }

  function dibujar() {
    t++;
    ctx.clearRect(0, 0, W, H);
    manchas();

    // desplazamiento por profundidad según la posición del ratón
    var px = (raton.sx / W - 0.5), py = (raton.sy / H - 0.5);

    figuras.forEach(function (f) {
      // el ratón aparta las figuras y las hace girar
      if (raton.activo) {
        var dx = f.x - raton.x, dy = f.y - raton.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 150 && d > 1) {
          var fu = (1 - d / 150) * 0.9;
          f.vx += (dx / d) * fu; f.vy += (dy / d) * fu;
          f.ang += 0.08 * (1 - d / 150);
        }
      }
      f.vx *= 0.93; f.vy *= 0.93;
      f.x += f.vx; f.y += f.vy - f.sube * f.z;
      f.ang += f.giro;
      f.giro *= 0.995; if (Math.abs(f.giro) < 0.004) f.giro = f.giro < 0 ? -0.004 : 0.004;
      // si salen por arriba vuelven por abajo
      if (f.y < -40) { f.y = H + 40; f.x = azar(0, W); }
      if (f.x < -40) f.x = W + 40; else if (f.x > W + 40) f.x = -40;
      if (f.y > H + 60) f.y = -40;
      dibujarFigura(f, f.x - px * 60 * f.z, f.y - py * 40 * f.z);
    });

    // estela del cursor
    for (var i = estela.length - 1; i >= 0; i--) {
      var e = estela[i];
      e.vida -= 0.035;
      if (e.vida <= 0) { estela.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(e.x, e.y, 9 * e.vida + 1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + (e.amarillo ? AMARILLO : AZUL) + ',' + e.vida * 0.8 + ')';
      ctx.fill();
    }

    // ondas del clic
    for (var j = ondas.length - 1; j >= 0; j--) {
      var o = ondas[j];
      o.r += 7;
      var a = 1 - o.r / 320;
      if (a <= 0) { ondas.splice(j, 1); continue; }
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.lineWidth = 6 * a + 1; ctx.strokeStyle = 'rgba(' + AMARILLO + ',' + a + ')'; ctx.stroke();
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.7, 0, Math.PI * 2);
      ctx.lineWidth = 3 * a + 1; ctx.strokeStyle = 'rgba(' + AZUL + ',' + a * 0.8 + ')'; ctx.stroke();
    }

    if (!reducir) requestAnimationFrame(dibujar);
  }

  redimensionar();
  dibujar();
})();
