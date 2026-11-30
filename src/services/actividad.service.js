import { consultar } from "../config/baseDatos.js";
import { verificarAccesoAlProyecto } from "./permisos.service.js";

// Guarda una acción en el historial del proyecto.
// "ejecutor" puede ser el cliente de una transacción (para que se guarde junto con la acción)
// o nada, y entonces se usa una consulta normal.
export async function registrarActividad({ proyectoId, usuarioId, tipo, descripcion }, ejecutor) {
  const sql = `INSERT INTO actividad (proyecto_id, usuario_id, tipo, descripcion) VALUES ($1, $2, $3, $4)`;
  const parametros = [proyectoId, usuarioId, tipo, descripcion];
  if (ejecutor) {
    await ejecutor.query(sql, parametros);
  } else {
    await consultar(sql, parametros);
  }
}

// Historial del proyecto, lo más reciente primero
export async function listarActividad(usuario, proyectoId) {
  await verificarAccesoAlProyecto(usuario, proyectoId);

  const { rows } = await consultar(
    `SELECT a.id, a.tipo, a.descripcion, a.creado_en AS "creadoEn",
            a.usuario_id AS "usuarioId", COALESCE(u.nombre, 'Usuario eliminado') AS "usuarioNombre"
     FROM actividad a
     LEFT JOIN usuarios u ON u.id = a.usuario_id
     WHERE a.proyecto_id = $1
     ORDER BY a.creado_en DESC, a.id DESC
     LIMIT 50`,
    [proyectoId]
  );
  return rows;
}
