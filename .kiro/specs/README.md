# Kiro specs

Two specs let anyone extend the arcade without starting from zero:

- **`add-new-theme`**: new content for the same games (another subject, another language). Only adds data under `themes/`, no code.
  Ask Kiro: "Usa el spec `add-new-theme` para crear una temática sobre <tema>".
- **`add-new-game`**: a new traditional game. You explain the rules in your own words; Kiro confirms them, writes the server-validated logic with tests and the screen.
  Ask Kiro: "Usa el spec `add-new-game` para agregar <juego>: <reglas en tus palabras>".
