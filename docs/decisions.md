# Architecture Decisions (decisions.md)

| Decision | Reason | Trade-off |
|---|---|---|
| Django (migrated from Flask) | Built-in ORM, migrations, admin, and clean project structure | Slightly heavier than Flask for a small app |
| SQLite (with `/tmp` fallback on Vercel) | Small data, zero setup | Ephemeral on serverless unless backed by Postgres |
| CSS 3D, not Three.js | Easier to explain and lighter on phones | Less realistic |
| No login | Visitors can try it at once | Anyone can post a score |
| Generated sounds (Web Audio API) | No audio files or licences to manage | Less lifelike |
