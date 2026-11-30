// Error con código de estado HTTP. Los servicios lo lanzan
// y el middleware manejarErrores lo convierte en la respuesta JSON.
export class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

export const noAutenticado = (mensaje = "Debes iniciar sesión") => new ErrorHttp(401, mensaje);
export const sinPermiso = (mensaje = "No tienes permiso para realizar esta acción") => new ErrorHttp(403, mensaje);
export const noEncontrado = (mensaje = "Recurso no encontrado") => new ErrorHttp(404, mensaje);
export const datosInvalidos = (mensaje, detalles) => new ErrorHttp(400, mensaje, detalles);
export const conflicto = (mensaje) => new ErrorHttp(409, mensaje);
