// Prueba de punta a punta de toda la API (83 comprobaciones).
// Requisitos: datos de prueba recién cargados (npm run db:iniciar) y la API encendida (npm run dev).
// Uso, desde la carpeta api:  npm run probar
// OJO: crea, modifica y borra datos. Vuelve a ejecutar db:iniciar antes de la demo.
const BASE = process.env.BASE || "http://localhost:4000/api";
let ok = 0, fallos = 0;

async function pedir(metodo, ruta, { token, cuerpo } = {}) {
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo === undefined ? undefined : typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  let datos; try { datos = texto ? JSON.parse(texto) : null; } catch { datos = texto; }
  return { estado: r.status, datos };
}
function esperar(nombre, condicion, extra) {
  if (condicion) { ok++; console.log("  ✔", nombre); }
  else { fallos++; console.log("  ✘", nombre, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ""); }
}
const login = async (correo) => (await pedir("POST", "/auth/login", { cuerpo: { correo, clave: "Demo12345" } })).datos.token;

console.log("== Salud y errores generales");
let r = await pedir("GET", "/salud"); esperar("salud 200", r.estado === 200, r);
r = await pedir("GET", "/no-existe"); esperar("ruta inexistente 404", r.estado === 404, r);
r = await pedir("POST", "/auth/login", { cuerpo: "{malo" }); esperar("JSON malo 400", r.estado === 400, r);

console.log("== Auth");
r = await pedir("POST", "/auth/registro", { cuerpo: { nombre: "Nuevo", correo: "NUEVO@test.com", clave: "Clave1234" } });
esperar("registro 201 rol MIEMBRO correo en minúsculas", r.estado === 201 && r.datos.usuario.rol === "MIEMBRO" && r.datos.usuario.correo === "nuevo@test.com" && r.datos.token && !("clave_hash" in r.datos.usuario), r);
const nuevoId = r.datos.usuario.id;
r = await pedir("POST", "/auth/registro", { cuerpo: { nombre: "Nuevo", correo: "nuevo@test.com", clave: "Clave1234" } });
esperar("correo duplicado 409", r.estado === 409, r);
r = await pedir("POST", "/auth/registro", { cuerpo: { nombre: "X", correo: "malo", clave: "123" } });
esperar("registro inválido 400", r.estado === 400, r);

console.log("== Contraseña segura (B1.2)");
r = await pedir("POST", "/auth/registro", { cuerpo: { nombre: "Solo Letras", correo: "sololetras@test.com", clave: "SoloLetrasAbc" } });
esperar("registro con clave solo con letras 400 con mensaje claro", r.estado === 400 && /una letra y un número/.test(r.datos?.error), r);
r = await pedir("POST", "/auth/registro", { cuerpo: { nombre: "Solo Numeros", correo: "solonumeros@test.com", clave: "12345678" } });
esperar("registro con clave solo con números 400 con mensaje claro", r.estado === 400 && /una letra y un número/.test(r.datos?.error), r);

r = await pedir("POST", "/auth/login", { cuerpo: { correo: "admin@projectdesk.com", clave: "incorrecta" } });
esperar("clave incorrecta 401", r.estado === 401, r);
r = await pedir("GET", "/proyectos"); esperar("sin token 401", r.estado === 401, r);
r = await pedir("GET", "/proyectos", { token: "token.falso.x" }); esperar("token falso 401", r.estado === 401, r);

const admin = await login("admin@projectdesk.com");
const lider = await login("lider@projectdesk.com");
const maria = await login("maria@projectdesk.com");
const carlos = await login("carlos@projectdesk.com");
esperar("logins de prueba", admin && lider && maria && carlos);

console.log("== Límite de intentos de login (B1.1)");
const correoLimite = `limite${Date.now()}@test.com`;
for (let i = 1; i <= 5; i++) {
  r = await pedir("POST", "/auth/login", { cuerpo: { correo: correoLimite, clave: "incorrecta" } });
  esperar(`intento fallido ${i} responde 401`, r.estado === 401, r);
}
r = await pedir("POST", "/auth/login", { cuerpo: { correo: correoLimite, clave: "incorrecta" } });
esperar("intento 6 responde 429 con mensaje", r.estado === 429 && /Demasiados intentos/.test(r.datos?.error), r);

for (let i = 0; i < 4; i++) {
  await pedir("POST", "/auth/login", { cuerpo: { correo: "carlos@projectdesk.com", clave: "incorrecta" } });
}
r = await pedir("POST", "/auth/login", { cuerpo: { correo: "carlos@projectdesk.com", clave: "Demo12345" } });
esperar("login correcto antes del límite responde 200", r.estado === 200, r);
for (let i = 0; i < 4; i++) {
  await pedir("POST", "/auth/login", { cuerpo: { correo: "carlos@projectdesk.com", clave: "incorrecta" } });
}
r = await pedir("POST", "/auth/login", { cuerpo: { correo: "carlos@projectdesk.com", clave: "incorrecta" } });
esperar("el contador se reinició: otro fallo sigue siendo 401, no 429", r.estado === 401, r);
await pedir("POST", "/auth/login", { cuerpo: { correo: "carlos@projectdesk.com", clave: "Demo12345" } });

r = await pedir("GET", "/auth/perfil", { token: maria }); esperar("perfil", r.estado === 200 && r.datos.correo === "maria@projectdesk.com", r);
r = await pedir("PUT", "/auth/perfil", { token: maria, cuerpo: { nombre: "María López" } }); esperar("editar perfil", r.datos?.nombre === "María López", r);
r = await pedir("PATCH", "/auth/clave", { token: maria, cuerpo: { claveActual: "mala", claveNueva: "NuevaClave1" } }); esperar("cambiar clave con actual mala 400", r.estado === 400, r);
r = await pedir("PATCH", "/auth/clave", { token: maria, cuerpo: { claveActual: "Demo12345", claveNueva: "SoloLetrasAbc" } });
esperar("cambiar clave solo con letras 400 con mensaje claro", r.estado === 400 && /una letra y un número/.test(r.datos?.error), r);
r = await pedir("PATCH", "/auth/clave", { token: maria, cuerpo: { claveActual: "Demo12345", claveNueva: "Demo12345" } });
esperar("Demo12345 sigue siendo válida al cambiar la clave (200)", r.estado === 200, r);

console.log("== Usuarios (ADMIN)");
r = await pedir("GET", "/usuarios", { token: maria }); esperar("miembro no lista usuarios 403", r.estado === 403, r);
r = await pedir("GET", "/usuarios?buscar=PROJECTDESK", { token: admin }); esperar("admin busca usuarios", r.estado === 200 && r.datos.length === 4, r);
r = await pedir("GET", "/usuarios", { token: admin }); esperar("admin lista todos (5) sin clave_hash", r.datos.length === 5 && !("clave_hash" in r.datos[0]), r);
r = await pedir("GET", "/usuarios/buscar?texto=nuev", { token: lider }); esperar("líder busca para invitar", r.estado === 200 && r.datos.length === 1 && !("rol" in r.datos[0]), r);
r = await pedir("PATCH", `/usuarios/${nuevoId}/rol`, { token: admin, cuerpo: { rol: "LIDER" } }); esperar("admin cambia rol", r.datos?.rol === "LIDER", r);
r = await pedir("PATCH", `/usuarios/${nuevoId}/rol`, { token: admin, cuerpo: { rol: "JEFE" } }); esperar("rol inválido 400", r.estado === 400, r);
const perfilAdmin = (await pedir("GET", "/auth/perfil", { token: admin })).datos;
r = await pedir("PATCH", `/usuarios/${perfilAdmin.id}/estado`, { token: admin, cuerpo: { activo: false } }); esperar("admin no se desactiva a sí mismo", r.estado === 400, r);
const nuevoToken = (await pedir("POST", "/auth/login", { cuerpo: { correo: "nuevo@test.com", clave: "Clave1234" } })).datos.token;
r = await pedir("PATCH", `/usuarios/${nuevoId}/estado`, { token: admin, cuerpo: { activo: false } }); esperar("desactivar usuario", r.datos?.activo === false, r);
r = await pedir("GET", "/proyectos", { token: nuevoToken }); esperar("token de cuenta desactivada 401", r.estado === 401, r);
r = await pedir("POST", "/auth/login", { cuerpo: { correo: "nuevo@test.com", clave: "Clave1234" } }); esperar("login desactivado 401", r.estado === 401, r);

console.log("== Proyectos");
r = await pedir("GET", "/proyectos", { token: lider });
esperar("líder lista su proyecto con avance 20%", r.datos.length === 1 && r.datos[0].porcentajeAvance === 20 && r.datos[0].totalTareas === 5, r);
const proyectoDemo = r.datos[0].id;
r = await pedir("POST", "/proyectos", { token: maria, cuerpo: { nombre: "No" } }); esperar("miembro no crea proyecto 403", r.estado === 403, r);
r = await pedir("POST", "/proyectos", { token: lider, cuerpo: { nombre: "Fechas", fechaInicio: "2026-12-10", fechaFin: "2026-12-01" } }); esperar("fechas invertidas 400", r.estado === 400, r);
r = await pedir("POST", "/proyectos", { token: lider, cuerpo: { nombre: "Fecha rara", fechaInicio: "2026-02-30" } }); esperar("fecha inexistente 400", r.estado === 400, r);
r = await pedir("POST", "/proyectos", { token: lider, cuerpo: { nombre: "App Móvil", descripcion: "Nueva app", fechaInicio: "2026-12-01", fechaFin: "2026-12-31" } });
esperar("crear proyecto 201, líder como miembro, 0%", r.estado === 201 && r.datos.miembros.length === 1 && r.datos.miembros[0].esLider && r.datos.porcentajeAvance === 0 && r.datos.puedoGestionar && r.datos.fechaInicio === "2026-12-01", r);
const proyectoNuevo = r.datos.id;
r = await pedir("GET", `/proyectos/${proyectoNuevo}`, { token: maria }); esperar("no miembro no ve proyecto 403", r.estado === 403, r);
r = await pedir("GET", `/proyectos/999999`, { token: admin }); esperar("proyecto inexistente 404", r.estado === 404, r);
r = await pedir("GET", `/proyectos/abc`, { token: admin }); esperar("id no numérico 400", r.estado === 400, r);
r = await pedir("GET", "/proyectos", { token: admin }); esperar("admin ve todos (2)", r.datos.length === 2, r);
r = await pedir("GET", "/proyectos", { token: maria }); esperar("maría ve solo 1", r.datos.length === 1, r);
const mariaId = (await pedir("GET", "/auth/perfil", { token: maria })).datos.id;
const carlosId = (await pedir("GET", "/auth/perfil", { token: carlos })).datos.id;
r = await pedir("POST", `/proyectos/${proyectoNuevo}/miembros`, { token: maria, cuerpo: { usuarioId: mariaId } }); esperar("miembro no agrega miembros 403", r.estado === 403, r);
r = await pedir("POST", `/proyectos/${proyectoNuevo}/miembros`, { token: lider, cuerpo: { usuarioId: mariaId } }); esperar("agregar miembro", r.estado === 201 && r.datos.length === 2, r);
r = await pedir("POST", `/proyectos/${proyectoNuevo}/miembros`, { token: lider, cuerpo: { usuarioId: mariaId } }); esperar("miembro duplicado 409", r.estado === 409, r);
r = await pedir("POST", `/proyectos/${proyectoNuevo}/miembros`, { token: lider, cuerpo: { usuarioId: nuevoId } }); esperar("no agrega cuenta desactivada 400", r.estado === 400, r);
r = await pedir("PUT", `/proyectos/${proyectoNuevo}`, { token: lider, cuerpo: { nombre: "App Móvil v2", estado: "activo", fechaInicio: "2026-12-01" } }); esperar("editar proyecto", r.datos?.nombre === "App Móvil v2" && r.datos.fechaFin === null, r);
r = await pedir("PUT", `/proyectos/${proyectoNuevo}`, { token: maria, cuerpo: { nombre: "x", estado: "activo" } }); esperar("miembro no edita 403", r.estado === 403, r);

console.log("== Tareas");
const etiquetas = (await pedir("GET", "/etiquetas", { token: maria })).datos;
esperar("listar etiquetas", etiquetas.length === 4);
r = await pedir("POST", `/proyectos/${proyectoNuevo}/tareas`, { token: lider, cuerpo: { titulo: "Login", prioridad: "alta", fechaLimite: "2026-12-03", responsableId: mariaId, etiquetaIds: [etiquetas[0].id, etiquetas[1].id] } });
esperar("crear tarea pendiente con 2 etiquetas", r.estado === 201 && r.datos.estado === "pendiente" && r.datos.etiquetas.length === 2 && r.datos.responsableNombre === "María López", r);
const tareaId = r.datos.id;
r = await pedir("POST", `/proyectos/${proyectoNuevo}/tareas`, { token: lider, cuerpo: { titulo: "X", responsableId: carlosId } }); esperar("responsable no miembro 400", r.estado === 400, r);
r = await pedir("POST", `/proyectos/${proyectoNuevo}/tareas`, { token: lider, cuerpo: { titulo: "X", etiquetaIds: [99999] } }); esperar("etiqueta inexistente 400 (rollback)", r.estado === 400, r);
r = await pedir("GET", `/proyectos/${proyectoNuevo}/tareas`, { token: lider }); esperar("rollback: solo 1 tarea", r.datos.length === 1, r);
r = await pedir("POST", `/proyectos/${proyectoNuevo}/tareas`, { token: maria, cuerpo: { titulo: "X" } }); esperar("miembro no crea tarea 403", r.estado === 403, r);
r = await pedir("PATCH", `/tareas/${tareaId}/estado`, { token: maria, cuerpo: { estado: "en_progreso" } }); esperar("responsable mueve su tarea", r.datos?.estado === "en_progreso", r);
r = await pedir("PATCH", `/tareas/${tareaId}/estado`, { token: maria, cuerpo: { estado: "volando" } }); esperar("estado inválido 400", r.estado === 400, r);

// en el proyecto demo: carlos intenta mover una tarea de maría
const tareasDemo = (await pedir("GET", `/proyectos/${proyectoDemo}/tareas`, { token: carlos })).datos;
esperar("kanban demo 5 tareas", tareasDemo.length === 5);
const deMaria = tareasDemo.find((t) => t.responsableId === mariaId && t.estado === "pendiente");
r = await pedir("PATCH", `/tareas/${deMaria.id}/estado`, { token: carlos, cuerpo: { estado: "hecho" } }); esperar("miembro ajeno no mueve tarea 403", r.estado === 403, r);
esperar("tarea vencida detectada", tareasDemo.some((t) => t.titulo === "Corregir menú en celulares" && t.vencida === true));
esperar("tarea hecha no vencida y con fecha AAAA-MM-DD", tareasDemo.every((t) => !(t.estado === "hecho" && t.vencida)) && /^\d{4}-\d{2}-\d{2}$/.test(tareasDemo[0].fechaLimite));
esperar("orden por fecha límite", tareasDemo.map((t) => t.fechaLimite).join() === [...tareasDemo.map((t) => t.fechaLimite)].sort().join(), tareasDemo.map((t) => t.fechaLimite));

r = await pedir("GET", `/proyectos/${proyectoDemo}/tareas?estado=pendiente&prioridad=media`, { token: lider }); esperar("filtro estado+prioridad", r.datos.length === 2, r.datos.map((t) => t.titulo));
r = await pedir("GET", `/proyectos/${proyectoDemo}/tareas?etiquetaId=${etiquetas.find((e) => e.nombre === "Bug").id}`, { token: lider }); esperar("filtro etiqueta", r.datos.length === 1, r);
r = await pedir("GET", `/proyectos/${proyectoDemo}/tareas?buscar=CORREGIR`, { token: lider }); esperar("búsqueda sin mayúsculas", r.datos.length === 1, r);
r = await pedir("GET", `/proyectos/${proyectoDemo}/tareas?prioridad=urgente`, { token: lider }); esperar("filtro inválido 400", r.estado === 400, r);
r = await pedir("GET", "/tareas/mias", { token: maria }); esperar("mis tareas maría (3)", r.datos.length === 3 && r.datos.every((t) => t.responsableId === mariaId), r.datos);

r = await pedir("PUT", `/tareas/${tareaId}`, { token: lider, cuerpo: { titulo: "Login con JWT", estado: "hecho", prioridad: "media", responsableId: null, etiquetaIds: [etiquetas[2].id] } });
esperar("editar tarea (reasigna y cambia etiquetas)", r.datos?.titulo === "Login con JWT" && r.datos.responsableId === null && r.datos.etiquetas.length === 1 && r.datos.estado === "hecho", r);
r = await pedir("PUT", `/tareas/${tareaId}`, { token: maria, cuerpo: { titulo: "x", estado: "hecho" } }); esperar("miembro no edita tarea 403", r.estado === 403, r);
r = await pedir("GET", `/proyectos/${proyectoNuevo}`, { token: lider }); esperar("avance 100% tras completar", r.datos.porcentajeAvance === 100, r.datos);

console.log("== Comentarios");
r = await pedir("POST", `/tareas/${deMaria.id}/comentarios`, { token: carlos, cuerpo: { contenido: "Lo reviso mañana" } }); esperar("miembro comenta", r.estado === 201 && r.datos.autorNombre === "Carlos Miembro", r);
const comentarioId = r.datos.id;
r = await pedir("POST", `/tareas/${tareaId}/comentarios`, { token: carlos, cuerpo: { contenido: "x" } }); esperar("no miembro no comenta 403", r.estado === 403, r);
r = await pedir("POST", `/tareas/${deMaria.id}/comentarios`, { token: maria, cuerpo: { contenido: "Gracias" } });
r = await pedir("GET", `/tareas/${deMaria.id}/comentarios`, { token: maria }); esperar("comentarios más recientes primero", r.datos.length === 2 && r.datos[0].contenido === "Gracias", r);
r = await pedir("DELETE", `/comentarios/${comentarioId}`, { token: maria }); esperar("no autor no borra 403", r.estado === 403, r);
r = await pedir("DELETE", `/comentarios/${comentarioId}`, { token: carlos }); esperar("autor borra 204", r.estado === 204, r);

console.log("== Etiquetas");
r = await pedir("POST", "/etiquetas", { token: maria, cuerpo: { nombre: "QA", color: "#123456" } }); esperar("miembro no crea etiqueta 403", r.estado === 403, r);
r = await pedir("POST", "/etiquetas", { token: lider, cuerpo: { nombre: "QA", color: "#ABCDEF" } }); esperar("crear etiqueta", r.estado === 201 && r.datos.color === "#abcdef", r);
const qa = r.datos.id;
r = await pedir("POST", "/etiquetas", { token: lider, cuerpo: { nombre: "QA", color: "#ABCDEF" } }); esperar("etiqueta duplicada 409", r.estado === 409, r);
r = await pedir("POST", "/etiquetas", { token: lider, cuerpo: { nombre: "Mal", color: "rojo" } }); esperar("color inválido 400", r.estado === 400, r);
r = await pedir("PUT", `/etiquetas/${qa}`, { token: lider, cuerpo: { nombre: "Testing", color: "#000000" } }); esperar("editar etiqueta", r.datos?.nombre === "Testing", r);
r = await pedir("DELETE", `/etiquetas/${qa}`, { token: admin }); esperar("borrar etiqueta 204", r.estado === 204, r);

console.log("== Dashboard");
r = await pedir("GET", "/dashboard", { token: admin });
esperar("dashboard admin", r.datos.resumen.totalProyectos === 2 && r.datos.resumen.totalTareas === 6 && r.datos.tareasPorEstado.length === 3 && r.datos.avancePorProyecto.length === 2 && r.datos.tareasPorResponsable.length > 0, r.datos);
esperar("vencidas = 1", r.datos.resumen.tareasVencidas === 1, r.datos.resumen);
esperar("próximas a vencer (7 días)", r.datos.proximasAVencer.length >= 1 && r.datos.proximasAVencer.every((t) => t.estado !== "hecho"), r.datos.proximasAVencer);
r = await pedir("GET", "/dashboard", { token: maria });
esperar("dashboard miembro: solo sus tareas, sin gráficos de gestión", r.datos.resumen.totalTareas === 2 && r.datos.avancePorProyecto.length === 0 && r.datos.resumen.totalProyectos === 2, r.datos.resumen);

console.log("== Equipo y actividad");
r = await pedir("GET", `/proyectos/${proyectoDemo}/equipo`, { token: carlos });
const equipoMaria = r.datos.integrantes?.find((i) => i.id === mariaId);
const equipoCarlos = r.datos.integrantes?.find((i) => i.id === carlosId);
esperar("equipo: líder primero y 3 integrantes", r.estado === 200 && r.datos.integrantes.length === 3 && r.datos.integrantes[0].esLider, r.datos);
esperar("progreso de María (2 asignadas, 1 hecha, 1 vencida, 50%)", equipoMaria.tareasAsignadas === 2 && equipoMaria.tareasCompletadas === 1 && equipoMaria.tareasVencidas === 1 && equipoMaria.porcentajeAvance === 50 && equipoMaria.ultimaCompletada === "Diseñar la página de inicio", equipoMaria);
esperar("Carlos trabajando en su tarea en progreso", equipoCarlos.trabajandoEn === "Crear API de contacto" && equipoCarlos.porcentajeAvance === 0, equipoCarlos);
esperar("tareas sin asignar = 1", r.datos.tareasSinAsignar === 1, r.datos);
r = await pedir("GET", `/proyectos/${proyectoNuevo}/equipo`, { token: carlos }); esperar("no miembro no ve equipo 403", r.estado === 403, r);
r = await pedir("GET", `/proyectos/${proyectoDemo}/actividad`, { token: maria });
esperar("actividad demo: 10 de ejemplo + 2 comentarios, lo último primero", r.datos.length === 12 && r.datos[0].tipo === "comentario" && r.datos[0].usuarioNombre === "María López", r.datos.slice(0, 3));
esperar("intento rechazado (403) no se registró", !r.datos.some((a) => a.usuarioId === carlosId && a.tipo === "tarea_completada"));
r = await pedir("GET", `/proyectos/${proyectoNuevo}/actividad`, { token: lider });
esperar("actividad proyecto nuevo (6, sin los intentos con rollback)", r.datos.length === 6 && r.datos.map((a) => a.tipo).join() === "tarea_completada,tarea_movida,tarea_creada,proyecto_editado,miembro_agregado,proyecto_creado", r.datos.map((a) => a.tipo));
const antes = r.datos.length;
await pedir("PATCH", `/tareas/${tareaId}/estado`, { token: lider, cuerpo: { estado: "hecho" } });
r = await pedir("GET", `/proyectos/${proyectoNuevo}/actividad`, { token: lider }); esperar("mismo estado no ensucia el historial", r.datos.length === antes, r.datos.length);

console.log("== Quitar miembro y borrar");
r = await pedir("DELETE", `/proyectos/${proyectoDemo}/miembros/${mariaId}`, { token: lider }); esperar("quitar miembro", r.estado === 200 && r.datos.length === 2, r);
r = await pedir("GET", `/proyectos/${proyectoDemo}/tareas?responsableId=${mariaId}`, { token: lider }); esperar("sus tareas quedaron sin asignar", r.datos.length === 0, r);
const liderId = (await pedir("GET", "/auth/perfil", { token: lider })).datos.id;
r = await pedir("DELETE", `/proyectos/${proyectoDemo}/miembros/${liderId}`, { token: admin }); esperar("no se quita al líder 400", r.estado === 400, r);
r = await pedir("DELETE", `/tareas/${tareaId}`, { token: maria }); esperar("miembro no borra tarea 403", r.estado === 403, r);
r = await pedir("DELETE", `/tareas/${tareaId}`, { token: lider }); esperar("borrar tarea 204", r.estado === 204, r);
r = await pedir("DELETE", `/proyectos/${proyectoNuevo}`, { token: maria }); esperar("miembro no borra proyecto 403", r.estado === 403, r);
r = await pedir("DELETE", `/proyectos/${proyectoNuevo}`, { token: lider }); esperar("borrar proyecto 204", r.estado === 204, r);
r = await pedir("GET", `/proyectos/${proyectoNuevo}`, { token: admin }); esperar("proyecto borrado 404", r.estado === 404, r);

console.log(`\nResultado: ${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);