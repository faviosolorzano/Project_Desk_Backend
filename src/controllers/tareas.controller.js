import * as tareasService from "../services/tareas.service.js";
import {
  validarCambioEstado,
  validarDatosTarea,
  validarFiltrosTareas,
} from "../validaciones/tareas.validacion.js";
import { validarId } from "../utils/validar.js";

export async function listarDelProyecto(req, res) {
  const proyectoId = validarId(req.params.id);
  const filtros = validarFiltrosTareas(req.query);
  const tareas = await tareasService.listarTareasDelProyecto(req.usuario, proyectoId, filtros);
  res.json(tareas);
}

export async function crear(req, res) {
  const proyectoId = validarId(req.params.id);
  const datos = validarDatosTarea(req.body);
  const tarea = await tareasService.crearTarea(req.usuario, proyectoId, datos);
  res.status(201).json(tarea);
}

export async function listarMias(req, res) {
  const filtros = validarFiltrosTareas(req.query);
  const tareas = await tareasService.listarMisTareas(req.usuario, filtros);
  res.json(tareas);
}

export async function verDetalle(req, res) {
  const tareaId = validarId(req.params.id);
  const tarea = await tareasService.obtenerTarea(req.usuario, tareaId);
  res.json(tarea);
}

export async function actualizar(req, res) {
  const tareaId = validarId(req.params.id);
  const datos = validarDatosTarea(req.body, { esEdicion: true });
  const tarea = await tareasService.actualizarTarea(req.usuario, tareaId, datos);
  res.json(tarea);
}

export async function cambiarEstado(req, res) {
  const tareaId = validarId(req.params.id);
  const { estado } = validarCambioEstado(req.body);
  const tarea = await tareasService.cambiarEstadoTarea(req.usuario, tareaId, estado);
  res.json(tarea);
}

export async function eliminar(req, res) {
  const tareaId = validarId(req.params.id);
  await tareasService.eliminarTarea(req.usuario, tareaId);
  res.status(204).end();
}
