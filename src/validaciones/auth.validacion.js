import { validarClave, validarCorreo, validarTexto } from "../utils/validar.js";

export function validarRegistro(cuerpo = {}) {
  return {
    nombre: validarTexto(cuerpo.nombre, "nombre", { minimo: 2, maximo: 100 }),
    correo: validarCorreo(cuerpo.correo),
    clave: validarClave(cuerpo.clave),
  };
}

export function validarLogin(cuerpo = {}) {
  return {
    correo: validarCorreo(cuerpo.correo),
    clave: validarTexto(cuerpo.clave, "clave", { maximo: 72 }),
  };
}

export function validarActualizarPerfil(cuerpo = {}) {
  return {
    nombre: validarTexto(cuerpo.nombre, "nombre", { minimo: 2, maximo: 100 }),
  };
}

export function validarCambioClave(cuerpo = {}) {
  return {
    claveActual: validarTexto(cuerpo.claveActual, "claveActual", { maximo: 72 }),
    claveNueva: validarClave(cuerpo.claveNueva, "clave nueva"),
  };
}
