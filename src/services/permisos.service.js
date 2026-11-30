// Reglas de permisos sobre un recurso concreto (un proyecto o una tarea).
// El middleware permitirRoles revisa el ROL; estas funciones revisan la RELACIÓN
// del usuario con el recurso: ¿es el líder de ESTE proyecto? ¿es miembro?

import { consultar } from "../config/baseDatos.js";
import { ROLES } from "../utils/constantes.js";
import { noEncontrado, sinPermiso } from "../utils/ErrorHttp.js";

const esAdmin = (usuario) => usuario.rol === ROLES.ADMIN;

export async function esMiembroDelProyecto(proyectoId, usuarioId) {
  const { rows } = await consultar(
    "SELECT 1 FROM proyecto_miembros WHERE proyecto_id = $1 AND usuario_id = $2",
    [proyectoId, usuarioId]
  );
  return rows.length > 0;
}

async function buscarProyecto(proyectoId) {
  const { rows } = await consultar("SELECT id, lider_id FROM proyectos WHERE id = $1", [proyectoId]);
  if (rows.length === 0) throw noEncontrado("Proyecto no encontrado");
  return rows[0];
}

// Ver el proyecto: ADMIN o cualquier miembro (el líder también es miembro)
export async function verificarAccesoAlProyecto(usuario, proyectoId) {
  const proyecto = await buscarProyecto(proyectoId);
  if (esAdmin(usuario)) return proyecto;

  if (!(await esMiembroDelProyecto(proyectoId, usuario.id))) {
    throw sinPermiso("No eres miembro de este proyecto");
  }
  return proyecto;
}

// Administrar el proyecto (editar, borrar, miembros, tareas): ADMIN o su líder
export async function verificarGestionDelProyecto(usuario, proyectoId) {
  const proyecto = await buscarProyecto(proyectoId);
  if (esAdmin(usuario) || proyecto.lider_id === usuario.id) return proyecto;

  throw sinPermiso("Solo el líder del proyecto o un administrador pueden hacer esto");
}

export async function buscarTarea(tareaId) {
  const { rows } = await consultar(
    `SELECT t.id, t.titulo, t.estado, t.proyecto_id, t.responsable_id, p.lider_id
     FROM tareas t
     JOIN proyectos p ON p.id = t.proyecto_id
     WHERE t.id = $1`,
    [tareaId]
  );
  if (rows.length === 0) throw noEncontrado("Tarea no encontrada");
  return rows[0];
}

// Cambiar el estado de una tarea: ADMIN, líder del proyecto o el responsable de la tarea
export function puedeCambiarEstadoDeTarea(usuario, tarea) {
  return esAdmin(usuario) || tarea.lider_id === usuario.id || tarea.responsable_id === usuario.id;
}

export { esAdmin };
