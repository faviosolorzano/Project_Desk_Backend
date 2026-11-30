import { consultar } from "../config/baseDatos.js";
import { noEncontrado, sinPermiso } from "../utils/ErrorHttp.js";
import { buscarTarea, esAdmin, verificarAccesoAlProyecto } from "./permisos.service.js";
import { registrarActividad } from "./actividad.service.js";

const SELECT_COMENTARIO = `
  SELECT c.id, c.contenido, c.creado_en AS "creadoEn",
         c.tarea_id AS "tareaId", c.autor_id AS "autorId", u.nombre AS "autorNombre"
  FROM comentarios c
  JOIN usuarios u ON u.id = c.autor_id
`;

// RF-32: comentarios de una tarea, del más reciente al más antiguo
export async function listarComentarios(usuario, tareaId) {
  const tarea = await buscarTarea(tareaId);
  await verificarAccesoAlProyecto(usuario, tarea.proyecto_id);

  const { rows } = await consultar(
    `${SELECT_COMENTARIO} WHERE c.tarea_id = $1 ORDER BY c.creado_en DESC, c.id DESC`,
    [tareaId]
  );
  return rows;
}

// RF-32: cualquier miembro del proyecto puede comentar
export async function crearComentario(usuario, tareaId, contenido) {
  const tarea = await buscarTarea(tareaId);
  await verificarAccesoAlProyecto(usuario, tarea.proyecto_id);

  const { rows } = await consultar(
    "INSERT INTO comentarios (tarea_id, autor_id, contenido) VALUES ($1, $2, $3) RETURNING id",
    [tareaId, usuario.id, contenido]
  );
  await registrarActividad({
    proyectoId: tarea.proyecto_id,
    usuarioId: usuario.id,
    tipo: "comentario",
    descripcion: `comentó en la tarea "${tarea.titulo}"`,
  });
  const { rows: comentario } = await consultar(`${SELECT_COMENTARIO} WHERE c.id = $1`, [rows[0].id]);
  return comentario[0];
}

// RF-33: solo el autor o un ADMIN pueden eliminar un comentario
export async function eliminarComentario(usuario, comentarioId) {
  const { rows } = await consultar("SELECT autor_id FROM comentarios WHERE id = $1", [comentarioId]);
  if (rows.length === 0) throw noEncontrado("Comentario no encontrado");

  const esAutor = rows[0].autor_id === usuario.id;
  if (!esAutor && !esAdmin(usuario)) {
    throw sinPermiso("Solo el autor o un administrador pueden eliminar este comentario");
  }

  await consultar("DELETE FROM comentarios WHERE id = $1", [comentarioId]);
}
