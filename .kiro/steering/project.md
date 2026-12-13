---
inclusion: always
---
# Arcade Cloud: project rules for Kiro

- Stack: AWS CDK (TypeScript) in `infra/`, one Lambda (Node 22, arm64) in `backend/src/`, vanilla ES modules in `web/` (no build step), game content in `themes/`. Web hosting is Amplify connected to GitHub (`amplify.yml`).
- **Game content is data.** Never hardcode cards, rhymes, levels or voices in code. They live in `themes/<id>/theme.json`.
- The game engine (`backend/src/engine/`) is pure: no AWS calls. Randomness comes in through an `rng` parameter. Every rule change needs a test in `backend/test/`.
- The server is the source of truth. Clients never receive the deck or other players' boards. "¡Lotería!" is validated server-side.
- Rendering: use `h()` from `web/js/dom.js` (textContent only). Never use `innerHTML` with user or model text.
- FinOps: no always-on resources. Keep DynamoDB on-demand, Lambda arm64, CloudFront PriceClass 100 for media. Bedrock calls go through the per-user daily quota.
- Do not use em dashes in AWS resource names or descriptions. Use hyphens.
- Run `npm test`, `npm run typecheck` and `npm run synth` before finishing a change.
