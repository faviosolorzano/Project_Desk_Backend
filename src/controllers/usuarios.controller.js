import * as usuariosService from "../services/usuarios.service.js";
import { LISTA_ROLES } from "../utils/constantes.js";
import { validarBooleano, validarId, validarOpcion, validarTextoOpcional } from "../utils/validar.js";
import { datosInvalidos } from "../utils/ErrorHttp.js";

export async function listar(req, res) {
  const busqueda = validarTextoOpcional(req.query.buscar, "buscar", { maximo: 100 });
  const usuarios = await usuariosService.listarUsuarios({ busqueda });
  res.json(usuarios);
}

export async function buscarParaInvitar(req, res) {
  const busqueda = validarTextoOpcional(req.query.texto, "texto", { maximo: 100 });
  if (!busqueda || busqueda.length < 2) {
    throw datosInvalidos("Escribe al menos 2 caracteres para buscar");
  }
  const usuarios = await usuariosService.buscarUsuariosActivos({ busqueda });
  res.json(usuarios);
}

export async function cambiarRol(req, res) {
  const usuarioId = validarId(req.params.id);
  const rol = validarOpcion(req.body?.rol, "rol", LISTA_ROLES);
  const usuario = await usuariosService.cambiarRol(req.usuario.id, usuarioId, rol);
  res.json(usuario);
}

export async function cambiarEstado(req, res) {
  const usuarioId = validarId(req.params.id);
  const activo = validarBooleano(req.body?.activo, "activo");
  const usuario = await usuariosService.cambiarEstado(req.usuario.id, usuarioId, activo);
  res.json(usuario);
}
