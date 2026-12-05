import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";
import { limitarIntentosLogin } from "../middlewares/limitarIntentosLogin.js";

const router = Router();

// Públicas
router.post("/registro", authController.registrar); // RF-01
router.post("/login", limitarIntentosLogin, authController.login); // RF-02

// Requieren sesión
router.get("/perfil", verificarToken, authController.verPerfil); // RF-06
router.put("/perfil", verificarToken, authController.editarPerfil); // RF-06
router.patch("/clave", verificarToken, authController.cambiarClave); // RF-06

export default router;