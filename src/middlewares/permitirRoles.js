import { sinPermiso } from "../utils/ErrorHttp.js";

// Deja pasar solo a los usuarios con alguno de los roles indicados.
// Uso: router.get("/", verificarToken, permitirRoles(ROLES.ADMIN), controlador)
// Siempre va DESPUÉS de verificarToken, porque necesita req.usuario.
export function permitirRoles(...rolesPermitidos) {
  return (req, _res, next) => {
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      throw sinPermiso();
    }
    next();
  };
}
