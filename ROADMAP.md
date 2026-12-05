# ROADMAP · Backend (API) · Project Desk

Este archivo dice **qué tiene que programar cada integrante en este repositorio**, **para cuándo** y **con qué reglas**.
Todo cambio en este repo debe respetar las reglas de la sección 3. Si algo no está aquí, se consulta al grupo antes de hacerlo.

**Presentación:** sábado 5 de diciembre de 2026 · **API publicada:** https://project-desk-backend-anbt.onrender.com/api/salud

---

## 1. Estado actual

La base del backend ya funciona: 34 endpoints, 8 tablas y **92 pruebas automáticas** que pasan, publicada en Render.
Sobre esa base, **cada integrante programa mejoras de su módulo**. Cada tarea indica qué programar, en qué archivos, cuándo está terminada y en qué rama trabajarla.

| Módulo | RF | Responsable | Tareas de código en este repo |
|---|---|---|---|
| 1 · Autenticación y seguridad | 01–07 | Alexander | B1.1 · B1.2 |
| 2 · Administración de usuarios | 08–11 | Piero | B2.1 · B2.2 |
| 3 · Proyectos y miembros | 12–19 | Jason | B3.1 · B3.2 |
| 4 · Tareas, asignación y Kanban | 20–29 | Diego | B4.1 · B4.2 |
| 5 · Etiquetas y comentarios | 30–33 | Eduardo | B5.1 · B5.2 |
| 6 · Dashboard y despliegue | 34–38 | Favio | B6.1 · B6.2 · revisión de PR |

Cada tarea del backend tiene su pareja en el frontend (por ejemplo, B2.1 se muestra en pantalla con F2.1). La hace **la misma persona**, así que primero termina la del backend.

La trazabilidad completa de cada RF está en el repo general:
https://github.com/faviosolorzano/Project_Desk/blob/main/docs/TRAZABILIDAD.md

---

## 2. Tareas de código por integrante

**Fechas:** las tareas del backend se terminan el **1 y 2 de diciembre**; el **3 de diciembre a las 20:00** se congela el código (después solo se corrigen errores); el **4** es el ensayo.

**Cómo entregar cada tarea:**
1. `git pull` y crea tu rama: `git checkout -b <rama indicada en la tarea>`.
2. Programa respetando las reglas de la sección 3.
3. Agrega o actualiza pruebas en `pruebas/pruebaApi.mjs` y comprueba que **todas** pasan (`npm run db:iniciar` en una base local y luego `npm run probar`).
4. Sube tu rama (`git push -u origin <rama>`) y abre un **Pull Request** hacia `main` en GitHub.
5. Favio revisa y hace el merge. **Al entrar a `main`, Render publica solo**, por eso nadie sube directo a `main`.
6. Marca la tarea con `[x]` en este archivo.

---

### Alexander · Autenticación y seguridad

- [x] **B1.1 · Limitar los intentos de inicio de sesión** · rama `feature/alexander-limite-login` · 1 dic
  - Crear `src/middlewares/limitarIntentosLogin.js` y usarlo solo en `POST /auth/login` (`src/routes/auth.routes.js`).
  - Máximo **5 intentos fallidos por correo en 15 minutos**. El intento 6 responde **429** con `{ "error": "Demasiados intentos. Intenta de nuevo en X minutos" }`.
  - Un inicio de sesión correcto reinicia el contador. Guardarlo en memoria (`Map`), sin librerías nuevas.
  - **Terminado cuando:** hay pruebas nuevas para el intento 6 (429) y para el reinicio del contador, y las demás siguen pasando.

- [ ] **B1.2 · Contraseñas más seguras** · rama `feature/alexander-clave-segura` · 2 dic
  - En `validarClave` (`src/utils/validar.js`): además de 8 caracteres, exigir **al menos una letra y un número**.
  - Aplica al registro y al cambio de contraseña, con un mensaje claro: "La contraseña debe tener al menos una letra y un número".
  - La clave de prueba `Demo12345` sigue siendo válida.
  - **Terminado cuando:** hay pruebas de una clave solo con letras y otra solo con números (400).

### Piero · Administración de usuarios

- [ ] **B2.1 · Filtros y paginación en la lista de usuarios** · rama `feature/piero-usuarios-paginacion` · 1 dic
  - `GET /usuarios` acepta `?rol=ADMIN|LIDER|MIEMBRO`, `?activo=true|false`, `?pagina=1` y `?limite=20` (máximo 50), además del `?buscar=` actual.
  - Responde `{ "usuarios": [...], "total": 34, "pagina": 1, "totalPaginas": 2 }`.
  - Archivos: `src/services/usuarios.service.js`, `src/controllers/usuarios.controller.js`.
  - ⚠️ Cambia el formato de la respuesta: la pantalla `/usuarios` (tu tarea F2.1) debe adaptarse **en la misma fecha**.
  - **Terminado cuando:** hay pruebas para cada filtro, para la página 2 y para un `?limite` inválido (400).

- [ ] **B2.2 · Proteger al último administrador** · rama `feature/piero-ultimo-admin` · 2 dic
  - No se puede quitar el rol ADMIN ni desactivar a una cuenta si es **el único ADMIN activo** → 400 con un mensaje claro.
  - Archivo: `src/services/usuarios.service.js` (`cambiarRol` y `cambiarEstado`).
  - **Terminado cuando:** hay una prueba que intenta dejar el sistema sin administradores y recibe 400.

### Jason · Proyectos y miembros

- [ ] **B3.1 · Buscar y filtrar proyectos en la API** · rama `feature/jason-buscar-proyectos` · 1 dic
  - `GET /proyectos` acepta `?buscar=` (por nombre, sin distinguir mayúsculas) y `?estado=activo|finalizado|archivado`.
  - Siempre respetando lo que cada rol puede ver.
  - Archivos: `src/services/proyectos.service.js`, `src/controllers/proyectos.controller.js`, `src/validaciones/proyectos.validacion.js`.
  - **Terminado cuando:** hay pruebas de búsqueda, de filtro por estado y de un estado inválido (400).

- [ ] **B3.2 · Actividad por páginas** · rama `feature/jason-actividad-paginada` · 2 dic
  - `GET /proyectos/:id/actividad` acepta `?limite=20` (máximo 50) y `?antesDe=<id>` para traer las acciones anteriores a esa.
  - Responde `{ "actividad": [...], "hayMas": true }`.
  - Archivo: `src/services/actividad.service.js`.
  - ⚠️ Cambia el formato de la respuesta: la pestaña Actividad (tu tarea F3.2) debe adaptarse **en la misma fecha**.
  - **Terminado cuando:** hay una prueba que pide 5, luego las 5 anteriores, y comprueba `hayMas`.

### Diego · Tareas, asignación y Kanban

- [ ] **B4.1 · Búsqueda sin importar las tildes** · rama `feature/diego-busqueda-tildes` · 1 dic
  - Activar la extensión `unaccent` al inicio de `db/schema.sql` (`CREATE EXTENSION IF NOT EXISTS unaccent;`).
  - En el filtro `buscar` de `src/services/tareas.service.js`, comparar con `unaccent(t.titulo) ILIKE unaccent(...)`, para que "menu", "MENÚ" y "menú" encuentren lo mismo.
  - ⚠️ Cambia el esquema: avisar al grupo antes del merge.
  - **Terminado cuando:** hay una prueba que busca "MENU" y encuentra "Corregir menú en celulares".

- [ ] **B4.2 · Fecha límite dentro de las fechas del proyecto** · rama `feature/diego-fecha-limite` · 2 dic
  - Al crear o editar una tarea, si el proyecto tiene `fecha_fin`, la `fechaLimite` no puede ser posterior → 400 "La fecha límite no puede ser posterior al fin del proyecto (…)".
  - Archivo: `src/services/tareas.service.js` (`crearTarea` y `actualizarTarea`).
  - **Terminado cuando:** hay pruebas de una fecha válida y de una posterior al fin del proyecto.

### Eduardo · Etiquetas y comentarios

- [ ] **B5.1 · Editar un comentario propio** · rama `feature/eduardo-editar-comentario` · 1 dic
  - Nuevo endpoint `PUT /comentarios/:id` con `{ "contenido": "..." }`. Solo el **autor** puede editar (otro → 403).
  - Agregar la columna `editado_en timestamptz` a `comentarios` en `db/schema.sql` y devolverla como `editadoEn` (null si nunca se editó).
  - Archivos: `src/services/comentarios.service.js`, `src/controllers/comentarios.controller.js`, `src/routes/comentarios.routes.js`.
  - ⚠️ Cambia el esquema: avisar al grupo antes del merge.
  - **Terminado cuando:** hay pruebas de editar el propio (200 y `editadoEn` con fecha) y uno ajeno (403).

- [ ] **B5.2 · Máximo 5 etiquetas por tarea** · rama `feature/eduardo-limite-etiquetas` · 2 dic
  - En `validarDatosTarea` (`src/validaciones/tareas.validacion.js`): si `etiquetaIds` tiene más de 5 → 400 "Una tarea admite como máximo 5 etiquetas".
  - Coordinar con Diego, porque comparten el archivo de validación de tareas.
  - **Terminado cuando:** hay una prueba con 6 etiquetas que recibe 400.

### Favio · Dashboard y despliegue

- [ ] **B6.1 · Dashboard filtrado por proyecto** · rama `feature/favio-dashboard-proyecto` · 1 dic
  - `GET /dashboard?proyectoId=` calcula los indicadores y gráficos **solo de ese proyecto**, comprobando primero que el usuario tenga acceso (`verificarAccesoAlProyecto`, 403 si no).
  - Archivos: `src/services/dashboard.service.js`, `src/controllers/dashboard.controller.js`.
  - **Terminado cuando:** hay pruebas con un proyecto propio (200) y con uno sin acceso (403).

- [ ] **B6.2 · Pruebas automáticas en cada Pull Request** · rama `feature/favio-pruebas-automaticas` · 2 dic
  - Crear `.github/workflows/pruebas.yml` (GitHub Actions): levanta un PostgreSQL de prueba, ejecuta `npm ci`, `npm run db:iniciar`, arranca la API y corre `npm run probar`.
  - Las variables del flujo son de prueba (nunca las reales de Supabase).
  - **Terminado cuando:** un Pull Request muestra el check verde de las pruebas.

- [ ] **Revisión** · del 1 al 3 dic · Revisar y hacer merge de los Pull Request del equipo, y confirmar en Render que cada publicación termina bien.

---

## 3. Reglas de este repositorio (obligatorias)

Este repo es **solo el backend**. Su marco es: **API REST en Express con arquitectura en capas sobre PostgreSQL**.

### 3.1 Qué va y qué no va aquí
- ✅ Rutas, middlewares, controladores, servicios, validaciones, SQL y pruebas de la API.
- ❌ Nada de pantallas, HTML, CSS ni código de Next.js: eso va en el repo **Project_Desk_Frontend**.
- ❌ No agregar librerías nuevas sin acordarlo con el grupo (las actuales: express, pg, bcryptjs, jsonwebtoken, cors, helmet).

### 3.2 Arquitectura en capas
Cada petición recorre siempre el mismo camino, y cada capa hace **solo su trabajo**:

```
routes  →  middlewares  →  controllers  →  services  →  PostgreSQL
```

| Capa | Hace | No hace |
|---|---|---|
| `routes/` | Define la URL, el método HTTP y qué middlewares pasa. Indica el RF en un comentario | Lógica ni SQL |
| `middlewares/` | Verifica el token (401), el rol (403) y maneja los errores | Lógica de negocio |
| `controllers/` | Valida los datos de entrada, llama al servicio y responde | SQL |
| `services/` | Reglas de negocio, permisos sobre el recurso y consultas SQL | Leer `req` o `res` |

### 3.3 Base de datos
- **Siempre** consultas parametrizadas (`$1`, `$2`…). **Nunca** concatenar valores en el SQL (inyección SQL).
- Si una acción modifica varias tablas, va dentro de `enTransaccion(...)`.
- Un cambio de tablas se hace en `db/schema.sql` y se avisa al grupo, porque `npm run db:iniciar` recrea la base.
- Toda acción nueva sobre un proyecto debe registrarse con `registrarActividad(...)`.

### 3.4 Seguridad
- Toda ruta privada lleva `verificarToken`. Si solo la usan ciertos roles, también `permitirRoles(...)`.
- Los permisos sobre un proyecto o tarea concretos se revisan en `permisos.service.js`.
- Nunca devolver `clave_hash` ni datos sensibles en una respuesta.
- Los secretos solo en `.env` (local) o en las variables de Render. **Nunca** en el código ni en GitHub.

### 3.5 Respuestas y errores
- Formato de error único: `{ "error": "mensaje" }`, lanzado con `ErrorHttp` (`noAutenticado`, `sinPermiso`, `noEncontrado`, `datosInvalidos`, `conflicto`).
- Códigos HTTP correctos: 200, 201 (creado), 204 (borrado), 400, 401, 403, 404, 409, 500.
- Las respuestas JSON van en `camelCase` (`fechaLimite`, `responsableId`).

### 3.6 Nombres y estilo
- Variables y funciones en **español**, sin tildes ni ñ: `crearTarea`, `proyectoId`, `claveHash`.
- Tablas y columnas en `snake_case`: `fecha_limite`, `proyecto_miembros`. Constantes en `MAYUSCULAS`: `ROLES`.
- Valores fijos tal como están en `src/utils/constantes.js`: roles `ADMIN / LIDER / MIEMBRO`, estados `pendiente / en_progreso / hecho`, prioridades `baja / media / alta`.
- Comentarios solo donde explican el **por qué** de una regla.

### 3.7 Cómo debe verse el código (con ejemplos)

Todo el código nuevo debe parecerse al que ya existe. Antes de escribir, abre un archivo de la misma capa y sigue su forma.

**Nombres que digan qué son o qué hacen**

| Qué | Cómo se escribe | ✅ Así | ❌ Así no |
|---|---|---|---|
| Variables | `camelCase`, en español, sustantivos | `proyectoId`, `tareasVencidas`, `claveHash` | `pid`, `data`, `x`, `taskList` |
| Booleanos | Empiezan con `es`, `puede`, `tiene`, `hay` | `esAdmin`, `puedeMoverTarea`, `hayMas` | `admin`, `flag`, `ok` |
| Funciones | `camelCase`, verbo + qué hace | `crearTarea`, `buscarUsuarioPorCorreo`, `validarFechaOpcional` | `tarea()`, `procesar()`, `handleData()` |
| Constantes | `MAYUSCULAS` | `ROLES`, `ESTADOS_TAREA`, `RONDAS_CIFRADO` | `roles`, `max` |
| Archivos | En español, con su capa | `tareas.service.js`, `verificarToken.js` | `utils2.js`, `nuevo.js` |
| Tablas y columnas | `snake_case`, en español | `fecha_limite`, `proyecto_miembros` | `fechaLimite`, `TaskMembers` |
| JSON de la API | `camelCase` (con alias en SQL) | `t.fecha_limite AS "fechaLimite"` | devolver `fecha_limite` tal cual |

Sin tildes ni ñ en los nombres (`anio`, `descripcion`, `contrasena`). Los textos para el usuario sí llevan tildes.

**Ruta:** solo URL, middlewares y controlador, con el RF en un comentario.
```js
router.patch("/:id/estado", verificarToken, tareasController.cambiarEstado); // RF-22
```

**Controlador:** valida, llama al servicio y responde. Nada más.
```js
export async function cambiarEstado(req, res) {
  const tareaId = validarId(req.params.id);
  const { estado } = validarCambioEstado(req.body);
  const tarea = await tareasService.cambiarEstadoTarea(req.usuario, tareaId, estado);
  res.json(tarea);
}
```

**Servicio:** permisos, reglas de negocio y SQL parametrizado. Los errores se lanzan con `ErrorHttp`.
```js
export async function cambiarEstadoTarea(usuario, tareaId, estado) {
  const tarea = await buscarTarea(tareaId);

  if (!puedeCambiarEstadoDeTarea(usuario, tarea)) {
    throw sinPermiso("Solo puedes cambiar el estado de las tareas asignadas a ti");
  }

  await consultar("UPDATE tareas SET estado = $1, actualizado_en = now() WHERE id = $2", [estado, tareaId]);
  return consultarTareaCompleta(tareaId);
}
```

**Lo que no se hace:**
```js
// ❌ SQL armado con los datos del usuario (inyección SQL)
consultar(`SELECT * FROM tareas WHERE titulo = '${req.query.buscar}'`);

// ❌ SQL o lógica de negocio dentro de un controlador o una ruta
router.get("/", async (req, res) => { const { rows } = await pool.query("SELECT ..."); res.json(rows); });

// ❌ Responder errores a mano con otro formato
res.status(400).send("error");          // ✅ throw datosInvalidos("Mensaje claro")

// ❌ try/catch en cada controlador: Express 5 ya envía los errores a manejarErrores
```

**Comentarios:** solo para explicar el **por qué** de una regla, en una línea.
```js
// Mismo mensaje si el correo no existe o si la clave es incorrecta, para no revelar qué correos están registrados.
```

### 3.8 Antes de subir un cambio
1. `npm run dev` funciona sin errores.
2. Con datos de prueba recién cargados, `npm run probar` sigue en **92 de 92** (o más, si agregaste pruebas).
3. No subes `.env` (`git status` no debe mostrarlo).
4. Actualizas este ROADMAP (y `HISTORIAL.md` si tomaste una decisión).
5. Subes tu rama y abres un Pull Request hacia `main` (nunca se sube directo a `main`).

⚠️ **No ejecutes `npm run db:iniciar` contra la base del equipo sin avisar:** borra todos los datos.

### 3.9 Commits y push cuando se usa un asistente de programación
Si trabajas con un asistente o agente de programación en este repositorio:
- El asistente **no ejecuta** `git add`, `git commit`, `git push`, `git merge`, `git rebase`, `git reset` ni ningún comando que cambie el historial o el repositorio remoto.
- Al terminar, el asistente **solo propone**: un resumen de lo que cambió, el mensaje de commit sugerido y los comandos para subirlo.
- **Tú** revisas los cambios (`git status` y `git diff`) y ejecutas el commit y el push.
- Los mensajes de commit llevan solo la descripción del cambio: **sin firmas ni líneas de coautoría** (`Co-Authored-By`, "Generated with"…). El autor del commit es el integrante que lo sube.
