# Requirements: add a traditional game to Arcade Cloud

## Introduction
Anyone who knows a traditional game (for example Memorama, Basta, Serpientes y escaleras, Turista, Gato) can ask Kiro to add it to the arcade, even without knowing how to program. The person describes the rules in plain words; Kiro turns them into a server-validated game that uses the cards and trivia of any theme.

Prompt example: "Usa el spec `add-new-game` para agregar el Memorama: se voltean dos cartas por turno y si son iguales te las quedas".

## Requirements

### R1. Rules first
**User story:** As someone who knows a traditional game, I want to explain its rules in my own words, so that Kiro can build it without me writing code.
1. Before writing code, Kiro SHALL write the rules back in short numbered steps (who plays, what happens in a turn, how a round ends, how points are won) and ask the person to confirm them.
2. The rules SHALL fit in a room of 1 to 16 people and work with the content of any theme (`cards`, `rhyme`, `desc`, `trivia`).
3. IF the game needs secret information (a hidden card, a word, another player's hand), THEN that information SHALL stay on the server.

### R2. Server as source of truth
1. The game logic SHALL live in a new pure module `backend/src/engine/<game>.ts` (no AWS calls, randomness through an `rng` parameter).
2. Every move SHALL be an `Action` validated by `applyAction` in `backend/src/engine/rooms.ts`. The browser only sends intents and draws what it receives.
3. `viewFor()` SHALL send each player only what that player may see.
4. Room points SHALL go to `Player.score`, with a cap per round so no game dominates the room scoreboard.

### R3. Tests
1. Each rule in R1 SHALL have at least one test in `backend/test/engine.test.ts`, including one test that a secret never appears in `viewFor()`.
2. `npm test`, `npm run typecheck` and `npm run synth` SHALL pass.

### R4. Interface
1. The game SHALL appear in `web/js/games/catalog.js` with a name, a one-line description, tags and a cover in `web/assets/covers/`.
2. The screen SHALL be `web/js/games/<game>.js` with `mount(slot, c)`, `update(c)` and `unmount()`, registered in `MODULES` in `web/js/room.js`.
3. It SHALL include a collapsible "¿Nunca has jugado? Así se juega" box with the confirmed rules, for people from other countries who do not know the game.
4. Text SHALL be rendered with `h()` from `web/js/dom.js`, never `innerHTML`.
5. It SHALL work by touch on a phone and by mouse or keyboard on a computer.

### R5. Content and cost
1. No cards, rhymes or questions SHALL be hardcoded: they come from the theme.
2. No new always-on AWS resource SHALL be added.
