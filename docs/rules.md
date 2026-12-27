# Coding Rules

- Follow PEP 8; use clear names and short functions with docstrings.
- Validate every input on the server:
  - `name`: 1 to 30 characters
  - `theme`: from fixed list (`retro`, `neon`, `candy`, `ocean`, `forest`, `mono`)
  - `switch_type`: from fixed list (`clicky`, `tactile`, `linear`)
  - `keycaps`: dict of key IDs to `#RRGGBB` hex colour codes
  - `wpm`: number 0 to 250
  - `accuracy`: number 0 to 100
- Use parameterised SQL queries only.
- Let Jinja escape user text; use `textContent` in JavaScript.
- Return JSON errors with correct HTTP status codes (`400`, `404`, `500`).
- One job per JavaScript file. Commit after each working feature.
