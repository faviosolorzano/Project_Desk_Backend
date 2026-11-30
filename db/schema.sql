-- =====================================================================
-- Project Desk · Esquema de base de datos (PostgreSQL)
-- Se puede ejecutar varias veces: borra las tablas y las vuelve a crear.
-- En Supabase: SQL Editor > pegar este archivo > Run
-- o desde la carpeta api:  npm run db:iniciar
-- =====================================================================

DROP TABLE IF EXISTS actividad        CASCADE;
DROP TABLE IF EXISTS comentarios      CASCADE;
DROP TABLE IF EXISTS tarea_etiquetas  CASCADE;
DROP TABLE IF EXISTS etiquetas        CASCADE;
DROP TABLE IF EXISTS tareas           CASCADE;
DROP TABLE IF EXISTS proyecto_miembros CASCADE;
DROP TABLE IF EXISTS proyectos        CASCADE;
DROP TABLE IF EXISTS usuarios         CASCADE;

-- ---------------------------------------------------------------------
-- USUARIOS: cuentas del sistema y su rol global
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre      varchar(100) NOT NULL CHECK (char_length(trim(nombre)) >= 2),
  correo      varchar(150) NOT NULL UNIQUE,          -- se guarda en minúsculas
  clave_hash  text         NOT NULL,                 -- contraseña cifrada con bcrypt
  rol         varchar(10)  NOT NULL DEFAULT 'MIEMBRO'
              CHECK (rol IN ('ADMIN', 'LIDER', 'MIEMBRO')),
  activo      boolean      NOT NULL DEFAULT true,
  creado_en   timestamptz  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- PROYECTOS: cada proyecto tiene un único líder (quien lo creó)
-- ---------------------------------------------------------------------
CREATE TABLE proyectos (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre        varchar(100) NOT NULL CHECK (char_length(trim(nombre)) >= 1),
  descripcion   text,
  fecha_inicio  date,
  fecha_fin     date,
  estado        varchar(12) NOT NULL DEFAULT 'activo'
                CHECK (estado IN ('activo', 'finalizado', 'archivado')),
  lider_id      integer NOT NULL REFERENCES usuarios(id),
  creado_en     timestamptz NOT NULL DEFAULT now(),
  -- Regla RN-06: la fecha de fin no puede ser anterior a la de inicio
  CHECK (fecha_fin IS NULL OR fecha_inicio IS NULL OR fecha_fin >= fecha_inicio)
);

-- ---------------------------------------------------------------------
-- PROYECTO_MIEMBROS: relación N:M entre proyectos y usuarios
-- ---------------------------------------------------------------------
CREATE TABLE proyecto_miembros (
  proyecto_id  integer NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  usuario_id   integer NOT NULL REFERENCES usuarios(id)  ON DELETE CASCADE,
  unido_en     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (proyecto_id, usuario_id)               -- evita miembros duplicados
);

-- ---------------------------------------------------------------------
-- TAREAS: pertenecen a un proyecto y pueden tener un responsable
-- ---------------------------------------------------------------------
CREATE TABLE tareas (
  id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  proyecto_id     integer NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  titulo          varchar(150) NOT NULL CHECK (char_length(trim(titulo)) >= 1),
  descripcion     text,
  estado          varchar(12) NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente', 'en_progreso', 'hecho')),
  prioridad       varchar(5)  NOT NULL DEFAULT 'media'
                  CHECK (prioridad IN ('baja', 'media', 'alta')),
  fecha_limite    date,
  responsable_id  integer REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_por      integer REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en       timestamptz NOT NULL DEFAULT now(),
  actualizado_en  timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- ETIQUETAS: globales para todo el sistema (ej. "Bug", "Frontend")
-- ---------------------------------------------------------------------
CREATE TABLE etiquetas (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre  varchar(30) NOT NULL UNIQUE,
  color   varchar(7)  NOT NULL DEFAULT '#64748b'
          CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);

-- ---------------------------------------------------------------------
-- TAREA_ETIQUETAS: relación N:M entre tareas y etiquetas
-- ---------------------------------------------------------------------
CREATE TABLE tarea_etiquetas (
  tarea_id     integer NOT NULL REFERENCES tareas(id)    ON DELETE CASCADE,
  etiqueta_id  integer NOT NULL REFERENCES etiquetas(id) ON DELETE CASCADE,
  PRIMARY KEY (tarea_id, etiqueta_id)
);

-- ---------------------------------------------------------------------
-- COMENTARIOS: mensajes de los miembros sobre una tarea
-- ---------------------------------------------------------------------
CREATE TABLE comentarios (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tarea_id   integer NOT NULL REFERENCES tareas(id)   ON DELETE CASCADE,
  autor_id   integer NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  contenido  text    NOT NULL CHECK (char_length(trim(contenido)) BETWEEN 1 AND 1000),
  creado_en  timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- ACTIVIDAD: historial de lo que se hizo en cada proyecto (quién, qué y cuándo).
-- La registra el backend automáticamente en cada acción.
-- ---------------------------------------------------------------------
CREATE TABLE actividad (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  proyecto_id  integer NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  usuario_id   integer REFERENCES usuarios(id) ON DELETE SET NULL,
  tipo         varchar(20) NOT NULL CHECK (tipo IN (
                 'proyecto_creado', 'proyecto_editado', 'miembro_agregado', 'miembro_quitado',
                 'tarea_creada', 'tarea_editada', 'tarea_movida', 'tarea_completada',
                 'tarea_eliminada', 'comentario')),
  descripcion  text NOT NULL,
  creado_en    timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Índices para las consultas más frecuentes
-- ---------------------------------------------------------------------
CREATE INDEX idx_proyectos_lider        ON proyectos (lider_id);
CREATE INDEX idx_miembros_usuario       ON proyecto_miembros (usuario_id);
CREATE INDEX idx_tareas_proyecto        ON tareas (proyecto_id);
CREATE INDEX idx_tareas_responsable     ON tareas (responsable_id);
CREATE INDEX idx_comentarios_tarea      ON comentarios (tarea_id);
CREATE INDEX idx_actividad_proyecto     ON actividad (proyecto_id, creado_en DESC);
