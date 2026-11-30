import { ESTADOS_TAREA, PRIORIDADES } from "../utils/constantes.js";
import {
  validarFechaOpcional,
  validarIdOpcional,
  validarListaDeIds,
  validarOpcion,
  validarTexto,
  validarTextoOpcional,
} from "../utils/validar.js";

// Crear (POST) o editar (PUT) una tarea: se envían todos los campos
export function validarDatosTarea(cuerpo = {}, { esEdicion = false } = {}) {
  return {
    titulo: validarTexto(cuerpo.titulo, "titulo", { maximo: 150 }),
    descripcion: validarTextoOpcional(cuerpo.descripcion, "descripcion", { maximo: 2000 }),
    prioridad: validarOpcion(cuerpo.prioridad ?? "media", "prioridad", PRIORIDADES),
    fechaLimite: validarFechaOpcional(cuerpo.fechaLimite, "fechaLimite"),
    responsableId: validarIdOpcional(cuerpo.responsableId, "responsableId"),
    etiquetaIds: validarListaDeIds(cuerpo.etiquetaIds, "etiquetaIds"),
    // Al crear, toda tarea empieza en "pendiente" (RF-20)
    estado: esEdicion ? validarOpcion(cuerpo.estado, "estado", ESTADOS_TAREA) : "pendiente",
  };
}

export function validarCambioEstado(cuerpo = {}) {
  return { estado: validarOpcion(cuerpo.estado, "estado", ESTADOS_TAREA) };
}

// RF-28 y RF-29: filtros opcionales que llegan por la URL (?estado=hecho&prioridad=alta...)
export function validarFiltrosTareas(consulta = {}) {
  return {
    estado: consulta.estado ? validarOpcion(consulta.estado, "estado", ESTADOS_TAREA) : null,
    prioridad: consulta.prioridad ? validarOpcion(consulta.prioridad, "prioridad", PRIORIDADES) : null,
    responsableId: validarIdOpcional(consulta.responsableId, "responsableId"),
    etiquetaId: validarIdOpcional(consulta.etiquetaId, "etiquetaId"),
    busqueda: validarTextoOpcional(consulta.buscar, "buscar", { maximo: 100 }),
  };
}
