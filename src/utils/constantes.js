// Valores permitidos en el sistema. Deben coincidir con los CHECK de db/schema.sql

export const ROLES = Object.freeze({
  ADMIN: "ADMIN",
  LIDER: "LIDER",
  MIEMBRO: "MIEMBRO",
});

export const LISTA_ROLES = Object.values(ROLES);

export const ESTADOS_TAREA = ["pendiente", "en_progreso", "hecho"];

// Nombre para mostrar de cada estado (se usa en el historial de actividad)
export const NOMBRE_ESTADO = {
  pendiente: "Pendiente",
  en_progreso: "En progreso",
  hecho: "Hecho",
};
export const PRIORIDADES = ["baja", "media", "alta"];
export const ESTADOS_PROYECTO = ["activo", "finalizado", "archivado"];
