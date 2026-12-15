/* Pamela Rosales · lógica de la página */
(function () {
"use strict";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Lee el contenido: de Firebase si está configurado, si no de /data (o de los datos incrustados en la vista previa).
function getJSON(path) {
  const name = path.replace(/^.*\/|\.json$/g, "");
  const desdeArchivo = () => {
    const embebido = window.__DATA__ && window.__DATA__[name];
    if (embebido) return Promise.resolve(embebido);
    return fetch(path).then(r => { if (!r.ok) throw new Error(path); return r.json(); });
  };
  if (window.Datos) return window.Datos.listar(name).catch(desdeArchivo);
  return desdeArchivo();
}

// Ilustraciones de línea según el tema del curso
const S = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const A = 'fill="var(--accent-fill)"';
const ILUSTRACIONES = {
  evaluacion: `<rect x="16" y="12" width="32" height="42" rx="2" ${A}/><rect x="16" y="12" width="32" height="42" rx="2" ${S}/><path d="M26 9h12v6H26z" ${S}/><path d="M22 26l3 3 5-6M34 27h9M22 37l3 3 5-6M34 38h9M22 47h21" ${S}/>`,
  lectoescritura: `<path d="M10 50 L18 22 L26 50 M13 41 H23" ${S}/><path d="M32 34c0-4 3-6 6-6s6 2 6 6v16M44 39c-2-2-11-2-11 5 0 5 9 6 11 1" ${S}/><path d="M48 54l6-26 3 1-6 26-3 1z" ${A}/><path d="M48 54l6-26 3 1-6 26-3 1z" ${S}/><path d="M8 56 H40" ${S} opacity=".5"/>`,
  ejecutivas: `<circle cx="32" cy="32" r="20" ${A}/><path d="M24 14a10 10 0 0 0-12 10c-3 3-3 9 1 12-1 5 3 9 8 9 2 4 8 5 11 1 3 4 9 3 11-1 5 0 9-4 8-9 4-3 4-9 1-12a10 10 0 0 0-12-10c-3-4-13-4-16 0z" ${S}/><path d="M32 14v36M24 24c3 0 5 2 5 5M40 24c-3 0-5 2-5 5M22 38h6M36 38h6" ${S}/>`,
  juego: `<rect x="10" y="26" width="22" height="22" rx="3" ${A}/><rect x="10" y="26" width="22" height="22" rx="3" ${S}/><circle cx="16" cy="32" r="1.6" fill="currentColor"/><circle cx="21" cy="37" r="1.6" fill="currentColor"/><circle cx="26" cy="42" r="1.6" fill="currentColor"/><path d="M38 20l14-6 6 14-14 6z" ${S}/><circle cx="46" cy="21" r="1.5" fill="currentColor"/><circle cx="50" cy="27" r="1.5" fill="currentColor"/><path d="M38 52 a6 6 0 0 1 12 0 M44 46 v-6 M41 40 h6" ${S}/>`,
  supervision: `<path d="M8 14h28a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H20l-7 6v-6H8a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z" ${A}/><path d="M8 14h28a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H20l-7 6v-6H8a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z" ${S}/><path d="M13 21h18M13 26h12" ${S}/><path d="M56 30H34a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h14l6 5v-5h2a3 3 0 0 0 3-3V33a3 3 0 0 0-3-3z" ${S}/><path d="M37 37h15M37 42h9" ${S}/>`,
  familias: `<path d="M6 30 L20 18 L34 30 V52 H6 Z" ${A}/><path d="M6 30 L20 18 L34 30 M9 28 V52 H31 V28 M17 52 V42 H23 V52" ${S}/><path d="M36 52 V30 H58 V52 M36 30 L47 22 L58 30 M47 22 V14 h6 v4 h-6" ${S}/><path d="M41 36h4M49 36h4M41 43h4M49 43h4M45 52v-5h4v5" ${S}/>`,
};


/* ---------- Pantallas ---------- */
const vistas = $$(".vista");
const ids = vistas.map(v => v.id);
const menu = $("#menu");
const botonMenu = $("#abrir-menu");

function cerrarMenu() {
  menu.classList.remove("abierto");
  botonMenu.setAttribute("aria-expanded", "false");
  botonMenu.textContent = "Menú";
  document.body.classList.remove("menu-abierto");
}

function mostrar(id, desdeHistorial) {
  if (!ids.includes(id)) id = "inicio";
  vistas.forEach(v => { v.hidden = v.id !== id; });
  const actual = document.getElementById(id);
  document.body.classList.toggle("final-hondo", actual.dataset.final === "honda");
  $$("#menu a[href^='#'], #tabbar a[href^='#']").forEach(a => {
    if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.title = id === "inicio" ? "Pamela Rosales · Psicopedagoga · Clases, cursos y supervisión" : actual.dataset.nombre + " · Pamela Rosales";
  cerrarMenu();
  scrollTo({ top: 0, behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
  if (!desdeHistorial) {
    try { history.pushState({ view: id }, "", location.pathname + location.search); } catch (e) {}
  }
  const titulo = $("h1", actual);
  if (titulo && desdeHistorial !== "carga") { titulo.setAttribute("tabindex", "-1"); titulo.focus({ preventScroll: true }); }
}

document.addEventListener("click", e => {
  const a = e.target.closest("a[href^='#']");
  if (!a) return;
  const id = a.getAttribute("href").slice(1);
  if (!ids.includes(id)) return;
  e.preventDefault();
  if (a.dataset.tema) elegirTema(a.dataset.tema);
  if (a.dataset.curso) {
    elegirTema("Cursos");
    const m = $("#f-mensaje");
    if (m && !m.value) m.value = "Hola Pamela, quiero información sobre el curso \"" + a.dataset.curso + "\".";
  }
  mostrar(id);
});

addEventListener("popstate", e => mostrar((e.state && e.state.view) || "inicio", true));
try { history.replaceState({ view: "inicio" }, "", location.pathname + location.search); } catch (e) {}
mostrar("inicio", "carga");

/* Anterior / siguiente al pie de cada pantalla */
const recorrido = vistas.filter(v => !v.hasAttribute("data-aparte"));
recorrido.forEach((v, i) => {
  if (v.id === "inicio") return;
  const ant = recorrido[i - 1], sig = recorrido[i + 1];
  const nav = document.createElement("nav");
  nav.className = "paso ancho";
  nav.setAttribute("aria-label", "Otras secciones");
  nav.innerHTML =
    `<a href="#${ant.id}"><small>Anterior</small><b>${esc(ant.dataset.nombre)}</b></a>` +
    (sig
      ? `<a class="siguiente" href="#${sig.id}"><small>Siguiente</small><b>${esc(sig.dataset.nombre)}</b></a>`
      : `<a class="siguiente" href="#inicio"><small>Terminaste el recorrido</small><b>Volver al inicio</b></a>`);
  v.appendChild(nav);
});

/* Cabecera y menú */
const cabecera = $("#cabecera");
const marcarBorde = () => cabecera.classList.toggle("con-borde", scrollY > 8);
addEventListener("scroll", marcarBorde, { passive: true });
marcarBorde();

botonMenu.addEventListener("click", () => {
  const abierto = !menu.classList.contains("abierto");
  menu.classList.toggle("abierto", abierto);
  botonMenu.setAttribute("aria-expanded", String(abierto));
  botonMenu.textContent = abierto ? "Cerrar" : "Menú";
  document.body.classList.toggle("menu-abierto", abierto);
});
addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrarMenu(); botonMenu.focus(); } });

/* ---------- Formulario: elegir tema ---------- */
function elegirTema(tema) {
  const sel = $("#f-tema");
  if (!sel) return;
  const op = [...sel.options].find(o => o.text === tema || o.text.startsWith(tema));
  if (op) sel.value = op.value;
}

function errorCarga(cont, que) {
  if (cont) cont.innerHTML = `<p class="error-carga">No se pudieron cargar ${que}. Recargá la página para intentar de nuevo.</p>`;
}

/* ---------- Fechas ---------- */
const fechaCorta = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });
const diaSemana = new Intl.DateTimeFormat("es-AR", { weekday: "long", timeZone: "UTC" });
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
const partes = iso => {
  const d = new Date(iso + "T12:00:00Z");
  const [dia, mes] = fechaCorta.format(d).replace(".", "").split(" ").filter(Boolean);
  return { d, dia, mes: mes.replace(".", ""), semana: mayus(diaSemana.format(d)) };
};
const detalle = e => {
  const p = partes(e.fecha);
  const lugar = e.modalidad === "Presencial" && e.lugar ? `Presencial en ${e.lugar}` : e.modalidad;
  return `${p.semana}, ${e.hora}. ${lugar}. ${e.costo}.`;
};

$$(".filtro button").forEach(b => b.addEventListener("click", () => {
  $$(".filtro button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  const n = b.dataset.nivel;
  $$("#lista-cursos .curso").forEach(f => { f.hidden = n !== "todos" && f.dataset.nivel !== n; });
}));

function cargarContenido() {
  /* ---------- Cursos ---------- */
  getJSON("data/cursos.json").then(cursos => {
    const lista = $("#lista-cursos");
    const cant = $("#cantidad-cursos");
    if (cant) cant.textContent = cursos.length;
    lista.innerHTML = cursos.map(c => {
      const pago = c.precio && c.linkPago;
      const cierre = pago
        ? `<p class="precio">${esc(c.precio)}</p><a class="boton" href="${esc(c.linkPago)}" target="_blank" rel="noopener">Inscribirme</a>`
        : `<p class="estado">Inscripción próximamente</p><a class="enlace" href="#contacto" data-curso="${esc(c.titulo)}">Quiero información</a>`;
      return `<article class="fila curso" data-nivel="${esc(c.nivel)}">
        <div class="dibujo" aria-hidden="true"><svg viewBox="0 0 64 64">${ILUSTRACIONES[c.tema] || ""}</svg></div>
        <div><h2>${esc(c.titulo)}</h2><p>${esc(c.desc)}</p></div>
        <dl class="datos">
          <div><dt>Nivel</dt><dd>${esc(c.nivel)}</dd></div>
          <div><dt>Duración</dt><dd>${esc(c.semanas)} semanas</dd></div>
          <div><dt>Modalidad</dt><dd>${esc(c.modalidad)}</dd></div>
          <div><dt>Inicio</dt><dd>${esc(c.inicio)}</dd></div>
        </dl>
        <div class="cierre">${cierre}</div>
      </article>`;
    }).join("");

    const activo = $(".filtro [aria-pressed='true']");
    if (activo) activo.click();
  }).catch(() => errorCarga($("#lista-cursos"), "los cursos"));

  /* ---------- Encuentros ---------- */
  getJSON("data/encuentros.json").then(lista => {
    window.Sitio.encuentros = lista;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const futuros = lista.filter(e => partes(e.fecha).d >= hoy);
    const es = futuros;
    const [primero, ...resto] = es;

    const prox = $("#proximo");
    if (prox && !primero) {
      $(".proximo-fecha", prox).textContent = "Pronto";
      $(".proximo-titulo", prox).textContent = "Estoy armando las próximas fechas";
      $(".proximo-detalle", prox).textContent = "Escribime y te aviso apenas abra el próximo encuentro.";
      prox.dataset.encuentro = "";
      const btn = $(".boton", prox); if (btn) btn.textContent = "Quiero que me avises";
    }
    if (prox && primero) {
      const p = partes(primero.fecha);
      $(".proximo-fecha", prox).textContent = `${p.dia} ${p.mes}`;
      $(".proximo-titulo", prox).textContent = primero.titulo;
      $(".proximo-detalle", prox).textContent = detalle(primero);
      prox.dataset.encuentro = primero.id || "";
    }

    const desp = $("#despues");
    if (desp) desp.innerHTML = resto.slice(0, 2).map(e => {
      const p = partes(e.fecha);
      return `<li><span class="dia"><b>${esc(p.dia)}</b><small>${esc(p.mes)}</small></span><span><strong>${esc(e.titulo)}</strong><small>${esc(detalle(e))}</small></span></li>`;
    }).join("");

    const ag = $("#agenda");
    if (ag && !es.length) ag.innerHTML = `<li class="sin-fechas"><span><strong>Todavía no hay fechas nuevas</strong><small>Escribime desde Contacto y te aviso cuando abra el próximo encuentro.</small></span></li>`;
    else if (ag) ag.innerHTML = es.map(e => {
      const p = partes(e.fecha);
      return `<li data-encuentro="${esc(e.id || "")}"><span class="dia"><b>${esc(p.dia)}</b><small>${esc(p.mes)}</small></span><span><strong>${esc(e.titulo)}</strong><small>${esc(detalle(e))}</small></span></li>`;
    }).join("");
    document.dispatchEvent(new CustomEvent("encuentros-listos"));
  }).catch(() => errorCarga($("#agenda"), "los encuentros"));

  /* ---------- Videos ---------- */
  getJSON("data/videos.json").then(vs => {
    videos = vs;
    $("#videos-grilla").innerHTML = vs.map((v, i) => `<article class="video">
        <button class="pantalla" type="button" data-video="${i}" aria-label="Ver ${esc(v.titulo)}">
          <span class="portada" aria-hidden="true"><svg viewBox="0 0 64 64">${ILUSTRACIONES[v.tema] || ""}</svg></span>
          <span class="categoria">${esc(v.categoria || "Video")}</span>
          <span class="reproducir" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>
          <span class="duracion">${esc(v.duracion)}</span>
        </button>
        <h2>${esc(v.titulo)}</h2>
        <p>${esc(v.desc)}</p>
      </article>`).join("");
  }).catch(() => errorCarga($("#videos-grilla"), "los videos"));

  /* ---------- Contacto ---------- */
  getJSON("data/contacto.json").then(c => {
    contacto = c || {};
    if (c.email) $("#c-email").textContent = c.email;
    if (c.whatsapp) {
      $("#c-whatsapp").textContent = c.whatsapp;
      $("#whatsapp").href = "https://wa.me/" + c.whatsapp.replace(/\D/g, "");
    }
    if (c.instagram) $("#c-instagram").textContent = c.instagram;
    const sala = $("#entrar-sala");
    if (sala && /^https:\/\//.test(c.sala || "")) {
      sala.href = c.sala; sala.hidden = false;
      $("#sala-nota").textContent = "El link se abre en otra pestaña. Si te pide permiso para la cámara y el micrófono, aceptalo.";
    }
  }).catch(() => {});
}
let contacto = {};
let videos = [];

/* ---------- Reproductor de videos ---------- */
const rep = $("#reproductor");
function idYouTube(url) {
  const m = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : "";
}
function abrirVideo(v) {
  $("#rep-titulo").textContent = v.titulo;
  $("#rep-categoria").textContent = (v.categoria || "Video") + " · " + v.duracion;
  $("#rep-desc").textContent = v.desc;
  const yt = idYouTube(v.url);
  $("#rep-pantalla").innerHTML = yt
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${esc(yt)}?autoplay=1&rel=0" title="${esc(v.titulo)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
    : `<div class="rep-ejemplo">
        <span class="portada" aria-hidden="true"><svg viewBox="0 0 64 64">${ILUSTRACIONES[v.tema] || ""}</svg></span>
        <div class="rep-barra" aria-hidden="true"><span class="rep-play"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span><span class="rep-progreso"><i></i></span><span>00:00 / ${esc(v.duracion)}</span></div>
        <p class="rep-aviso">Video de ejemplo. Cuando Pamela cargue el link de YouTube, acá se reproduce el video real.</p>
      </div>`;
  if (rep.showModal) rep.showModal(); else rep.setAttribute("open", "");
}
function cerrarVideo() {
  $("#rep-pantalla").innerHTML = "";
  if (rep.close) rep.close(); else rep.removeAttribute("open");
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-video]");
  if (b) { const v = videos[Number(b.dataset.video)]; if (v) abrirVideo(v); }
});
if (rep) {
  $("#rep-cerrar").addEventListener("click", cerrarVideo);
  rep.addEventListener("click", e => { if (e.target === rep) cerrarVideo(); });
  rep.addEventListener("close", () => { $("#rep-pantalla").innerHTML = ""; });
}
window.Sitio = { mostrar, cargarContenido, encuentros: [], partes, detalle, esc };
(window.Datos ? window.Datos.listo.catch(() => {}) : Promise.resolve()).then(cargarContenido);

$$(".copiar").forEach(b => b.addEventListener("click", () => {
  const el = document.getElementById(b.dataset.copiar);
  const texto = el.textContent.trim();
  const listo = () => { b.textContent = "Copiado"; setTimeout(() => { b.textContent = "Copiar"; }, 1800); };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(texto).then(listo, () => seleccionar(el));
  } else seleccionar(el);
}));
function seleccionar(el) {
  const r = document.createRange(); r.selectNodeContents(el);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}

/* ---------- Formulario ---------- */
const form = $("#formulario");
const aviso = $("#aviso");
form.addEventListener("submit", e => {
  e.preventDefault();
  const nombre = $("#f-nombre"), email = $("#f-email");
  [nombre, email].forEach(i => i.removeAttribute("aria-invalid"));
  if (!nombre.value.trim()) {
    nombre.setAttribute("aria-invalid", "true"); nombre.focus();
    aviso.textContent = "Escribí tu nombre para que sepa a quién responder."; aviso.dataset.tipo = "error"; return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    email.setAttribute("aria-invalid", "true"); email.focus();
    aviso.textContent = "Revisá el email: tiene que tener la forma nombre@dominio.com."; aviso.dataset.tipo = "error"; return;
  }
  aviso.dataset.tipo = "ok";
  const nom = nombre.value.trim();
  const texto = [
    "Hola Pamela, soy " + nom + " (" + $("#f-profesion").value + ").",
    "Me interesa: " + $("#f-tema").value + ".",
    $("#f-mensaje").value.trim(),
    "Mi email: " + email.value.trim()
  ].filter(Boolean).join("\n");
  const wa = (contacto.whatsapp || "").replace(/\D/g, "");
  const asunto = "Consulta desde la web: " + $("#f-tema").value;
  const listo = $("#mensaje-listo");
  $("#mensaje-texto").textContent = texto;
  const aWa = $("#enviar-wa"), aMail = $("#enviar-mail");
  aWa.hidden = !wa;
  if (wa) aWa.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent(texto);
  aMail.hidden = !contacto.email;
  if (contacto.email) aMail.href = "mailto:" + contacto.email + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(texto);
  listo.hidden = false;
  aviso.textContent = "Listo, " + nom.split(" ")[0] + ". Elegí por dónde mandarlo.";
  listo.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
});

const copiarMsg = $("#copiar-mensaje");
if (copiarMsg) copiarMsg.addEventListener("click", () => {
  const el = $("#mensaje-texto");
  const ok = () => { copiarMsg.textContent = "Copiado"; setTimeout(() => { copiarMsg.textContent = "Copiar mensaje"; }, 1800); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(el.textContent).then(ok, () => seleccionar(el));
  else seleccionar(el);
});

const anio = $("#anio");
if (anio) anio.textContent = new Date().getFullYear();

})();
