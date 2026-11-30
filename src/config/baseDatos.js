import pg from "pg";
import { entorno } from "./entorno.js";

// Las columnas "date" se devuelven como texto "AAAA-MM-DD".
// Así se evita que JavaScript cambie el día por la zona horaria.
pg.types.setTypeParser(pg.types.builtins.DATE, (valor) => valor);

// Pool: conjunto de conexiones reutilizables a PostgreSQL.
export const pool = new pg.Pool({
  connectionString: entorno.urlBaseDatos,
  ssl: entorno.usarSsl ? { rejectUnauthorized: false } : false,
  max: 10,
});

// Fecha de "hoy" en la zona horaria del negocio (America/Lima), para usar dentro del SQL.
// El servidor de la base de datos suele estar en UTC: sin esto, desde las 7 p. m. de Perú
// ya sería "mañana" y las tareas se marcarían como vencidas un día antes.
export const HOY = `(now() AT TIME ZONE '${entorno.zonaHoraria}')::date`;

// Ejecuta una consulta parametrizada ($1, $2...). Los parámetros nunca se
// concatenan al SQL, lo que evita la inyección SQL.
export function consultar(sql, parametros = []) {
  return pool.query(sql, parametros);
}

// Ejecuta varias consultas como una sola operación (transacción):
// o se guardan todas, o no se guarda ninguna.
export async function enTransaccion(operacion) {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    const resultado = await operacion(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}
