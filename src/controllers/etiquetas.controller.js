import * as etiquetasService from "../services/etiquetas.service.js";
import { validarColor, validarId, validarTexto } from "../utils/validar.js";

function validarDatosEtiqueta(cuerpo = {}) {
  return {
    nombre: validarTexto(cuerpo.nombre, "nombre", { maximo: 30 }),
    color: validarColor(cuerpo.color),
  };
}

export async function listar(_req, res) {
  const etiquetas = await etiquetasService.listarEtiquetas();
  res.json(etiquetas);
}

export async function crear(req, res) {
  const etiqueta = await etiquetasService.crearEtiqueta(validarDatosEtiqueta(req.body));
  res.status(201).json(etiqueta);
}

export async function actualizar(req, res) {
  const etiquetaId = validarId(req.params.id);
  const etiqueta = await etiquetasService.actualizarEtiqueta(etiquetaId, validarDatosEtiqueta(req.body));
  res.json(etiqueta);
}

export async function eliminar(req, res) {
  const etiquetaId = validarId(req.params.id);
  await etiquetasService.eliminarEtiqueta(etiquetaId);
  res.status(204).end();
}
