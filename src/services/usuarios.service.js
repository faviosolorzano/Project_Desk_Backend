import { consultar } from "../config/baseDatos.js";
import { COLUMNAS_USUARIO } from "./auth.service.js";
import { datosInvalidos, noEncontrado } from "../utils/ErrorHttp.js";

// RF-08 y RF-11: lista de usuarios con búsqueda opcional por nombre o correo
export async function listarUsuarios({ busqueda }) {
  const { rows } = await consultar(
    `SELECT ${COLUMNAS_USUARIO}
     FROM usuarios
     WHERE $1::text IS NULL OR nombre ILIKE '%' || $1 || '%' OR correo ILIKE '%' || $1 || '%'
     ORDER BY creado_en DESC`,
    [busqueda]
  );
  return rows;
}

// Búsqueda reducida para invitar miembros a un proyecto: solo cuentas activas
// y solo los datos necesarios (id, nombre, correo).
export async function buscarUsuariosActivos({ busqueda }) {
  const { rows } = await consultar(
    `SELECT id, nombre, correo
     FROM usuarios
     WHERE activo AND (nombre ILIKE '%' || $1 || '%' OR correo ILIKE '%' || $1 || '%')
     ORDER BY nombre
     LIMIT 10`,
    [busqueda]
  );
  return rows;
}

// RF-09: el administrador cambia el rol de otro usuario
export async function cambiarRol(adminId, usuarioId, rol) {
  if (adminId === usuarioId) {
    throw datosInvalidos("No puedes cambiar tu propio rol");
  }
  const { rows } = await consultar(
    `UPDATE usuarios SET rol = $1 WHERE id = $2 RETURNING ${COLUMNAS_USUARIO}`,
    [rol, usuarioId]
  );
  if (rows.length === 0) throw noEncontrado("Usuario no encontrado");
  return rows[0];
}

// RF-10: activar o desactivar. Regla RN-08: el historial del usuario se conserva.
export async function cambiarEstado(adminId, usuarioId, activo) {
  if (adminId === usuarioId) {
    throw datosInvalidos("No puedes desactivar tu propia cuenta");
  }
  const { rows } = await consultar(
    `UPDATE usuarios SET activo = $1 WHERE id = $2 RETURNING ${COLUMNAS_USUARIO}`,
    [activo, usuarioId]
  );
  if (rows.length === 0) throw noEncontrado("Usuario no encontrado");
  return rows[0];
}
