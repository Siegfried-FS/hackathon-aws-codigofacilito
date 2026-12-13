# Requirements: add a new theme to Arcade Cloud

## Introduction
Anyone can ask Kiro to adapt the arcade to a new subject (math, science, culture, a school course) while keeping the same game mechanics. A theme is a folder under `themes/`.

## Requirements

### R1. Theme file
**User story:** As a teacher, I want to describe a subject and get a playable theme, so that my class can play Lotería and Pirinola about it.
1. WHEN the user names a subject, Kiro SHALL create `themes/<id>/theme.json` following the schema in `design.md`.
2. The theme SHALL have at least 24 cards, unique numeric ids, a short `name` (max 40 chars) and a `rhyme` (max 160 chars) written in the theme language.
3. The theme SHALL define at least one level whose `cardIds` has 16 or more existing card ids.
4. `id` SHALL match `^[a-z0-9-]{3,40}$`.

### R2. Visuals
1. Each card SHALL have either an `icon` (file path relative to the theme folder) or an `emoji`.
2. IF icons are used, THEN the files SHALL exist under `themes/<id>/icons/` and be SVG or PNG under 30 KB each.

### R3. Voice
1. The theme SHALL set `voice` with an Amazon Polly voice that supports `language` (default `Mia`, `neural`, `es-MX`).

### R4. Verification
1. `npm test` SHALL pass. The test `every built-in theme is valid and its icons exist` covers R1 and R2.
2. No code files SHALL change to add a theme.

### R5. Content safety
1. Rhymes SHALL be respectful, with no personal data, slurs or mockery of real people.
