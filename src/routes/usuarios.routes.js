import { Router } from "express";
import * as usuariosController from "../controllers/usuarios.controller.js";
import { verificarToken } from "../middlewares/verificarToken.js";
import { permitirRoles } from "../middlewares/permitirRoles.js";
import { ROLES } from "../utils/constantes.js";

const router = Router();

// Todas las rutas de usuarios requieren sesión
router.use(verificarToken);

// Buscar personas para agregarlas a un proyecto (ADMIN y LÍDER)
router.get("/buscar", permitirRoles(ROLES.ADMIN, ROLES.LIDER), usuariosController.buscarParaInvitar);

// Gestión de usuarios: solo ADMIN
router.get("/", permitirRoles(ROLES.ADMIN), usuariosController.listar); // RF-08, RF-11
router.patch("/:id/rol", permitirRoles(ROLES.ADMIN), usuariosController.cambiarRol); // RF-09
router.patch("/:id/estado", permitirRoles(ROLES.ADMIN), usuariosController.cambiarEstado); // RF-10

export default router;
