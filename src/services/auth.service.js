import bcrypt from "bcryptjs";
import { consultar } from "../config/baseDatos.js";
import { generarToken } from "../utils/token.js";
import { ROLES } from "../utils/constantes.js";
import { conflicto, datosInvalidos, noAutenticado, noEncontrado } from "../utils/ErrorHttp.js";

// Número de rondas de bcrypt: más rondas = más seguro pero más lento
const RONDAS_CIFRADO = 10;

// Columnas públicas del usuario (nunca se devuelve clave_hash)
export const COLUMNAS_USUARIO = `id, nombre, correo, rol, activo, creado_en AS "creadoEn"`;

export async function registrarUsuario({ nombre, correo, clave }) {
  const { rows: existentes } = await consultar("SELECT id FROM usuarios WHERE correo = $1", [correo]);
  if (existentes.length > 0) {
    throw conflicto("Ya existe una cuenta con ese correo");
  }

  // La contraseña se guarda cifrada: si alguien roba la base de datos no puede leerla
  const claveHash = await bcrypt.hash(clave, RONDAS_CIFRADO);

  // Regla RN-01: toda cuenta nueva empieza con el rol MIEMBRO
  const { rows } = await consultar(
    `INSERT INTO usuarios (nombre, correo, clave_hash, rol)
     VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNAS_USUARIO}`,
    [nombre, correo, claveHash, ROLES.MIEMBRO]
  );
  const usuario = rows[0];

  return { token: generarToken(usuario), usuario };
}

export async function iniciarSesion({ correo, clave }) {
  const { rows } = await consultar(
    `SELECT ${COLUMNAS_USUARIO}, clave_hash FROM usuarios WHERE correo = $1`,
    [correo]
  );
  const usuarioEncontrado = rows[0];

  // Mismo mensaje si el correo no existe o si la clave es incorrecta,
  // para no revelar qué correos están registrados.
  const claveEsCorrecta =
    usuarioEncontrado && (await bcrypt.compare(clave, usuarioEncontrado.clave_hash));
  if (!claveEsCorrecta) {
    throw noAutenticado("Credenciales inválidas");
  }

  if (!usuarioEncontrado.activo) {
    throw noAutenticado("Tu cuenta está desactivada. Contacta al administrador");
  }

  const { clave_hash: _claveHash, ...usuario } = usuarioEncontrado;
  return { token: generarToken(usuario), usuario };
}

export async function obtenerPerfil(usuarioId) {
  const { rows } = await consultar(`SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE id = $1`, [usuarioId]);
  if (rows.length === 0) throw noEncontrado("Usuario no encontrado");
  return rows[0];
}

export async function actualizarPerfil(usuarioId, { nombre }) {
  const { rows } = await consultar(
    `UPDATE usuarios SET nombre = $1 WHERE id = $2 RETURNING ${COLUMNAS_USUARIO}`,
    [nombre, usuarioId]
  );
  return rows[0];
}

export async function cambiarClave(usuarioId, { claveActual, claveNueva }) {
  const { rows } = await consultar("SELECT clave_hash FROM usuarios WHERE id = $1", [usuarioId]);
  const claveActualEsCorrecta = await bcrypt.compare(claveActual, rows[0].clave_hash);
  if (!claveActualEsCorrecta) {
    throw datosInvalidos("La contraseña actual es incorrecta");
  }

  const nuevaClaveHash = await bcrypt.hash(claveNueva, RONDAS_CIFRADO);
  await consultar("UPDATE usuarios SET clave_hash = $1 WHERE id = $2", [nuevaClaveHash, usuarioId]);
}
