import { Router } from "express";
import * as etiquetasController from "../controllers/etiquetas.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";
import { permitirRoles } from "../middlewares/permitirRoles.js";
import { ROLES } from "../utils/constantes.js";

const router = Router();
const soloGestores = permitirRoles(ROLES.ADMIN, ROLES.LIDER);

router.use(verificarToken);

router.get("/", etiquetasController.listar); // todos pueden verlas
router.post("/", soloGestores, etiquetasController.crear); // RF-30
router.put("/:id", soloGestores, etiquetasController.actualizar); // RF-30
router.delete("/:id", soloGestores, etiquetasController.eliminar); // RF-30

export default router;
