// Funciones pequeñas para validar los datos que llegan en las peticiones.
// Cada una devuelve el valor limpio o lanza un error 400 con un mensaje claro.

import { datosInvalidos } from "./ErrorHttp.js";

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const FORMATO_COLOR = /^#[0-9A-Fa-f]{6}$/;

export function validarId(valor, campo = "id") {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0) {
    throw datosInvalidos(`El campo "${campo}" debe ser un número entero positivo`);
  }
  return numero;
}

export function validarIdOpcional(valor, campo) {
  if (valor === undefined || valor === null || valor === "") return null;
  return validarId(valor, campo);
}

export function validarTexto(valor, campo, { minimo = 1, maximo = 255 } = {}) {
  if (typeof valor !== "string" || valor.trim().length < minimo) {
    throw datosInvalidos(`El campo "${campo}" es obligatorio (mínimo ${minimo} caracteres)`);
  }
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw datosInvalidos(`El campo "${campo}" admite como máximo ${maximo} caracteres`);
  }
  return texto;
}

export function validarTextoOpcional(valor, campo, { maximo = 2000 } = {}) {
  if (valor === undefined || valor === null || valor === "") return null;
  if (typeof valor !== "string") throw datosInvalidos(`El campo "${campo}" debe ser texto`);
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw datosInvalidos(`El campo "${campo}" admite como máximo ${maximo} caracteres`);
  }
  return texto || null;
}

export function validarCorreo(valor) {
  const correo = validarTexto(valor, "correo", { maximo: 150 }).toLowerCase();
  if (!FORMATO_CORREO.test(correo)) throw datosInvalidos("El correo no tiene un formato válido");
  return correo;
}

export function validarClave(valor, campo = "clave") {
  if (typeof valor !== "string" || valor.length < 8) {
    throw datosInvalidos(`La ${campo} debe tener al menos 8 caracteres`);
  }
  if (valor.length > 72) throw datosInvalidos(`La ${campo} admite como máximo 72 caracteres`);
  if (!/\p{L}/u.test(valor) || !/\d/.test(valor)) {
    throw datosInvalidos("La contraseña debe tener al menos una letra y un número");
  }
  return valor;
}

export function validarOpcion(valor, campo, opciones) {
  if (!opciones.includes(valor)) {
    throw datosInvalidos(`El campo "${campo}" debe ser uno de: ${opciones.join(", ")}`);
  }
  return valor;
}

// Acepta "AAAA-MM-DD" y comprueba que sea una fecha real (ej. rechaza 2026-02-30)
export function validarFechaOpcional(valor, campo) {
  if (valor === undefined || valor === null || valor === "") return null;
  if (typeof valor !== "string" || !FORMATO_FECHA.test(valor)) {
    throw datosInvalidos(`El campo "${campo}" debe tener el formato AAAA-MM-DD`);
  }
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    throw datosInvalidos(`El campo "${campo}" no es una fecha válida`);
  }
  return valor;
}

export function validarColor(valor) {
  if (typeof valor !== "string" || !FORMATO_COLOR.test(valor)) {
    throw datosInvalidos('El color debe tener el formato hexadecimal "#RRGGBB"');
  }
  return valor.toLowerCase();
}

export function validarListaDeIds(valor, campo) {
  if (valor === undefined || valor === null) return [];
  if (!Array.isArray(valor)) throw datosInvalidos(`El campo "${campo}" debe ser una lista`);
  return [...new Set(valor.map((id) => validarId(id, campo)))];
}

export function validarBooleano(valor, campo) {
  if (typeof valor !== "boolean") throw datosInvalidos(`El campo "${campo}" debe ser true o false`);
  return valor;
}
