# Design: a new game in the arcade

## Where each part goes
| Part | File | Notes |
|---|---|---|
| Game kind | `backend/src/engine/types.ts` | Add the id to `GameKind` and `GAME_KINDS`, its state to `RoomMeta`, its actions to `Action`. |
| Rules | `backend/src/engine/<game>.ts` | Pure functions: `start<Game>(room, theme, rng)`, one function per action, `<game>View(room, viewerId, theme)`. Throw `GameError` with a Spanish message for invalid moves. |
| Wiring | `backend/src/engine/rooms.ts` | `set-game` initialises the state; `applyAction` routes the new action types; `viewFor` adds the view. |
| Tests | `backend/test/engine.test.ts` | Use a seeded `rng` from `backend/src/engine/rng.ts`. |
| Catalog | `web/js/games/catalog.js` | Add to `GAMES` and `GAME_ORDER`. |
| Screen | `web/js/games/<game>.js` | Copy the shape of `deploy.js` (turn-based) or `papalote.js` (individual). |
| Cover | `web/assets/covers/<game>.svg` | SVG under 30 KB, no text in the image. |

## Patterns to reuse
- Turns among active players: see `advanceDeployTurn` in `deploy.ts` and `nextActiveAfter` in `pirinola.ts`.
- Protect with trivia: see `answerPirinola` in `pirinola.ts`.
- Capped points from a client score: see `papalote-score` in `rooms.ts`.
- Paused players (`status: 'PAUSED'`) do not take turns or score; players who left (`LEFT`) are skipped.

## Content a game can use from any theme
`cards[].name`, `cards[].rhyme`, `cards[].desc`, `cards[].icon` or `emoji`, `cards[].category`, `trivia[]` (`q`, `opts`, `correct`, `exp`), `levels[].cardIds`.
