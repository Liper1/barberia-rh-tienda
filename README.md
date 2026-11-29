# Agenda online Barbería R&H

Proyecto de la Evaluación Parcial 3 de **DSY1104 Desarrollo Fullstack II** (Duoc UC).
Alumno: Felipe Riquelme Montt.
Repositorio: https://github.com/Liper1/barberia-rh-tienda

Web de la Barbería R&H hecha con **Next.js 16 (React 19)** y **Bootstrap 5.3** para **agendar una hora y pagarla en
línea**, con un panel de administración y pruebas unitarias con **Jasmine + Karma**. Toda la información viene de los
**microservicios Spring Boot** del proyecto `barberia-rh-microservicios`, siempre a través del **API Gateway**
(`http://localhost:9090/api/v1/`).

## Cómo ejecutarlo

Necesita **Node.js 20 o superior**, **JDK 21** y **XAMPP** (MySQL/MariaDB). Primero se levanta el backend y después la web.

### 1. Base de datos

Abrir el panel de XAMPP y presionar **Start** en **MySQL** (o en una terminal:
`C:/xampp/mysql/bin/mysqld.exe --defaults-file=C:/xampp/mysql/bin/my.ini`).

### 2. Microservicios (proyecto `barberia-rh-microservicios`)

La web usa 6 microservicios y el gateway. Los demás (recordatorios, herramientas, productos, reseñas y mobiliario) no
hacen falta.

| Proceso | Puerto |
|---|---|
| service-clientes | 8081 |
| service-barberos | 8082 |
| service-servicios | 8083 |
| service-citas | 8084 |
| service-pagos | 8085 |
| service-auth | 8091 |
| gateway | 9090 |

En cada carpeta, en ese orden y cada uno en su propia terminal:

```bash
./mvnw -DskipTests package
java -Xmx256m -jar target/<nombre-del-servicio>-0.0.1-SNAPSHOT.jar
```

(También sirve `mvnw.cmd spring-boot:run` en Windows.) Cada servicio crea su base y carga los datos de prueba la primera vez.

### 3. Web (este proyecto)

1. En Visual Studio Code: *File → Open Folder* y abrir la carpeta `barberia-rh-tienda`.
2. Solo la primera vez: `npm install` (necesita internet).
3. Levantar la web: `npm run dev`.
4. Abrir http://localhost:3000.

Para apagar cualquiera: `Ctrl + C` en su terminal.

La URL del gateway está en `data/api.js` y se puede cambiar con `NEXT_PUBLIC_API_URL` en un archivo `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:9090/api/v1/
```

## Cuentas de prueba

| Correo | Contraseña | Rol |
|---|---|---|
| admin@duoc.cl | admin123 | ADMIN (panel completo) |
| barbero@duoc.cl | barbero1 | BARBERO (ve citas, pagos y servicios, sin editar) |
| cliente@gmail.com | cliente1 | CLIENTE (agenda, paga y ve "Mis horas") |

Pago simulado: cualquier tarjeta de 16 números se aprueba; la `4000 0000 0000 0002` se rechaza.

## Flujo para el cliente

1. **Servicios** (`/servicios`): catálogo por categoría, desde `GET servicios/activos`. La foto se elige por el nombre del
   servicio (`public/img/servicios/`), con una por defecto.
2. **Agendar** (`/agendar`, también desde el botón *Agendar* de cada servicio o barbero): servicio → barbero → fecha → hora.
   Las horas se calculan con el horario del barbero ese día (`GET barberos/{id}/horarios`), quitando las ocupadas
   (`GET citas/ocupadas`) y las que ya pasaron, en bloques de 30 minutos que alcancen para la duración del servicio.
   El backend vuelve a revisar todo y, si hay choque, su mensaje (409) se muestra en pantalla.
3. Si no hay sesión, *Confirmar* manda a `/login?volver=/agendar?...` (o a crear cuenta) y vuelve con lo elegido.
4. Al confirmar se crea la cita (`POST citas`, queda **Pendiente**) y se pasa a **Pagar** (`/pagar/{id}`): formulario de
   tarjeta (medio de pago, titular, número, vencimiento y CVV validados en la web; solo se envía el número).
   `POST pagos` responde el pago **Pagado** (la cita pasa a **Confirmada**) o **Rechazado** (se puede reintentar).
5. **Mis horas** (`/mis-horas`): citas del cliente con su estado, el último pago y el botón *Pagar* si quedó pendiente.

## Sesión

- El login llama a `POST aut/login` con correo y clave. El backend responde `accessToken` (15 minutos), `refreshToken`
  (7 días) y el usuario (`id`, `nombre`, `correo`, `rol`, `clienteId`, `barberoId`).
- `data/sesion.js` guarda los tokens y esos datos en `localStorage`, así la sesión sigue al recargar. La contraseña nunca se guarda.
- `data/api.js` agrega `Authorization: Bearer <accessToken>` a cada llamada. Si el token venció (se lee el `exp` del JWT)
  o el gateway responde 401, pide uno nuevo a `POST aut/refresh` una sola vez y repite la llamada. Si el refresh se rechaza,
  cierra la sesión y manda a `/login?volver=<página actual>`; si el servidor no responde, conserva la sesión.
- El registro (`POST aut/registrar`) pide RUT, nombres, apellidos, teléfono, correo y clave (mínimo 6). Después inicia sesión solo.
- Cerrar sesión borra los tokens del navegador (el backend no tiene `aut/logout`).
- `?volver=` solo acepta rutas del mismo sitio.

## Formato de las respuestas (HATEOAS)

Algunos endpoints responden listas HAL (`{"_embedded": {"servicioList": [...]}, "_links": {...}}`) y los objetos traen
`_links`. `normalizar()` en `data/api.js` lo convierte en un solo lugar: toda lista queda como arreglo simple (vacía si no
viene `_embedded`) y se quitan los `_links`. Los errores (`{"mensaje"}` o el mapa `{"campo": "mensaje"}` de validación)
se muestran arriba del formulario y en rojo en el campo.

## Permisos por rol

Están en un solo lugar: `lib/permisos.js` (tabla rol → acciones y `puede(sesion, accion)`). Los usan la barra, el menú del
panel, los botones y los guardias de página (`ProtegerPanel` y `SoloAdministrador`).

| Pantalla / acción | ADMIN | BARBERO | CLIENTE | Sin sesión |
|---|---|---|---|---|
| Inicio, servicios, barberos | Sí | Sí | Sí | Sí |
| Agendar y pagar | No (usa el panel) | No | Sí | Pide login |
| Mis horas | No | No | Sí | Pide login |
| Panel `/admin` | Sí | Sí | Sin permiso | Pide login |
| Dashboard | Sí | Sin permiso (entra a Citas) | — | — |
| Citas: lista y detalle | Sí, todas | Sí, solo las suyas (`citas/barbero/{id}`) | — | — |
| Citas: cambiar estado | Sí | No | — | — |
| Pagos: lista y detalle | Sí | Sí | — | — |
| Servicios: lista y detalle | Sí | Sí | — | — |
| Servicios: crear, editar, eliminar | Sí | No | — | — |
| Categorías (listar y crear) | Sí | Sin permiso | — | — |
| Barberos (CRUD y horario semanal) | Sí | Sin permiso | — | — |
| Clientes (lista y detalle con sus citas) | Sí | Sin permiso | — | — |

Lo que un rol no puede hacer no aparece en su menú ni en sus botones, y si entra por la URL ve "No tienes permiso para ver
esta página". Es solo la vista: el gateway vuelve a revisar el rol del token en cada petición (401/403).

## Pruebas unitarias

```bash
npm test
```

Karma abre Chrome sin ventana y corre las pruebas de `tests/` (no necesita el backend: `tests/mocks/apiFalsa.js` imita al
gateway con JWT, refresh, 401/403 por rol, listas HAL, cálculo de horas ocupadas, choque de horas y el pago simulado).
Prueban la sesión, los permisos, `data/api.js` (normalización HATEOAS, Bearer, errores), agendar y pagar en `data/`, y
componentes (barra, menú, login, registro, mis horas). El reporte de cobertura queda en `coverage/html/index.html`.

## Estructura

```
app/(tienda)/      inicio, servicios, barberos, agendar, pagar/[id], mis-horas, login, registro, nosotros, blog, contacto
app/admin/         dashboard, citas, pagos, servicios, categorías, barberos, clientes
components/tienda/ componentes del sitio (agendar, pagar, mis horas, catálogo, formularios)
components/admin/  componentes del panel
data/api.js        URL del gateway, fetch con token, renovación, normalización HATEOAS y errores
data/sesion.js     sesión en localStorage y lectura del JWT
data/auth.js       login, registro y cerrar sesión (aut/)
data/servicios.js  catálogo y categorías
data/barberos.js   barberos y horarios
data/citas.js      horas disponibles, crear cita, listas y cambio de estado
data/pagos.js      pagar una cita y listas de pagos
data/clientes.js   clientes
lib/permisos.js    tabla de permisos por rol
lib/validaciones.js RUT, correo, clave, teléfono y tarjeta
tests/             pruebas de Jasmine (componentes, datos y mocks)
```
