import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";

const router = Router();

router.get("/", verificarToken, dashboardController.ver); // RF-34 a RF-38

export default router;
