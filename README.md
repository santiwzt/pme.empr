# Pamela Rosales · sitio web

Sitio estático para Pamela Rosales: clases, cursos, reuniones, videos y contacto para psicopedagogas, psicólogos y docentes. No necesita build ni dependencias.

## Estructura

```
index.html          Estructura de la página
css/styles.css      Estilos (colores, tipografías, diseño)
js/main.js          Navegación por pantallas, carga de datos y formulario de contacto
js/datos.js         Cuentas y datos (Firebase, modo prueba o apagado)
js/cuenta.js        Pantallas "Mi cuenta" y "Administración"
js/firebase-config.js  Configuración de Firebase (vacía = cuentas apagadas)
firestore.rules     Reglas de seguridad para Firestore
data/cursos.json    Lista de cursos
data/encuentros.json Próximos encuentros (el primero aparece en el inicio)
data/videos.json    Videos (el primero va destacado)
data/contacto.json  Email, WhatsApp e Instagram
img/pamela-mar.jpg  Foto de Pamela (se muestra en tonos de mar dentro del arco)
logo/               Logo e ícono, versión clara y oscura (SVG)
```

## Editar contenido

Casi todo se cambia desde `data/*.json`, sin tocar el HTML.

- **Cursos:** `tema` elige la ilustración (evaluacion, lectoescritura, ejecutivas, juego, supervision, familias). Para habilitar pagos más adelante, completar `precio` (por ejemplo `"$25.000"`) y `linkPago` (link de Mercado Pago, Stripe, etc.) y aparece el botón "Inscribirme".
- **Videos:** poner en `url` el link de YouTube o Instagram de cada video.
- **Encuentros:** `fecha` en formato `AAAA-MM-DD`. Las fechas pasadas se ocultan solas; si no queda ninguna, la página muestra "Estoy armando las próximas fechas".
- **Contacto:** el formulario arma el mensaje y lo manda por WhatsApp o email usando los datos de `data/contacto.json`. Hoy esos datos son de ejemplo: hay que poner los reales.
- Los textos de ejemplo en el HTML están marcados con la clase `ph` (se ven resaltados).

## Verlo en tu compu

Los datos se cargan con `fetch`, así que hay que abrirlo con un servidor local (abrir `index.html` con doble clic no carga los cursos):

```
npm start
# o bien
python3 -m http.server
```

## Publicar gratis

Cualquier hosting estático sirve, sin build: Vercel, Netlify o Cloudflare Pages (gratis, aceptan repos privados) o GitHub Pages (gratis con repo público). Para usar un dominio propio después, se sube la misma carpeta.

## Cuentas (opcional, gratis con Firebase)

Mientras `js/firebase-config.js` esté vacío, la página funciona sin cuentas. Para activarlas:

1. Entrá a console.firebase.google.com con la cuenta de Google de Pamela y creá un proyecto (plan Spark, gratis).
2. En **Authentication**, activá los métodos **Google** y **Correo electrónico/contraseña**. En **Configuración > Dominios autorizados**, agregá el dominio donde está publicada la página.
3. En **Firestore Database**, creá la base y pegá el contenido de `firestore.rules` en la pestaña **Reglas**.
4. En **Configuración del proyecto > Tus apps**, agregá una app web y copiá `apiKey`, `authDomain`, `projectId` y `appId` en `js/firebase-config.js`.
5. Publicá, entrá a la página con la cuenta de Pamela y después, en Firestore, abrí `usuarios` > su documento y cambiá `rol` a `admin`. Desde ahí ya puede dar administración a otras personas desde el panel.

Para probar todo sin Firebase, abrí la página con `?demo` al final de la dirección: funciona igual, pero guarda solo en ese navegador.
