import { ErrorHttp } from "../utils/ErrorHttp.js";

const MAXIMO_INTENTOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

// correo -> { intentos, inicio }. Vive en memoria: se reinicia si la API se reinicia.
const intentosPorCorreo = new Map();

function registrarFallo(correo) {
  const ahora = Date.now();
  const registro = intentosPorCorreo.get(correo);

  if (!registro || ahora - registro.inicio >= VENTANA_MS) {
    intentosPorCorreo.set(correo, { intentos: 1, inicio: ahora });
    return;
  }
  registro.intentos += 1;
}

export function limitarIntentosLogin(req, res, next) {
  const correo = String(req.body?.correo ?? "").trim().toLowerCase();
  if (!correo) return next();

  const ahora = Date.now();
  const registro = intentosPorCorreo.get(correo);
  const ventanaVigente = registro && ahora - registro.inicio < VENTANA_MS;

  if (ventanaVigente && registro.intentos >= MAXIMO_INTENTOS) {
    const minutos = Math.ceil((registro.inicio + VENTANA_MS - ahora) / 60000);
    throw new ErrorHttp(429, `Demasiados intentos. Intenta de nuevo en ${minutos} minutos`);
  }

  // Se evalúa al terminar la respuesta: solo los 401 cuentan como intento fallido
  // y un inicio de sesión correcto (200) reinicia el contador.
  res.on("finish", () => {
    if (res.statusCode === 401) registrarFallo(correo);
    else if (res.statusCode === 200) intentosPorCorreo.delete(correo);
  });

  next();
}