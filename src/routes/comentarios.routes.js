import { Router } from "express";
import * as comentariosController from "../controllers/comentarios.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

// Ver y crear comentarios está en /api/tareas/:id/comentarios
router.delete("/:id", verificarToken, comentariosController.eliminar); // RF-33

export default router;
