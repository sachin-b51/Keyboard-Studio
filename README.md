# Keyboard Studio

A playful single-page web studio where visitors **design a custom keyboard, hear its switches, paint keycaps, test their typing speed, and save & share the build** — built with **Python, Flask, SQLite, CSS 3D, plain JavaScript, and the Web Audio API**.

## Features (7 Sections)
1. **Hero**: Floating 3D CSS keyboard that reacts to physical typing and taps immediately.
2. **Choose your vibe**: Six themes (`Retro`, `Neon`, `Candy`, `Ocean`, `Forest`, `Mono`) powered by CSS custom properties.
3. **Exploded view**: Scroll-linked separation of keycaps, switches, mounting plate, and acoustic case (falls back to a static labelled diagram when `prefers-reduced-motion` is on).
4. **Hear the switches**: Live-synthesized `Clicky`, `Tactile`, and `Linear` switch sounds using the Web Audio API (zero audio files).
5. **Keycap painter**: Pick theme swatches or any custom hex colour, tap keys to paint, undo or reset.
6. **Typing challenge**: 15-second speed test with live WPM, accuracy, paste blocking, and mobile-friendly input.
7. **Your build**: Live preview, name validation, SQLite persistence, shareable `/b/<slug>` link, retry on save failure, confetti celebration, and Top 5 leaderboard.

## Project Structure
```text
keyboard-studio/
  app.py               # Flask routes & error handlers
  db.py                # Parameterised SQLite helpers
  validators.py        # Server-side input validation
  schema.sql           # Database schema (builds & scores)
  templates/
    index.html         # Single-page studio
    404.html           # Friendly build-not-found page
  static/
    css/styles.css     # Themes, CSS 3D keyboards & responsive layout
    js/
      sound.js         # Web Audio API switch synthesizer
      themes.js        # Shared state, theme switching & localStorage
      keyboard.js      # 3D keyboard rendering, tilt & keycap painter
      scroll.js        # Exploded view scroll choreography & progress dots
      typing.js        # 15-second typing challenge & paste blocker
      save.js          # Save, copy link, leaderboard, toast & confetti
  tests/
    test_app.py        # Automated test suite
  requirements.txt
```

## Run Locally
```bash
pip install -r requirements.txt
python app.py
```
Then open `http://127.0.0.1:5000`.

## Run Tests
With `pytest`:
```bash
pytest
```
Or with Python's built-in test runner:
```bash
python -m unittest discover -s tests -v
```

## API Routes
| Method | Route | Purpose |
|---|---|---|
| `GET` | `/` | Render the Keyboard Studio page |
| `GET` | `/b/<slug>` | Reopen a saved keyboard design (404 if missing) |
| `POST` | `/api/builds` | Validate and save a build, returning its slug and URL |
| `POST` | `/api/scores` | Validate and save a typing score (`wpm` 0–250, `accuracy` 0–100) |
| `GET` | `/api/scores` | Return the top 5 typing scores |

## Interview Talking Points
- **Data flow**: Browser collects state (`theme`, `switch_type`, `keycaps`) → `POST /api/builds` → `validators.py` checks every field → `db.py` writes with parameterised SQL to SQLite → returns a unique slug → `GET /b/<slug>` injects the build back into Jinja via `| tojson`.
- **Security**: Server-side validation (never trust client input), parameterised SQL queries against SQL injection, Jinja auto-escaping and `textContent` in JS against XSS.
- **Next steps for production**: User accounts/rate limiting on `POST /api/scores`, server-side anti-cheat token/timing checks for leaderboard integrity, and deploying on PythonAnywhere or Render.
