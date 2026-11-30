import { consultar, enTransaccion, HOY } from "../config/baseDatos.js";
import { registrarActividad } from "./actividad.service.js";
import { conflicto, datosInvalidos, noEncontrado } from "../utils/ErrorHttp.js";
import {
  esAdmin,
  verificarAccesoAlProyecto,
  verificarGestionDelProyecto,
} from "./permisos.service.js";

// Consulta base de un proyecto con su avance.
// RF-19: porcentaje de avance = tareas "hecho" / total de tareas × 100 (0 si no hay tareas)
const SELECT_PROYECTO = `
  SELECT
    p.id,
    p.nombre,
    p.descripcion,
    p.fecha_inicio AS "fechaInicio",
    p.fecha_fin    AS "fechaFin",
    p.estado,
    p.creado_en    AS "creadoEn",
    p.lider_id     AS "liderId",
    lider.nombre   AS "liderNombre",
    (SELECT count(*)::int FROM proyecto_miembros pm WHERE pm.proyecto_id = p.id) AS "totalMiembros",
    count(t.id)::int AS "totalTareas",
    count(t.id) FILTER (WHERE t.estado = 'hecho')::int AS "tareasCompletadas",
    CASE
      WHEN count(t.id) = 0 THEN 0
      ELSE round(100.0 * count(t.id) FILTER (WHERE t.estado = 'hecho') / count(t.id))::int
    END AS "porcentajeAvance"
  FROM proyectos p
  JOIN usuarios lider ON lider.id = p.lider_id
  LEFT JOIN tareas t ON t.proyecto_id = p.id
`;

// RF-13: ADMIN ve todos los proyectos; los demás, solo aquellos donde son miembros
export async function listarProyectos(usuario) {
  const verTodos = esAdmin(usuario);
  const { rows } = await consultar(
    `${SELECT_PROYECTO}
     WHERE $1::boolean
        OR EXISTS (SELECT 1 FROM proyecto_miembros pm WHERE pm.proyecto_id = p.id AND pm.usuario_id = $2)
     GROUP BY p.id, lider.nombre
     ORDER BY p.creado_en DESC`,
    [verTodos, usuario.id]
  );
  return rows;
}

// RF-12: el creador queda como líder y también como miembro (en una sola transacción)
export async function crearProyecto(usuario, datos) {
  const proyectoId = await enTransaccion(async (cliente) => {
    const { rows } = await cliente.query(
      `INSERT INTO proyectos (nombre, descripcion, fecha_inicio, fecha_fin, lider_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [datos.nombre, datos.descripcion, datos.fechaInicio, datos.fechaFin, usuario.id]
    );
    const nuevoId = rows[0].id;

    await cliente.query("INSERT INTO proyecto_miembros (proyecto_id, usuario_id) VALUES ($1, $2)", [
      nuevoId,
      usuario.id,
    ]);
    await registrarActividad(
      { proyectoId: nuevoId, usuarioId: usuario.id, tipo: "proyecto_creado", descripcion: "creó el proyecto" },
      cliente
    );
    return nuevoId;
  });

  return obtenerProyecto(usuario, proyectoId);
}

// RF-14: detalle del proyecto con la lista de sus miembros
export async function obtenerProyecto(usuario, proyectoId) {
  await verificarAccesoAlProyecto(usuario, proyectoId);

  const { rows } = await consultar(
    `${SELECT_PROYECTO} WHERE p.id = $1 GROUP BY p.id, lider.nombre`,
    [proyectoId]
  );
  const proyecto = rows[0];
  proyecto.miembros = await listarMiembros(proyectoId);

  // Datos útiles para que el frontend muestre u oculte botones
  proyecto.puedoGestionar = esAdmin(usuario) || proyecto.liderId === usuario.id;
  return proyecto;
}

async function listarMiembros(proyectoId) {
  const { rows } = await consultar(
    `SELECT u.id, u.nombre, u.correo, u.rol, u.activo, pm.unido_en AS "unidoEn",
            (u.id = p.lider_id) AS "esLider"
     FROM proyecto_miembros pm
     JOIN usuarios u  ON u.id = pm.usuario_id
     JOIN proyectos p ON p.id = pm.proyecto_id
     WHERE pm.proyecto_id = $1
     ORDER BY "esLider" DESC, u.nombre`,
    [proyectoId]
  );
  return rows;
}

// RF-15
export async function actualizarProyecto(usuario, proyectoId, datos) {
  await verificarGestionDelProyecto(usuario, proyectoId);

  await consultar(
    `UPDATE proyectos
     SET nombre = $1, descripcion = $2, fecha_inicio = $3, fecha_fin = $4, estado = $5
     WHERE id = $6`,
    [datos.nombre, datos.descripcion, datos.fechaInicio, datos.fechaFin, datos.estado, proyectoId]
  );
  await registrarActividad({
    proyectoId,
    usuarioId: usuario.id,
    tipo: "proyecto_editado",
    descripcion: "actualizó los datos del proyecto",
  });
  return obtenerProyecto(usuario, proyectoId);
}

// RF-16 y RN-07: ON DELETE CASCADE borra miembros, tareas, etiquetas de tareas y comentarios
export async function eliminarProyecto(usuario, proyectoId) {
  await verificarGestionDelProyecto(usuario, proyectoId);
  await consultar("DELETE FROM proyectos WHERE id = $1", [proyectoId]);
}

// RF-17
export async function agregarMiembro(usuario, proyectoId, nuevoMiembroId) {
  await verificarGestionDelProyecto(usuario, proyectoId);

  const { rows } = await consultar("SELECT nombre, activo FROM usuarios WHERE id = $1", [nuevoMiembroId]);
  if (rows.length === 0) throw noEncontrado("El usuario que intentas agregar no existe");
  if (!rows[0].activo) throw datosInvalidos("No se puede agregar una cuenta desactivada");

  await enTransaccion(async (cliente) => {
    const { rowCount } = await cliente.query(
      `INSERT INTO proyecto_miembros (proyecto_id, usuario_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [proyectoId, nuevoMiembroId]
    );
    if (rowCount === 0) throw conflicto("Ese usuario ya es miembro del proyecto");

    await registrarActividad(
      {
        proyectoId,
        usuarioId: usuario.id,
        tipo: "miembro_agregado",
        descripcion: `agregó a ${rows[0].nombre} al equipo`,
      },
      cliente
    );
  });

  return listarMiembros(proyectoId);
}

// RF-18: al quitar a un miembro, sus tareas de ESTE proyecto quedan sin asignar
export async function quitarMiembro(usuario, proyectoId, miembroId) {
  const proyecto = await verificarGestionDelProyecto(usuario, proyectoId);
  if (proyecto.lider_id === miembroId) {
    throw datosInvalidos("No se puede quitar al líder del proyecto");
  }

  await enTransaccion(async (cliente) => {
    const { rowCount } = await cliente.query(
      "DELETE FROM proyecto_miembros WHERE proyecto_id = $1 AND usuario_id = $2",
      [proyectoId, miembroId]
    );
    if (rowCount === 0) throw noEncontrado("Ese usuario no es miembro del proyecto");

    await cliente.query(
      `UPDATE tareas SET responsable_id = NULL, actualizado_en = now()
       WHERE proyecto_id = $1 AND responsable_id = $2`,
      [proyectoId, miembroId]
    );

    const { rows } = await cliente.query("SELECT nombre FROM usuarios WHERE id = $1", [miembroId]);
    await registrarActividad(
      {
        proyectoId,
        usuarioId: usuario.id,
        tipo: "miembro_quitado",
        descripcion: `quitó a ${rows[0].nombre} del equipo`,
      },
      cliente
    );
  });

  return listarMiembros(proyectoId);
}

// Progreso de cada integrante dentro del proyecto (pestaña "Equipo y progreso")
export async function obtenerProgresoDelEquipo(usuario, proyectoId) {
  await verificarAccesoAlProyecto(usuario, proyectoId);

  const { rows: integrantes } = await consultar(
    `SELECT
       u.id,
       u.nombre,
       (u.id = p.lider_id) AS "esLider",
       count(t.id)::int AS "tareasAsignadas",
       count(t.id) FILTER (WHERE t.estado = 'hecho')::int       AS "tareasCompletadas",
       count(t.id) FILTER (WHERE t.estado = 'en_progreso')::int AS "tareasEnProgreso",
       count(t.id) FILTER (WHERE t.estado = 'pendiente')::int   AS "tareasPendientes",
       count(t.id) FILTER (WHERE t.fecha_limite < ${HOY} AND t.estado <> 'hecho')::int AS "tareasVencidas",
       CASE WHEN count(t.id) = 0 THEN 0
            ELSE round(100.0 * count(t.id) FILTER (WHERE t.estado = 'hecho') / count(t.id))::int
       END AS "porcentajeAvance",
       (SELECT t2.titulo FROM tareas t2
        WHERE t2.proyecto_id = p.id AND t2.responsable_id = u.id AND t2.estado = 'en_progreso'
        ORDER BY t2.actualizado_en DESC LIMIT 1) AS "trabajandoEn",
       (SELECT t2.titulo FROM tareas t2
        WHERE t2.proyecto_id = p.id AND t2.responsable_id = u.id AND t2.estado = 'hecho'
        ORDER BY t2.actualizado_en DESC LIMIT 1) AS "ultimaCompletada"
     FROM proyecto_miembros pm
     JOIN usuarios u  ON u.id = pm.usuario_id
     JOIN proyectos p ON p.id = pm.proyecto_id
     LEFT JOIN tareas t ON t.proyecto_id = p.id AND t.responsable_id = u.id
     WHERE pm.proyecto_id = $1
     GROUP BY u.id, u.nombre, p.id, p.lider_id
     ORDER BY "esLider" DESC, u.nombre`,
    [proyectoId]
  );

  const { rows } = await consultar(
    "SELECT count(*)::int AS total FROM tareas WHERE proyecto_id = $1 AND responsable_id IS NULL",
    [proyectoId]
  );

  return { integrantes, tareasSinAsignar: rows[0].total };
}
