import { consultar } from "../config/baseDatos.js";
import { noEncontrado } from "../utils/ErrorHttp.js";

// Las etiquetas son globales: las mismas sirven para todos los proyectos
export async function listarEtiquetas() {
  const { rows } = await consultar(
    `SELECT e.id, e.nombre, e.color,
            (SELECT count(*)::int FROM tarea_etiquetas te WHERE te.etiqueta_id = e.id) AS "totalTareas"
     FROM etiquetas e
     ORDER BY e.nombre`
  );
  return rows;
}

// RF-30. Si el nombre ya existe, PostgreSQL rechaza el INSERT (UNIQUE) y se responde 409
export async function crearEtiqueta({ nombre, color }) {
  const { rows } = await consultar(
    "INSERT INTO etiquetas (nombre, color) VALUES ($1, $2) RETURNING id, nombre, color",
    [nombre, color]
  );
  return rows[0];
}

export async function actualizarEtiqueta(etiquetaId, { nombre, color }) {
  const { rows } = await consultar(
    "UPDATE etiquetas SET nombre = $1, color = $2 WHERE id = $3 RETURNING id, nombre, color",
    [nombre, color, etiquetaId]
  );
  if (rows.length === 0) throw noEncontrado("Etiqueta no encontrada");
  return rows[0];
}

// Al borrar una etiqueta, ON DELETE CASCADE la quita de todas las tareas
export async function eliminarEtiqueta(etiquetaId) {
  const { rowCount } = await consultar("DELETE FROM etiquetas WHERE id = $1", [etiquetaId]);
  if (rowCount === 0) throw noEncontrado("Etiqueta no encontrada");
}
