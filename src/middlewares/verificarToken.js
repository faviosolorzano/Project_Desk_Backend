import { consultar } from "../config/baseDatos.js";
import { leerToken } from "../utils/token.js";
import { noAutenticado } from "../utils/ErrorHttp.js";

// Comprueba que la petición traiga un token válido en la cabecera:
//   Authorization: Bearer <token>
// Si es válido, deja los datos del usuario en req.usuario.
export async function verificarToken(req, _res, next) {
  const cabecera = req.headers.authorization || "";
  const [tipo, token] = cabecera.split(" ");

  if (tipo !== "Bearer" || !token) {
    throw noAutenticado();
  }

  let datosToken;
  try {
    datosToken = leerToken(token);
  } catch {
    throw noAutenticado("La sesión no es válida o expiró. Inicia sesión nuevamente");
  }

  // Se consulta el usuario en la base de datos en cada petición para usar
  // su rol ACTUAL y bloquear de inmediato a las cuentas desactivadas.
  const { rows } = await consultar(
    "SELECT id, nombre, correo, rol, activo FROM usuarios WHERE id = $1",
    [datosToken.id]
  );
  const usuario = rows[0];

  if (!usuario || !usuario.activo) {
    throw noAutenticado("La cuenta no existe o está desactivada");
  }

  req.usuario = usuario;
  next();
}
