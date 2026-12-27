# Architecture Decisions (decisions.md)

| Decision | Reason | Trade-off |
|---|---|---|
| Flask, not Django | Only a few routes are needed | No built-in admin |
| SQLite, not PostgreSQL | Small data, zero setup | Not for heavy traffic |
| CSS 3D, not Three.js | Easier to explain and lighter on phones | Less realistic |
| No login | Visitors can try it at once | Anyone can post a score |
| Generated sounds (Web Audio API) | No audio files or licences to manage | Less lifelike |
