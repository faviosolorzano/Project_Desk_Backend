# Project Desk · Backend (API)

API REST del sistema de gestión de tareas y proyectos **Project Desk** (DAWA · Laboratorio N.º 16).
El frontend (Next.js) está en su propio repositorio y se comunica con esta API mediante endpoints.

**Tecnologías:** Node.js 22 · Express 5 · PostgreSQL (Supabase) con `pg` · JWT · bcryptjs · helmet · cors

## Arquitectura en capas

```
petición → routes → middlewares (verificarToken, permitirRoles) → controllers → services → PostgreSQL
```

| Carpeta | Responsabilidad |
|---|---|
| `src/routes/` | Qué URL atiende cada función y qué middlewares pasa |
| `src/middlewares/` | `verificarToken` (401), `permitirRoles` (403), `manejarErrores` |
| `src/controllers/` | Validan los datos de entrada, llaman al servicio y responden |
| `src/services/` | Reglas de negocio y consultas SQL parametrizadas. `permisos.service.js` revisa permisos por proyecto |
| `src/validaciones/`, `src/utils/` | Validación de datos, errores HTTP, JWT y constantes |
| `db/schema.sql` | Las 8 tablas con claves foráneas, restricciones e índices |
| `scripts/iniciarBaseDatos.js` | Crea las tablas y carga datos de prueba |
| `pruebas/pruebaApi.mjs` | 92 pruebas de punta a punta |

## Instalación y ejecución

Requiere Node.js 22.9 o superior y una base PostgreSQL.

```bash
npm install
```

1. Copia `.env.example` como `.env` y completa `DATABASE_URL` (Supabase → Connect → Session pooler) y `JWT_SECRETO`.
2. Crea las tablas y los datos de prueba (⚠️ borra lo que haya):
   ```bash
   npm run db:iniciar
   ```
3. Inicia la API:
   ```bash
   npm run dev
   ```
4. Comprueba: http://localhost:4000/api/salud

Pruebas automáticas (con la API encendida y los datos recién cargados): `npm run probar`.

### Usuarios de prueba (clave `Demo12345`)

`admin@projectdesk.com` (ADMIN) · `lider@projectdesk.com` (LIDER) · `maria@projectdesk.com` y `carlos@projectdesk.com` (MIEMBRO)

## Endpoints

Base `/api`. Las rutas privadas requieren `Authorization: Bearer <token>`. Los errores responden `{ "error": "mensaje" }`.

| Módulo | Endpoints |
|---|---|
| Auth | `POST /auth/registro` · `POST /auth/login` · `GET/PUT /auth/perfil` · `PATCH /auth/clave` |
| Usuarios (ADMIN) | `GET /usuarios?buscar=` · `PATCH /usuarios/:id/rol` · `PATCH /usuarios/:id/estado` · `GET /usuarios/buscar?texto=` (ADMIN y LIDER) |
| Proyectos | `GET/POST /proyectos` · `GET/PUT/DELETE /proyectos/:id` · `POST /proyectos/:id/miembros` · `DELETE /proyectos/:id/miembros/:usuarioId` · `GET /proyectos/:id/equipo` · `GET /proyectos/:id/actividad` |
| Tareas | `GET/POST /proyectos/:id/tareas` · `GET /tareas/mias` · `GET/PUT/DELETE /tareas/:id` · `PATCH /tareas/:id/estado` |
| Comentarios | `GET/POST /tareas/:id/comentarios` · `DELETE /comentarios/:id` |
| Etiquetas | `GET/POST /etiquetas` · `PUT/DELETE /etiquetas/:id` |
| Dashboard | `GET /dashboard` |
| Salud | `GET /salud` |

## Variables de entorno

| Variable | Uso |
|---|---|
| `PORT` | Puerto (Render lo asigna solo) |
| `DATABASE_URL` | Conexión a PostgreSQL |
| `DB_SSL` | `true` para Supabase |
| `JWT_SECRETO` | Clave para firmar los tokens |
| `JWT_EXPIRACION` | Duración de la sesión (por defecto `8h`) |
| `FRONTEND_URL` | Dominio del frontend permitido por CORS |
| `ZONA_HORARIA` | Zona para calcular tareas vencidas (por defecto `America/Lima`) |

## Tareas y reglas del equipo

Las tareas de cada integrante y las reglas obligatorias para trabajar en este repositorio están en [`ROADMAP.md`](ROADMAP.md).
