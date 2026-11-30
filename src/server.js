import { app } from "./app.js";
import { entorno } from "./config/entorno.js";

// "0.0.0.0" permite recibir conexiones desde fuera del equipo.
// Es obligatorio para que funcione en Render (con "127.0.0.1" no sería accesible).
app.listen(entorno.puerto, "0.0.0.0", () => {
  console.log(`API de Project Desk escuchando en el puerto ${entorno.puerto}`);
});
