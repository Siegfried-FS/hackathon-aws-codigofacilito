# Design: theme as data

## Schema (`themes/<id>/theme.json`)
```json
{
  "id": "sistema-solar",
  "name": "Lotería del Sistema Solar",
  "description": "Planetas y estrellas con rimas.",
  "language": "es-MX",
  "voice": { "polly": "Mia", "engine": "neural", "languageCode": "es-MX" },
  "levels": [{ "id": "todo", "name": "Mazo completo", "cardIds": [1, 2, 3] }],
  "cards": [
    { "id": 1, "name": "Júpiter", "category": "Planetas", "emoji": "🪐", "rhyme": "El gigante del vecindario, ...", "desc": "El planeta más grande: cabrían más de mil Tierras dentro." }
  ],
  "trivia": [{ "q": "¿Cuál es el planeta más grande?", "opts": ["Marte", "Júpiter", "Venus", "Mercurio"], "correct": 1, "exp": "Júpiter es el gigante del sistema solar." }],
  "roomNames": ["Los Astronautas", "Órbita Taquera"]
}
```
`icon` (for example `icons/jupiter.svg`) can replace `emoji`.

Optional content that makes the games better:
- `desc`: one line (max 160 characters) about what the card is or does, **without saying its name**. Lotería shows it when the card is called, and Deploy fallido shows it when a round ends. A test checks every card of the built-in themes.
- `trivia`: Pirinola uses it to protect chips and Papalote in its thermals. Aim for 20 or more so questions do not repeat; each needs 4 different options and an `exp`.
- `roomNames`: funny names handed to rooms created without one.

## How it is used
- Lambda ships every folder in `themes/` (CDK `commandHooks` copy it into the bundle) and validates it with `validateTheme()` on cold start.
- Amplify copies `themes/` into the site on every build, so icons are served at `themes/<id>/`.
- `GET /api/themes` lists themes. The lobby shows them automatically.
- Narration: Polly reads `name + rhyme`, cached in S3 by a hash of voice and text.
- `npm run generate:theme -- --topic "..." --id <id>` drafts a theme with Amazon Bedrock and writes the same schema to `themes/<id>/theme.json`. Review it before committing.

## Steps for Kiro
1. Create the folder and `theme.json`.
2. Run `npm test` and fix validation errors.
3. Run `npm run dev` to try offline, then `git push` (Amplify rebuilds the site; run `npm run deploy` so the Lambda gets the new theme).
