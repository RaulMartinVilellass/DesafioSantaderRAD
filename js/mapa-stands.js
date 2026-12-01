/* Mapa 3D interactivo de los stands (Three.js).
   Estilo de gala: recinto azul oscuro, stands en tonos azules con detalles
   amarillos y blancos, arco de entrada, focos y partículas de luz.
   Usa los mismos datos que la rejilla de stands.html (evento "stands:estado")
   y vota con window.votarStand().
   OJO: la página carga js/mapa-stands.min.js. Si cambias este archivo, vuelve a generarlo con:
   npx esbuild js/mapa-stands.js --bundle --minify --format=iife --alias:three=./js/lib/three.module.min.js --loader:.jpg=dataurl --outfile=js/mapa-stands.min.js */
import * as THREE from "three";
import { OrbitControls } from "./lib/OrbitControls.js";
// Textura del suelo (Imagenes/suelo-mapa.jpg). Va incrustada en el .min.js para que funcione también con doble clic
import sueloUrl from "../Imagenes/suelo-mapa.jpg";

const lienzo = document.getElementById("mapa-lienzo");
const estadoTxt = document.getElementById("mapa-estado");
const ficha = document.getElementById("mapa-ficha");
const leyenda = document.getElementById("mapa-leyenda");
const selectIr = document.getElementById("mapa-ir");
const btnReset = document.getElementById("mapa-reset");
const btnMio = document.getElementById("mapa-mio");

// Cada sector tiene un tono de azul para su zona y un color propio (acento) para
// el frontal del mostrador, el logo y los taburetes de sus stands
const SECTORES = [
  { clave: "tecnologia", nombre: "Tecnología", color: "#2a3a9c", acento: "#ff6a1a" },
  { clave: "diseno", nombre: "Diseño", color: "#3346c4", acento: "#e5288f" },
  { clave: "salud", nombre: "Salud", color: "#1e6fd9", acento: "#12a37a" },
  { clave: "logistica", nombre: "Logística", color: "#1b2a78", acento: "#8b3dff" },
  { clave: "otro", nombre: "Otros", color: "#4a58d8", acento: "#00a3c4" }
];
const PALETA = ["#2a3a9c", "#c2185b", "#00796b", "#d84315", "#6a1b9a", "#1565c0",
                "#2e7d32", "#ad1457", "#4527a0", "#b71c1c", "#00695c", "#5d4037"];
const NAVY = "#10153d", NOCHE = "#070d2b", AMARILLO = "#ffe600", BLANCO = "#ffffff";
const FUENTE = '"Bricolage Grotesque", "Segoe UI", Arial, sans-serif';

// Medidas (en metros) de cada stand y de los pasillos
const ANCHO = 3.2, PASO_X = 6.6, PASO_Z = 8.6, MARGEN = 3, HUECO = 9;   // más aire entre stands y entre sectores

const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer, escena, camara, controles, raycaster, puntero;
let stands = [];            // { grupo, d, mats, opacidad, objetivoOpacidad, elevacion }
let porId = new Map();
let anillo, haz, insignia, cartelMio, particulas;
let centro = new THREE.Vector3(), radio = 20, limites = new THREE.Box3();
let hover = null, elegido = null, estado = null, construido = false, idPropio = null;
let vuelo = null, visible = true;

/* ---------- Utilidades ---------- */
const slug = (s) => (window.slugSector ? window.slugSector(s) : "otro");
const sectorDe = (d) => SECTORES.find((x) => x.clave === slug(d.sector)) || SECTORES[4];

function colorDe(color, nombre) {
  if (/^#[0-9a-f]{6}$/i.test(color || "")) return color;
  let h = 0;
  const n = nombre || "";
  for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
  return PALETA[h % PALETA.length];
}
const inicial = (n) => (Array.from((n || "").trim())[0] || "?").toUpperCase();

function nodo(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function textura(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function lienzo2d(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

function rectRedondo(x, px, py, w, h, r) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

// Escribe un texto ajustando el tamaño para que quepa en el ancho dado
function textoAjustado(x, texto, cx, cy, ancho, tamMax, peso) {
  let tam = tamMax;
  do {
    x.font = `${peso} ${tam}px ${FUENTE}`;
    tam -= 2;
  } while (x.measureText(texto).width > ancho && tam > 14);
  x.fillText(texto, cx, cy);
}

/* ---------- Texturas dibujadas en canvas ---------- */
/* ---------- Texturas del stand ---------- */
// Cartel superior: azul marino con borde amarillo y el nombre en blanco
function texturaCartel(nombre) {
  const [c, x] = lienzo2d(1024, 160);
  x.fillStyle = "#0b1033";
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = AMARILLO;
  x.lineWidth = 8;
  x.strokeRect(14, 14, c.width - 28, c.height - 28);
  x.fillStyle = BLANCO;
  x.textAlign = "center";
  x.textBaseline = "middle";
  textoAjustado(x, nombre.toUpperCase(), c.width / 2, c.height / 2 + 2, c.width - 110, 84, 800);
  return textura(c);
}

// Frontal del mostrador: color del sector con el nombre en blanco
function texturaMostrador(nombre, acento) {
  const [c, x] = lienzo2d(768, 320);
  x.fillStyle = acento;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = BLANCO;
  x.fillRect(0, 0, c.width, 14);
  x.textAlign = "center";
  x.textBaseline = "middle";
  textoAjustado(x, nombre.toUpperCase(), c.width / 2, c.height / 2 + 6, c.width - 80, 92, 800);
  return textura(c);
}

// Panel del logo: color del sector con la inicial (o la imagen de la empresa si tiene)
function texturaLogo(d, acento) {
  const [c, x] = lienzo2d(384, 512);
  const t = textura(c);
  x.fillStyle = acento;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = BLANCO;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `800 300px ${FUENTE}`;
  x.fillText(inicial(d.nombre_empresa), c.width / 2, c.height / 2 + 20);
  x.fillStyle = AMARILLO;
  x.fillRect(0, c.height - 18, c.width, 18);
  if (d.imagen && /^data:image\/(jpeg|png|webp);base64,/.test(d.imagen)) {
    const img = new Image();
    img.onload = () => {
      const lado = Math.min(img.width, img.height), m = 34;
      x.fillStyle = BLANCO;
      x.fillRect(m, (c.height - (c.width - 2 * m)) / 2, c.width - 2 * m, c.width - 2 * m);
      x.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado,
        m + 8, (c.height - (c.width - 2 * m)) / 2 + 8, c.width - 2 * m - 16, c.width - 2 * m - 16);
      t.needsUpdate = true;
    };
    img.src = d.imagen;
  }
  return t;
}

// Pantalla grande con degradado cian-morado y botón de play
function texturaPantalla() {
  const [c, x] = lienzo2d(512, 300);
  const g = x.createLinearGradient(0, c.height, c.width, 0);
  g.addColorStop(0, "#19d3ff");
  g.addColorStop(0.5, "#3b5bff");
  g.addColorStop(1, "#8a2bff");
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#0b1033";
  x.lineWidth = 12;
  x.strokeRect(6, 6, c.width - 12, c.height - 12);
  x.fillStyle = "rgba(255,255,255,0.9)";
  x.beginPath(); x.arc(256, 150, 62, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#3b5bff";
  x.beginPath(); x.moveTo(236, 118); x.lineTo(286, 150); x.lineTo(236, 182); x.closePath(); x.fill();
  return textura(c);
}

// Pantalla del tótem: amarilla con el número de stand
function texturaTotem(numero) {
  const [c, x] = lienzo2d(160, 384);
  x.fillStyle = "#0b1033";
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = BLANCO;
  x.fillRect(22, 40, 116, 10);
  x.fillStyle = AMARILLO;
  x.fillRect(22, 80, 116, 270);
  x.fillStyle = "#0b1033";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `700 30px ${FUENTE}`;
  x.fillText("STAND", 80, 150);
  textoAjustado(x, numero || "—", 80, 215, 104, 46, 800);
  return textura(c);
}

function texturaPortatil() {
  const [c, x] = lienzo2d(128, 80);
  const g = x.createLinearGradient(0, 80, 128, 0);
  g.addColorStop(0, "#19d3ff");
  g.addColorStop(1, "#8a2bff");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 80);
  x.strokeStyle = "#0b1033";
  x.lineWidth = 8;
  x.strokeRect(0, 0, 128, 80);
  return textura(c);
}

// Etiqueta flotante (siempre mirando a la cámara): píldora azul con texto blanco y punto amarillo
function etiquetaFlotante(texto, fondo, colorTexto, punto) {
  const [c, x] = lienzo2d(640, 150);
  x.font = `800 70px ${FUENTE}`;
  const ancho = Math.min(600, x.measureText(texto).width + (punto ? 140 : 90));
  const px = (640 - ancho) / 2;
  x.shadowColor = "rgba(0,0,0,0.35)";
  x.shadowBlur = 18;
  rectRedondo(x, px, 24, ancho, 102, 51);
  x.fillStyle = fondo;
  x.fill();
  x.shadowBlur = 0;
  x.lineWidth = 5;
  x.strokeStyle = "rgba(255,255,255,0.55)";
  x.stroke();
  if (punto) {
    x.fillStyle = typeof punto === "string" ? punto : AMARILLO;
    x.beginPath();
    x.arc(px + 56, 75, 15, 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = colorTexto;
  x.textAlign = "center";
  x.textBaseline = "middle";
  textoAjustado(x, texto, 320 + (punto ? 22 : 0), 78, ancho - (punto ? 130 : 70), 70, 800);
  // sizeAttenuation: false -> se ve siempre del mismo tamaño, esté cerca o lejos
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(c), transparent: true, depthWrite: false, sizeAttenuation: false }));
  sprite.scale.set(0.2, 0.2 * 150 / 640, 1);
  return sprite;
}

function texturaArco() {
  const [c, x] = lienzo2d(2048, 256);
  const g = x.createLinearGradient(0, 0, c.width, 0);
  g.addColorStop(0, NAVY);
  g.addColorStop(0.5, "#2a3a9c");
  g.addColorStop(1, NAVY);
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = AMARILLO;
  x.fillRect(0, 0, c.width, 14);
  x.fillRect(0, c.height - 14, c.width, 14);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `800 120px ${FUENTE}`;
  const a = "LA SALLE ", b = "BUSINESS MATCH";
  const wa = x.measureText(a).width, wb = x.measureText(b).width;
  x.textAlign = "left";
  x.fillStyle = BLANCO;
  x.fillText(a, (c.width - wa - wb) / 2, 134);
  x.fillStyle = AMARILLO;
  x.fillText(b, (c.width - wa - wb) / 2 + wa, 134);
  return textura(c);
}

// Mancha de luz redonda (para el brillo bajo los stands y las partículas)
function texturaBrillo(color) {
  const [c, x] = lienzo2d(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaHaz() {
  const [c, x] = lienzo2d(4, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,230,0,0)");
  g.addColorStop(0.75, "rgba(255,230,0,0.35)");
  g.addColorStop(1, "rgba(255,230,0,0)");      // sin borde visible abajo
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- Cielo estrellado animado detrás del mapa ----------
   Basado en el fondo de estrellas que nos pasaron: vía láctea azulada, nebulosas,
   estrellas que parpadean (algunas amarillas con destellos) y estrellas fugaces.
   Va en un canvas 2D detrás del canvas 3D y se mueve un poco con el ratón. */
function cieloEstrellado(contenedor) {
  const cv = document.createElement("canvas");
  cv.className = "mapa-cielo";
  // Se coloca debajo del canvas 3D (que es transparente) y no recibe clics
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none";
  cv.setAttribute("aria-hidden", "true");
  contenedor.prepend(cv);
  const ctx = cv.getContext("2d");
  let W, H, DPR, bg, estrellas = [], fugaz = null, proxFugaz = 3, visibleCielo = true;
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };
  const COLORES = { blue: [190, 210, 255], white: [255, 255, 255], warm: [255, 236, 200], yellow: [255, 229, 0] };

  function sprite(rgb, puntas) {
    const s = 128, c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.08, "rgba(" + rgb + ",0.95)");
    r.addColorStop(0.25, "rgba(" + rgb + ",0.35)");
    r.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
    if (puntas) {
      g.globalCompositeOperation = "lighter";
      const h = g.createLinearGradient(0, 64, 128, 64);
      h.addColorStop(0, "rgba(" + rgb + ",0)"); h.addColorStop(0.5, "rgba(" + rgb + ",0.9)"); h.addColorStop(1, "rgba(" + rgb + ",0)");
      g.fillStyle = h; g.fillRect(0, 62.5, 128, 3);
      const v = g.createLinearGradient(64, 0, 64, 128);
      v.addColorStop(0, "rgba(" + rgb + ",0)"); v.addColorStop(0.5, "rgba(" + rgb + ",0.9)"); v.addColorStop(1, "rgba(" + rgb + ",0)");
      g.fillStyle = v; g.fillRect(62.5, 0, 3, 128);
    }
    return c;
  }
  const SP = {};
  Object.keys(COLORES).forEach((k) => { SP[k] = sprite(COLORES[k].join(","), false); SP[k + "S"] = sprite(COLORES[k].join(","), true); });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  function construir() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = Math.max(1, Math.floor(contenedor.clientWidth * DPR));
    H = cv.height = Math.max(1, Math.floor(contenedor.clientHeight * DPR));
    // Fondo fijo (degradado, vía láctea, nebulosas y polvo de estrellas) dibujado una vez
    bg = document.createElement("canvas");
    bg.width = W; bg.height = H;
    const g = bg.getContext("2d");
    const base = g.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, "#03051a"); base.addColorStop(0.6, "#080c2c"); base.addColorStop(1, "#101a5c");
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W * 0.5, H * 0.42); g.rotate(-0.38);
    const u = Math.max(W, H);
    for (let i = 0; i < 320; i++) {
      const x = rnd(-0.75, 0.75) * u, y = gauss() * u * 0.07, rad = rnd(0.04, 0.14) * u;
      const rg = g.createRadialGradient(x, y, 0, x, y, rad);
      const a = rnd(0.02, 0.06) * (1 - Math.min(1, Math.abs(y) / (u * 0.12)));
      rg.addColorStop(0, "rgba(120,135,240," + a + ")"); rg.addColorStop(1, "rgba(120,135,240,0)");
      g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.restore();
    [[0.8, 0.25, "110,50,190"], [0.2, 0.3, "30,120,200"]].forEach((n) => {
      const rad = u * 0.3, x = W * n[0], y = H * n[1];
      const rg = g.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, "rgba(" + n[2] + ",0.14)"); rg.addColorStop(1, "rgba(" + n[2] + ",0)");
      g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    });
    const hz = g.createLinearGradient(0, H * 0.7, 0, H);
    hz.addColorStop(0, "rgba(40,60,200,0)"); hz.addColorStop(1, "rgba(50,75,220,0.45)");
    g.fillStyle = hz; g.fillRect(0, H * 0.7, W, H * 0.3);
    const n = Math.floor((W * H) / 1400);
    for (let j = 0; j < n; j++) {
      g.fillStyle = "rgba(255,255,255," + rnd(0.15, 0.65) + ")";
      const s = Math.random() < 0.1 ? 2 : 1;
      g.fillRect(Math.random() * W, Math.random() * H * 0.95, s, s);
    }
    // Estrellas que parpadean
    estrellas = [];
    const total = Math.floor((W * H) / 9000);
    for (let k = 0; k < total; k++) {
      const r = Math.random(), col = r < 0.14 ? "yellow" : r < 0.5 ? "blue" : r < 0.85 ? "white" : "warm";
      const grande = Math.random() < 0.1 || (col === "yellow" && Math.random() < 0.5);
      estrellas.push({
        x: Math.random() * W, y: Math.random() * H * 0.95, col,
        size: (grande ? rnd(26, 48) : rnd(8, 20)) * DPR * (col === "yellow" ? 1.25 : 1),
        spikes: grande, speed: rnd(0.6, 2.4), phase: rnd(0, 6.28), base: rnd(0.45, 1),
        prof: rnd(0.3, 1)                                   // profundidad para el efecto con el ratón
      });
    }
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (!visibleCielo || document.hidden) return;
    const t = ms / 1000;
    raton.sx += (raton.x - raton.sx) * 0.05;
    raton.sy += (raton.y - raton.sy) * 0.05;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(bg, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const k = sinMovimiento ? 0.15 : 1;
    for (const s of estrellas) {
      const tw = 0.5 + 0.5 * Math.sin(t * s.speed * k + s.phase);
      const a = s.base * (0.25 + 0.75 * tw);
      const sz = s.size * (0.85 + 0.3 * tw);
      const dx = raton.sx * 24 * s.prof * DPR, dy = raton.sy * 16 * s.prof * DPR;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(SP[s.col + (s.spikes ? "S" : "")], s.x - sz / 2 + dx, s.y - sz / 2 + dy, sz, sz);
    }
    ctx.globalAlpha = 1;
    if (!sinMovimiento) {
      proxFugaz -= 1 / 60;
      if (!fugaz && proxFugaz <= 0) {
        const ang = rnd(0.3, 0.6), sp = rnd(1100, 1700) * DPR;
        fugaz = { x: rnd(0.1, 0.8) * W, y: rnd(0, 0.3) * H, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, len: rnd(180, 320) * DPR };
      }
      if (fugaz) {
        fugaz.life += 1 / 60; fugaz.x += fugaz.vx / 60; fugaz.y += fugaz.vy / 60;
        const d = Math.hypot(fugaz.vx, fugaz.vy), tx = fugaz.x - (fugaz.vx / d) * fugaz.len, ty = fugaz.y - (fugaz.vy / d) * fugaz.len;
        const al = Math.max(0, 1 - fugaz.life / 0.9);
        const lg = ctx.createLinearGradient(fugaz.x, fugaz.y, tx, ty);
        lg.addColorStop(0, "rgba(255,245,200," + al + ")"); lg.addColorStop(1, "rgba(255,229,0,0)");
        ctx.strokeStyle = lg; ctx.lineWidth = 2 * DPR; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(fugaz.x, fugaz.y); ctx.lineTo(tx, ty); ctx.stroke();
        if (fugaz.life > 0.9) { fugaz = null; proxFugaz = rnd(5, 11); }
      }
    }
  }

  contenedor.addEventListener("pointermove", (e) => {
    const r = contenedor.getBoundingClientRect();
    raton.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    raton.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(construir, 150); }).observe(contenedor);
  new IntersectionObserver((e) => { visibleCielo = e[0].isIntersecting; }).observe(contenedor);
  construir();
  requestAnimationFrame(frame);
}

/* ---------- Escena ---------- */
function iniciar() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });   // transparente: detrás se ve el cielo
  } catch (e) {
    estadoTxt.textContent = "Tu navegador no puede mostrar el mapa 3D. Puedes ver los stands en la lista de abajo.";
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-label", "Mapa 3D de los stands de la feria");
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.style.position = "relative";   // por encima del cielo, por debajo de la ficha y la leyenda
  lienzo.prepend(renderer.domElement);
  cieloEstrellado(lienzo);

  escena = new THREE.Scene();
  escena.background = null;
  camara = new THREE.PerspectiveCamera(40, 1, 0.1, 500);

  escena.add(new THREE.HemisphereLight("#dfe5ff", "#1b2a78", 1.5));
  escena.add(new THREE.AmbientLight("#3346b5", 0.6));
  const sol = new THREE.DirectionalLight("#ffffff", 2.1);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0005;
  escena.add(sol, sol.target);
  escena.userData.sol = sol;

  controles = new OrbitControls(camara, renderer.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.maxPolarAngle = 1.3;
  controles.minDistance = 5;
  controles.screenSpacePanning = false;
  controles.addEventListener("start", () => { vuelo = null; });

  raycaster = new THREE.Raycaster();
  puntero = new THREE.Vector2();

  ajustarTamano();
  new ResizeObserver(ajustarTamano).observe(lienzo);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(lienzo);
  eventosPuntero();
  renderer.setAnimationLoop(bucle);
  return true;
}

function ajustarTamano() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}

// Tira luminosa (para bordes de zonas y detalles)
function tira(w, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

/* ---------- Construcción del recinto ---------- */
function construir(datos) {
  // Agrupar por sector y ordenar por número de stand
  const grupos = SECTORES.map((s) => ({
    s,
    lista: datos.filter((d) => slug(d.sector) === s.clave)
      .sort((a, b) => String(a.numero || "~").localeCompare(String(b.numero || "~"), "es", { numeric: true })
        || a.nombre_empresa.localeCompare(b.nombre_empresa, "es"))
  })).filter((g) => g.lista.length);

  // Cada sector es una "isla" de stands. Distribución del recinto:
  //   fila de atrás:    3 sectores (izquierda, centro y derecha)
  //   fila de delante:  el 4º a la izquierda y el 5º a la derecha (el centro queda libre para la entrada)
  // Si hay más de 5 sectores, los siguientes van en filas de 3 más adelante.
  const zonas = grupos.map((g) => {
    const cols = Math.min(3, g.lista.length), filas = Math.ceil(g.lista.length / cols);
    return { ...g, cols, w: cols * PASO_X + MARGEN, p: filas * PASO_Z + MARGEN, x: 0, z: 0 };
  });
  const atras = zonas.slice(0, 3), delante = zonas.slice(3, 5), resto = zonas.slice(5);
  let x = 0;
  atras.forEach((zona) => { zona.x = x; x += zona.w + HUECO; });
  const anchoAtras = x - HUECO;
  const fondoAtras = Math.max(0, ...atras.map((zona) => zona.p));
  const zDelante = fondoAtras + HUECO;
  if (delante[0]) delante[0].x = 0;
  if (delante[1]) delante[1].x = Math.max(delante[0].w + HUECO, anchoAtras - delante[1].w);
  delante.forEach((zona) => { zona.z = zDelante; });
  let zResto = zDelante + Math.max(0, ...delante.map((zona) => zona.p)) + HUECO;
  for (let i = 0; i < resto.length; i += 3) {
    let xr = 0;
    const fila = resto.slice(i, i + 3);
    fila.forEach((zona) => { zona.x = xr; zona.z = zResto; xr += zona.w + HUECO; });
    zResto += Math.max(...fila.map((zona) => zona.p)) + HUECO;
  }

  const recinto = new THREE.Group();
  escena.add(recinto);

  zonas.forEach((zona) => {
    const cx = zona.x + zona.w / 2, cz = zona.z + zona.p / 2;

    // Moqueta del sector con borde amarillo luminoso
    const moqueta = new THREE.Mesh(
      new THREE.BoxGeometry(zona.w, 0.04, zona.p),
      new THREE.MeshStandardMaterial({ color: zona.s.color, roughness: 0.9, transparent: true, opacity: 0.55 })
    );
    moqueta.position.set(cx, 0.02, cz);
    moqueta.receiveShadow = true;
    recinto.add(moqueta);
    recinto.add(
      tira(zona.w, 0.08, AMARILLO, cx, 0.05, zona.z),
      tira(zona.w, 0.08, AMARILLO, cx, 0.05, zona.z + zona.p),
      tira(0.08, zona.p, AMARILLO, zona.x, 0.05, cz),
      tira(0.08, zona.p, AMARILLO, zona.x + zona.w, 0.05, cz)
    );

    // Nombre del sector flotando sobre la isla
    const rotulo = etiquetaFlotante(zona.s.nombre.toUpperCase(), "rgba(16,21,61,0.92)", BLANCO, zona.s.acento);
    rotulo.position.set(cx, 0.7, zona.z + zona.p + 0.35);   // delante de la isla, a ras de suelo
    recinto.add(rotulo);

    zona.lista.forEach((d, i) => {
      const col = i % zona.cols, fila = Math.floor(i / zona.cols);
      const grupo = crearStand(d, zona.s);
      grupo.position.set(zona.x + MARGEN / 2 + PASO_X / 2 + col * PASO_X, 0, zona.z + MARGEN / 2 + PASO_Z / 2 + fila * PASO_Z - 0.6);
      recinto.add(grupo);
    });
  });

  // Límites del recinto
  limites.setFromObject(recinto);
  limites.expandByScalar(3);
  limites.getCenter(centro);
  centro.y = 0;
  const tam = new THREE.Vector3();
  limites.getSize(tam);
  radio = Math.max(tam.x, tam.z, 12) / 2;

  // Suelo con la textura de baldosas azules (cada imagen tiene 4x4 baldosas y ocupa 12 m)
  const lado = Math.max(tam.x, tam.z) + 40;
  const texSuelo = new THREE.TextureLoader().load(sueloUrl);
  texSuelo.colorSpace = THREE.SRGBColorSpace;
  texSuelo.wrapS = texSuelo.wrapT = THREE.RepeatWrapping;
  texSuelo.repeat.set(lado / 12, lado / 12);
  texSuelo.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(lado, lado),
    new THREE.MeshStandardMaterial({ map: texSuelo, color: "#c9d2ff", roughness: 0.4, metalness: 0.15 })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(centro.x, 0, centro.z);
  suelo.receiveShadow = true;
  escena.add(suelo);

  // Alfombra amarilla desde la entrada
  const frente = limites.max.z;
  const alfombra = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.03, 9),
    new THREE.MeshStandardMaterial({ color: AMARILLO, roughness: 0.7, emissive: AMARILLO, emissiveIntensity: 0.15 })
  );
  alfombra.position.set(centro.x, 0.015, frente + 1.5);
  alfombra.receiveShadow = true;
  escena.add(alfombra);

  // Arco de entrada con el nombre de la feria
  const arco = new THREE.Group();
  const pilar = new THREE.MeshStandardMaterial({ color: NAVY, roughness: 0.4, metalness: 0.3 });
  const filo = new THREE.MeshBasicMaterial({ color: AMARILLO });
  [-1, 1].forEach((s) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.6, 0.5), pilar);
    p.position.set(s * 4.2, 2.3, 0);
    p.castShadow = true;
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.6, 0.08), filo);
    l.position.set(s * 4.2 - s * 0.27, 2.3, 0.27);
    arco.add(p, l);
  });
  const viga = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1.05, 0.4),
    [pilar, pilar, pilar, pilar, new THREE.MeshBasicMaterial({ map: texturaArco() }), pilar]);
  viga.position.set(0, 5.05, 0);
  viga.castShadow = true;
  arco.add(viga);
  arco.position.set(centro.x, 0, frente + 4.5);
  escena.add(arco);
  limites.expandByPoint(new THREE.Vector3(centro.x, 0, frente + 6));   // que la vista general incluya el arco
  limites.getCenter(centro);
  centro.y = 0;

  escena.fog = new THREE.Fog("#0d1650", radio * 2.6, radio * 6.5);   // el suelo se funde con el horizonte del cielo

  // Partículas de luz amarillas y blancas que flotan sobre la feria
  const n = 260, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const amarillo = new THREE.Color(AMARILLO), blanco = new THREE.Color(BLANCO);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = centro.x + (Math.random() - 0.5) * (tam.x + 20);
    pos[i * 3 + 1] = Math.random() * 14 + 0.5;
    pos[i * 3 + 2] = centro.z + (Math.random() - 0.5) * (tam.z + 20);
    (Math.random() < 0.45 ? amarillo : blanco).toArray(col, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  particulas = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.35, map: texturaBrillo("rgba(255,255,255,1)"), vertexColors: true,
    transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  escena.add(particulas);

  const sol = escena.userData.sol;
  sol.position.set(centro.x + radio * 0.6, radio * 1.6 + 12, centro.z + radio * 0.9);
  sol.target.position.copy(centro);
  const cam = sol.shadow.camera;
  cam.left = cam.bottom = -radio - 8;
  cam.right = cam.top = radio + 8;
  cam.near = 1;
  cam.far = radio * 5 + 40;
  cam.updateProjectionMatrix();

  // Selección: anillo amarillo y haz de luz que sube desde el stand
  anillo = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 2.7, 64),
    new THREE.MeshBasicMaterial({ color: AMARILLO, side: THREE.DoubleSide })
  );
  anillo.rotation.x = -Math.PI / 2;
  anillo.visible = false;
  escena.add(anillo);

  haz = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.6, 10, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: texturaHaz(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  haz.visible = false;
  escena.add(haz);

  // Rombo amarillo sobre el stand votado
  insignia = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34),
    new THREE.MeshStandardMaterial({ color: AMARILLO, emissive: AMARILLO, emissiveIntensity: 0.5, roughness: 0.3 })
  );
  insignia.visible = false;
  escena.add(insignia);

  // Cartel "TU STAND" para la empresa con la sesión iniciada
  cartelMio = etiquetaFlotante("TU STAND", AMARILLO, NAVY, false);
  cartelMio.scale.multiplyScalar(0.7);
  cartelMio.visible = false;
  escena.add(cartelMio);

  controles.maxDistance = radio * 3.2 + 14;
  vistaGeneral(true);
  rellenarSelector(zonas);
  rellenarLeyenda(zonas);
}

// Stand como el diseño de referencia: pared del fondo azul con cartel, pantalla y logo;
// pared lateral lila; estructura metálica delante con dos focos; mostrador amarillo con
// el frontal del color del sector; taburetes, portátil, plantas y tótem con el número.
// Las piezas "de color" (frontal, logo, taburetes, caja) cambian según el sector.
function crearStand(d, sector) {
  const acento = sector.acento;
  const grupo = new THREE.Group();
  grupo.userData.id = Number(d.id_empresa);
  const mats = [];
  const mat = (opc) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.55, ...opc }); mats.push(m); return m; };
  const basico = (opc) => { const m = new THREE.MeshBasicMaterial(opc); mats.push(m); m.userData.opacidadBase = opc.opacity || 1; return m; };
  const pieza = (geo, material, x, y, z, sombra = true) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = sombra;
    grupo.add(m);
    return m;
  };
  const A = ANCHO, M = A / 2;

  const azulPared = mat({ color: "#3b4fe6", roughness: 0.45 });
  const lila = mat({ color: "#c3c8f2", roughness: 0.6 });
  const blanco = mat({ color: BLANCO, roughness: 0.45 });
  const marino = mat({ color: "#0b1033", roughness: 0.4, metalness: 0.2 });
  const amarillo = mat({ color: AMARILLO, roughness: 0.35, emissive: AMARILLO, emissiveIntensity: 0.12 });
  const color = mat({ color: acento, roughness: 0.45 });
  const metal = mat({ color: "#a9b0d8", roughness: 0.3, metalness: 0.6 });
  const verde = mat({ color: "#22b35e", roughness: 0.85 });
  const verdeOsc = mat({ color: "#178a47", roughness: 0.85 });
  grupo.userData.pared = azulPared;

  // Brillo bajo el stand
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(A * 2.1, A * 2.1),
    basico({ map: texturaBrillo("rgba(120,150,255,0.5)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  brillo.rotation.x = -Math.PI / 2;
  brillo.position.y = 0.03;
  grupo.add(brillo);

  // Tarima azul con el canto amarillo en los dos lados abiertos
  pieza(new THREE.BoxGeometry(A, 0.14, A), mat({ color: "#2f43dc", roughness: 0.5 }), 0, 0.07, 0);
  pieza(new THREE.BoxGeometry(A + 0.06, 0.16, 0.08), amarillo, 0, 0.08, M + 0.02);     // canto delantero
  pieza(new THREE.BoxGeometry(0.08, 0.16, A + 0.06), amarillo, M + 0.02, 0.08, 0);     // canto derecho

  // Pared del fondo (azul) y pared lateral izquierda (lila)
  pieza(new THREE.BoxGeometry(A, 2.7, 0.14), azulPared, 0, 1.49, -M + 0.07);
  pieza(new THREE.BoxGeometry(0.14, 2.7, A * 0.62), lila, -M + 0.07, 1.49, -M + A * 0.31);
  pieza(new THREE.BoxGeometry(0.05, 2.6, 0.05), amarillo, -M + 0.17, 1.49, -M + 0.16, false);      // filo amarillo en la esquina

  // Cartel superior con el nombre (cara delantera con textura)
  const cartel = mat({ map: texturaCartel(d.nombre_empresa), roughness: 0.4 });
  pieza(new THREE.BoxGeometry(A + 0.1, 0.5, 0.3), [marino, marino, marino, marino, cartel, marino], 0, 3.09, -M + 0.12);

  // Pantalla con el vídeo (play) y marco
  pieza(new THREE.BoxGeometry(1.5, 0.9, 0.06), marino, -0.45, 1.95, -M + 0.17);
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.82), basico({ map: texturaPantalla() }));
  pantalla.position.set(-0.45, 1.95, -M + 0.205);
  grupo.add(pantalla);
  // Líneas amarillas decorativas en la pared
  pieza(new THREE.BoxGeometry(1.7, 0.035, 0.02), amarillo, -0.4, 1.38, -M + 0.15, false);
  pieza(new THREE.BoxGeometry(0.7, 0.035, 0.02), amarillo, 0.95, 0.62, -M + 0.15, false);

  // Panel del logo (color del sector)
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), mat({ map: texturaLogo(d, acento), roughness: 0.5 }));
  logo.position.set(0.95, 1.45, -M + 0.15);
  grupo.add(logo);

  // Estructura metálica delantera con dos focos
  pieza(new THREE.BoxGeometry(0.09, 2.9, 0.09), metal, -M + 0.05, 1.45 + 0.07, M - 0.05);
  pieza(new THREE.BoxGeometry(0.09, 2.9, 0.09), metal, M - 0.05, 1.45 + 0.07, M - 0.05);
  pieza(new THREE.BoxGeometry(A, 0.09, 0.09), metal, 0, 2.92, M - 0.05);
  [-0.75, 0.35].forEach((fx) => {
    pieza(new THREE.BoxGeometry(0.2, 0.2, 0.2), marino, fx, 2.78, M - 0.05);
    const cono = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.4, 24, 1, true),
      basico({ color: "#dfe6ff", transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    cono.position.set(fx, 1.62, M - 0.45);
    cono.rotation.x = -0.32;               // apuntan hacia el mostrador
    grupo.add(cono);
  });

  // Mostrador: cuerpo blanco, encimera amarilla y frontal del color del sector con el nombre
  const frontal = mat({ map: texturaMostrador(d.nombre_empresa, acento), roughness: 0.45 });
  pieza(new THREE.BoxGeometry(1.7, 0.95, 0.6), [blanco, blanco, blanco, blanco, frontal, blanco], -0.25, 0.62, 0.35);
  pieza(new THREE.BoxGeometry(1.85, 0.07, 0.72), amarillo, -0.25, 1.13, 0.35);
  // Portátil y cajita
  pieza(new THREE.BoxGeometry(0.42, 0.02, 0.3), mat({ color: "#dfe3f7", metalness: 0.3, roughness: 0.3 }), -0.45, 1.18, 0.33);
  const pantallaPc = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.02),
    [marino, marino, marino, marino, basico({ map: texturaPortatil() }), marino]);
  pantallaPc.position.set(-0.45, 1.32, 0.19);
  pantallaPc.rotation.x = -0.18;
  grupo.add(pantallaPc);
  pieza(new THREE.BoxGeometry(0.2, 0.1, 0.14), color, 0.35, 1.22, 0.38);

  // Taburetes con asiento del color del sector
  [[-0.85, 1.0], [0.0, 1.05]].forEach(([tx, tz]) => {
    pieza(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 20), color, tx, 0.72, tz);
    pieza(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), metal, tx, 0.42, tz);
    pieza(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 16), metal, tx, 0.15, tz);
  });

  // Plantas en macetas blancas (delante a la izquierda y a la derecha)
  [[-M + 0.4, M - 0.45], [M - 0.45, M - 0.4]].forEach(([px, pz]) => {
    pieza(new THREE.CylinderGeometry(0.23, 0.19, 0.42, 18), blanco, px, 0.35, pz);
    pieza(new THREE.SphereGeometry(0.3, 14, 10), verde, px - 0.08, 0.82, pz);
    pieza(new THREE.SphereGeometry(0.24, 14, 10), verdeOsc, px + 0.16, 0.78, pz + 0.05);
    pieza(new THREE.SphereGeometry(0.22, 14, 10), verde, px + 0.02, 1.0, pz - 0.05);
  });

  // Tótem con el número de stand
  const totem = basico({ map: texturaTotem(d.numero) });   // pantalla iluminada
  pieza(new THREE.BoxGeometry(0.42, 1.5, 0.12), [marino, marino, marino, marino, totem, marino], M - 0.4, 0.89, -0.25);
  pieza(new THREE.BoxGeometry(0.42, 1.52, 0.02), amarillo, M - 0.4, 0.89, -0.32, false);

  const s = { grupo, d, mats, opacidad: 1, objetivoOpacidad: 1, elevacion: 0, transp: false };
  stands.push(s);
  porId.set(grupo.userData.id, s);
  return grupo;
}

/* ---------- Selector, leyenda y ficha ---------- */
function rellenarSelector(zonas) {
  zonas.forEach((z) => {
    const og = document.createElement("optgroup");
    og.label = z.s.nombre;
    z.lista.forEach((d) => {
      const o = document.createElement("option");
      o.value = d.id_empresa;
      o.textContent = d.nombre_empresa + (d.numero ? " · Stand " + d.numero : "");
      og.appendChild(o);
    });
    selectIr.appendChild(og);
  });
  selectIr.addEventListener("change", () => {
    if (selectIr.value) seleccionar(Number(selectIr.value), true);
  });
}

function rellenarLeyenda(zonas) {
  leyenda.textContent = "";
  zonas.forEach((z) => {
    const item = nodo("span", "mapa-leyenda-item");
    const punto = nodo("i");
    punto.style.background = z.s.acento;
    item.appendChild(punto);
    item.appendChild(document.createTextNode(z.s.nombre));
    leyenda.appendChild(item);
  });
}

function pintarFicha() {
  const s = elegido !== null && porId.get(elegido);
  if (!s) { ficha.hidden = true; return; }
  const d = s.d, sec = sectorDe(d), id = Number(d.id_empresa);
  ficha.textContent = "";

  const cerrar = nodo("button", "mapa-ficha-cerrar", "✕");
  cerrar.type = "button";
  cerrar.setAttribute("aria-label", "Cerrar ficha");
  cerrar.addEventListener("click", () => seleccionar(null));
  ficha.appendChild(cerrar);

  const cab = nodo("div", "mapa-ficha-cab");
  if (window.avatarLSBM) cab.appendChild(window.avatarLSBM(d.nombre_empresa, d.imagen, d.color_avatar, "sm"));
  const etiqueta = nodo("span", "etiqueta", (d.sector || "Otros") + (d.numero ? " · Stand " + d.numero : ""));
  etiqueta.style.background = sec.acento;
  etiqueta.style.color = BLANCO;
  cab.appendChild(etiqueta);
  ficha.appendChild(cab);

  ficha.appendChild(nodo("h3", "", d.nombre_empresa));
  if (id === idPropio) ficha.appendChild(nodo("p", "mapa-ficha-mio", "★ Este es tu stand"));
  if (d.ubicacion) ficha.appendChild(nodo("p", "mapa-ficha-ubic", "📍 " + d.ubicacion));
  if (d.descripcion) ficha.appendChild(nodo("p", "mapa-ficha-desc", d.descripcion));
  if (d.votos !== undefined && d.votos !== null) {
    const v = Number(d.votos);
    ficha.appendChild(nodo("p", "mapa-ficha-votos", v + (v === 1 ? " voto" : " votos")));
  }

  if (d.sitio_web && /^https?:\/\//i.test(d.sitio_web)) {
    const cv = nodo("a", "enlace-cv", "Enviar CV a esta empresa →");
    cv.href = d.sitio_web;
    cv.target = "_blank";
    cv.rel = "noopener noreferrer";
    ficha.appendChild(cv);
  }

  let b;
  if (estado.esEmpresa) {
    b = nodo("button", "btn btn-navy", "Solo visitantes pueden votar");
    b.disabled = true;
  } else if (!estado.logueado) {
    b = nodo("a", "btn btn-navy", "Inicia sesión para votar");
    b.href = "login.html";
  } else if (estado.voto === id) {
    b = nodo("button", "btn btn-yellow", "Tu voto ✓");
    b.disabled = true;
  } else {
    b = nodo("button", "btn btn-navy", "Votar");
    b.type = "button";
    if (estado.voto !== null && estado.voto !== undefined) { b.disabled = true; b.title = "Ya has emitido tu voto"; }
    else b.addEventListener("click", () => { b.disabled = true; window.votarStand(id).then((r) => { if (!r.ok) b.disabled = false; }); });
  }
  ficha.appendChild(b);
  ficha.hidden = false;
}

/* ---------- Interacción ---------- */
function standBajoPuntero(e) {
  const r = renderer.domElement.getBoundingClientRect();
  puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(puntero, camara);
  const visibles = stands.filter((s) => s.objetivoOpacidad > 0.5).map((s) => s.grupo);
  const hit = raycaster.intersectObjects(visibles, true)[0];
  let o = hit && hit.object;
  while (o && o.userData.id === undefined) o = o.parent;
  return o ? o.userData.id : null;
}

function eventosPuntero() {
  const el = renderer.domElement;
  let inicio = null;
  el.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    hover = standBajoPuntero(e);
    el.style.cursor = hover !== null ? "pointer" : "grab";
  });
  el.addEventListener("pointerleave", () => { hover = null; });
  el.addEventListener("pointerdown", (e) => { inicio = { x: e.clientX, y: e.clientY }; });
  el.addEventListener("pointerup", (e) => {
    if (!inicio) return;
    const movido = Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y);
    inicio = null;
    if (movido > 6) return;               // ha sido un arrastre, no un clic
    const id = standBajoPuntero(e);
    seleccionar(id, id !== null);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && elegido !== null) seleccionar(null); });
  btnReset.addEventListener("click", () => { seleccionar(null); vistaGeneral(); });
  if (btnMio) btnMio.addEventListener("click", () => { if (idPropio !== null) seleccionar(idPropio, true); });
}

function seleccionar(id, volar) {
  elegido = id;
  selectIr.value = id === null ? "" : String(id);
  const s = id !== null && porId.get(id);
  anillo.visible = haz.visible = !!s;
  if (s) {
    anillo.position.set(s.grupo.position.x, 0.07, s.grupo.position.z);
    haz.position.set(s.grupo.position.x, 10.2, s.grupo.position.z - 0.4);   // empieza encima del cartel
    if (volar) {
      // En pantallas estrechas la cámara se aleja para que quepa el stand entero
      const k = THREE.MathUtils.clamp(1.2 / camara.aspect, 1, 2.2);
      volarA(
        new THREE.Vector3(s.grupo.position.x + 2.5 * k, 7 * k, s.grupo.position.z + 8.5 * k),
        // En móvil la ficha tapa la parte de abajo: se sube el stand en la pantalla
        new THREE.Vector3(s.grupo.position.x, 1.2, s.grupo.position.z + (camara.aspect < 0.8 ? 4.5 : 0))
      );
    }
  }
  pintarFicha();
}

function vistaGeneral(instantaneo) {
  // Distancia justa para que todo el recinto quepa de ancho en la pantalla
  const fovH = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * camara.aspect);
  const fovV = THREE.MathUtils.degToRad(camara.fov);
  const dist = 0.95 * Math.max((radio + 1) / Math.tan(fovH / 2), (radio * 0.8) / Math.tan(fovV / 2));
  // Cámara algo baja para que se vea el horizonte con el cielo estrellado
  const pos = new THREE.Vector3(centro.x, dist * 0.42, centro.z + dist * 0.86);
  const objetivo = new THREE.Vector3(centro.x, 0, centro.z - radio * 0.15);
  if (instantaneo) {
    camara.position.copy(pos);
    controles.target.copy(objetivo);
    controles.update();
  } else {
    volarA(pos, objetivo);
  }
}

function volarA(pos, objetivo) {
  if (sinMovimiento) {
    camara.position.copy(pos);
    controles.target.copy(objetivo);
    return;
  }
  vuelo = { t: 0, desdePos: camara.position.clone(), desdeObj: controles.target.clone(), pos, objetivo };
}

/* ---------- Filtros y estado ---------- */
// Mismo criterio que la lista: sector, favoritos (guardados en el navegador) y texto del buscador
function visibleSegunFiltros(d, filtro) {
  let ok;
  if (!filtro || filtro === "todos") ok = true;
  else if (filtro === "favoritos") {
    let favs = [];
    try { favs = JSON.parse(localStorage.getItem("lsbm_favs") || "[]").map(Number); } catch (e) { favs = []; }
    ok = favs.indexOf(Number(d.id_empresa)) >= 0;
  } else ok = slug(d.sector) === filtro;
  const buscador = document.getElementById("buscar-stand");
  const q = buscador ? buscador.value.trim().toLowerCase() : "";
  if (ok && q) ok = [d.nombre_empresa, d.sector, d.descripcion].join(" ").toLowerCase().indexOf(q) >= 0;
  return ok;
}
function aplicarEstado(e) {
  estado = e;
  if (e.error) {
    estadoTxt.textContent = e.error + (location.protocol === "file:"
      ? " Abre la web desde el servidor (http://localhost/...), no con doble clic."
      : " Comprueba que XAMPP (Apache y MySQL) está encendido y que la base de datos está importada.");
    estadoTxt.hidden = false;
    return;
  }
  if (!e.cargado || !renderer) return;
  if (!construido) {
    construido = true;
    if (!e.datos.length) {
      estadoTxt.textContent = "Todavía no hay empresas registradas. Cuando una empresa se registre, su stand aparecerá aquí.";
      return;
    }
    construir(e.datos);
    estadoTxt.hidden = true;
  }
  stands.forEach((s) => {
    s.objetivoOpacidad = visibleSegunFiltros(s.d, e.filtro) ? 1 : 0.12;
  });
  if (elegido !== null && porId.get(elegido).objetivoOpacidad < 1) seleccionar(null);

  const votado = e.voto !== null && e.voto !== undefined && porId.get(Number(e.voto));
  insignia.visible = !!votado;
  if (votado) insignia.userData.stand = votado;

  // Empresa con la sesión iniciada: se marca su stand
  idPropio = e.esEmpresa && e.idEmpresa != null && porId.has(Number(e.idEmpresa)) ? Number(e.idEmpresa) : null;
  cartelMio.visible = idPropio !== null;
  if (btnMio) btnMio.hidden = idPropio === null;

  pintarFicha();
}

/* ---------- Bucle de animación ---------- */
const reloj = new THREE.Clock();
function bucle() {
  const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.elapsedTime;
  if (!visible || document.hidden) return;

  if (vuelo) {
    vuelo.t = Math.min(vuelo.t + dt / 0.9, 1);
    const k = 1 - Math.pow(1 - vuelo.t, 3);
    camara.position.lerpVectors(vuelo.desdePos, vuelo.pos, k);
    controles.target.lerpVectors(vuelo.desdeObj, vuelo.objetivo, k);
    if (vuelo.t >= 1) vuelo = null;
  }
  // No dejar que la vista se salga del recinto
  controles.target.x = THREE.MathUtils.clamp(controles.target.x, limites.min.x, limites.max.x);
  controles.target.z = THREE.MathUtils.clamp(controles.target.z, limites.min.z, limites.max.z + 6);
  controles.target.y = THREE.MathUtils.clamp(controles.target.y, 0, 3);
  controles.update();

  stands.forEach((s) => {
    const id = s.grupo.userData.id;
    // Transparencia según el filtro
    if (Math.abs(s.opacidad - s.objetivoOpacidad) > 0.001) {
      s.opacidad += (s.objetivoOpacidad - s.opacidad) * Math.min(1, dt * 8);
      const transp = s.opacidad < 0.99;
      s.mats.forEach((m) => { m.opacity = s.opacidad * (m.userData.opacidadBase || 1); });
      if (transp !== s.transp) {          // cambiar "transparent" obliga a recompilar el material
        s.transp = transp;
        s.mats.forEach((m) => {
          if (m.blending === THREE.AdditiveBlending) return;
          m.transparent = transp; m.depthWrite = !transp; m.needsUpdate = true;
        });
        s.grupo.traverse((o) => { if (o.isMesh) o.castShadow = !transp; });
      }
    }
    // Pequeña elevación y brillo al pasar el ratón o seleccionar
    const objetivo = id === hover || id === elegido ? 0.2 : 0;
    s.elevacion += (objetivo - s.elevacion) * Math.min(1, dt * 10);
    s.grupo.position.y = s.elevacion;
    s.grupo.userData.pared.emissive.set(id === hover || id === elegido ? "#2a3a9c" : "#000000");
  });

  if (anillo && anillo.visible) {
    const esc = sinMovimiento ? 1 : 1 + Math.sin(t * 3) * 0.05;
    anillo.scale.set(esc, esc, esc);
    haz.material.opacity = sinMovimiento ? 0.7 : 0.55 + Math.sin(t * 2) * 0.2;
  }
  if (insignia && insignia.visible) {
    const s = insignia.userData.stand;
    insignia.position.set(s.grupo.position.x - 0.9, 3.95 + s.elevacion + (sinMovimiento ? 0 : Math.sin(t * 2) * 0.12), s.grupo.position.z - 1.2);
    if (!sinMovimiento) insignia.rotation.y = t * 1.5;
  }
  if (cartelMio && cartelMio.visible) {
    const s = porId.get(idPropio);
    cartelMio.position.set(s.grupo.position.x, 4.2 + s.elevacion + (sinMovimiento ? 0 : Math.sin(t * 1.6) * 0.1), s.grupo.position.z - 1.2);
  }
  if (particulas && !sinMovimiento) {
    const p = particulas.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) + dt * (0.25 + (i % 7) * 0.05);
      if (y > 15) y = 0.3;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.15);
    }
    p.needsUpdate = true;
  }

  renderer.render(escena, camara);
}

/* ---------- Arranque ---------- */
async function arrancar() {
  if (!iniciar()) return;
  // Si en unos segundos no llegan los datos, explicar el motivo en vez de quedarse "cargando"
  setTimeout(() => {
    if (construido || (estado && estado.error)) return;
    estadoTxt.textContent = location.protocol === "file:"
      ? "Abre la web desde el servidor (por ejemplo http://localhost/DesafioSantaderRAD/stands.html), no con doble clic: sin servidor no hay datos de stands."
      : "No llegan los datos de los stands. Comprueba que XAMPP (Apache y MySQL) está encendido y que api/stands.php responde.";
  }, 8000);
  // Esperar a la fuente para que los carteles salgan con Bricolage Grotesque
  if (document.fonts) {
    await Promise.race([
      Promise.all([document.fonts.load(`800 40px ${FUENTE}`), document.fonts.load(`600 40px ${FUENTE}`)]),
      new Promise((r) => setTimeout(r, 1500))
    ]).catch(() => {});
  }
  document.addEventListener("stands:estado", (e) => aplicarEstado(e.detail));
  document.addEventListener("stands:error", (e) => aplicarEstado({ error: e.detail }));
  if (window.estadoStands) aplicarEstado(window.estadoStands);
}
arrancar().catch((e) => {
  console.error(e);
  estadoTxt.textContent = "No se pudo crear el mapa 3D: " + e.message;
});
