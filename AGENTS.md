# Instrucciones para asistentes de programación

Este repositorio es el **backend** (API REST en Express con arquitectura en capas sobre PostgreSQL).

1. Antes de hacer cualquier cambio, lee `ROADMAP.md`, sección **3 · Reglas de este repositorio** (incluye cómo debe verse el código, con ejemplos). Son obligatorias.
2. Trabaja solo dentro del alcance de este repositorio. No agregues código de interfaz (eso va en el repo del frontend).

## Git: lo que NO debes hacer

- **No ejecutes** `git add`, `git commit`, `git push`, `git merge`, `git rebase`, `git reset`, `git tag` ni ningún comando que cambie el historial o el repositorio remoto.
- Al terminar una tarea, **solo propón**:
  1. un resumen breve de los archivos que cambiaste y por qué;
  2. el mensaje de commit sugerido (en español, describiendo el cambio);
  3. los comandos para que la persona los revise y ejecute (`git status`, `git diff`, `git add`, `git commit`, `git push`).
- En los mensajes de commit propuestos **no incluyas firmas ni líneas de coautoría** (`Co-Authored-By`, "Generated with" u otras).
- No modifiques ni crees archivos `.env`, y no ejecutes `npm run db:iniciar` (borra la base de datos del equipo).
