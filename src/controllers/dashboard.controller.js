import * as dashboardService from "../services/dashboard.service.js";

export async function ver(req, res) {
  const datos = await dashboardService.obtenerDashboard(req.usuario);
  res.json(datos);
}
