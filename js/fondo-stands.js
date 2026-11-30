// Fondo interactivo de la página Stands (mismo estilo que Programa y Centros):
// manchas de color que siguen al ratón y figuras de feria flotando
// (casetas con toldo, estrellas de voto, etiquetas y banderines) con efecto
// de profundidad. Las figuras cercanas se unen con líneas, el ratón las aparta,
// deja una estela y al hacer clic sale una onda con estrellas.
(function () {
  var c = document.getElementById('fondo-stands');
  if (!c) return;
  var ctx = c.getContext('2d');
  var reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var AZUL = '42,58,156', AMARILLO = '255,230,0', MARINO = '16,21,61', BLANCO = '255,255,255';
  var TIPOS = ['caseta', 'estrella', 'etiqueta', 'banderin', 'caseta', 'punto'];

  var W, H, dpr, figuras = [], estela = [], ondas = [], chispas = [];
  var raton = { x: 0, y: 0, sx: 0, sy: 0, activo: false };
  var t = 0;

  function azar(a, b) { return a + Math.random() * (b - a); }

  function crearFiguras() {
    var n = Math.round(Math.min(65, (W * H) / 21000));
    figuras = [];
    for (var i = 0; i < n; i++) {
      figuras.push({
        x: azar(0, W), y: azar(0, H),
        vx: 0, vy: 0,
        sube: azar(0.15, 0.45),
        z: azar(0.35, 1),
        tam: azar(22, 40),
        ang: azar(-0.4, 0.4),
        giro: azar(-0.006, 0.006),
        tipo: TIPOS[i % TIPOS.length],
        toldo: Math.random() < 0.5 ? AMARILLO : AZUL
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
    for (var i = 0; i < 14; i++) {
      var a = azar(0, Math.PI * 2), v = azar(2, 5);
      chispas.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1 });
    }
    figuras.forEach(function (f) {
      var dx = f.x - e.clientX, dy = f.y - e.clientY, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 320 && d > 1) {
        var fu = (1 - d / 320) * 14;
        f.vx += (dx / d) * fu; f.vy += (dy / d) * fu; f.giro += azar(-0.12, 0.12);
      }
    });
  });

  // ---------- formas ----------
  function rect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function caminoEstrella(x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath();
  }

  function caseta(s, toldo) {
    var w = s * 1.5, h = s * 1.1, x = -w / 2, y = -h / 2, franja = w / 5;
    // cuerpo
    rect(x, y, w, h, 4); ctx.fillStyle = 'rgb(' + BLANCO + ')'; ctx.fill(); ctx.stroke();
    // toldo de rayas
    for (var i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? 'rgb(' + BLANCO + ')' : 'rgb(' + toldo + ')';
      ctx.fillRect(x + i * franja, y, franja, h * 0.28);
    }
    // borde ondulado
    ctx.fillStyle = 'rgb(' + toldo + ')';
    for (var j = 0; j < 5; j += 2) {
      ctx.beginPath(); ctx.arc(x + j * franja + franja / 2, y + h * 0.28, franja / 2, 0, Math.PI); ctx.fill();
    }
    rect(x, y, w, h, 4); ctx.stroke();
    // mostrador
    ctx.fillStyle = 'rgb(' + AZUL + ')';
    ctx.fillRect(x + w * 0.18, y + h * 0.72, w * 0.64, h * 0.12);
  }

  function etiqueta(s) {
    var w = s * 1.3, h = s * 0.7;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2 - h / 2, -h / 2); ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 - h / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath();
    ctx.fillStyle = 'rgb(' + AMARILLO + ')'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2 - h * 0.75, 0, h * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(' + MARINO + ')'; ctx.fill();
  }

  function banderin(s, ond) {
    ctx.beginPath(); ctx.moveTo(-s / 2, s / 2); ctx.lineTo(-s / 2, -s / 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s / 2, -s / 2);
    ctx.quadraticCurveTo(0, -s / 2 + ond, s / 2, -s / 4);
    ctx.lineTo(-s / 2, 0); ctx.closePath();
    ctx.fillStyle = 'rgb(' + AZUL + ')'; ctx.fill(); ctx.stroke();
  }

  function dibujarFigura(f, x, y) {
    var s = f.tam * (0.6 + f.z * 0.5);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(f.ang);
    ctx.globalAlpha = 0.3 + f.z * 0.55;
    ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgb(' + MARINO + ')';
    switch (f.tipo) {
      case 'caseta': caseta(s, f.toldo); break;
      case 'estrella':
        caminoEstrella(0, 0, s / 2); ctx.fillStyle = 'rgb(' + AMARILLO + ')'; ctx.fill(); ctx.stroke(); break;
      case 'etiqueta': etiqueta(s); break;
      case 'banderin': banderin(s, Math.sin(t * 0.08 + f.x) * 5); break;
      case 'punto':
        ctx.beginPath(); ctx.arc(0, 0, s / 4, 0, Math.PI * 2);
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgb(' + AZUL + ')'; ctx.stroke(); break;
    }
    ctx.restore();
  }

  // ---------- manchas ----------
  function manchas() {
    raton.sx += (raton.x - raton.sx) * 0.05;
    raton.sy += (raton.y - raton.sy) * 0.05;
    var M = Math.max(W, H);
    [
      { x: raton.sx, y: raton.sy, r: M * 0.3, col: AMARILLO, a: 0.25 },
      { x: W * (0.8 + 0.08 * Math.sin(t * 0.004)), y: H * (0.25 + 0.1 * Math.cos(t * 0.005)), r: M * 0.38, col: AZUL, a: 0.1 },
      { x: W * (0.15 + 0.06 * Math.cos(t * 0.003)), y: H * (0.8 + 0.08 * Math.sin(t * 0.004)), r: M * 0.35, col: AZUL, a: 0.1 },
      { x: W * (0.2 + 0.05 * Math.sin(t * 0.006)), y: H * (0.2 + 0.05 * Math.cos(t * 0.004)), r: M * 0.2, col: AMARILLO, a: 0.2 }
    ].forEach(function (m) {
      var g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, 'rgba(' + m.col + ',' + m.a + ')');
      g.addColorStop(1, 'rgba(' + m.col + ',0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
  }

  function dibujar() {
    t++;
    ctx.clearRect(0, 0, W, H);
    manchas();

    var px = raton.sx / W - 0.5, py = raton.sy / H - 0.5;
    var pos = [];

    figuras.forEach(function (f) {
      if (raton.activo) {
        var dx = f.x - raton.x, dy = f.y - raton.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 150 && d > 1) {
          var fu = (1 - d / 150) * 0.9;
          f.vx += (dx / d) * fu; f.vy += (dy / d) * fu;
          f.ang += 0.05 * (1 - d / 150);
        }
      }
      f.vx *= 0.93; f.vy *= 0.93;
      f.x += f.vx; f.y += f.vy - f.sube * f.z;
      f.ang += f.giro;
      // tienden a volver a estar rectas, como carteles
      f.ang *= 0.995;
      if (f.y < -50) { f.y = H + 50; f.x = azar(0, W); }
      if (f.x < -50) f.x = W + 50; else if (f.x > W + 50) f.x = -50;
      if (f.y > H + 70) f.y = -50;
      pos.push({ x: f.x - px * 60 * f.z, y: f.y - py * 40 * f.z });
    });

    // líneas entre figuras cercanas (como la red de Centros)
    for (var a = 0; a < pos.length; a++) {
      for (var b = a + 1; b < pos.length; b++) {
        var dx2 = pos[a].x - pos[b].x, dy2 = pos[a].y - pos[b].y, dd = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        if (dd < 170) {
          ctx.strokeStyle = 'rgba(' + AZUL + ',' + (1 - dd / 170) * 0.22 + ')';
          ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
          ctx.beginPath(); ctx.moveTo(pos[a].x, pos[a].y); ctx.lineTo(pos[b].x, pos[b].y); ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);

    figuras.forEach(function (f, i) { dibujarFigura(f, pos[i].x, pos[i].y); });

    // estela del cursor
    for (var i = estela.length - 1; i >= 0; i--) {
      var e = estela[i];
      e.vida -= 0.035;
      if (e.vida <= 0) { estela.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(e.x, e.y, 9 * e.vida + 1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + (e.amarillo ? AMARILLO : AZUL) + ',' + e.vida * 0.8 + ')'; ctx.fill();
    }

    // ondas del clic
    for (var j = ondas.length - 1; j >= 0; j--) {
      var o = ondas[j];
      o.r += 7;
      var al = 1 - o.r / 320;
      if (al <= 0) { ondas.splice(j, 1); continue; }
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.lineWidth = 6 * al + 1; ctx.strokeStyle = 'rgba(' + AMARILLO + ',' + al + ')'; ctx.stroke();
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.7, 0, Math.PI * 2);
      ctx.lineWidth = 3 * al + 1; ctx.strokeStyle = 'rgba(' + AZUL + ',' + al * 0.8 + ')'; ctx.stroke();
    }

    // estrellitas del clic
    for (var k = chispas.length - 1; k >= 0; k--) {
      var ch = chispas[k];
      ch.x += ch.vx; ch.y += ch.vy; ch.vy += 0.1; ch.vx *= 0.97; ch.vida -= 0.022;
      if (ch.vida <= 0) { chispas.splice(k, 1); continue; }
      ctx.save(); ctx.globalAlpha = ch.vida;
      caminoEstrella(ch.x, ch.y, 7);
      ctx.fillStyle = 'rgb(' + AMARILLO + ')'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgb(' + MARINO + ')'; ctx.stroke();
      ctx.restore();
    }

    if (!reducir) requestAnimationFrame(dibujar);
  }

  redimensionar();
  dibujar();
})();
