import jwt from "jsonwebtoken";
import { entorno } from "../config/entorno.js";

// El token solo guarda el id y el rol. Nunca datos sensibles como la contraseña.
export function generarToken(usuario) {
  return jwt.sign({ id: usuario.id, rol: usuario.rol }, entorno.jwtSecreto, {
    expiresIn: entorno.jwtExpiracion,
  });
}

// Lanza un error si el token fue alterado o ya expiró
export function leerToken(token) {
  return jwt.verify(token, entorno.jwtSecreto);
}
