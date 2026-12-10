# Nestout

**Independízate con un plan.** Cuartos, roomies, muebles y una comunidad solo para estudiantes verificados en México.

Sitio: https://cris533-b.github.io/nestout/

## Cómo funciona

- **Frontend:** HTML, CSS y JavaScript puro, publicado en GitHub Pages (sin compilación).
- **Backend:** [Supabase](https://supabase.com) — proyecto `nestout` (`hkidoosarafybhxqflln`): base de datos Postgres, inicio de sesión por correo y almacenamiento privado de credenciales.
- La llave de `js/config.js` es la *publishable key*: es pública por diseño. La seguridad la ponen las reglas RLS de la base de datos.

## Verificación de estudiantes

1. La persona entra con su correo (enlace mágico, sin contraseña).
2. Si es **correo escolar** (no Gmail, Hotmail, Outlook, Yahoo, etc.), queda verificada al instante.
3. Si es **correo personal**, sube credencial + selfie a un almacenamiento privado y queda **en revisión**. El admin la aprueba o rechaza en `#/admin` y las fotos se borran.
4. La verificación vence cada semestre (31 de enero / 31 de julio). Con correo escolar se renueva sola al entrar.

Las reglas las aplica la base de datos, no el navegador: nadie puede verificarse, cambiar su fecha de nacimiento ni hacerse admin desde la página.

## Qué puede hacer cada quien

| | Sin cuenta | En revisión | Verificado menor de 18 | Verificado 18+ |
|---|---|---|---|---|
| Ver cuartos, comunidad, Mi plan | ✓ | ✓ | ✓ | ✓ |
| Publicar, comentar, reseñar, like | | | ✓ | ✓ |
| Ver contacto de arrendadores | | | | ✓ |
| Mensajes privados, roomies, vender muebles | | | | ✓ |

## Panel de administración

`#/admin` (solo para perfiles con `is_admin = true`): aprobar credenciales, ver reportes, ver solicitudes de aliados y publicar cuartos (con contacto que solo ven verificados mayores de edad). Los admins también pueden ocultar publicaciones y desactivar cuartos.

## Pendientes antes de abrirlo al público

1. **Correo propio (SMTP).** El correo incluido en Supabase es solo para pruebas: envía únicamente a los miembros del equipo del proyecto y muy pocos mensajes por hora. Hay que conectar un proveedor (Resend, Brevo, etc.) en *Authentication → Emails → SMTP Settings*. Para eso conviene comprar el dominio (nestout.mx o similar).
2. **Aviso de privacidad** revisado por un abogado (`#/privacidad` es un borrador).
3. Revisar en *Supabase → Advisors* que no haya avisos nuevos.

## Archivos

```
index.html            Página única (rutas con #/)
css/styles.css
js/config.js          URL y llave pública de Supabase
js/data.js            Escuelas y checklist
js/app.js             Toda la lógica
supabase/schema.sql   Esquema completo (tablas, RLS, funciones)
supabase/03_permisos_borrar.sql
supabase/04_endurecer.sql
```

Mi plan (checklist y presupuesto) y los cuartos guardados se quedan en el navegador de cada persona.
