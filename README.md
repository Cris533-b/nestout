# Nestout

**Independízate con un plan.** Cuartos, roomies, muebles y una comunidad solo para estudiantes verificados en México.

Esta es la primera versión del sitio. Funciona completa en el navegador y se puede publicar gratis en GitHub Pages, sin instalar nada.

## Qué incluye

| Sección | Qué hace |
|---|---|
| Inicio | Presentación, buscador por escuela y presupuesto, módulos, verificación y comunidad |
| Cuartos | Lista con filtros (escuela, precio, tipo, amueblado, sin aval, verificado) y página de detalle con reseñas |
| Roomies | Test de convivencia y matches ordenados por % de compatibilidad |
| Muebles | Compraventa entre estudiantes por categoría y publicación de muebles propios |
| Comunidad | Publicaciones, likes, comentarios, temas y botón de reportar |
| Mi plan | Checklist para mudarte (guarda tu avance) y calculadora "¿Me alcanza para vivir solo?" |
| Mensajes | Chat con arrendadores, roomies y vendedores |
| Verifícate | Registro en 3 pasos: datos, correo institucional o credencial + selfie, y código |
| Perfil | Insignia, permisos según tu edad, cuartos guardados, cerrar sesión y borrar datos |
| Aliados | Página para arrendadores, escuelas, mueblerías, marcas, pólizas y empleo (el modelo de negocio) |
| Aviso de privacidad | Borrador para que lo revise un abogado |

### Reglas para menores de 18

Los usuarios de prepa menores de edad pueden leer, publicar y comentar en la comunidad, y usar Mi plan y ver cuartos. **No** tienen mensajes privados, roomies ni compraventa. Esas funciones se activan solas al cumplir 18, según la fecha de nacimiento.

## Importante: esto es una versión demo

- Los cuartos, roomies, muebles y publicaciones son **datos de ejemplo** (`js/data.js`).
- Todo lo que hace el usuario se guarda **solo en su navegador** (localStorage). Otra persona no ve lo que tú publicas.
- El código de verificación aparece en pantalla, porque aún no hay servidor que mande correos.
- Las fotos de la credencial no se suben a ningún lado.
- El formulario de aliados todavía no envía nada.

Para que sea una plataforma real (cuentas, publicaciones compartidas, correos de verificación) hace falta un backend. Mira "Siguientes pasos".

## Cómo publicarlo en GitHub Pages

1. Crea una cuenta en [github.com](https://github.com) si no tienes.
2. Arriba a la derecha: **+ → New repository**. Nombre: `nestout`. Déjalo **Public** y dale **Create repository**.
3. En la página del repositorio: **uploading an existing file**. Arrastra **todo el contenido** de esta carpeta (`index.html`, `css`, `js`, `assets`, `README.md`, `.nojekyll`) y dale **Commit changes**.
   - Arrastra lo que hay *dentro* de la carpeta, no la carpeta misma. `index.html` debe quedar en la raíz.
   - Si no ves `.nojekyll` porque es un archivo oculto, no pasa nada: el sitio funciona igual.
4. Ve a **Settings → Pages**. En "Branch" elige `main` y carpeta `/ (root)`. Dale **Save**.
5. Espera 1 o 2 minutos y recarga. Arriba te aparecerá el enlace: `https://TU-USUARIO.github.io/nestout/`.

Para actualizarlo, vuelve a subir los archivos que cambiaste.

### Usar tu propio dominio (opcional)

Si compras `nestout.com` o `nestout.mx`, en **Settings → Pages → Custom domain** escribe el dominio y sigue las instrucciones de DNS que te da GitHub.

## Cómo editar cosas

- **Textos de las páginas:** `js/app.js`. Cada sección está en un bloque `VIEWS.nombre`.
- **Cuartos, roomies, muebles, publicaciones de ejemplo, escuelas y checklist:** `js/data.js`.
- **Colores y estilos:** `css/styles.css`. Los colores principales están al inicio (`--accent`, `--sun`, `--ink`).
- **Logo / icono de la pestaña:** `assets/favicon.svg`.

## Siguientes pasos para hacerlo real

1. **Backend con cuentas:** [Supabase](https://supabase.com) o [Firebase](https://firebase.google.com) tienen plan gratis. Dan inicio de sesión con código por correo, base de datos y almacenamiento de fotos.
2. **Verificación real:** mandar el código al correo institucional, revisar a mano las credenciales al principio, y borrar las fotos después de aprobar.
3. **Moderación:** que los reportes lleguen a un panel donde los revises.
4. **Formulario de aliados:** conéctalo gratis con [Formspree](https://formspree.io) para que te lleguen los contactos a tu correo.
5. **Aviso de privacidad:** completar los datos entre corchetes y que lo revise un abogado antes de lanzar.

## Estructura

```
nestout/
├── index.html        Página única (la navegación usa #/ruta)
├── .nojekyll         Para que GitHub Pages sirva los archivos tal cual
├── css/styles.css
├── js/data.js        Datos de ejemplo
├── js/app.js         Toda la lógica
└── assets/favicon.svg
```

Hecho con HTML, CSS y JavaScript puro, sin dependencias.
