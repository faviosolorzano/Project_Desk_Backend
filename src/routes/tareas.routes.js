import { Router } from "express";
import * as tareasController from "../controllers/tareas.controller.js";
import * as comentariosController from "../controllers/comentarios.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

router.use(verificarToken);

// "/mias" va antes de "/:id" para que Express no lo confunda con un id
router.get("/mias", tareasController.listarMias); // RF-26

router.get("/:id", tareasController.verDetalle);
router.put("/:id", tareasController.actualizar); // RF-23, RF-25
router.patch("/:id/estado", tareasController.cambiarEstado); // RF-22
router.delete("/:id", tareasController.eliminar); // RF-24

// Comentarios de una tarea
router.get("/:id/comentarios", comentariosController.listar); // RF-32
router.post("/:id/comentarios", comentariosController.crear); // RF-32

export default router;
