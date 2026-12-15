/* Pamela Rosales · cuentas y datos
   Tres modos:
   - "firebase": hay configuración en js/firebase-config.js. Cuentas reales y contenido editable.
   - "demo": vista previa o ?demo en la dirección. Todo funciona, pero se guarda solo en este navegador.
   - "apagado": sin configuración. La página lee /data y no muestra cuentas. */
(function () {
"use strict";

const COLECCIONES = ["cursos", "encuentros", "videos"];
const cfg = window.FIREBASE_CONFIG || {};
const modo = cfg.apiKey ? "firebase"
  : (window.__DATA__ || /[?&]demo\b/.test(location.search)) ? "demo"
  : "apagado";

function leerJSON(nombre) {
  if (window.__DATA__ && window.__DATA__[nombre]) return Promise.resolve(structuredClone(window.__DATA__[nombre]));
  return fetch("data/" + nombre + ".json").then(r => { if (!r.ok) throw new Error(nombre); return r.json(); });
}
const conId = (lista, prefijo) => lista.map((x, i) => Object.assign({ id: x.id || prefijo + "-" + (i + 1) }, x));
function ordenar(col, lista) {
  if (col === "encuentros") return lista.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  return lista.sort((a, b) => (Number(a.orden) || 999) - (Number(b.orden) || 999));
}

let usuario = null;
const oyentes = [];
function avisarUsuario(u) { usuario = u; oyentes.forEach(f => f(u)); }

/* ---------- Modo apagado ---------- */
const apagado = {
  listar: col => leerJSON(col).then(l => col === "contacto" ? l : ordenar(col, conId(l, col))),
};

/* ---------- Modo demo (solo este navegador) ---------- */
function crearDemo() {
  const CLAVE = "pr-demo-v1";
  let db = null;
  try { db = JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) {}
  const guardarLocal = () => { try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch (e) {} };
  const semilla = () => Promise.all(["cursos", "encuentros", "videos", "contacto"].map(leerJSON)).then(([c, e, v, k]) => {
    db = {
      cursos: conId(c, "curso"), encuentros: conId(e, "encuentro"), videos: conId(v, "video"), contacto: k,
      usuarios: [
        { uid: "demo-admin", nombre: "Pamela Rosales", email: "pamela@ejemplo.com", rol: "admin", profesion: "Psicopedagoga/o", intereses: [], alta: "2026-11-01" },
        { uid: "demo-interesado", nombre: "Laura Gómez", email: "laura@ejemplo.com", rol: "interesado", profesion: "Docente", intereses: ["Cursos", "Encuentros abiertos"], novedades: true, alta: "2026-11-20" },
        { uid: "demo-3", nombre: "Martín Sosa", email: "martin@ejemplo.com", rol: "interesado", profesion: "Psicóloga/o", intereses: ["Supervisión"], novedades: false, alta: "2026-11-24" },
        { uid: "demo-4", nombre: "Carla Ibáñez", email: "carla@ejemplo.com", rol: "interesado", profesion: "Psicopedagoga/o", intereses: ["Clases", "Cursos"], novedades: true, alta: "2026-11-26" }
      ],
      reservas: [
        { id: "demo-3_encuentro-1", uid: "demo-3", nombre: "Martín Sosa", email: "martin@ejemplo.com", encuentroId: "encuentro-1", titulo: e[0] && e[0].titulo, fecha: e[0] && e[0].fecha },
        { id: "demo-4_encuentro-1", uid: "demo-4", nombre: "Carla Ibáñez", email: "carla@ejemplo.com", encuentroId: "encuentro-1", titulo: e[0] && e[0].titulo, fecha: e[0] && e[0].fecha }
      ],
      sesion: null
    };
    guardarLocal();
  });
  const listo = (db ? Promise.resolve() : semilla()).then(() => {
    const u = db.sesion && db.usuarios.find(x => x.uid === db.sesion);
    avisarUsuario(u ? Object.assign({}, u) : null);
  });
  const soloAdmin = () => { if (!usuario || usuario.rol !== "admin") throw new Error("Solo administración puede hacer esto."); };
  return {
    listo,
    listar: col => listo.then(() => col === "contacto" ? Object.assign({}, db.contacto) : ordenar(col, db[col].map(x => Object.assign({}, x)))),
    guardar: (col, id, datos) => listo.then(() => {
      soloAdmin();
      if (col === "contacto") { db.contacto = datos; guardarLocal(); return "contacto"; }
      if (id) { const i = db[col].findIndex(x => x.id === id); db[col][i] = Object.assign({ id }, datos); }
      else { id = col + "-" + Date.now().toString(36); db[col].push(Object.assign({ id }, datos)); }
      guardarLocal(); return id;
    }),
    borrar: (col, id) => listo.then(() => { soloAdmin(); db[col] = db[col].filter(x => x.id !== id); guardarLocal(); }),
    entrarDemo: rol => listo.then(() => {
      db.sesion = rol === "admin" ? "demo-admin" : "demo-interesado"; guardarLocal();
      avisarUsuario(Object.assign({}, db.usuarios.find(x => x.uid === db.sesion)));
    }),
    salir: () => listo.then(() => { db.sesion = null; guardarLocal(); avisarUsuario(null); }),
    guardarPerfil: datos => listo.then(() => {
      const u = db.usuarios.find(x => x.uid === usuario.uid);
      Object.assign(u, datos, { rol: u.rol }); guardarLocal(); avisarUsuario(Object.assign({}, u));
    }),
    reservar: enc => listo.then(() => {
      const id = usuario.uid + "_" + enc.id;
      if (!db.reservas.some(r => r.id === id)) db.reservas.push({ id, uid: usuario.uid, nombre: usuario.nombre, email: usuario.email, encuentroId: enc.id, titulo: enc.titulo, fecha: enc.fecha });
      guardarLocal();
    }),
    cancelarReserva: id => listo.then(() => { db.reservas = db.reservas.filter(r => r.id !== id); guardarLocal(); }),
    misReservas: () => listo.then(() => db.reservas.filter(r => usuario && r.uid === usuario.uid)),
    listarUsuarios: () => listo.then(() => { soloAdmin(); return db.usuarios.map(x => Object.assign({}, x)); }),
    listarReservas: () => listo.then(() => { soloAdmin(); return db.reservas.slice(); }),
    cambiarRol: (uid, rol) => listo.then(() => { soloAdmin(); db.usuarios.find(x => x.uid === uid).rol = rol; guardarLocal(); }),
    reiniciarDemo: () => { try { localStorage.removeItem(CLAVE); } catch (e) {} location.reload(); }
  };
}

/* ---------- Modo Firebase ---------- */
function crearFirebase() {
  const V = "https://www.gstatic.com/firebasejs/10.12.2/";
  let F = null, auth = null, db = null;
  const listo = Promise.all([import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")])
    .then(([app, a, f]) => {
      F = Object.assign({}, app, a, f);
      const inst = F.initializeApp(cfg);
      auth = F.getAuth(inst); db = F.getFirestore(inst);
      return new Promise(res => {
        F.onAuthStateChanged(auth, async u => {
          if (!u) { avisarUsuario(null); return res(); }
          const ref = F.doc(db, "usuarios", u.uid);
          let snap = await F.getDoc(ref);
          if (!snap.exists()) {
            await F.setDoc(ref, { nombre: u.displayName || (u.email || "").split("@")[0], email: u.email, rol: "interesado", profesion: "", intereses: [], novedades: true, alta: new Date().toISOString().slice(0, 10) });
            snap = await F.getDoc(ref);
          }
          avisarUsuario(Object.assign({ uid: u.uid }, snap.data()));
          res();
        });
      });
    });
  const docs = snap => snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
  const limpiar = o => { const r = {}; Object.keys(o).forEach(k => { if (k !== "id" && o[k] !== undefined) r[k] = o[k]; }); return r; };
  return {
    listo,
    listar: col => listo.then(async () => {
      if (col === "contacto") {
        const s = await F.getDoc(F.doc(db, "ajustes", "contacto"));
        return s.exists() ? s.data() : leerJSON("contacto");
      }
      const l = docs(await F.getDocs(F.collection(db, col)));
      return l.length ? ordenar(col, l) : apagado.listar(col);
    }),
    guardar: (col, id, datos) => listo.then(async () => {
      if (col === "contacto") { await F.setDoc(F.doc(db, "ajustes", "contacto"), limpiar(datos)); return "contacto"; }
      if (id) { await F.setDoc(F.doc(db, col, id), limpiar(datos)); return id; }
      return (await F.addDoc(F.collection(db, col), limpiar(datos))).id;
    }),
    borrar: (col, id) => listo.then(() => F.deleteDoc(F.doc(db, col, id))),
    entrarGoogle: () => listo.then(() => F.signInWithPopup(auth, new F.GoogleAuthProvider())),
    entrarEmail: (email, clave) => listo.then(() => F.signInWithEmailAndPassword(auth, email, clave)),
    registrarEmail: (nombre, email, clave) => listo.then(async () => {
      const c = await F.createUserWithEmailAndPassword(auth, email, clave);
      await F.updateProfile(c.user, { displayName: nombre });
    }),
    recuperarClave: email => listo.then(() => F.sendPasswordResetEmail(auth, email)),
    salir: () => listo.then(() => F.signOut(auth)),
    guardarPerfil: datos => listo.then(async () => {
      await F.updateDoc(F.doc(db, "usuarios", usuario.uid), datos);
      avisarUsuario(Object.assign({}, usuario, datos));
    }),
    reservar: enc => listo.then(() => F.setDoc(F.doc(db, "reservas", usuario.uid + "_" + enc.id),
      { uid: usuario.uid, nombre: usuario.nombre, email: usuario.email, encuentroId: enc.id, titulo: enc.titulo, fecha: enc.fecha })),
    cancelarReserva: id => listo.then(() => F.deleteDoc(F.doc(db, "reservas", id))),
    misReservas: () => listo.then(async () => docs(await F.getDocs(F.query(F.collection(db, "reservas"), F.where("uid", "==", usuario.uid))))),
    listarUsuarios: () => listo.then(async () => (await F.getDocs(F.collection(db, "usuarios"))).docs.map(d => Object.assign({ uid: d.id }, d.data()))),
    listarReservas: () => listo.then(async () => docs(await F.getDocs(F.collection(db, "reservas")))),
    cambiarRol: (uid, rol) => listo.then(() => F.updateDoc(F.doc(db, "usuarios", uid), { rol }))
  };
}

const Datos = modo === "firebase" ? crearFirebase() : modo === "demo" ? crearDemo() : Object.assign({ listo: Promise.resolve() }, apagado);
Datos.modo = modo;
Datos.usuario = () => usuario;
Datos.alCambiarUsuario = f => { oyentes.push(f); };
window.Datos = Datos;
})();
