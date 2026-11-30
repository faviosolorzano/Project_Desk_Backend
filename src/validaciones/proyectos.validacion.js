import { ESTADOS_PROYECTO } from "../utils/constantes.js";
import { datosInvalidos } from "../utils/ErrorHttp.js";
import {
  validarFechaOpcional,
  validarId,
  validarOpcion,
  validarTexto,
  validarTextoOpcional,
} from "../utils/validar.js";

// Sirve para crear (POST) y para editar (PUT): en ambos casos se envían todos los campos
export function validarDatosProyecto(cuerpo = {}, { esEdicion = false } = {}) {
  const datos = {
    nombre: validarTexto(cuerpo.nombre, "nombre", { maximo: 100 }),
    descripcion: validarTextoOpcional(cuerpo.descripcion, "descripcion", { maximo: 2000 }),
    fechaInicio: validarFechaOpcional(cuerpo.fechaInicio, "fechaInicio"),
    fechaFin: validarFechaOpcional(cuerpo.fechaFin, "fechaFin"),
    estado: esEdicion ? validarOpcion(cuerpo.estado, "estado", ESTADOS_PROYECTO) : "activo",
  };

  // Regla RN-06. Las fechas "AAAA-MM-DD" se pueden comparar como texto.
  if (datos.fechaInicio && datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
    throw datosInvalidos("La fecha de fin no puede ser anterior a la fecha de inicio");
  }
  return datos;
}

export function validarNuevoMiembro(cuerpo = {}) {
  return { usuarioId: validarId(cuerpo.usuarioId, "usuarioId") };
}
