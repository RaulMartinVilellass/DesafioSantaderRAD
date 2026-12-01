/* Perfil de la persona con sesión: avatar, menú (Perfil / Salir) y ventanas emergentes.
   Se carga después de api.js en todas las páginas. */
(function () {
  "use strict";

  var SECTORES = ["Tecnología", "Diseño", "Salud", "Logística", "Otro"];
  var ESTUDIOS = ["Bachillerato", "Formación Profesional", "Universidad", "Otros"];
  var PALETA = ["#2a3a9c", "#c2185b", "#00796b", "#d84315", "#6a1b9a", "#1565c0",
                "#2e7d32", "#ad1457", "#4527a0", "#b71c1c", "#00695c", "#5d4037"];

  function nodo(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }

  function colorAleatorio() { return PALETA[Math.floor(Math.random() * PALETA.length)]; }

  // Si no hay color guardado se deduce del nombre (siempre el mismo para la misma persona)
  function colorDe(color, nombre) {
    if (/^#[0-9a-f]{6}$/i.test(color || "")) return color;
    var h = 0, n = nombre || "";
    for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0;
    return PALETA[h % PALETA.length];
  }

  function inicial(nombre) {
    var c = Array.from((nombre || "").trim())[0];
    return c ? c.toUpperCase() : "?";
  }

  // Avatar: la imagen si existe; si no, la inicial grande sobre un color
  function avatar(nombre, imagen, color, tam) {
    var a = nodo("span", "avatar" + (tam ? " avatar-" + tam : ""));
    a.setAttribute("aria-hidden", "true");
    if (imagen && /^data:image\/(jpeg|png|webp);base64,/.test(imagen)) {
      var im = nodo("img");
      im.alt = "";
      im.src = imagen;
      a.appendChild(im);
    } else {
      a.style.background = colorDe(color, nombre);
      a.textContent = inicial(nombre);
    }
    return a;
  }

  // Recorta la imagen a un cuadrado de 256 px y la devuelve como JPEG (pesa pocos KB)
  function reducir(archivo, listo, fallo) {
    var url = URL.createObjectURL(archivo), img = new Image();
    img.onload = function () {
      var t = Math.min(img.width, img.height), c = document.createElement("canvas"), x;
      c.width = c.height = 256;
      x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, 256, 256);
      x.drawImage(img, (img.width - t) / 2, (img.height - t) / 2, t, t, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      listo(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = function () { URL.revokeObjectURL(url); fallo(); };
    img.src = url;
  }

  /* Selector de imagen.
     opciones: { imagen, color, nombre (texto o función, para la inicial) }
     valor(): undefined = sin cambios · "" = quitar · "data:image..." = imagen nueva */
  function selectorImagen(contenedor, opciones) {
    opciones = opciones || {};
    var color = /^#[0-9a-f]{6}$/i.test(opciones.color || "") ? opciones.color : colorAleatorio();
    var original = opciones.imagen || null, cambio;
    var prev = nodo("span"), acc = nodo("div", "acciones-img"), fila = nodo("div", "botones-img");
    var elegir = nodo("button", "btn btn-navy btn-peq", "Elegir imagen");
    var quitar = nodo("button", "btn btn-borde btn-peq", "Quitar");
    var ayuda = nodo("small", "", "JPG, PNG o WEBP. Se recorta en cuadrado.");
    var fichero = nodo("input");
    elegir.type = quitar.type = "button";
    fichero.type = "file";
    fichero.accept = "image/png,image/jpeg,image/webp";
    fichero.hidden = true;
    ayuda.setAttribute("role", "status");

    function nombre() {
      return typeof opciones.nombre === "function" ? opciones.nombre() : (opciones.nombre || "");
    }
    function pintar() {
      var actual = cambio !== undefined ? cambio : original;
      var nuevo = avatar(nombre(), actual, color, "lg");
      prev.replaceWith(nuevo);
      prev = nuevo;
      quitar.hidden = !actual;
    }

    elegir.addEventListener("click", function () { fichero.click(); });
    quitar.addEventListener("click", function () { cambio = ""; pintar(); });
    fichero.addEventListener("change", function () {
      var f = fichero.files && fichero.files[0];
      fichero.value = "";
      if (!f) return;
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { ayuda.textContent = "Usa una imagen JPG, PNG o WEBP."; return; }
      reducir(f, function (d) { cambio = d; ayuda.textContent = "Imagen lista."; pintar(); },
        function () { ayuda.textContent = "No se pudo leer esa imagen."; });
    });

    fila.appendChild(elegir);
    fila.appendChild(quitar);
    acc.appendChild(fila);
    acc.appendChild(ayuda);
    contenedor.classList.add("campo-imagen");
    contenedor.appendChild(prev);
    contenedor.appendChild(acc);
    contenedor.appendChild(fichero);
    pintar();

    return {
      valor: function () { return cambio; },
      color: function () { return color; },
      refrescar: pintar,
      reiniciar: function (img) { original = img || null; cambio = undefined; pintar(); }
    };
  }

  window.avatarLSBM = avatar;
  window.selectorImagen = selectorImagen;

  /* ---------- Ventanas emergentes ---------- */
  function crearVentana(id, titulo) {
    var d = nodo("dialog", "modal modal-estrecho"), caja = nodo("div", "modal-caja"),
        cab = nodo("div", "modal-cab"), h = nodo("h2", "", titulo),
        x = nodo("button", "modal-cerrar", "✕"), cuerpo = nodo("div", "modal-cuerpo");
    d.id = id;
    h.id = id + "-t";
    d.setAttribute("aria-labelledby", h.id);
    x.type = "button";
    x.setAttribute("aria-label", "Cerrar");
    x.addEventListener("click", function () { d.close(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    cab.appendChild(h);
    cab.appendChild(x);
    caja.appendChild(cab);
    caja.appendChild(cuerpo);
    d.appendChild(caja);
    document.body.appendChild(d);
    return { dialogo: d, cuerpo: cuerpo };
  }

  function campo(etiqueta, control) {
    var l = nodo("label", "", etiqueta);
    l.appendChild(control);
    return l;
  }
  function entrada(tipo, nombre, valor, extra) {
    var i = nodo("input");
    i.type = tipo; i.name = nombre; i.value = valor || "";
    if (extra) Object.keys(extra).forEach(function (k) { i[k] = extra[k]; });
    return i;
  }
  function desplegable(nombre, opciones, valor) {
    var s = nodo("select"), lista = opciones.slice();
    s.name = nombre;
    if (valor && lista.indexOf(valor) < 0) lista.unshift(valor);
    lista.forEach(function (o) {
      var op = nodo("option", "", o);
      op.value = o;
      if (o === valor) op.selected = true;
      s.appendChild(op);
    });
    return s;
  }

  /* ---------- Estado de la sesión y menú de la cabecera ---------- */
  var yo = null, menus = [];

  function pintarBoton(boton) {
    boton.textContent = "";
    boton.appendChild(avatar(yo.nombre, yo.imagen, yo.color, "sm"));
    boton.appendChild(nodo("span", "usuario-nombre", yo.nombre));
    var f = nodo("span", "usuario-flecha", "▾");
    f.setAttribute("aria-hidden", "true");
    boton.appendChild(f);
    boton.setAttribute("aria-label", "Menú de " + yo.nombre);
  }
  function actualizarCabecera() {
    menus.forEach(function (m) { pintarBoton(m.boton); });
  }

  function cerrarListas() {
    menus.forEach(function (m) { m.lista.hidden = true; m.boton.setAttribute("aria-expanded", "false"); });
  }

  function construirMenu(enlace) {
    var cont = nodo("div", "usuario-menu"), boton = nodo("button", "usuario-boton"),
        lista = nodo("div", "usuario-lista"), bp = nodo("button", "", "Perfil"), bs = nodo("button", "", "Salir");
    boton.type = bp.type = bs.type = "button";
    boton.setAttribute("aria-haspopup", "menu");
    boton.setAttribute("aria-expanded", "false");
    lista.setAttribute("role", "menu");
    lista.hidden = true;
    bp.setAttribute("role", "menuitem");
    bs.setAttribute("role", "menuitem");
    lista.appendChild(bp);
    lista.appendChild(bs);
    cont.appendChild(boton);
    cont.appendChild(lista);
    enlace.replaceWith(cont);
    menus.push({ boton: boton, lista: lista });
    pintarBoton(boton);

    boton.addEventListener("click", function (e) {
      e.stopPropagation();
      var abrir = lista.hidden;
      cerrarListas();
      lista.hidden = !abrir;
      boton.setAttribute("aria-expanded", String(abrir));
      if (abrir) bp.focus();
    });
    lista.addEventListener("click", function (e) { e.stopPropagation(); });
    bp.addEventListener("click", function () { cerrarListas(); abrirPerfil(); });
    bs.addEventListener("click", function () { cerrarListas(); abrirSalir(); });
    lista.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        (document.activeElement === bp ? bs : bp).focus();
      }
    });
  }

  document.addEventListener("click", cerrarListas);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var abierto = menus.filter(function (m) { return !m.lista.hidden; })[0];
    cerrarListas();
    if (abierto) abierto.boton.focus();
  });

  /* ---------- Ventana "Perfil" ---------- */
  var ventanaPerfil = null;

  function abrirPerfil() {
    if (ventanaPerfil) ventanaPerfil.dialogo.remove();
    var esEmpresa = yo.tipo === "empresa", p = yo.perfil || {};
    var v = crearVentana("modal-perfil", "Perfil");
    ventanaPerfil = v;

    v.cuerpo.appendChild(nodo("p", "modal-intro", esEmpresa
      ? "Así verán tu empresa los visitantes de la feria."
      : "Así te verán las empresas de la feria."));

    var form = nodo("form", "formulario"), zonaImg = nodo("div"), x, campos = {};
    form.noValidate = false;

    // Insignias de actividad en la feria
    var cajaIns = renderizarInsignias();
    if (cajaIns) v.cuerpo.appendChild(cajaIns);
    zonaImg.appendChild(nodo("span", "etq", "Icono"));
    form.appendChild(zonaImg);
    var zonaSel = nodo("div");
    zonaImg.appendChild(zonaSel);
    zonaImg.style.display = "grid";
    zonaImg.style.gap = "8px";

    var selector = selectorImagen(zonaSel, {
      imagen: yo.imagen, color: yo.color,
      nombre: function () { return (campos.nombre && campos.nombre.value) || yo.nombre; }
    });

    if (esEmpresa) {
      campos.nombre = entrada("text", "nombre_empresa", p.nombre_empresa, { required: true, maxLength: 150 });
      campos.contacto = entrada("text", "contacto", p.contacto, { required: true, maxLength: 150 });
      campos.web = entrada("url", "sitio_web", p.sitio_web, { maxLength: 255, placeholder: "https://tuempresa.com/trabaja-con-nosotros" });
      campos.sector = desplegable("sector", SECTORES, p.sector);
      campos.desc = nodo("textarea");
      campos.desc.rows = 4; campos.desc.name = "descripcion"; campos.desc.maxLength = 2000;
      campos.desc.value = p.descripcion || "";
      form.appendChild(campo("Nombre de la empresa", campos.nombre));
      form.appendChild(campo("Persona de contacto", campos.contacto));
      form.appendChild(campo("Enlace web para que te envíen el CV (opcional)", campos.web));
      form.appendChild(campo("Sector", campos.sector));
      form.appendChild(campo("¿Qué quieres presentar?", campos.desc));
    } else {
      campos.nombre = entrada("text", "nombre", p.nombre, { required: true, maxLength: 250 });
      campos.estudios = desplegable("estudios", ESTUDIOS, p.estudios);
      campos.sector = desplegable("sector", SECTORES, p.sector);
      form.appendChild(campo("Nombre y apellidos", campos.nombre));
      form.appendChild(campo("Estudios", campos.estudios));
      form.appendChild(campo("Sector que más te interesa", campos.sector));
    }
    campos.nombre.addEventListener("input", function () { selector.refrescar(); });

    var fila = nodo("div", "modal-botones"), guardar = nodo("button", "btn btn-navy", "Guardar cambios"),
        cancelar = nodo("button", "btn btn-borde", "Cerrar");
    guardar.type = "submit";
    cancelar.type = "button";
    cancelar.addEventListener("click", function () { v.dialogo.close(); });
    fila.appendChild(guardar);
    fila.appendChild(cancelar);
    form.appendChild(fila);
    v.cuerpo.appendChild(form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var datos = esEmpresa
        ? { nombre_empresa: campos.nombre.value, contacto: campos.contacto.value, sitio_web: campos.web.value,
            sector: campos.sector.value, descripcion: campos.desc.value }
        : { nombre: campos.nombre.value, estudios: campos.estudios.value, sector: campos.sector.value };
      var img = selector.valor();
      if (img !== undefined) datos.imagen = img;
      guardar.disabled = true;
      api("perfil", datos).then(function (r) {
        guardar.disabled = false;
        if (!r.ok) { mostrarMensaje(form, r.error, true); return; }
        return api("me").then(function (m) {
          if (m.ok && m.logueado) { yo = m; actualizarCabecera(); selector.reiniciar(m.imagen); }
          mostrarMensaje(form, "Perfil guardado.", false);
        });
      });
    });

    v.dialogo.addEventListener("close", function () { v.dialogo.remove(); if (ventanaPerfil === v) ventanaPerfil = null; });
    v.dialogo.showModal();
  }

  /* ---------- Ventana "¿Quieres salir?" ---------- */
  function abrirSalir() {
    var v = crearVentana("modal-salir", "¿Quieres salir?");
    v.cuerpo.appendChild(nodo("p", "modal-texto", "Se cerrará tu sesión, " + yo.nombre + ". Podrás volver a entrar cuando quieras."));
    var fila = nodo("div", "modal-botones"), si = nodo("button", "btn btn-navy", "Sí, salir"),
        no = nodo("button", "btn btn-borde", "Cancelar");
    si.type = no.type = "button";
    no.addEventListener("click", function () { v.dialogo.close(); });
    si.addEventListener("click", function () {
      si.disabled = true;
      api("logout", {}).then(function () { window.location.href = "index.html"; });
    });
    fila.appendChild(si);
    fila.appendChild(no);
    v.cuerpo.appendChild(fila);
    v.dialogo.addEventListener("close", function () { v.dialogo.remove(); });
    v.dialogo.showModal();
    no.focus();
  }

  window.sesion.then(function (s) {
    if (!s.ok || !s.logueado) return;
    yo = s;
    document.querySelectorAll(".enlace-login").forEach(construirMenu);
  });

  /* ---------- Favicon de la estrella La Salle ---------- */
  (function ponerFavicon() {
    if (document.querySelector('link[rel~="icon"]')) return;
    var link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = "Imagenes/favicon-lsbm.svg";
    document.head.appendChild(link);
  })();

  /* ---------- Engranaje de configuración y posición del índice ---------- */
  var CONFIG_KEY = "lsbm_config";
  var CONFIG_DEF = {
    pos: "top",
    fontSize: "md",
    reduceMotion: false,
    highContrast: false,
    comfortableReading: false,
    compactNav: false,
    highlightLinks: true
  };

  function leerConfig() {
    try {
      var raw = localStorage.getItem(CONFIG_KEY);
      if (!raw) return Object.assign({}, CONFIG_DEF);
      var parsed = JSON.parse(raw);
      return Object.assign({}, CONFIG_DEF, parsed || {});
    } catch (e) {
      return Object.assign({}, CONFIG_DEF);
    }
  }

  function guardarConfig(cfg) {
    try { localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg)); } catch (e) {}
  }

  var origRAF = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : null;
  var rafPausados = [];
  var NOMBRES_FONDO = { frame: 1, dibujar: 1, animate: 1 };

  if (origRAF) {
    window.requestAnimationFrame = function (cb) {
      if (configActual && configActual.reduceMotion && cb && NOMBRES_FONDO[cb.name]) {
        if (rafPausados.indexOf(cb) < 0) rafPausados.push(cb);
        return 0;
      }
      return origRAF(cb);
    };
  }

  function reanudarFondos() {
    if (!origRAF || !rafPausados.length) return;
    var lista = rafPausados.splice(0, rafPausados.length);
    lista.forEach(function (cb) { origRAF(cb); });
  }

  function aplicarConfig(cfg) {
    var root = document.documentElement;
    root.setAttribute("data-nav-pos", cfg.pos || "top");
    root.setAttribute("data-font-size", cfg.fontSize || "md");
    root.setAttribute("data-reduce-motion", cfg.reduceMotion ? "true" : "false");
    root.setAttribute("data-high-contrast", cfg.highContrast ? "true" : "false");
    root.setAttribute("data-comfortable-reading", cfg.comfortableReading ? "true" : "false");
    root.setAttribute("data-compact-nav", cfg.compactNav ? "true" : "false");
    root.setAttribute("data-highlight-links", cfg.highlightLinks ? "true" : "false");
    if (!cfg.reduceMotion) reanudarFondos();
  }

  var configActual = leerConfig();
  aplicarConfig(configActual);

  var panelesConfig = [];
  function cerrarPanelesConfig() {
    panelesConfig.forEach(function (p) {
      p.panel.hidden = true;
      p.boton.setAttribute("aria-expanded", "false");
    });
  }

  function refrescarBotonesConfig() {
    panelesConfig.forEach(function (p) { p.sincronizar(); });
  }

  function iconoEngranaje() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "12");
    c.setAttribute("cy", "12");
    c.setAttribute("r", "3");
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z");
    svg.appendChild(c);
    svg.appendChild(path);
    return svg;
  }

  function construirConfig(acciones) {
    if (acciones.querySelector(".config-wrap")) return;

    var wrap = nodo("div", "config-wrap");
    var btn = nodo("button", "btn-config");
    btn.type = "button";
    btn.setAttribute("aria-label", "Configuración");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-haspopup", "true");
    btn.title = "Configuración";
    btn.appendChild(iconoEngranaje());

    var panel = nodo("div", "config-panel");
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Configuración de la web");

    var cab = nodo("div", "config-panel-cab");
    cab.appendChild(nodo("h3", "", "Configuración"));
    var cerrar = nodo("button", "config-cerrar", "✕");
    cerrar.type = "button";
    cerrar.setAttribute("aria-label", "Cerrar configuración");
    cerrar.addEventListener("click", cerrarPanelesConfig);
    cab.appendChild(cerrar);
    panel.appendChild(cab);

    // Grupo 1: Posición del índice
    var gPos = nodo("div", "config-grupo");
    gPos.appendChild(nodo("span", "config-etiqueta", "Posición del índice"));
    var gridPos = nodo("div", "config-pos-grid");
    var posiciones = [
      { id: "top", texto: "↑ Arriba" },
      { id: "left", texto: "← Izquierda" },
      { id: "right", texto: "→ Derecha" },
      { id: "bottom", texto: "↓ Abajo" }
    ];
    var btnsPos = {};
    posiciones.forEach(function (pos) {
      var b = nodo("button", "config-btn", pos.texto);
      b.type = "button";
      b.setAttribute("data-pos", pos.id);
      b.addEventListener("click", function () {
        configActual.pos = pos.id;
        aplicarConfig(configActual);
        guardarConfig(configActual);
        refrescarBotonesConfig();
      });
      btnsPos[pos.id] = b;
      gridPos.appendChild(b);
    });
    gPos.appendChild(gridPos);
    panel.appendChild(gPos);

    // Grupo 2: Botones de configuraciones adicionales
    var gOpc = nodo("div", "config-grupo");
    gOpc.appendChild(nodo("span", "config-etiqueta", "Opciones de vista"));
    var listaOpc = nodo("div", "config-opciones");

    // Tamaño de texto
    var filaTexto = nodo("div", "config-fila");
    filaTexto.appendChild(nodo("span", "", "Texto"));
    var segTexto = nodo("div", "config-segmento");
    var btnsTexto = {};
    [
      { id: "sm", texto: "A-" },
      { id: "md", texto: "Normal" },
      { id: "lg", texto: "A+" }
    ].forEach(function (t) {
      var bt = nodo("button", "config-btn", t.texto);
      bt.type = "button";
      bt.addEventListener("click", function () {
        configActual.fontSize = t.id;
        aplicarConfig(configActual);
        guardarConfig(configActual);
        refrescarBotonesConfig();
      });
      btnsTexto[t.id] = bt;
      segTexto.appendChild(bt);
    });
    filaTexto.appendChild(segTexto);
    listaOpc.appendChild(filaTexto);

    // Reducir animaciones (incluye fondos)
    var filaAnim = nodo("div", "config-fila");
    filaAnim.appendChild(nodo("span", "", "Animaciones"));
    var btnAnim = nodo("button", "config-btn config-toggle");
    btnAnim.type = "button";
    btnAnim.addEventListener("click", function () {
      configActual.reduceMotion = !configActual.reduceMotion;
      aplicarConfig(configActual);
      guardarConfig(configActual);
      refrescarBotonesConfig();
    });
    filaAnim.appendChild(btnAnim);
    listaOpc.appendChild(filaAnim);

    // Alto contraste
    var filaContraste = nodo("div", "config-fila");
    filaContraste.appendChild(nodo("span", "", "Alto contraste"));
    var btnContraste = nodo("button", "config-btn config-toggle");
    btnContraste.type = "button";
    btnContraste.addEventListener("click", function () {
      configActual.highContrast = !configActual.highContrast;
      aplicarConfig(configActual);
      guardarConfig(configActual);
      refrescarBotonesConfig();
    });
    filaContraste.appendChild(btnContraste);
    listaOpc.appendChild(filaContraste);

    // Lectura cómoda
    var filaLectura = nodo("div", "config-fila");
    filaLectura.appendChild(nodo("span", "", "Lectura cómoda"));
    var btnLectura = nodo("button", "config-btn config-toggle");
    btnLectura.type = "button";
    btnLectura.addEventListener("click", function () {
      configActual.comfortableReading = !configActual.comfortableReading;
      aplicarConfig(configActual);
      guardarConfig(configActual);
      refrescarBotonesConfig();
    });
    filaLectura.appendChild(btnLectura);
    listaOpc.appendChild(filaLectura);

    // Índice compacto
    var filaCompacto = nodo("div", "config-fila");
    filaCompacto.appendChild(nodo("span", "", "Índice compacto"));
    var btnCompacto = nodo("button", "config-btn config-toggle");
    btnCompacto.type = "button";
    btnCompacto.addEventListener("click", function () {
      configActual.compactNav = !configActual.compactNav;
      aplicarConfig(configActual);
      guardarConfig(configActual);
      refrescarBotonesConfig();
    });
    filaCompacto.appendChild(btnCompacto);
    listaOpc.appendChild(filaCompacto);

    // Resaltar enlaces
    var filaEnlaces = nodo("div", "config-fila");
    filaEnlaces.appendChild(nodo("span", "", "Resaltar enlaces"));
    var btnEnlaces = nodo("button", "config-btn config-toggle");
    btnEnlaces.type = "button";
    btnEnlaces.addEventListener("click", function () {
      configActual.highlightLinks = !configActual.highlightLinks;
      aplicarConfig(configActual);
      guardarConfig(configActual);
      refrescarBotonesConfig();
    });
    filaEnlaces.appendChild(btnEnlaces);
    listaOpc.appendChild(filaEnlaces);

    gOpc.appendChild(listaOpc);
    panel.appendChild(gOpc);

    // Restablecer
    var btnTour = nodo("button", "config-btn config-reset", "🧭 Iniciar tour guiado");
    btnTour.type = "button";
    btnTour.style.borderStyle = "solid";
    btnTour.addEventListener("click", function () {
      cerrarPanelesConfig();
      var pag = (location.pathname.split("/").pop() || "index.html").toLowerCase();
      if (pag !== "index.html") {
        try { sessionStorage.removeItem(TOUR_KEY); } catch (e) {}
        window.location.href = "index.html";
        return;
      }
      if (window.iniciarTourGuiado) window.iniciarTourGuiado(0);
    });
    panel.appendChild(btnTour);

    var btnReset = nodo("button", "config-btn config-reset", "Restablecer configuración");
    btnReset.type = "button";
    btnReset.addEventListener("click", function () {
      configActual = Object.assign({}, CONFIG_DEF);
      aplicarConfig(configActual);
      guardarConfig(configActual);
      refrescarBotonesConfig();
    });
    panel.appendChild(btnReset);

    function sincronizar() {
      Object.keys(btnsPos).forEach(function (k) {
        btnsPos[k].classList.toggle("activo", configActual.pos === k);
      });

      Object.keys(btnsTexto).forEach(function (k) {
        btnsTexto[k].classList.toggle("activo", configActual.fontSize === k);
      });

      btnAnim.textContent = configActual.reduceMotion ? "Reducidas" : "Normales";
      btnAnim.classList.toggle("activo", configActual.reduceMotion);

      btnContraste.textContent = configActual.highContrast ? "Activado" : "Normal";
      btnContraste.classList.toggle("activo", configActual.highContrast);

      btnLectura.textContent = configActual.comfortableReading ? "Activada" : "Normal";
      btnLectura.classList.toggle("activo", configActual.comfortableReading);

      btnCompacto.textContent = configActual.compactNav ? "Compacto" : "Normal";
      btnCompacto.classList.toggle("activo", configActual.compactNav);

      btnEnlaces.textContent = configActual.highlightLinks ? "Activado" : "Normal";
      btnEnlaces.classList.toggle("activo", configActual.highlightLinks);
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var abrir = panel.hidden;
      cerrarListas();
      cerrarPanelesConfig();
      panel.hidden = !abrir;
      btn.setAttribute("aria-expanded", String(abrir));
    });
    panel.addEventListener("click", function (e) { e.stopPropagation(); });

    wrap.appendChild(btn);
    wrap.appendChild(panel);
    var grupo = acciones.querySelector(".acciones-utiles");
    if (!grupo) {
      grupo = nodo("div", "acciones-utiles");
      acciones.appendChild(grupo);
    }
    grupo.appendChild(wrap);
    panelesConfig.push({ boton: btn, panel: panel, sincronizar: sincronizar });
    sincronizar();
  }

  document.querySelectorAll(".header-actions").forEach(construirConfig);

  /* ---------- Botón de tres barras (hamburguesa) en responsive ---------- */
  (function crearMenuMovil() {
    var header = document.querySelector(".navbar-header");
    var acciones = header && header.querySelector(".header-actions");
    if (!header || !acciones || acciones.querySelector(".btn-hamburguesa")) return;

    var btn = nodo("button", "btn-hamburguesa");
    btn.type = "button";
    btn.setAttribute("aria-label", "Abrir menú de navegación");
    btn.setAttribute("aria-expanded", "false");
    btn.title = "Menú";

    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true");
    [6, 12, 18].forEach(function (y) {
      var l = document.createElementNS(ns, "line");
      l.setAttribute("x1", "4"); l.setAttribute("y1", String(y));
      l.setAttribute("x2", "20"); l.setAttribute("y2", String(y));
      svg.appendChild(l);
    });
    btn.appendChild(svg);

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      cerrarPanelesConfig();
      cerrarListas();
      var abierto = header.classList.toggle("menu-abierto");
      btn.setAttribute("aria-expanded", String(abierto));
    });

    // En móvil, tocar la flecha o enlace de un desplegable abre sus subapartados
    header.querySelectorAll(".nav-item.dropdown > .nav-link").forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (window.innerWidth > 960) return;
        var item = link.closest(".nav-item.dropdown");
        if (!item) return;
        if (!item.classList.contains("abierto")) {
          e.preventDefault();
          header.querySelectorAll(".nav-item.dropdown.abierto").forEach(function (otro) {
            if (otro !== item) otro.classList.remove("abierto");
          });
          item.classList.add("abierto");
        }
      });
    });

    document.addEventListener("click", function (e) {
      if (!header.contains(e.target)) {
        header.classList.remove("menu-abierto");
        btn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        header.classList.remove("menu-abierto");
        btn.setAttribute("aria-expanded", "false");
      }
    });

    var destino = acciones.querySelector(".acciones-utiles") || acciones;
    destino.appendChild(btn);
  })();
  document.addEventListener("click", cerrarPanelesConfig);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") cerrarPanelesConfig();
  });

  /* ---------- Botón flotante "Volver arriba" ---------- */
  (function crearBotonSubir() {
    if (document.querySelector(".btn-subir")) return;
    var btn = nodo("button", "btn-subir");
    btn.type = "button";
    btn.setAttribute("aria-label", "Volver arriba");
    btn.title = "Volver arriba";

    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M12 19V5M5 12l7-7 7 7");
    svg.appendChild(path);
    btn.appendChild(svg);

    function actualizarVisibilidad() {
      btn.classList.toggle("visible", window.scrollY > 240);
    }

    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: configActual.reduceMotion ? "auto" : "smooth" });
    });

    window.addEventListener("scroll", actualizarVisibilidad, { passive: true });
    document.body.appendChild(btn);
    actualizarVisibilidad();
  })();

  /* ---------- Redes sociales de LSBM en el pie de página ---------- */
  (function agregarRedesPie() {
    var pies = document.querySelectorAll("footer.pie");
    if (!pies.length) return;
    var ns = "http://www.w3.org/2000/svg";

    function iconoInstagram() {
      var svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "2");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("aria-hidden", "true");
      var r = document.createElementNS(ns, "rect");
      r.setAttribute("x", "2"); r.setAttribute("y", "2");
      r.setAttribute("width", "20"); r.setAttribute("height", "20");
      r.setAttribute("rx", "5"); r.setAttribute("ry", "5");
      var c = document.createElementNS(ns, "circle");
      c.setAttribute("cx", "12"); c.setAttribute("cy", "12"); c.setAttribute("r", "4");
      var d = document.createElementNS(ns, "circle");
      d.setAttribute("cx", "17.5"); d.setAttribute("cy", "6.5"); d.setAttribute("r", "1");
      d.setAttribute("fill", "currentColor");
      svg.appendChild(r);
      svg.appendChild(c);
      svg.appendChild(d);
      return svg;
    }

    function iconoTikTok() {
      var svg = document.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "currentColor");
      svg.setAttribute("aria-hidden", "true");
      var p = document.createElementNS(ns, "path");
      p.setAttribute("d", "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.16z");
      svg.appendChild(p);
      return svg;
    }

    var redes = [
      { nombre: "Instagram @FeriaLSBM", url: "https://www.instagram.com/ferialsbm/", icono: iconoInstagram },
      { nombre: "TikTok @FeriaLSBM", url: "https://www.tiktok.com/@ferialsbm", icono: iconoTikTok }
    ];

    pies.forEach(function (pie) {
      if (pie.querySelector(".pie-redes")) return;
      var cont = nodo("div", "pie-redes");
      cont.setAttribute("aria-label", "Redes sociales de La Salle Business Match");
      redes.forEach(function (red) {
        var a = nodo("a", "pie-red");
        a.href = red.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.appendChild(red.icono());
        a.appendChild(nodo("span", "", red.nombre));
        cont.appendChild(a);
      });
      var copy = pie.querySelector("p");
      if (copy) pie.insertBefore(cont, copy);
      else pie.appendChild(cont);
    });
  })();

  /* ---------- Indicador de página activa ---------- */
  (function marcarPaginaActiva() {
    var path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    document.querySelectorAll(".navbar-header .nav-link").forEach(function (a) {
      var href = (a.getAttribute("href") || "").split("?")[0].split("#")[0].toLowerCase();
      if (href && href === path) {
        a.classList.add("activo-pagina");
        a.setAttribute("aria-current", "page");
      }
    });
  })();

  /* ---------- Insignias de actividad ---------- */
  var INSIGNIAS_KEY = "lsbm_badges";
  var CATALOGO_INSIGNIAS = [
    { id: "explorador", icono: "🧭", texto: "Explorador de stands" },
    { id: "favorito", icono: "⭐", texto: "Stand guardado" },
    { id: "primer_voto", icono: "🗳️", texto: "Primer voto" },
    { id: "concursante", icono: "🎬", texto: "Visitante del concurso" }
  ];

  function leerInsignias() {
    try { return JSON.parse(localStorage.getItem(INSIGNIAS_KEY) || "{}"); } catch (e) { return {}; }
  }

  window.desbloquearInsignia = function (id) {
    var actual = leerInsignias();
    if (actual[id]) return;
    actual[id] = true;
    try { localStorage.setItem(INSIGNIAS_KEY, JSON.stringify(actual)); } catch (e) {}
  };

  function renderizarInsignias() {
    var actual = leerInsignias();
    var caja = nodo("div", "insignias-caja");
    caja.appendChild(nodo("span", "insignias-titulo", "Tus insignias de la feria"));
    var lista = nodo("div", "insignias-lista");
    CATALOGO_INSIGNIAS.forEach(function (ins) {
      var desbloqueada = !!actual[ins.id];
      var pill = nodo("span", "insignia-pill" + (desbloqueada ? "" : " bloqueada"), ins.icono + " " + ins.texto);
      pill.title = desbloqueada ? "Insignia conseguida" : "Aún por desbloquear";
      lista.appendChild(pill);
    });
    caja.appendChild(lista);
    return caja;
  }

  var pagActual = (location.pathname.split("/").pop() || "").toLowerCase();
  if (pagActual === "stands.html") window.desbloquearInsignia("explorador");
  if (pagActual === "concurso.html") window.desbloquearInsignia("concursante");

  /* ---------- Animación suave al hacer scroll ---------- */
  window.activarReveladoScroll = function () {
    var els = document.querySelectorAll(".tarjeta, .stand, .bloque-centro, .paso, .premio, .faq-item, .podio-card, .destacado-card, .agenda li");
    if (!els.length) return;
    if (!("IntersectionObserver" in window) || (configActual && configActual.reduceMotion)) {
      els.forEach(function (el) { el.classList.add("visible"); });
      return;
    }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (ent) {
        if (ent.isIntersecting) {
          ent.target.classList.add("visible");
          obs.unobserve(ent.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach(function (el) {
      if (!el.classList.contains("visible")) {
        el.classList.add("revelar");
        obs.observe(el);
      }
    });
  };
  window.activarReveladoScroll();

  /* ---------- Desplegables del índice con enlaces reales de cada apartado ---------- */
  (function actualizarDesplegables() {
    var menusCfg = {
      "programa.html": {
        cols: [
          {
            titulo: "Agenda del día",
            enlaces: [
              { href: "programa.html", texto: "Ver agenda completa" },
              { href: "programa.html?franja=manana", texto: "Mañana (10:00 – 12:00)" },
              { href: "programa.html?franja=tarde", texto: "Talleres y premios (16:00 – 18:00)" }
            ]
          }
        ],
        destacado: { badge: "Cierre de feria", texto: "18:00 · Entrega de premios y resultados del ranking." }
      },
      "stands.html": {
        cols: [
          {
            titulo: "Sectores",
            enlaces: [
              { href: "stands.html?sector=tecnologia", texto: "Tecnología y software" },
              { href: "stands.html?sector=diseno", texto: "Diseño y creatividad" },
              { href: "stands.html?sector=salud", texto: "Salud y bienestar" },
              { href: "stands.html?sector=logistica", texto: "Logística y operaciones" }
            ]
          },
          {
            titulo: "Explora y participa",
            enlaces: [
              { href: "stands.html", texto: "Mapa 3D y todos los stands" },
              { href: "registro-empresa.html", texto: "Registrar una empresa" }
            ]
          }
        ]
      },
      "ranking.html": {
        cols: [
          {
            titulo: "Clasificación",
            enlaces: [
              { href: "ranking.html#podio", texto: "Podio Top 3" },
              { href: "ranking.html#filas", texto: "Tabla completa de votos" }
            ]
          }
        ],
        destacado: { badge: "Votación abierta", texto: "Inicia sesión como visitante y vota tu stand favorito." }
      },
      "concurso.html": {
        cols: [
          {
            titulo: "Premios €50",
            enlaces: [
              { href: "concurso.html#categorias", texto: "Ver las 4 categorías" },
              { href: "concurso.html#premio-concursos", texto: "Cómo se decide el premio" }
            ]
          },
          {
            titulo: "Participación",
            enlaces: [
              { href: "concurso.html#calendario", texto: "Fechas de entrega" },
              { href: "concurso.html#modal-participar", texto: "Cómo participar (@FeriaLSBM)" }
            ]
          }
        ]
      },
      "centros.html": {
        cols: [
          {
            titulo: "Red La Salle",
            enlaces: [
              { href: "centros.html", texto: "Centros participantes" },
              { href: "registro-visitante.html", texto: "Registro de visitantes" }
            ]
          }
        ]
      }
    };

    document.querySelectorAll(".navbar-header .nav-item.dropdown").forEach(function (item) {
      var link = item.querySelector(".nav-link");
      var menu = item.querySelector(".dropdown-menu");
      if (!link || !menu) return;
      var href = (link.getAttribute("href") || "").split("?")[0].split("#")[0].toLowerCase();
      var cfg = menusCfg[href];
      if (!cfg) return;

      var inner = nodo("div", "dropdown-inner");
      cfg.cols.forEach(function (col) {
        var c = nodo("div", "dropdown-col");
        c.appendChild(nodo("h4", "", col.titulo));
        col.enlaces.forEach(function (e) {
          var a = nodo("a", "", e.texto);
          a.href = e.href;
          c.appendChild(a);
        });
        inner.appendChild(c);
      });
      if (cfg.destacado) {
        var hc = nodo("div", "dropdown-col highlight-col");
        hc.appendChild(nodo("span", "badge-new", cfg.destacado.badge));
        hc.appendChild(nodo("p", "", cfg.destacado.texto));
        inner.appendChild(hc);
      }
      menu.textContent = "";
      menu.appendChild(inner);
    });
  })();

  /* ---------- Tour guiado interactivo junto a cada elemento ---------- */
  var TOUR_KEY = "lsbm_tour_visto";
  var PASOS_TOUR = [
    {
      selector: "#contador, #mapa-3d, #podio, #prog-filtros, main h1",
      titulo: "Bienvenido a La Salle Business Match",
      texto: "Aquí tienes la cuenta atrás hasta el inicio de la feria y el punto de partida para explorar todas las secciones."
    },
    {
      selector: '.navbar-header .nav-link[href="programa.html"]',
      titulo: "Programa del evento",
      texto: "Consulta el horario completo, filtra por franja horaria y añade las charlas directamente a Google Calendar."
    },
    {
      selector: '.navbar-header .nav-link[href="stands.html"]',
      titulo: "Stands y Mapa 3D",
      texto: "Recorre la feria en 3D (también en pantalla completa), busca empresas, guarda tus favoritas con ★ y vota por tu preferida."
    },
    {
      selector: '.navbar-header .nav-link[href="ranking.html"]',
      titulo: "Ranking en directo",
      texto: "Sigue en tiempo real el podio Top 3 con las empresas más votadas y sus barras de progreso."
    },
    {
      selector: '.navbar-header .nav-link[href="concurso.html"]',
      titulo: "Concurso en redes",
      texto: "Participa en las 4 categorías de €50 en Instagram y TikTok mencionando a @FeriaLSBM."
    },
    {
      selector: '.navbar-header .nav-link[href="centros.html"]',
      titulo: "Centros participantes",
      texto: "Descubre los centros de la red La Salle que forman parte de la feria y la oferta formativa."
    },
    {
      selector: '.navbar-header .nav-link[href="nosotros.html"]',
      titulo: "Nosotros",
      texto: "Conoce al equipo organizador detrás de La Salle Business Match."
    },
    {
      selector: ".header-actions .enlace-login, .header-actions .usuario-menu",
      titulo: "Tu sesión e insignias",
      texto: "Inicia sesión para votar en los stands y desbloquear insignias dentro de tu perfil."
    },
    {
      selector: ".header-actions .btn-config",
      titulo: "Engranaje de configuración",
      texto: "Personaliza la web: cambia la posición del índice (arriba, izquierda, derecha o abajo), activa alto contraste, lectura cómoda o repite este tour."
    }
  ];

  window.iniciarTourGuiado = function (indiceInicial) {
    document.querySelectorAll(".tour-ring, .tour-popover").forEach(function (el) { el.remove(); });

    var idx = Math.max(0, Math.min(PASOS_TOUR.length - 1, indiceInicial || 0));
    var ring = nodo("div", "tour-ring");
    var pop = nodo("div", "tour-popover");
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Tour guiado");

    var cab = nodo("div", "tour-cab");
    var badge = nodo("span", "tour-paso-badge");
    cab.appendChild(badge);

    var cuerpo = nodo("div", "tour-cuerpo");
    var h3 = nodo("h3");
    var p = nodo("p");
    var prog = nodo("div", "tour-progreso");
    var puntos = [];
    PASOS_TOUR.forEach(function () {
      var pt = nodo("span", "tour-punto");
      puntos.push(pt);
      prog.appendChild(pt);
    });
    cuerpo.appendChild(h3);
    cuerpo.appendChild(p);
    cuerpo.appendChild(prog);

    var pie = nodo("div", "tour-pie");
    var saltar = nodo("button", "tour-btn saltar", "Saltar");
    var nav = nodo("div", "tour-nav");
    var ant = nodo("button", "tour-btn", "Anterior");
    var sig = nodo("button", "tour-btn primario", "Siguiente");
    saltar.type = ant.type = sig.type = "button";
    nav.appendChild(ant);
    nav.appendChild(sig);
    pie.appendChild(saltar);
    pie.appendChild(nav);

    pop.appendChild(cab);
    pop.appendChild(cuerpo);
    pop.appendChild(pie);

    function encontrarObjetivo(sel) {
      var lista = document.querySelectorAll(sel);
      for (var i = 0; i < lista.length; i++) {
        var r = lista[i].getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return lista[i];
      }
      return null;
    }

    function posicionar() {
      var paso = PASOS_TOUR[idx];
      var target = encontrarObjetivo(paso.selector);
      if (!target) {
        ring.style.display = "none";
        pop.style.left = Math.max(12, (window.innerWidth - pop.offsetWidth) / 2) + "px";
        pop.style.top = Math.max(12, (window.innerHeight - pop.offsetHeight) / 2) + "px";
        return;
      }

      var r = target.getBoundingClientRect();
      var pad = 6;
      ring.style.display = "block";
      ring.style.left = Math.max(4, r.left - pad) + "px";
      ring.style.top = Math.max(4, r.top - pad) + "px";
      ring.style.width = (r.width + pad * 2) + "px";
      ring.style.height = (r.height + pad * 2) + "px";

      var pw = Math.min(pop.offsetWidth || 350, window.innerWidth - 24);
      var ph = pop.offsetHeight || 220;
      var gap = 14;
      var left, top;

      if (window.innerWidth <= 640) {
        left = 12;
        if (r.top + r.height / 2 > window.innerHeight / 2) {
          top = 14;
        } else {
          top = Math.max(14, window.innerHeight - ph - 14);
        }
      } else if (r.right + gap + pw <= window.innerWidth - 12) {
        left = r.right + gap;
        top = Math.min(Math.max(12, r.top), window.innerHeight - ph - 12);
      } else if (r.left - gap - pw >= 12) {
        left = r.left - gap - pw;
        top = Math.min(Math.max(12, r.top), window.innerHeight - ph - 12);
      } else if (r.bottom + gap + ph <= window.innerHeight - 12) {
        left = Math.min(Math.max(12, r.left), window.innerWidth - pw - 12);
        top = r.bottom + gap;
      } else {
        left = Math.min(Math.max(12, r.left), window.innerWidth - pw - 12);
        top = Math.max(12, r.top - gap - ph);
      }

      pop.style.left = Math.round(left) + "px";
      pop.style.top = Math.round(top) + "px";
    }

    function pintarPaso() {
      var paso = PASOS_TOUR[idx];
      badge.textContent = "Tour guiado · " + (idx + 1) + " / " + PASOS_TOUR.length;
      h3.textContent = paso.titulo;
      p.textContent = paso.texto;
      puntos.forEach(function (pt, i) { pt.classList.toggle("activo", i <= idx); });
      ant.hidden = idx === 0;
      sig.textContent = idx === PASOS_TOUR.length - 1 ? "Finalizar" : "Siguiente →";

      var target = encontrarObjetivo(paso.selector);
      if (target) {
        var rect = target.getBoundingClientRect();
        if (rect.top < 70 || rect.bottom > window.innerHeight - 70) {
          target.scrollIntoView({ behavior: configActual.reduceMotion ? "auto" : "smooth", block: "center" });
          setTimeout(posicionar, 280);
        } else {
          posicionar();
        }
      } else {
        posicionar();
      }
    }

    function terminar() {
      window.removeEventListener("resize", posicionar);
      window.removeEventListener("scroll", posicionar);
      document.removeEventListener("keydown", onEsc);
      ring.remove();
      pop.remove();
    }

    function onEsc(e) { if (e.key === "Escape") terminar(); }

    saltar.addEventListener("click", terminar);
    ant.addEventListener("click", function () { if (idx > 0) { idx--; pintarPaso(); } });
    sig.addEventListener("click", function () {
      if (idx < PASOS_TOUR.length - 1) { idx++; pintarPaso(); }
      else terminar();
    });
    window.addEventListener("resize", posicionar);
    window.addEventListener("scroll", posicionar, { passive: true });
    document.addEventListener("keydown", onEsc);

    document.body.appendChild(ring);
    document.body.appendChild(pop);
    pintarPaso();
  };

  try {
    var pagTour = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (pagTour === "index.html" && !sessionStorage.getItem(TOUR_KEY)) {
      sessionStorage.setItem(TOUR_KEY, "1");
      setTimeout(function () { window.iniciarTourGuiado(0); }, 600);
    }
  } catch (e) {}
})();
