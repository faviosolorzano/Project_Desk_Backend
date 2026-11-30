import * as proyectosService from "../services/proyectos.service.js";
import * as actividadService from "../services/actividad.service.js";
import { validarDatosProyecto, validarNuevoMiembro } from "../validaciones/proyectos.validacion.js";
import { validarId } from "../utils/validar.js";

export async function listar(req, res) {
  const proyectos = await proyectosService.listarProyectos(req.usuario);
  res.json(proyectos);
}

export async function crear(req, res) {
  const datos = validarDatosProyecto(req.body);
  const proyecto = await proyectosService.crearProyecto(req.usuario, datos);
  res.status(201).json(proyecto);
}

export async function verDetalle(req, res) {
  const proyectoId = validarId(req.params.id);
  const proyecto = await proyectosService.obtenerProyecto(req.usuario, proyectoId);
  res.json(proyecto);
}

export async function actualizar(req, res) {
  const proyectoId = validarId(req.params.id);
  const datos = validarDatosProyecto(req.body, { esEdicion: true });
  const proyecto = await proyectosService.actualizarProyecto(req.usuario, proyectoId, datos);
  res.json(proyecto);
}

export async function eliminar(req, res) {
  const proyectoId = validarId(req.params.id);
  await proyectosService.eliminarProyecto(req.usuario, proyectoId);
  res.status(204).end();
}

export async function agregarMiembro(req, res) {
  const proyectoId = validarId(req.params.id);
  const { usuarioId } = validarNuevoMiembro(req.body);
  const miembros = await proyectosService.agregarMiembro(req.usuario, proyectoId, usuarioId);
  res.status(201).json(miembros);
}

export async function verProgresoDelEquipo(req, res) {
  const proyectoId = validarId(req.params.id);
  const equipo = await proyectosService.obtenerProgresoDelEquipo(req.usuario, proyectoId);
  res.json(equipo);
}

export async function verActividad(req, res) {
  const proyectoId = validarId(req.params.id);
  const actividad = await actividadService.listarActividad(req.usuario, proyectoId);
  res.json(actividad);
}

export async function quitarMiembro(req, res) {
  const proyectoId = validarId(req.params.id);
  const miembroId = validarId(req.params.usuarioId, "usuarioId");
  const miembros = await proyectosService.quitarMiembro(req.usuario, proyectoId, miembroId);
  res.json(miembros);
}
