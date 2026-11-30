// Lee y valida las variables de entorno en un solo lugar.
// Si falta una variable obligatoria, el servidor no arranca y avisa cuál es.

const variablesObligatorias = ["DATABASE_URL", "JWT_SECRETO"];

const faltantes = variablesObligatorias.filter((nombre) => !process.env[nombre]);
if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(", ")}. Revisa el archivo .env`);
  process.exit(1);
}

// La zona horaria se usa dentro del SQL, por eso solo se aceptan nombres
// con letras, "/", "_", "+" y "-" (ej. America/Lima)
const zonaHoraria = process.env.ZONA_HORARIA || "America/Lima";
if (!/^[A-Za-z_/+-]+$/.test(zonaHoraria)) {
  console.error(`ZONA_HORARIA no es válida: ${zonaHoraria}`);
  process.exit(1);
}

export const entorno = {
  puerto: Number(process.env.PORT) || 4000,
  urlBaseDatos: process.env.DATABASE_URL,
  usarSsl: process.env.DB_SSL === "true",
  jwtSecreto: process.env.JWT_SECRETO,
  jwtExpiracion: process.env.JWT_EXPIRACION || "8h",
  origenesPermitidos: (process.env.FRONTEND_URL || "http://localhost:3000")
    .split(",")
    .map((origen) => origen.trim())
    .filter(Boolean),
  zonaHoraria,
  esProduccion: process.env.NODE_ENV === "production",
};
