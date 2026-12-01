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

// Cada sector es un tono de azul distinto; el amarillo y el blanco son los acentos
const SECTORES = [
  { clave: "tecnologia", nombre: "Tecnología", color: "#2a3a9c" },
  { clave: "diseno", nombre: "Diseño", color: "#5468ff" },
  { clave: "salud", nombre: "Salud", color: "#1e9be9" },
  { clave: "logistica", nombre: "Logística", color: "#1b2a78" },
  { clave: "otro", nombre: "Otros", color: "#7d8cff" }
];
const PALETA = ["#2a3a9c", "#c2185b", "#00796b", "#d84315", "#6a1b9a", "#1565c0",
                "#2e7d32", "#ad1457", "#4527a0", "#b71c1c", "#00695c", "#5d4037"];
const NAVY = "#10153d", NOCHE = "#070d2b", AMARILLO = "#ffe600", BLANCO = "#ffffff";
const FUENTE = '"Bricolage Grotesque", "Segoe UI", Arial, sans-serif';

// Medidas (en metros) de cada stand y de los pasillos
const ANCHO = 3, PASO_X = 3.9, PASO_Z = 5.6, MARGEN = 1.6, HUECO = 3.4, MAX_FILA = 50;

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
function texturaCartel(nombre) {
  const [c, x] = lienzo2d(1024, 176);
  const g = x.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, "#1a2470");
  g.addColorStop(1, NAVY);
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = AMARILLO;
  x.fillRect(0, c.height - 16, c.width, 16);
  x.fillStyle = BLANCO;
  x.textAlign = "center";
  x.textBaseline = "middle";
  textoAjustado(x, nombre, c.width / 2, c.height / 2 - 6, c.width - 90, 92, 800);
  return textura(c);
}

function texturaMostrador(numero) {
  const [c, x] = lienzo2d(512, 320);
  x.fillStyle = BLANCO;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = NAVY;
  x.fillRect(0, 0, c.width, 30);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `700 50px ${FUENTE}`;
  x.fillStyle = "#2a3a9c";
  x.fillText("STAND", c.width / 2, 112);
  x.fillStyle = NAVY;
  textoAjustado(x, numero || "—", c.width / 2, 212, c.width - 60, 124, 800);
  return textura(c);
}

function texturaLogo(d) {
  const [c, x] = lienzo2d(512, 512);
  const t = textura(c);
  function marco() {
    x.strokeStyle = BLANCO;
    x.lineWidth = 22;
    x.strokeRect(11, 11, 490, 490);
  }
  x.fillStyle = colorDe(d.color_avatar, d.nombre_empresa);
  x.fillRect(0, 0, 512, 512);
  x.fillStyle = BLANCO;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `800 300px ${FUENTE}`;
  x.fillText(inicial(d.nombre_empresa), 256, 280);
  marco();
  if (d.imagen && /^data:image\/(jpeg|png|webp);base64,/.test(d.imagen)) {
    const img = new Image();
    img.onload = () => {
      x.fillStyle = BLANCO;
      x.fillRect(0, 0, 512, 512);
      const lado = Math.min(img.width, img.height);
      x.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 512, 512);
      marco();
      t.needsUpdate = true;
    };
    img.src = d.imagen;
  }
  return t;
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
    x.fillStyle = AMARILLO;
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

/* ---------- Escena ---------- */
function iniciar() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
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
  lienzo.prepend(renderer.domElement);

  escena = new THREE.Scene();
  escena.background = new THREE.Color(NOCHE);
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

  // Cada sector es una "isla" de stands; las islas se colocan en filas con pasillos
  let x = 0, z = 0, altoFila = 0;
  const zonas = grupos.map((g) => {
    const cols = Math.min(3, g.lista.length), filas = Math.ceil(g.lista.length / cols);
    const w = cols * PASO_X + MARGEN, p = filas * PASO_Z + MARGEN;
    if (x > 0 && x + w > MAX_FILA) { x = 0; z += altoFila + HUECO; altoFila = 0; }
    const zona = { ...g, x, z, w, p, cols };
    x += w + HUECO;
    altoFila = Math.max(altoFila, p);
    return zona;
  });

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
    const rotulo = etiquetaFlotante(zona.s.nombre.toUpperCase(), "rgba(16,21,61,0.92)", BLANCO, true);
    rotulo.position.set(cx, 0.7, zona.z + zona.p + 0.35);   // delante de la isla, a ras de suelo
    recinto.add(rotulo);

    zona.lista.forEach((d, i) => {
      const col = i % zona.cols, fila = Math.floor(i / zona.cols);
      const grupo = crearStand(d, zona.s.color);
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
  const lado = Math.max(tam.x, tam.z) + 60;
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

  escena.fog = new THREE.Fog(NOCHE, radio * 2.6, radio * 6.5);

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
    new THREE.RingGeometry(2.15, 2.45, 64),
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

function crearStand(d, color) {
  const grupo = new THREE.Group();
  grupo.userData.id = Number(d.id_empresa);
  const mats = [];
  const mat = (opc) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.6, ...opc }); mats.push(m); return m; };
  const basico = (opc) => { const m = new THREE.MeshBasicMaterial(opc); mats.push(m); return m; };
  const pieza = (geo, material, x, y, z, sombra = true) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = sombra;
    grupo.add(m);
    return m;
  };

  const blanco = mat({ color: BLANCO, roughness: 0.5 });
  const navy = mat({ color: NAVY, roughness: 0.4, metalness: 0.2 });
  const pared = mat({ color, roughness: 0.45 });
  const luz = basico({ color: AMARILLO });
  grupo.userData.pared = pared;

  // Brillo azulado en el suelo bajo el stand
  const brillo = new THREE.Mesh(new THREE.PlaneGeometry(6, 6),
    basico({ map: texturaBrillo("rgba(120,150,255,0.55)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  brillo.rotation.x = -Math.PI / 2;
  brillo.position.y = 0.03;
  grupo.add(brillo);

  pieza(new THREE.BoxGeometry(ANCHO, 0.16, ANCHO), mat({ color: "#eef1ff", roughness: 0.35 }), 0, 0.08, 0);   // tarima
  pieza(new THREE.BoxGeometry(ANCHO, 0.05, 0.06), luz, 0, 0.14, ANCHO / 2, false);                              // filo amarillo
  pieza(new THREE.BoxGeometry(ANCHO, 2.6, 0.14), pared, 0, 1.46, -ANCHO / 2 + 0.07);                            // pared del fondo
  pieza(new THREE.BoxGeometry(0.12, 2.6, 1.6), blanco, -ANCHO / 2 + 0.06, 1.46, -ANCHO / 2 + 0.8);              // laterales
  pieza(new THREE.BoxGeometry(0.12, 2.6, 1.6), blanco, ANCHO / 2 - 0.06, 1.46, -ANCHO / 2 + 0.8);
  pieza(new THREE.BoxGeometry(0.04, 2.4, 0.04), luz, -ANCHO / 2 + 0.06, 1.46, -ANCHO / 2 + 1.62, false);        // luces verticales
  pieza(new THREE.BoxGeometry(0.04, 2.4, 0.04), luz, ANCHO / 2 - 0.06, 1.46, -ANCHO / 2 + 1.62, false);

  // Cartel con el nombre (la cara delantera lleva la textura) y tira de luz encima
  const cartel = mat({ map: texturaCartel(d.nombre_empresa), roughness: 0.4 });
  pieza(new THREE.BoxGeometry(ANCHO + 0.4, 0.56, 0.18), [navy, navy, navy, navy, cartel, navy], 0, 3.04, -ANCHO / 2 + 0.12);
  pieza(new THREE.BoxGeometry(ANCHO + 0.4, 0.05, 0.05), luz, 0, 3.35, -ANCHO / 2 + 0.2, false);

  // Logo de la empresa en la pared
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), mat({ map: texturaLogo(d), roughness: 0.5 }));
  logo.position.set(0, 1.7, -ANCHO / 2 + 0.15);
  grupo.add(logo);

  // Pantalla con el spot del concurso (se ve como un vídeo apagado con el botón play)
  const [c, x] = lienzo2d(256, 160);
  x.fillStyle = NAVY; x.fillRect(0, 0, 256, 160);
  x.fillStyle = AMARILLO;
  x.beginPath(); x.moveTo(108, 52); x.lineTo(156, 80); x.lineTo(108, 108); x.closePath(); x.fill();
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), basico({ map: textura(c) }));
  pantalla.position.set(ANCHO / 2 - 0.13, 1.6, -0.75);
  pantalla.rotation.y = -Math.PI / 2;
  grupo.add(pantalla);

  // Mostrador blanco con el número de stand y encimera amarilla
  const frente = mat({ map: texturaMostrador(d.numero), roughness: 0.5 });
  pieza(new THREE.BoxGeometry(1.7, 1, 0.6), [blanco, blanco, blanco, blanco, frente, blanco], 0, 0.66, 0.85);
  pieza(new THREE.BoxGeometry(1.8, 0.07, 0.7), mat({ color: AMARILLO, roughness: 0.3, emissive: AMARILLO, emissiveIntensity: 0.15 }), 0, 1.2, 0.85);

  // Taburete y planta
  pieza(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 20), navy, 0.95, 0.51, -0.1);
  pieza(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 16), blanco, -1.1, 0.38, -0.9);
  pieza(new THREE.SphereGeometry(0.38, 16, 12), mat({ color: "#2f9e55", roughness: 0.9 }), -1.1, 0.9, -0.9);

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
    punto.style.background = z.s.color;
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
  etiqueta.style.background = sec.color;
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
  const dist = 0.88 * Math.max((radio + 1) / Math.tan(fovH / 2), (radio * 0.8) / Math.tan(fovV / 2));
  const pos = new THREE.Vector3(centro.x, dist * 0.58, centro.z + dist * 0.82);
  const objetivo = new THREE.Vector3(centro.x, 0, centro.z + 1.5);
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
