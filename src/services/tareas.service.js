import { consultar, enTransaccion, HOY } from "../config/baseDatos.js";
import { datosInvalidos, sinPermiso } from "../utils/ErrorHttp.js";
import { NOMBRE_ESTADO } from "../utils/constantes.js";
import { registrarActividad } from "./actividad.service.js";
import {
  buscarTarea,
  esMiembroDelProyecto,
  puedeCambiarEstadoDeTarea,
  verificarAccesoAlProyecto,
  verificarGestionDelProyecto,
} from "./permisos.service.js";

// Consulta base de una tarea con su responsable y sus etiquetas.
// RF-27: "vencida" se calcula al consultar (no se guarda), así siempre está al día.
// HOY es la fecha actual en la zona horaria del negocio (America/Lima).
const SELECT_TAREA = `
  SELECT
    t.id,
    t.proyecto_id     AS "proyectoId",
    p.nombre          AS "proyectoNombre",
    t.titulo,
    t.descripcion,
    t.estado,
    t.prioridad,
    t.fecha_limite    AS "fechaLimite",
    t.responsable_id  AS "responsableId",
    responsable.nombre AS "responsableNombre",
    (t.fecha_limite < ${HOY} AND t.estado <> 'hecho') AS vencida,
    t.creado_en       AS "creadoEn",
    t.actualizado_en  AS "actualizadoEn",
    COALESCE(
      (SELECT json_agg(json_build_object('id', e.id, 'nombre', e.nombre, 'color', e.color) ORDER BY e.nombre)
       FROM tarea_etiquetas te
       JOIN etiquetas e ON e.id = te.etiqueta_id
       WHERE te.tarea_id = t.id),
      '[]'::json
    ) AS etiquetas,
    (SELECT count(*)::int FROM comentarios c WHERE c.tarea_id = t.id) AS "totalComentarios"
  FROM tareas t
  JOIN proyectos p ON p.id = t.proyecto_id
  LEFT JOIN usuarios responsable ON responsable.id = t.responsable_id
`;

// Orden: primero las que vencen antes; las que no tienen fecha, al final
const ORDEN_POR_FECHA = `ORDER BY t.fecha_limite ASC NULLS LAST, t.id DESC`;

// Arma el WHERE de los filtros opcionales sin concatenar valores al SQL
function construirFiltros(filtros, condiciones, parametros) {
  if (filtros.estado) {
    parametros.push(filtros.estado);
    condiciones.push(`t.estado = $${parametros.length}`);
  }
  if (filtros.prioridad) {
    parametros.push(filtros.prioridad);
    condiciones.push(`t.prioridad = $${parametros.length}`);
  }
  if (filtros.responsableId) {
    parametros.push(filtros.responsableId);
    condiciones.push(`t.responsable_id = $${parametros.length}`);
  }
  if (filtros.etiquetaId) {
    parametros.push(filtros.etiquetaId);
    condiciones.push(
      `EXISTS (SELECT 1 FROM tarea_etiquetas te WHERE te.tarea_id = t.id AND te.etiqueta_id = $${parametros.length})`
    );
  }
  if (filtros.busqueda) {
    parametros.push(filtros.busqueda);
    condiciones.push(`t.titulo ILIKE '%' || $${parametros.length} || '%'`);
  }
  return `WHERE ${condiciones.join(" AND ")}`;
}

// RF-21, RF-28, RF-29: tareas de un proyecto (para el tablero Kanban)
export async function listarTareasDelProyecto(usuario, proyectoId, filtros) {
  await verificarAccesoAlProyecto(usuario, proyectoId);

  const parametros = [proyectoId];
  const where = construirFiltros(filtros, ["t.proyecto_id = $1"], parametros);
  const { rows } = await consultar(`${SELECT_TAREA} ${where} ${ORDEN_POR_FECHA}`, parametros);
  return rows;
}

// RF-26: todas las tareas asignadas al usuario, de todos sus proyectos
export async function listarMisTareas(usuario, filtros) {
  const parametros = [usuario.id];
  const where = construirFiltros(filtros, ["t.responsable_id = $1"], parametros);
  const { rows } = await consultar(`${SELECT_TAREA} ${where} ${ORDEN_POR_FECHA}`, parametros);
  return rows;
}

export async function obtenerTarea(usuario, tareaId) {
  const tarea = await buscarTarea(tareaId);
  await verificarAccesoAlProyecto(usuario, tarea.proyecto_id);
  return consultarTareaCompleta(tareaId);
}

async function consultarTareaCompleta(tareaId) {
  const { rows } = await consultar(`${SELECT_TAREA} WHERE t.id = $1`, [tareaId]);
  return rows[0];
}

// RN-03: el responsable debe ser miembro del proyecto
async function validarResponsable(proyectoId, responsableId) {
  if (responsableId && !(await esMiembroDelProyecto(proyectoId, responsableId))) {
    throw datosInvalidos("El responsable debe ser miembro del proyecto");
  }
}

async function guardarEtiquetas(cliente, tareaId, etiquetaIds) {
  await cliente.query("DELETE FROM tarea_etiquetas WHERE tarea_id = $1", [tareaId]);
  if (etiquetaIds.length === 0) return;

  // unnest convierte la lista [1, 2, 3] en filas; una sola consulta inserta todas
  const { rowCount } = await cliente.query(
    `INSERT INTO tarea_etiquetas (tarea_id, etiqueta_id)
     SELECT $1, e.id FROM etiquetas e WHERE e.id = ANY($2::int[])`,
    [tareaId, etiquetaIds]
  );
  if (rowCount !== etiquetaIds.length) {
    throw datosInvalidos("Alguna de las etiquetas indicadas no existe");
  }
}

// RF-20 y RF-31
export async function crearTarea(usuario, proyectoId, datos) {
  await verificarGestionDelProyecto(usuario, proyectoId);
  await validarResponsable(proyectoId, datos.responsableId);

  const tareaId = await enTransaccion(async (cliente) => {
    const { rows } = await cliente.query(
      `INSERT INTO tareas (proyecto_id, titulo, descripcion, estado, prioridad, fecha_limite, responsable_id, creado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        proyectoId,
        datos.titulo,
        datos.descripcion,
        datos.estado,
        datos.prioridad,
        datos.fechaLimite,
        datos.responsableId,
        usuario.id,
      ]
    );
    await guardarEtiquetas(cliente, rows[0].id, datos.etiquetaIds);
    await registrarActividad(
      {
        proyectoId,
        usuarioId: usuario.id,
        tipo: "tarea_creada",
        descripcion: `creó la tarea "${datos.titulo}"`,
      },
      cliente
    );
    return rows[0].id;
  });

  return consultarTareaCompleta(tareaId);
}

// Texto del historial cuando una tarea cambia de estado
function describirCambioDeEstado(titulo, estado) {
  if (estado === "hecho") {
    return { tipo: "tarea_completada", descripcion: `completó la tarea "${titulo}"` };
  }
  return { tipo: "tarea_movida", descripcion: `movió la tarea "${titulo}" a ${NOMBRE_ESTADO[estado]}` };
}

// RF-23, RF-25 y RF-31
export async function actualizarTarea(usuario, tareaId, datos) {
  const tarea = await buscarTarea(tareaId);
  await verificarGestionDelProyecto(usuario, tarea.proyecto_id);
  await validarResponsable(tarea.proyecto_id, datos.responsableId);

  await enTransaccion(async (cliente) => {
    await cliente.query(
      `UPDATE tareas
       SET titulo = $1, descripcion = $2, estado = $3, prioridad = $4,
           fecha_limite = $5, responsable_id = $6, actualizado_en = now()
       WHERE id = $7`,
      [
        datos.titulo,
        datos.descripcion,
        datos.estado,
        datos.prioridad,
        datos.fechaLimite,
        datos.responsableId,
        tareaId,
      ]
    );
    await guardarEtiquetas(cliente, tareaId, datos.etiquetaIds);

    // Si al editar también cambió el estado, se registra como movida/completada
    const cambio =
      tarea.estado !== datos.estado
        ? describirCambioDeEstado(datos.titulo, datos.estado)
        : { tipo: "tarea_editada", descripcion: `editó la tarea "${datos.titulo}"` };
    await registrarActividad(
      { proyectoId: tarea.proyecto_id, usuarioId: usuario.id, ...cambio },
      cliente
    );
  });

  return consultarTareaCompleta(tareaId);
}

// RF-22: mover la tarea en el tablero Kanban
export async function cambiarEstadoTarea(usuario, tareaId, estado) {
  const tarea = await buscarTarea(tareaId);

  if (!puedeCambiarEstadoDeTarea(usuario, tarea)) {
    throw sinPermiso("Solo puedes cambiar el estado de las tareas asignadas a ti");
  }

  // Si el estado no cambia, no se guarda nada ni se ensucia el historial
  if (tarea.estado !== estado) {
    await enTransaccion(async (cliente) => {
      await cliente.query("UPDATE tareas SET estado = $1, actualizado_en = now() WHERE id = $2", [
        estado,
        tareaId,
      ]);
      await registrarActividad(
        {
          proyectoId: tarea.proyecto_id,
          usuarioId: usuario.id,
          ...describirCambioDeEstado(tarea.titulo, estado),
        },
        cliente
      );
    });
  }
  return consultarTareaCompleta(tareaId);
}

// RF-24
export async function eliminarTarea(usuario, tareaId) {
  const tarea = await buscarTarea(tareaId);
  await verificarGestionDelProyecto(usuario, tarea.proyecto_id);

  await enTransaccion(async (cliente) => {
    await cliente.query("DELETE FROM tareas WHERE id = $1", [tareaId]);
    await registrarActividad(
      {
        proyectoId: tarea.proyecto_id,
        usuarioId: usuario.id,
        tipo: "tarea_eliminada",
        descripcion: `eliminó la tarea "${tarea.titulo}"`,
      },
      cliente
    );
  });
}
