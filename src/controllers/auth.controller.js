// Los controladores solo hacen tres cosas:
// 1) toman y validan los datos de la petición, 2) llaman al servicio, 3) responden.

import * as authService from "../services/auth.service.js";
import {
  validarActualizarPerfil,
  validarCambioClave,
  validarLogin,
  validarRegistro,
} from "../validaciones/auth.validacion.js";

export async function registrar(req, res) {
  const datos = validarRegistro(req.body);
  const resultado = await authService.registrarUsuario(datos);
  res.status(201).json(resultado);
}

export async function login(req, res) {
  const datos = validarLogin(req.body);
  const resultado = await authService.iniciarSesion(datos);
  res.json(resultado);
}

export async function verPerfil(req, res) {
  const perfil = await authService.obtenerPerfil(req.usuario.id);
  res.json(perfil);
}

export async function editarPerfil(req, res) {
  const datos = validarActualizarPerfil(req.body);
  const perfil = await authService.actualizarPerfil(req.usuario.id, datos);
  res.json(perfil);
}

export async function cambiarClave(req, res) {
  const datos = validarCambioClave(req.body);
  await authService.cambiarClave(req.usuario.id, datos);
  res.json({ mensaje: "Contraseña actualizada correctamente" });
}
