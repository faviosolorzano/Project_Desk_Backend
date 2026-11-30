import { ErrorHttp } from "../utils/ErrorHttp.js";

// Códigos de error de PostgreSQL que se traducen a mensajes para el usuario
const ERRORES_POSTGRES = {
  "23505": { estado: 409, mensaje: "Ya existe un registro con esos datos" }, // UNIQUE
  "23503": { estado: 400, mensaje: "Hace referencia a un registro que no existe" }, // FOREIGN KEY
  "23514": { estado: 400, mensaje: "Los datos no cumplen las reglas del sistema" }, // CHECK
  "22P02": { estado: 400, mensaje: "Formato de dato inválido" },
};

// Responde 404 cuando ninguna ruta coincide
export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.originalUrl}` });
}

// Último middleware: todos los errores llegan aquí y salen con el mismo formato
// { "error": "mensaje" }. Express 5 envía aquí también los errores de funciones async.
export function manejarErrores(error, _req, res, _next) {
  if (error instanceof ErrorHttp) {
    return res.status(error.estado).json({ error: error.message, detalles: error.detalles });
  }

  // JSON mal formado en el cuerpo de la petición
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido" });
  }

  const errorPostgres = ERRORES_POSTGRES[error.code];
  if (errorPostgres) {
    return res.status(errorPostgres.estado).json({ error: errorPostgres.mensaje });
  }

  // Error inesperado: se registra en la consola del servidor, pero al cliente
  // no se le muestran detalles internos.
  console.error(error);
  return res.status(500).json({ error: "Error interno del servidor" });
}
