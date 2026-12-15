/* Pamela Rosales · pantallas de cuenta y administración */
(function () {
"use strict";

const D = window.Datos, S = window.Sitio;
if (!D || !S || D.modo === "apagado") return;

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = S.esc;
const PROFESIONES = ["Psicopedagoga/o", "Psicóloga/o", "Docente", "Institución", "Otra"];
const INTERESES = ["Clases", "Cursos", "Supervisión", "Encuentros abiertos"];

const enlaceCuenta = $("#enlace-cuenta"), enlacePanel = $("#enlace-panel");
enlaceCuenta.hidden = false;

const mensajeError = e => {
  const c = (e && e.code) || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "El email o la contraseña no coinciden. Revisalos o creá una cuenta nueva.";
  if (c.includes("email-already-in-use")) return "Ya hay una cuenta con ese email. Entrá con tu contraseña.";
  if (c.includes("weak-password")) return "La contraseña tiene que tener al menos 6 caracteres.";
  if (c.includes("invalid-email")) return "Revisá el email: tiene que tener la forma nombre@dominio.com.";
  if (c.includes("popup-closed")) return "Se cerró la ventana de Google antes de terminar. Probá de nuevo.";
  if (c.includes("permission-denied")) return "Tu cuenta no tiene permiso para hacer esto.";
  return (e && e.message) || "Algo no funcionó. Probá de nuevo en un momento.";
};
function avisar(el, texto, tipo) { el.textContent = texto; el.dataset.tipo = tipo || "ok"; }

/* ================= CUENTA ================= */
const cuerpo = $("#cuenta-cuerpo");
let pendiente = null; // encuentro a reservar después de entrar

function pintarCuenta() {
  const u = D.usuario();
  enlaceCuenta.textContent = u ? "Mi cuenta" : "Ingresar";
  enlacePanel.hidden = !(u && u.rol === "admin");
  $("#cuenta-titulo").textContent = u ? "Hola, " + (u.nombre || "").split(" ")[0] : "Tu cuenta";
  $("#cuenta-bajada").hidden = !!u;
  u ? pintarPerfil(u) : pintarIngreso();
  marcarReservas();
}

function pintarIngreso() {
  if (D.modo === "demo") {
    cuerpo.innerHTML = `
      <div class="ingreso">
        <p class="nota-demo">Vista previa: las cuentas funcionan, pero lo que cambies se guarda solo en este navegador. Elegí con qué cuenta probar.</p>
        <div class="acciones">
          <button class="boton claro" type="button" data-demo="interesado">Entrar como interesada</button>
          <button class="boton borde" type="button" data-demo="admin">Entrar como Pamela (administración)</button>
        </div>
        <p class="aviso" id="aviso-cuenta" role="status">${pendiente ? "Entrá para reservar tu lugar." : ""}</p>
      </div>`;
    $$("[data-demo]", cuerpo).forEach(b => b.addEventListener("click", () => D.entrarDemo(b.dataset.demo)));
    return;
  }
  cuerpo.innerHTML = `
    <div class="ingreso">
      <button class="boton claro google" type="button" id="con-google">Entrar con Google</button>
      <p class="o">o con tu email</p>
      <div class="pestanas" role="tablist">
        <button type="button" role="tab" aria-selected="true" data-p="entrar">Ya tengo cuenta</button>
        <button type="button" role="tab" aria-selected="false" data-p="crear">Crear cuenta</button>
      </div>
      <form id="form-ingreso" novalidate>
        <label class="solo-crear" hidden>Nombre y apellido<input id="i-nombre" autocomplete="name"></label>
        <label>Email<input id="i-email" type="email" autocomplete="email"></label>
        <label>Contraseña<input id="i-clave" type="password" autocomplete="current-password"></label>
        <div class="acciones">
          <button class="boton claro" type="submit" id="i-enviar">Entrar</button>
          <button class="enlace solo-entrar" type="button" id="i-olvide">Olvidé mi contraseña</button>
        </div>
        <p class="aviso" id="aviso-cuenta" role="status">${pendiente ? "Entrá o creá tu cuenta para reservar tu lugar." : ""}</p>
      </form>
    </div>`;
  let creando = false;
  const aviso = $("#aviso-cuenta");
  $$(".pestanas button", cuerpo).forEach(b => b.addEventListener("click", () => {
    creando = b.dataset.p === "crear";
    $$(".pestanas button", cuerpo).forEach(x => x.setAttribute("aria-selected", String(x === b)));
    $$(".solo-crear", cuerpo).forEach(x => { x.hidden = !creando; });
    $$(".solo-entrar", cuerpo).forEach(x => { x.hidden = creando; });
    $("#i-enviar").textContent = creando ? "Crear cuenta" : "Entrar";
    $("#i-clave").autocomplete = creando ? "new-password" : "current-password";
  }));
  $("#con-google").addEventListener("click", () => D.entrarGoogle().catch(e => avisar(aviso, mensajeError(e), "error")));
  $("#i-olvide").addEventListener("click", () => {
    const email = $("#i-email").value.trim();
    if (!email) return avisar(aviso, "Escribí tu email y te mandamos un enlace para cambiar la contraseña.", "error");
    D.recuperarClave(email).then(() => avisar(aviso, "Listo. Revisá tu correo para cambiar la contraseña."), e => avisar(aviso, mensajeError(e), "error"));
  });
  $("#form-ingreso").addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#i-email").value.trim(), clave = $("#i-clave").value, nombre = $("#i-nombre").value.trim();
    if (creando && !nombre) return avisar(aviso, "Escribí tu nombre para crear la cuenta.", "error");
    avisar(aviso, creando ? "Creando tu cuenta..." : "Entrando...");
    (creando ? D.registrarEmail(nombre, email, clave) : D.entrarEmail(email, clave)).catch(err => avisar(aviso, mensajeError(err), "error"));
  });
}

function pintarPerfil(u) {
  const marcado = v => (u.intereses || []).includes(v) ? " checked" : "";
  cuerpo.innerHTML = `
    <form id="form-perfil" novalidate>
      <h2>Tus datos</h2>
      <div class="par">
        <label>Nombre y apellido<input id="p-nombre" value="${esc(u.nombre || "")}" autocomplete="name"></label>
        <label>Profesión<select id="p-profesion"><option value="">Elegí una opción</option>${PROFESIONES.map(p => `<option${p === u.profesion ? " selected" : ""}>${p}</option>`).join("")}</select></label>
      </div>
      <fieldset>
        <legend>Me interesa</legend>
        <div class="casillas">${INTERESES.map(i => `<label class="casilla"><input type="checkbox" value="${i}"${marcado(i)}>${i}</label>`).join("")}</div>
      </fieldset>
      <label class="casilla"><input type="checkbox" id="p-novedades"${u.novedades ? " checked" : ""}>Avisame cuando abran inscripciones o haya encuentros nuevos</label>
      <div class="acciones">
        <button class="boton claro" type="submit">Guardar cambios</button>
        ${u.rol === "admin" ? '<a class="enlace" href="#panel">Abrir administración</a>' : ""}
        <button class="enlace" type="button" id="salir">Salir</button>
      </div>
      <p class="aviso" id="aviso-perfil" role="status"></p>
    </form>
    <div class="mis-reservas">
      <h2>Tus reservas</h2>
      <ol id="mis-reservas"><li class="vacio">Cargando...</li></ol>
      <a class="enlace" href="#reuniones">Ver próximos encuentros</a>
    </div>`;
  $("#salir").addEventListener("click", () => D.salir());
  $("#form-perfil").addEventListener("submit", e => {
    e.preventDefault();
    const aviso = $("#aviso-perfil");
    const datos = {
      nombre: $("#p-nombre").value.trim(),
      profesion: $("#p-profesion").value,
      intereses: $$(".casillas input:checked", cuerpo).map(x => x.value),
      novedades: $("#p-novedades").checked
    };
    if (!datos.nombre) return avisar(aviso, "Escribí tu nombre.", "error");
    D.guardarPerfil(datos).then(() => avisar($("#aviso-perfil"), "Guardado."), err => avisar(aviso, mensajeError(err), "error"));
  });
  pintarMisReservas();
}

function pintarMisReservas() {
  const ol = $("#mis-reservas");
  if (!ol) return;
  D.misReservas().then(rs => {
    rs.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    ol.innerHTML = rs.length ? rs.map(r => {
      const p = S.partes(r.fecha);
      return `<li><span class="dia"><b>${esc(p.dia)}</b><small>${esc(p.mes)}</small></span><span><strong>${esc(r.titulo)}</strong><button class="enlace" type="button" data-cancelar="${esc(r.id)}">Cancelar reserva</button></span></li>`;
    }).join("") : `<li class="vacio">Todavía no reservaste lugar en ningún encuentro.</li>`;
    $$("[data-cancelar]", ol).forEach(b => b.addEventListener("click", () => D.cancelarReserva(b.dataset.cancelar).then(() => { pintarMisReservas(); marcarReservas(); })));
  }).catch(e => { ol.innerHTML = `<li class="vacio">${esc(mensajeError(e))}</li>`; });
}

/* Botones de reserva en el inicio y en la agenda */
let reservados = new Set();
function marcarReservas() {
  const u = D.usuario();
  const listo = u ? D.misReservas().then(rs => new Set(rs.map(r => r.encuentroId))) : Promise.resolve(new Set());
  listo.then(set => {
    reservados = set;
    const prox = $("#proximo"), boton = prox && $(".boton", prox);
    if (boton) {
      const ya = reservados.has(prox.dataset.encuentro);
      boton.textContent = ya ? "Ya tenés tu lugar" : "Reservar mi lugar";
      boton.setAttribute("data-reservar", prox.dataset.encuentro || "");
      boton.classList.toggle("hecho", ya);
    }
    $$("#agenda li[data-encuentro]").forEach(li => {
      let b = $("button[data-reservar]", li);
      if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "enlace reservar"; b.dataset.reservar = li.dataset.encuentro; li.lastElementChild.appendChild(b); }
      b.textContent = reservados.has(li.dataset.encuentro) ? "Ya tenés tu lugar" : "Reservar lugar";
    });
  }).catch(() => {});
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-reservar]");
  if (!b || !b.dataset.reservar) return;
  e.preventDefault(); e.stopPropagation();
  const enc = S.encuentros.find(x => x.id === b.dataset.reservar);
  if (!enc) return;
  if (!D.usuario()) { pendiente = enc; pintarCuenta(); S.mostrar("cuenta"); return; }
  if (reservados.has(enc.id)) { S.mostrar("cuenta"); return; }
  D.reservar(enc).then(marcarReservas).catch(err => { b.textContent = mensajeError(err); });
}, true);
document.addEventListener("encuentros-listos", marcarReservas);

D.alCambiarUsuario(u => {
  pintarCuenta();
  if (u && pendiente) {
    const enc = pendiente; pendiente = null;
    D.reservar(enc).then(() => { pintarMisReservas(); marcarReservas(); });
  }
  if (!u && !$("#panel").hidden) S.mostrar("cuenta");
  pintarPanel();
});
pintarCuenta();

/* ================= ADMINISTRACIÓN ================= */
const panel = $("#panel-cuerpo");
const TEMAS = { evaluacion: "Evaluación", lectoescritura: "Lectoescritura", ejecutivas: "Funciones ejecutivas", juego: "Juego", supervision: "Supervisión", familias: "Familias y escuelas" };
const ESQUEMAS = {
  encuentros: {
    nombre: "Encuentros", uno: "encuentro",
    campos: [
      { k: "titulo", l: "Título", req: true },
      { k: "fecha", l: "Fecha", t: "date", req: true },
      { k: "hora", l: "Hora", ph: "19 h" },
      { k: "modalidad", l: "Modalidad", op: ["Online", "Presencial"] },
      { k: "lugar", l: "Lugar, si es presencial", ph: "Ciudad" },
      { k: "costo", l: "Costo o cupo", ph: "Gratuito" }
    ],
    resumen: x => `${S.partes(x.fecha).dia} ${S.partes(x.fecha).mes}. ${x.modalidad || ""}`
  },
  cursos: {
    nombre: "Cursos", uno: "curso",
    campos: [
      { k: "titulo", l: "Título", req: true },
      { k: "desc", l: "Descripción corta", t: "textarea" },
      { k: "tema", l: "Dibujo", op: Object.keys(TEMAS), etiquetas: TEMAS },
      { k: "nivel", l: "Nivel", op: ["Inicial", "Intermedio", "Avanzado"] },
      { k: "semanas", l: "Semanas", t: "number" },
      { k: "modalidad", l: "Modalidad", ph: "Online" },
      { k: "inicio", l: "Inicio", ph: "Marzo 2027" },
      { k: "precio", l: "Precio (dejalo vacío si todavía no hay inscripción)", ph: "$ 45.000" },
      { k: "linkPago", l: "Link de pago (Mercado Pago u otro)", t: "url" },
      { k: "orden", l: "Orden en la lista", t: "number" }
    ],
    resumen: x => `${x.nivel || ""}. ${x.semanas ? x.semanas + " semanas" : ""}. ${x.inicio || ""}`
  },
  videos: {
    nombre: "Videos", uno: "video",
    ayuda: "Subí el video a YouTube (puede ser no listado) y pegá acá el link.",
    campos: [
      { k: "titulo", l: "Título", req: true },
      { k: "desc", l: "Descripción corta", t: "textarea" },
      { k: "url", l: "Link de YouTube", t: "url", ph: "https://youtu.be/..." }, { k: "categoria", l: "Categoría", ph: "Evaluación" },
      { k: "duracion", l: "Duración", ph: "12:30" },
      { k: "orden", l: "Orden en la lista", t: "number" }
    ],
    resumen: x => x.url ? "Publicado" : "Sin link todavía"
  }
};
let pestana = "encuentros";

function pintarPanel() {
  const u = D.usuario();
  if (!u || u.rol !== "admin") {
    panel.innerHTML = `<p class="vacio">Esta sección es solo para administración. <a class="enlace" href="#cuenta">Entrar con tu cuenta</a></p>`;
    return;
  }
  const tabs = [["encuentros", "Encuentros"], ["cursos", "Cursos"], ["videos", "Videos"], ["contacto", "Contacto"], ["personas", "Interesados"]];
  panel.innerHTML = `
    ${D.modo === "demo" ? '<p class="nota-demo">Vista previa: los cambios se guardan solo en este navegador. <button class="enlace" type="button" id="reiniciar-demo">Volver a los datos de ejemplo</button></p>' : ""}
    <div class="pestanas" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === pestana}" data-tab="${k}">${l}</button>`).join("")}</div>
    <div id="panel-contenido"></div>`;
  $$("[data-tab]", panel).forEach(b => b.addEventListener("click", () => { pestana = b.dataset.tab; pintarPanel(); }));
  const r = $("#reiniciar-demo"); if (r) r.addEventListener("click", () => D.reiniciarDemo());
  const cont = $("#panel-contenido");
  if (ESQUEMAS[pestana]) pintarColeccion(cont, pestana);
  else if (pestana === "contacto") pintarContacto(cont);
  else pintarPersonas(cont);
}

function campoHTML(c, v) {
  const val = v == null ? "" : v;
  const id = "e-" + c.k;
  if (c.op) return `<label>${c.l}<select id="${id}">${c.op.map(o => `<option value="${esc(o)}"${String(o) === String(val) ? " selected" : ""}>${esc(c.etiquetas ? c.etiquetas[o] : o)}</option>`).join("")}</select></label>`;
  if (c.t === "textarea") return `<label>${c.l}<textarea id="${id}" rows="3">${esc(val)}</textarea></label>`;
  return `<label>${c.l}<input id="${id}" type="${c.t || "text"}" value="${esc(val)}"${c.ph ? ` placeholder="${esc(c.ph)}"` : ""}></label>`;
}

function pintarColeccion(cont, col) {
  const E = ESQUEMAS[col];
  cont.innerHTML = `<div class="admin-cabeza"><h2>${E.nombre}</h2><button class="boton" type="button" id="agregar">Agregar ${E.uno}</button></div>
    ${E.ayuda ? `<p class="ayuda">${E.ayuda}</p>` : ""}
    <div id="editor"></div><ul class="admin-lista" id="admin-lista"><li class="vacio">Cargando...</li></ul>`;
  const lista = $("#admin-lista"), editor = $("#editor");
  const abrir = item => {
    editor.innerHTML = `<form class="editor" novalidate>
      <h3>${item ? "Editar " + E.uno : "Nuevo " + E.uno}</h3>
      <div class="campos">${E.campos.map(c => campoHTML(c, item ? item[c.k] : "")).join("")}</div>
      <div class="acciones"><button class="boton" type="submit">Guardar</button><button class="enlace" type="button" id="cancelar">Cancelar</button></div>
      <p class="aviso" role="status"></p></form>`;
    const f = $("form", editor), aviso = $(".aviso", f);
    $("#cancelar").addEventListener("click", () => { editor.innerHTML = ""; });
    f.addEventListener("submit", e => {
      e.preventDefault();
      const datos = {};
      for (const c of E.campos) {
        let v = $("#e-" + c.k).value.trim();
        if (c.req && !v) return avisar(aviso, "Falta completar: " + c.l + ".", "error");
        if (c.t === "number") v = v === "" ? null : Number(v);
        datos[c.k] = v === "" ? null : v;
      }
      avisar(aviso, "Guardando...");
      D.guardar(col, item && item.id, datos).then(() => { editor.innerHTML = ""; cargar(); S.cargarContenido(); },
        err => avisar(aviso, mensajeError(err), "error"));
    });
    $("input, textarea", f).focus();
    editor.scrollIntoView({ block: "nearest" });
  };
  $("#agregar").addEventListener("click", () => abrir(null));
  function cargar() {
    D.listar(col).then(items => {
      lista.innerHTML = items.length ? items.map(x => `<li>
        <div><strong>${esc(x.titulo)}</strong><small>${esc(E.resumen(x))}</small></div>
        <div class="admin-acciones"><button class="enlace" type="button" data-editar="${esc(x.id)}">Editar</button><button class="enlace peligro" type="button" data-borrar="${esc(x.id)}">Borrar</button></div>
      </li>`).join("") : `<li class="vacio">No hay ${E.nombre.toLowerCase()} cargados.</li>`;
      $$("[data-editar]", lista).forEach(b => b.addEventListener("click", () => abrir(items.find(x => x.id === b.dataset.editar))));
      $$("[data-borrar]", lista).forEach(b => b.addEventListener("click", () => {
        if (b.dataset.confirmar !== "1") { b.dataset.confirmar = "1"; b.textContent = "Tocá de nuevo para borrar"; return; }
        D.borrar(col, b.dataset.borrar).then(() => { cargar(); S.cargarContenido(); }, err => { b.textContent = mensajeError(err); });
      }));
    }).catch(e => { lista.innerHTML = `<li class="vacio">${esc(mensajeError(e))}</li>`; });
  }
  cargar();
}

function pintarContacto(cont) {
  D.listar("contacto").then(c => {
    cont.innerHTML = `<form class="editor" novalidate>
      <h2>Datos de contacto</h2>
      <div class="campos">
        <label>Email<input id="k-email" type="email" value="${esc(c.email || "")}"></label>
        <label>WhatsApp<input id="k-whatsapp" value="${esc(c.whatsapp || "")}" placeholder="+54 9 11 0000 0000"></label>
        <label>Instagram<input id="k-instagram" value="${esc(c.instagram || "")}" placeholder="@usuario"></label>
        <label>Link de la sala para encuentros en vivo<input id="k-sala" type="url" value="${esc(c.sala || "")}" placeholder="https://meet.google.com/..."></label>
      </div>
      <div class="acciones"><button class="boton" type="submit">Guardar</button></div>
      <p class="aviso" role="status"></p></form>`;
    const f = $("form", cont), aviso = $(".aviso", f);
    f.addEventListener("submit", e => {
      e.preventDefault();
      D.guardar("contacto", "contacto", { email: $("#k-email").value.trim(), whatsapp: $("#k-whatsapp").value.trim(), instagram: $("#k-instagram").value.trim(), sala: $("#k-sala").value.trim() })
        .then(() => { avisar(aviso, "Guardado."); S.cargarContenido(); }, err => avisar(aviso, mensajeError(err), "error"));
    });
  });
}

function pintarPersonas(cont) {
  cont.innerHTML = `<div class="admin-cabeza"><h2>Interesados</h2><button class="boton borde-oscuro" type="button" id="copiar-emails">Copiar emails para novedades</button></div><div id="personas"><p class="vacio">Cargando...</p></div>`;
  Promise.all([D.listarUsuarios(), D.listarReservas()]).then(([us, rs]) => {
    const yo = D.usuario().uid;
    us.sort((a, b) => String(b.alta || "").localeCompare(String(a.alta || "")));
    const porEnc = {};
    rs.forEach(r => { (porEnc[r.encuentroId] = porEnc[r.encuentroId] || { titulo: r.titulo, fecha: r.fecha, gente: [] }).gente.push(r); });
    $("#personas").innerHTML = `
      <div class="tabla-envoltura"><table class="tabla">
        <thead><tr><th>Nombre</th><th>Email</th><th>Profesión</th><th>Le interesa</th><th>Novedades</th><th>Acceso</th></tr></thead>
        <tbody>${us.map(u => `<tr>
          <td>${esc(u.nombre)}</td><td>${esc(u.email)}</td><td>${esc(u.profesion || "")}</td>
          <td>${esc((u.intereses || []).join(", "))}</td><td>${u.novedades ? "Sí" : "No"}</td>
          <td>${u.uid === yo ? "Administración (vos)" : `<button class="enlace" type="button" data-rol="${esc(u.uid)}" data-nuevo="${u.rol === "admin" ? "interesado" : "admin"}">${u.rol === "admin" ? "Quitar administración" : "Dar administración"}</button>`}</td>
        </tr>`).join("")}</tbody>
      </table></div>
      <h3>Reservas por encuentro</h3>
      ${Object.keys(porEnc).length ? Object.values(porEnc).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))).map(g => `
        <div class="reserva-grupo"><p><strong>${esc(g.titulo)}</strong> <small>${g.gente.length} ${g.gente.length === 1 ? "persona" : "personas"}</small></p>
        <p>${g.gente.map(r => esc(r.nombre) + " (" + esc(r.email) + ")").join(", ")}</p></div>`).join("") : '<p class="vacio">Todavía no hay reservas.</p>'}`;
    $$("[data-rol]", cont).forEach(b => b.addEventListener("click", () => {
      if (b.dataset.confirmar !== "1") { b.dataset.confirmar = "1"; b.textContent = b.dataset.nuevo === "admin" ? "Tocá de nuevo para dar acceso" : "Tocá de nuevo para quitar acceso"; return; }
      D.cambiarRol(b.dataset.rol, b.dataset.nuevo).then(() => pintarPersonas(cont), err => { b.textContent = mensajeError(err); });
    }));
    $("#copiar-emails").addEventListener("click", e => {
      const lista = us.filter(u => u.novedades && u.rol !== "admin").map(u => u.email).join(", ");
      const b = e.currentTarget;
      (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(lista) : Promise.reject())
        .then(() => { b.textContent = "Emails copiados"; }, () => { b.textContent = lista || "Nadie pidió novedades todavía"; });
    });
  }).catch(e => { $("#personas").innerHTML = `<p class="vacio">${esc(mensajeError(e))}</p>`; });
}

pintarPanel();
})();
