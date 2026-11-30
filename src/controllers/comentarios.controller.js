import * as comentariosService from "../services/comentarios.service.js";
import { validarId, validarTexto } from "../utils/validar.js";

export async function listar(req, res) {
  const tareaId = validarId(req.params.id);
  const comentarios = await comentariosService.listarComentarios(req.usuario, tareaId);
  res.json(comentarios);
}

export async function crear(req, res) {
  const tareaId = validarId(req.params.id);
  const contenido = validarTexto(req.body?.contenido, "contenido", { maximo: 1000 });
  const comentario = await comentariosService.crearComentario(req.usuario, tareaId, contenido);
  res.status(201).json(comentario);
}

export async function eliminar(req, res) {
  const comentarioId = validarId(req.params.id);
  await comentariosService.eliminarComentario(req.usuario, comentarioId);
  res.status(204).end();
}
