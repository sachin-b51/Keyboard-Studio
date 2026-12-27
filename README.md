# Keyboard Studio

A playful single-page web studio where visitors **design a custom keyboard, hear its switches, paint keycaps, test their typing speed, and save & share the build** — built with **Python, Django, SQLite, CSS 3D, plain JavaScript, and the Web Audio API**.

## Features (7 Sections)
1. **Hero**: Floating 3D CSS keyboard that reacts to physical typing and taps immediately.
2. **Choose your vibe**: Six themes (`Retro`, `Neon`, `Candy`, `Ocean`, `Forest`, `Mono`) powered by CSS custom properties.
3. **Exploded view**: Scroll-linked separation of keycaps, switches, mounting plate, and acoustic case (falls back to a static labelled diagram when `prefers-reduced-motion` is on).
4. **Hear the switches**: Live-synthesized `Clicky`, `Tactile`, and `Linear` switch sounds using the Web Audio API (zero audio files).
5. **Keycap painter**: Pick theme swatches or any custom hex colour, tap keys to paint, undo or reset.
6. **Typing challenge**: 15-second speed test with live WPM, accuracy, paste blocking, and mobile-friendly input.
7. **Your build**: Live preview, name validation, SQLite persistence via Django ORM, shareable `/b/<slug>` link, retry on save failure, confetti celebration, and Top 5 leaderboard.

## Project Structure
```text
keyboard-studio/
  manage.py                    # Django CLI entrypoint
  keyboard_studio/
    settings.py                # Django settings (serverless /tmp SQLite fallback)
    urls.py                    # URL routing & 404/500 handlers
    wsgi.py                    # WSGI application (for Vercel & production)
    middleware.py              # Auto-migrate when ephemeral /tmp SQLite is fresh
  studio/
    models.py                  # Build & Score Django ORM models
    validators.py              # Server-side input validation
    views.py                   # Page & JSON API views
    admin.py                   # Django admin registration
    tests.py                   # Automated Django test suite
    migrations/                # Database migrations
  templates/
    index.html                 # Single-page studio
    404.html                   # Friendly build-not-found page
  static/
    css/styles.css             # Themes, CSS 3D keyboards & responsive layout
    js/                        # sound.js, themes.js, keyboard.js, scroll.js, typing.js, save.js
  requirements.txt
```

## Run Locally
```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```
Then open `http://127.0.0.1:8000`.

## Run Tests
```bash
python manage.py test -v 2
```

## API Routes
| Method | Route | Purpose |
|---|---|---|
| `GET` | `/` | Render the Keyboard Studio page |
| `GET` | `/b/<slug>` | Reopen a saved keyboard design (404 if missing) |
| `POST` | `/api/builds` | Validate and save a build, returning its slug and URL |
| `POST` | `/api/scores` | Validate and save a typing score (`wpm` 0–250, `accuracy` 0–100) |
| `GET` | `/api/scores` | Return the top 5 typing scores |
| `GET` | `/admin/` | Django admin interface for inspecting builds and scores |
