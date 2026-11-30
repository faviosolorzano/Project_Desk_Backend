import { Router } from "express";
import * as proyectosController from "../controllers/proyectos.controller.js";
import * as tareasController from "../controllers/tareas.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";
import { permitirRoles } from "../middlewares/permitirRoles.js";
import { ROLES } from "../utils/constantes.js";

const router = Router();

router.use(verificarToken);

// Proyectos
router.get("/", proyectosController.listar); // RF-13
router.post("/", permitirRoles(ROLES.ADMIN, ROLES.LIDER), proyectosController.crear); // RF-12
router.get("/:id", proyectosController.verDetalle); // RF-14
router.put("/:id", proyectosController.actualizar); // RF-15 (permiso: líder del proyecto o ADMIN)
router.delete("/:id", proyectosController.eliminar); // RF-16

// Miembros del proyecto
router.post("/:id/miembros", proyectosController.agregarMiembro); // RF-17
router.delete("/:id/miembros/:usuarioId", proyectosController.quitarMiembro); // RF-18

// Progreso de cada integrante e historial de lo que se hizo
router.get("/:id/equipo", proyectosController.verProgresoDelEquipo);
router.get("/:id/actividad", proyectosController.verActividad);

// Tareas de un proyecto
router.get("/:id/tareas", tareasController.listarDelProyecto); // RF-21, RF-28, RF-29
router.post("/:id/tareas", tareasController.crear); // RF-20

export default router;
