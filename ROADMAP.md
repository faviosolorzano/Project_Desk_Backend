# ROADMAP · Backend (API) · Project Desk

Este archivo dice **qué tiene que hacer cada integrante en este repositorio**, **para cuándo** y **con qué reglas**.
Todo cambio en este repo debe respetar las reglas de la sección 3. Si algo no está aquí, se consulta al grupo antes de hacerlo.

**Presentación:** sábado 5 de diciembre de 2026 · **API publicada:** https://project-desk-backend-anbt.onrender.com/api/salud

---

## 1. Estado actual

El backend está **completo**: 34 endpoints, 8 tablas y **92 pruebas automáticas** que pasan.
Lo que queda es **verificar en la versión publicada**, **preparar la explicación** de cada módulo y cerrar los pendientes de calidad.

| Módulo | RF | Responsable | Código | Estado |
|---|---|---|---|---|
| 1 · Autenticación y seguridad | 01–07 | Alexander | ✅ | Falta verificar y preparar exposición |
| 2 · Administración de usuarios | 08–11 | Piero | ✅ | Falta verificar y preparar exposición |
| 3 · Proyectos y miembros | 12–19 | Jason | ✅ | Falta verificar y preparar exposición |
| 4 · Tareas, asignación y Kanban | 20–29 | Diego | ✅ | Falta verificar y preparar exposición |
| 5 · Etiquetas y comentarios | 30–33 | Eduardo | ✅ | Falta verificar y preparar exposición |
| 6 · Dashboard, despliegue y demo | 34–38 | Favio | ✅ | Falta verificar y preparar exposición |

La trazabilidad completa de cada RF (ruta, prueba de aceptación y estado) está en el repo general:
https://github.com/faviosolorzano/Project_Desk/blob/main/docs/TRAZABILIDAD.md

---

## 2. Tareas por integrante

Marca cada tarea con `[x]` cuando la termines y haz commit con el mensaje `roadmap: <tarea terminada>`.
Las pruebas manuales se hacen con **Thunder Client** (extensión de VS Code) o **Postman** contra la API publicada.
Para las rutas privadas primero haz `POST /api/auth/login` y usa el `token` en la cabecera `Authorization: Bearer <token>`.

### Alexander · Autenticación y seguridad (RF-01 a RF-07)
**Archivos:** `src/services/auth.service.js`, `src/controllers/auth.controller.js`, `src/routes/auth.routes.js`, `src/middlewares/verificarToken.js`, `src/middlewares/permitirRoles.js`, `src/utils/token.js`, `src/validaciones/auth.validacion.js`

- [ ] **1 dic** · Probar `POST /auth/registro`: cuenta nueva (201, rol MIEMBRO), correo repetido (409) y datos inválidos (400)
- [ ] **1 dic** · Probar `POST /auth/login`: clave correcta (200 + token) e incorrecta (401)
- [ ] **1 dic** · Probar `GET/PUT /auth/perfil` y `PATCH /auth/clave` (con clave actual incorrecta debe dar 400)
- [ ] **2 dic** · Probar una ruta privada sin token (401) y con un token inventado (401)
- [ ] **3 dic** · Preparar la explicación: cómo se cifra la contraseña (bcrypt), qué guarda el JWT, qué hacen `verificarToken` (401) y `permitirRoles` (403) y por qué se consulta el usuario en cada petición

### Piero · Administración de usuarios (RF-08 a RF-11)
**Archivos:** `src/services/usuarios.service.js`, `src/controllers/usuarios.controller.js`, `src/routes/usuarios.routes.js`

- [ ] **1 dic** · Probar `GET /usuarios` como ADMIN (200) y como MIEMBRO (403)
- [ ] **1 dic** · Probar `GET /usuarios?buscar=` por nombre y por correo
- [ ] **2 dic** · Probar `PATCH /usuarios/:id/rol` y comprobar que el nuevo rol aplica sin volver a iniciar sesión
- [ ] **2 dic** · Probar `PATCH /usuarios/:id/estado`: una cuenta desactivada no puede iniciar sesión (401) y su token deja de servir; volver a activarla
- [ ] **3 dic** · Preparar la explicación: diferencia entre **rol** (middleware `permitirRoles`) y **permiso sobre un recurso** (`permisos.service.js`), y por qué el ADMIN no puede cambiar su propio rol

### Jason · Proyectos y miembros (RF-12 a RF-19)
**Archivos:** `src/services/proyectos.service.js`, `src/services/permisos.service.js`, `src/controllers/proyectos.controller.js`, `src/routes/proyectos.routes.js`, `src/validaciones/proyectos.validacion.js`

- [ ] **1 dic** · Probar `POST /proyectos` (fechas invertidas deben dar 400) y `GET /proyectos` con los 3 roles
- [ ] **2 dic** · Probar `PUT` y `DELETE /proyectos/:id` como líder (200/204) y como miembro (403); comprobar que al borrar se borran sus tareas
- [ ] **2 dic** · Probar agregar integrante (duplicado → 409) y quitar integrante (sus tareas quedan sin asignar)
- [ ] **2 dic** · Probar `GET /proyectos/:id/equipo` y `/actividad`
- [ ] **3 dic** · Preparar la explicación: cálculo del % de avance en SQL, qué es una **transacción** (crear proyecto + agregar líder, quitar miembro + desasignar tareas) y cómo se registra la actividad

### Diego · Tareas, asignación y Kanban (RF-20 a RF-29)
**Archivos:** `src/services/tareas.service.js`, `src/controllers/tareas.controller.js`, `src/routes/tareas.routes.js`, `src/validaciones/tareas.validacion.js`

- [ ] **1 dic** · Probar `POST /proyectos/:id/tareas`: responsable que no es del proyecto (400) y etiqueta que no existe (400, sin guardar nada)
- [ ] **2 dic** · Probar `PUT`, `DELETE` y `PATCH /tareas/:id/estado`; un miembro que no es responsable debe recibir 403
- [ ] **2 dic** · Probar `GET /tareas/mias` y los filtros `?estado`, `?prioridad`, `?responsableId`, `?etiquetaId`, `?buscar`
- [ ] **2 dic** · Probar la búsqueda con tildes en mayúscula (por ejemplo `?buscar=MENÚ`) en la base de Supabase y anotar el resultado en `HISTORIAL.md`
- [ ] **3 dic** · Preparar la explicación: cómo se calcula "vencida" con la hora de Lima (`HOY`), por qué es una consulta parametrizada (`$1`, `$2`) y cómo se arman los filtros

### Eduardo · Etiquetas y comentarios (RF-30 a RF-33)
**Archivos:** `src/services/etiquetas.service.js`, `src/services/comentarios.service.js`, sus controladores y rutas

- [ ] **1 dic** · Probar el CRUD de `/etiquetas`: nombre repetido (409), color inválido (400) y como MIEMBRO (403)
- [ ] **2 dic** · Probar `GET/POST /tareas/:id/comentarios` y `DELETE /comentarios/:id` (otro usuario → 403)
- [ ] **3 dic** · Preparar la explicación: cómo `manejarErrores.js` convierte los errores de PostgreSQL (`UNIQUE`, `CHECK`, `FOREIGN KEY`) en respuestas 409 y 400, y el borrado en cascada de las etiquetas

### Favio · Dashboard, despliegue y demo (RF-34 a RF-38)
**Archivos:** `src/services/dashboard.service.js`, `src/app.js`, `src/server.js`, `src/config/`, `db/schema.sql`, `scripts/iniciarBaseDatos.js`

- [ ] **1 dic** · Probar `GET /dashboard` con los 3 roles y comprobar que cada uno ve solo sus datos
- [ ] **2 dic** · Medir el tiempo de respuesta de listar, crear y mover una tarea en la API publicada (RNF-12) y anotarlo en `HISTORIAL.md`
- [ ] **4 dic** · Antes del ensayo: avisar al grupo y ejecutar `npm run db:iniciar` para dejar los datos de prueba limpios
- [ ] **5 dic** · Abrir la API 5 minutos antes de exponer para que Render "despierte"
- [ ] **3 dic** · Preparar la explicación: la arquitectura en capas, las variables de entorno en Render, por qué la API escucha en `0.0.0.0` y la conexión a Supabase por el *pooler*

### Tareas de todo el grupo

| Tarea | Responsable | Fecha |
|---|---|---|
| Diagrama **E-R** de las 8 tablas (basado en `db/schema.sql`) | Piero (con Jason) | 2 dic |
| Diagrama de **arquitectura** (Next.js → Express → PostgreSQL) | Alexander (con Favio) | 2 dic |
| Diapositivas: justificación de PostgreSQL, flujo cliente-servidor, desafíos y soluciones | Eduardo y Diego (cada uno aporta su módulo) | 3 dic |
| Ensayo completo de la demo con la app publicada | Todos | 4 dic |
| Presentación | Todos | 5 dic |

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

### 3.7 Antes de subir un cambio
1. `npm run dev` funciona sin errores.
2. Con datos de prueba recién cargados, `npm run probar` sigue en **92 de 92** (o más, si agregaste pruebas).
3. No subes `.env` (`git status` no debe mostrarlo).
4. Actualizas este ROADMAP (y `HISTORIAL.md` si tomaste una decisión).
5. `git pull` antes de `git push`.

⚠️ **No ejecutes `npm run db:iniciar` contra la base del equipo sin avisar:** borra todos los datos.
