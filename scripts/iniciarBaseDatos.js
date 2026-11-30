// Crea las tablas (db/schema.sql) y carga datos de prueba para la demo.
// Uso, desde la carpeta api:  npm run db:iniciar
// ATENCIÓN: borra todos los datos existentes.

import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { pool, HOY } from "../src/config/baseDatos.js";

const CLAVE_DE_PRUEBA = "Demo12345";

const usuariosDePrueba = [
  { nombre: "Ana Admin", correo: "admin@projectdesk.com", rol: "ADMIN" },
  { nombre: "Luis Líder", correo: "lider@projectdesk.com", rol: "LIDER" },
  { nombre: "María Miembro", correo: "maria@projectdesk.com", rol: "MIEMBRO" },
  { nombre: "Carlos Miembro", correo: "carlos@projectdesk.com", rol: "MIEMBRO" },
];

const etiquetasDePrueba = [
  { nombre: "Frontend", color: "#2563eb" },
  { nombre: "Backend", color: "#16a34a" },
  { nombre: "Bug", color: "#dc2626" },
  { nombre: "Documentación", color: "#9333ea" },
];

async function iniciarBaseDatos() {
  const esquema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  await pool.query(esquema);
  console.log("✔ Tablas creadas");

  const claveHash = await bcrypt.hash(CLAVE_DE_PRUEBA, 10);
  const idsUsuarios = {};
  for (const usuario of usuariosDePrueba) {
    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, correo, clave_hash, rol) VALUES ($1, $2, $3, $4) RETURNING id`,
      [usuario.nombre, usuario.correo, claveHash, usuario.rol]
    );
    idsUsuarios[usuario.rol === "MIEMBRO" ? usuario.correo : usuario.rol] = rows[0].id;
  }
  console.log(`✔ ${usuariosDePrueba.length} usuarios creados (clave: ${CLAVE_DE_PRUEBA})`);

  const idsEtiquetas = [];
  for (const etiqueta of etiquetasDePrueba) {
    const { rows } = await pool.query(
      `INSERT INTO etiquetas (nombre, color) VALUES ($1, $2) RETURNING id`,
      [etiqueta.nombre, etiqueta.color]
    );
    idsEtiquetas.push(rows[0].id);
  }
  console.log(`✔ ${etiquetasDePrueba.length} etiquetas creadas`);

  const liderId = idsUsuarios.LIDER;
  const mariaId = idsUsuarios["maria@projectdesk.com"];
  const carlosId = idsUsuarios["carlos@projectdesk.com"];

  const { rows: proyectos } = await pool.query(
    `INSERT INTO proyectos (nombre, descripcion, fecha_inicio, fecha_fin, lider_id)
     VALUES ('Lanzamiento Web', 'Sitio web corporativo de la empresa', ${HOY} - 10, ${HOY} + 20, $1)
     RETURNING id`,
    [liderId]
  );
  const proyectoId = proyectos[0].id;

  await pool.query(
    `INSERT INTO proyecto_miembros (proyecto_id, usuario_id) VALUES ($1, $2), ($1, $3), ($1, $4)`,
    [proyectoId, liderId, mariaId, carlosId]
  );

  const tareasDePrueba = [
    ["Diseñar la página de inicio", "hecho", "alta", 5, mariaId, [0]],
    ["Crear API de contacto", "en_progreso", "alta", 2, carlosId, [1]],
    ["Corregir menú en celulares", "pendiente", "media", -1, mariaId, [0, 2]],
    ["Escribir manual de usuario", "pendiente", "baja", 10, carlosId, [3]],
    ["Configurar dominio", "pendiente", "media", 4, null, []],
  ];

  for (const [titulo, estado, prioridad, diasParaVencer, responsableId, etiquetas] of tareasDePrueba) {
    const { rows } = await pool.query(
      `INSERT INTO tareas (proyecto_id, titulo, estado, prioridad, fecha_limite, responsable_id, creado_por)
       VALUES ($1, $2, $3, $4, ${HOY} + $5::integer, $6, $7) RETURNING id`,
      [proyectoId, titulo, estado, prioridad, diasParaVencer, responsableId, liderId]
    );
    for (const indice of etiquetas) {
      await pool.query(`INSERT INTO tarea_etiquetas (tarea_id, etiqueta_id) VALUES ($1, $2)`, [
        rows[0].id,
        idsEtiquetas[indice],
      ]);
    }
  }
  console.log(`✔ 1 proyecto y ${tareasDePrueba.length} tareas de ejemplo creados`);

  // Historial de ejemplo, como si el equipo hubiera trabajado en los últimos días
  const historialDePrueba = [
    [liderId, "proyecto_creado", "creó el proyecto", "10 days"],
    [liderId, "miembro_agregado", "agregó a María Miembro al equipo", "10 days"],
    [liderId, "miembro_agregado", "agregó a Carlos Miembro al equipo", "10 days"],
    [liderId, "tarea_creada", 'creó la tarea "Diseñar la página de inicio"', "9 days"],
    [liderId, "tarea_creada", 'creó la tarea "Crear API de contacto"', "9 days"],
    [liderId, "tarea_creada", 'creó la tarea "Corregir menú en celulares"', "8 days"],
    [liderId, "tarea_creada", 'creó la tarea "Escribir manual de usuario"', "8 days"],
    [liderId, "tarea_creada", 'creó la tarea "Configurar dominio"', "7 days"],
    [mariaId, "tarea_completada", 'completó la tarea "Diseñar la página de inicio"', "3 days"],
    [carlosId, "tarea_movida", 'movió la tarea "Crear API de contacto" a En progreso', "1 day"],
  ];
  for (const [usuarioId, tipo, descripcion, haceCuanto] of historialDePrueba) {
    await pool.query(
      `INSERT INTO actividad (proyecto_id, usuario_id, tipo, descripcion, creado_en)
       VALUES ($1, $2, $3, $4, now() - $5::interval)`,
      [proyectoId, usuarioId, tipo, descripcion, haceCuanto]
    );
  }
  console.log(`✔ ${historialDePrueba.length} registros de actividad creados`);
}

try {
  await iniciarBaseDatos();
  console.log("Base de datos lista.");
} catch (error) {
  console.error("No se pudo iniciar la base de datos:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
