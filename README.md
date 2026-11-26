# Tienda online Barbería R&H

Proyecto de la Evaluación Parcial 3 de **DSY1104 Desarrollo Fullstack II** (Duoc UC).
Alumno: Felipe Riquelme Montt.
Repositorio: https://github.com/Liper1/barberia-rh-tienda

Tienda online de la Barbería R&H hecha con **Next.js 16 (React 19)** y **Bootstrap 5.3**,
con un panel de administración y pruebas unitarias con **Jasmine + Karma**.
Toda la información (servicios, categorías, usuarios y órdenes) viene del backend
**Spring Boot** del proyecto `barberia-rh-backend` por medio de su API REST.

## Cómo ejecutarlo

Necesita **Node.js 20 o superior**, y para el backend **JDK 21** y **XAMPP** (MySQL/MariaDB).
Primero se levanta el backend y después la tienda.

### 1. Backend (proyecto `barberia-rh-backend`)

1. Abrir el panel de XAMPP y presionar **Start** en **MySQL**.
2. En una terminal, dentro de la carpeta `barberia-rh-backend`:
   - Windows: `mvnw.cmd spring-boot:run`
   - Git Bash / Linux / Mac: `./mvnw spring-boot:run`
3. La API queda en http://localhost:8080/api/v1/ (Swagger en http://localhost:8080/swagger-ui.html).
   La primera vez crea la base `barberia_rh` y carga los datos de prueba.

### 2. Tienda (este proyecto)

1. En Visual Studio Code: *File → Open Folder* y abrir la carpeta `barberia-rh-tienda`.
2. Abrir una terminal: *Terminal → New Terminal*.
3. Solo la primera vez: `npm install` (necesita internet).
4. Levantar la tienda: `npm run dev`.
5. Abrir http://localhost:3000 en el navegador.

Para apagar cualquiera de los dos: `Ctrl + C` en su terminal.

La URL del backend está en `data/api.js`. Si el backend corre en otra dirección, se puede cambiar
con la variable de entorno `NEXT_PUBLIC_API_URL` (por ejemplo en un archivo `.env.local`):

```
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1/
```

## Pruebas unitarias

```bash
npm test
```

Karma abre Chrome sin ventana (no necesita el backend: las pruebas usan una API falsa en
`tests/mocks/apiFalsa.js` que imita al backend, con JWT, 401 y 403), corre las pruebas de `tests/`
y deja el reporte de cobertura en `coverage/html/index.html`. Necesita Google Chrome instalado.

## Cuentas de prueba

| Correo | Contraseña | Tipo |
|---|---|---|
| admin@duoc.cl | admin123 | Administrador (panel completo) |
| vendedor@duoc.cl | vende123 | Vendedor (solo ve órdenes y servicios) |
| cliente@gmail.com | cliente1 | Cliente (solo tienda) |
| javiera@gmail.com | javi1234 | Cliente (solo tienda) |

Para probar un pago rechazado se usa la tarjeta `4000 0000 0000 0002`. Cualquier otra
tarjeta de 16 números se aprueba. El pago lo simula el backend.

## Sesión

- El login llama a `POST auth/login`. El backend responde un **accessToken** (dura 15 minutos),
  un **refreshToken** (dura 7 días) y los datos del usuario.
- `data/sesion.js` guarda los dos tokens y los datos básicos del usuario en el `localStorage`
  del navegador, así la sesión se mantiene al recargar la página. **La contraseña nunca se guarda.**
- `data/api.js` agrega `Authorization: Bearer <accessToken>` a cada llamada cuando hay sesión.
- Antes de cada llamada se revisa el `exp` del accessToken (se lee el payload del JWT, sin librerías).
  Si venció, o si el backend responde **401**, se pide un token nuevo a `POST auth/refresh`
  **una sola vez** y se repite la llamada.
- El backend **rota** el refresh token: cada uno sirve una sola vez y la respuesta trae uno nuevo, que se
  guarda en lugar del anterior. Si varias llamadas necesitan renovar a la vez, comparten una sola
  renovación. Si otra pestaña ya renovó (el refresh usado responde 401 pero en `localStorage` hay uno
  distinto), se reintenta una vez con el nuevo.
- Si el backend rechaza el refresh (401/403), se cierra la sesión y se manda a `/login?volver=<página actual>`.
  Si el servidor no responde o responde 5xx, **la sesión se conserva** y la llamada devuelve estado 0.
- Cerrar sesión (`salir()` en `data/auth.js`) llama a `POST auth/logout` para que el backend invalide el
  refresh token y después borra los tokens y los datos del usuario del navegador, aunque el backend no
  responda (el carrito se mantiene).
- `?volver=` solo acepta rutas del mismo sitio (se compara el origen con `new URL`), para que nadie arme un
  enlace de login que redirija a otra página.
- Para comprar hay que iniciar sesión: el checkout pide login y, al entrar, vuelve al checkout.
- El carrito se guarda en el `localStorage` (el backend no tiene carrito), con un máximo de 99 unidades
  por servicio (el límite del backend). Al abrir el checkout se actualizan los precios con el backend y se
  quitan los servicios que ya no existen, con un aviso. Al comprar solo se envían el id del servicio y la
  cantidad: el backend calcula precios, total y número (10000 + id), y descuenta los cupos.

## Permisos por rol

Los permisos están en un solo lugar: `lib/permisos.js`, con una tabla rol → acciones y la función
`puede(sesion, accion)`. La usan el menú del panel, los botones y los guardias de página
(`ProtegerPanel` y `SoloAdministrador`).

| Pantalla / acción | Administrador | Vendedor | Cliente |
|---|---|---|---|
| Tienda, carrito y compra | Sí | Ve la tienda, no puede pagar | Sí |
| Entrar al panel `/admin` | Sí | Sí | No (ve "sin permiso") |
| Dashboard | Sí | No (va a Órdenes) | No |
| Órdenes: lista y detalle | Sí | Sí | No |
| Órdenes: cambiar estado | Sí | No | No |
| Servicios: lista y detalle | Sí | Sí | No |
| Servicios: crear, editar, eliminar | Sí | No | No |
| Cupos críticos y reportes | Sí | No | No |
| Categorías y usuarios | Sí | No | No |
| Perfil del panel | Sí | No | No |

Lo que no puede hacer un rol **no aparece** en su menú ni en sus botones, y si entra por la URL ve
"No tienes permiso para ver esta página". Esto es solo la vista: **el backend vuelve a revisar el
rol del token en cada petición** y responde 403, así que el frontend no es la única barrera.

## Estructura

```
app/(tienda)/      páginas públicas: home, productos, categorías, ofertas, carrito,
                   checkout, compra exitosa / con error, login, registro, nosotros, blog, contacto
app/admin/         panel: dashboard, órdenes, productos, categorías, usuarios, reportes, perfil
components/tienda/ componentes reutilizables de la tienda
components/admin/  componentes del panel
data/api.js        URL del backend, fetch con token, renovación del token y manejo de errores
data/sesion.js     sesión en localStorage (tokens y usuario) y lectura del JWT
data/auth.js       login, registro y usuario actual (/auth)
data/carrito.js    carrito en localStorage
data/*.js          funciones CRUD de productos, categorías, usuarios y órdenes (boletas)
lib/permisos.js    tabla de permisos por rol
lib/               validaciones (RUN, correo, clave, tarjeta) y cálculos de reportes
tests/             pruebas de Jasmine (componentes, datos y mocks)
karma.conf.js      configuración de Karma, webpack, Babel y cobertura
```

## Errores del backend

Cuando el backend rechaza algo, responde un JSON con `mensaje` y, si son errores de validación,
`errores` por campo. Los formularios muestran ese mensaje arriba y marcan en rojo los campos con error
(por ejemplo "El correo ya está registrado." o "No se puede eliminar ... porque tiene boletas").

- Al editar un servicio se envía la `version` leída al abrir el formulario. Si otra persona lo cambió
  entre medio, el backend responde 409 "El servicio fue modificado por otra persona. Recarga y vuelve a
  intentar." y el formulario lo muestra.
- Un administrador no puede cambiar su propio tipo (el selector aparece deshabilitado) y siempre debe quedar
  al menos un Administrador: esos 409 se muestran en el formulario o en la lista de usuarios.
