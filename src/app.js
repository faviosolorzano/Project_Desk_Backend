import express from "express";
import cors from "cors";
import helmet from "helmet";
import { entorno } from "./config/entorno.js";
import { consultar } from "./config/baseDatos.js";
import { manejarErrores, rutaNoEncontrada } from "./middlewares/manejarErrores.js";

import rutasAuth from "./routes/auth.routes.js";
import rutasUsuarios from "./routes/usuarios.routes.js";
import rutasProyectos from "./routes/proyectos.routes.js";
import rutasTareas from "./routes/tareas.routes.js";
import rutasEtiquetas from "./routes/etiquetas.routes.js";
import rutasComentarios from "./routes/comentarios.routes.js";
import rutasDashboard from "./routes/dashboard.routes.js";

export const app = express();

// --- Middlewares globales (se ejecutan en cada petición, en este orden) ---
app.disable("x-powered-by");
app.use(helmet()); // cabeceras HTTP de seguridad
app.use(
  cors({
    // Solo el frontend configurado en FRONTEND_URL puede llamar a la API desde el navegador
    origin: entorno.origenesPermitidos,
  })
);
app.use(express.json({ limit: "100kb" })); // convierte el cuerpo JSON en req.body

// --- Salud: para comprobar que la API y la base de datos responden ---
app.get("/api/salud", async (_req, res) => {
  await consultar("SELECT 1");
  res.json({ estado: "ok", baseDatos: "conectada" });
});

// --- Rutas de la API ---
app.use("/api/auth", rutasAuth);
app.use("/api/usuarios", rutasUsuarios);
app.use("/api/proyectos", rutasProyectos);
app.use("/api/tareas", rutasTareas);
app.use("/api/etiquetas", rutasEtiquetas);
app.use("/api/comentarios", rutasComentarios);
app.use("/api/dashboard", rutasDashboard);

// --- Errores: siempre al final ---
app.use(rutaNoEncontrada);
app.use(manejarErrores);
