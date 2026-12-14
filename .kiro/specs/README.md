# Kiro specs

Two specs let anyone extend the arcade without starting from zero:

- **`add-new-theme`**: new content for the same games (another subject, another language). Only adds data under `themes/`, no code.
  Ask Kiro: "Usa el spec `add-new-theme` para crear una temática sobre <tema>".
- **`add-new-game`**: a new traditional game. You explain the rules in your own words; Kiro confirms them, writes the server-validated logic with tests and the screen.
  Ask Kiro: "Usa el spec `add-new-game` para agregar <juego>: <reglas en tus palabras>".

## Agente y hooks

`.kiro/agents/arcade-dev.json` es el agente del proyecto (`kiro-cli chat --agent arcade-dev`). Carga el steering y los specs, y trae dos hooks:

- **Al iniciar** muestra la rama y los cambios pendientes.
- **Después de cada escritura** en `themes/` o `backend/src/engine/` corre `.kiro/hooks/test-on-rule-change.sh`, que ejecuta las pruebas. Si una regla o una temática las rompe, avisa en ese momento.
