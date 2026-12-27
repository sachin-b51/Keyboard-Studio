# Project State (memory.md)

- **Project**: Keyboard Studio, Python developer intern assessment.
- **Current phase**: Migrated backend from Flask to Django.
- **Done**:
  - Created Django project (`keyboard_studio/`) and `studio/` app with ORM models, migrations, validators, views, admin, and tests.
  - Updated templates (`index.html`, `404.html`) to Django Template Language (`{% static %}`, `{% url %}`, `json_script`).
  - Configured Vercel WSGI entrypoint (`keyboard_studio/wsgi.py`), `STATIC_ROOT`, and `EnsureDatabaseMiddleware` for ephemeral `/tmp` SQLite.
- **Next**: Push Django migration to GitHub and verify live deployment on Vercel.
