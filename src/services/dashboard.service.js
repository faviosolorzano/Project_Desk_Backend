import { consultar, HOY } from "../config/baseDatos.js";
import { ROLES } from "../utils/constantes.js";

// Qué datos ve cada rol en el dashboard (RF-34):
//   ADMIN   → todos los proyectos y todas las tareas
//   LÍDER   → los proyectos donde participa y todas sus tareas
//   MIEMBRO → los proyectos donde participa, pero solo las tareas asignadas a él
// Esta CTE (WITH) define ese alcance una vez y la reutilizan todas las consultas.
// Parámetros: $1 = ver todo (ADMIN), $2 = id del usuario, $3 = solo tareas asignadas (MIEMBRO)
const ALCANCE = `
  WITH proyectos_visibles AS (
    SELECT p.id, p.nombre
    FROM proyectos p
    WHERE $1::boolean
       OR EXISTS (SELECT 1 FROM proyecto_miembros pm WHERE pm.proyecto_id = p.id AND pm.usuario_id = $2)
  ),
  tareas_visibles AS (
    SELECT t.*
    FROM tareas t
    JOIN proyectos_visibles pv ON pv.id = t.proyecto_id
    WHERE NOT $3::boolean OR t.responsable_id = $2
  )
`;

export async function obtenerDashboard(usuario) {
  const esGestor = usuario.rol === ROLES.ADMIN || usuario.rol === ROLES.LIDER;
  const parametros = [usuario.rol === ROLES.ADMIN, usuario.id, usuario.rol === ROLES.MIEMBRO];

  const [resumen, porEstado, porPrioridad, proximas, avance, porResponsable] = await Promise.all([
    // RF-34: tarjetas resumen
    consultar(
      `${ALCANCE}
       SELECT
         (SELECT count(*)::int FROM proyectos_visibles) AS "totalProyectos",
         count(*)::int AS "totalTareas",
         count(*) FILTER (WHERE estado = 'hecho')::int AS "tareasCompletadas",
         count(*) FILTER (WHERE estado = 'en_progreso')::int AS "tareasEnProgreso",
         count(*) FILTER (WHERE estado = 'pendiente')::int AS "tareasPendientes",
         count(*) FILTER (WHERE fecha_limite < ${HOY} AND estado <> 'hecho')::int AS "tareasVencidas"
       FROM tareas_visibles`,
      parametros
    ),
    // RF-35: tareas por estado (incluye los estados con 0 tareas, para el gráfico)
    consultar(
      `${ALCANCE}
       SELECT e.estado, count(tv.id)::int AS total
       FROM unnest(ARRAY['pendiente', 'en_progreso', 'hecho']) WITH ORDINALITY AS e(estado, orden)
       LEFT JOIN tareas_visibles tv ON tv.estado = e.estado
       GROUP BY e.estado, e.orden
       ORDER BY e.orden`,
      parametros
    ),
    // RF-37: tareas por prioridad
    consultar(
      `${ALCANCE}
       SELECT pr.prioridad, count(tv.id)::int AS total
       FROM unnest(ARRAY['alta', 'media', 'baja']) WITH ORDINALITY AS pr(prioridad, orden)
       LEFT JOIN tareas_visibles tv ON tv.prioridad = pr.prioridad
       GROUP BY pr.prioridad, pr.orden
       ORDER BY pr.orden`,
      parametros
    ),
    // RF-38: tareas sin terminar que vencen en los próximos 7 días
    consultar(
      `${ALCANCE}
       SELECT tv.id, tv.titulo, tv.estado, tv.prioridad,
              tv.fecha_limite AS "fechaLimite",
              tv.proyecto_id  AS "proyectoId",
              pv.nombre       AS "proyectoNombre",
              u.nombre        AS "responsableNombre"
       FROM tareas_visibles tv
       JOIN proyectos_visibles pv ON pv.id = tv.proyecto_id
       LEFT JOIN usuarios u ON u.id = tv.responsable_id
       WHERE tv.estado <> 'hecho'
         AND tv.fecha_limite BETWEEN ${HOY} AND ${HOY} + 7
       ORDER BY tv.fecha_limite, tv.id
       LIMIT 10`,
      parametros
    ),
    // RF-36: avance de cada proyecto (solo ADMIN y LÍDER)
    esGestor
      ? consultar(
          `${ALCANCE}
           SELECT pv.id, pv.nombre,
                  count(t.id)::int AS "totalTareas",
                  CASE WHEN count(t.id) = 0 THEN 0
                       ELSE round(100.0 * count(t.id) FILTER (WHERE t.estado = 'hecho') / count(t.id))::int
                  END AS "porcentajeAvance"
           FROM proyectos_visibles pv
           LEFT JOIN tareas t ON t.proyecto_id = pv.id
           GROUP BY pv.id, pv.nombre
           ORDER BY pv.nombre`,
          parametros
        )
      : { rows: [] },
    // RF-37: carga de trabajo por persona (solo ADMIN y LÍDER)
    esGestor
      ? consultar(
          `${ALCANCE}
           SELECT COALESCE(u.nombre, 'Sin asignar') AS responsable,
                  count(*)::int AS total,
                  count(*) FILTER (WHERE tv.estado = 'hecho')::int AS completadas
           FROM tareas_visibles tv
           LEFT JOIN usuarios u ON u.id = tv.responsable_id
           GROUP BY u.nombre
           ORDER BY total DESC`,
          parametros
        )
      : { rows: [] },
  ]);

  return {
    resumen: resumen.rows[0],
    tareasPorEstado: porEstado.rows,
    tareasPorPrioridad: porPrioridad.rows,
    proximasAVencer: proximas.rows,
    avancePorProyecto: avance.rows,
    tareasPorResponsable: porResponsable.rows,
  };
}
