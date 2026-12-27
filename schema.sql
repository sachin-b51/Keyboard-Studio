CREATE TABLE IF NOT EXISTS builds (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    theme TEXT NOT NULL,
    switch_type TEXT NOT NULL,
    keycaps TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    build_slug TEXT,
    wpm REAL NOT NULL,
    accuracy REAL NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (build_slug) REFERENCES builds(slug) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_ranking
ON scores (wpm DESC, accuracy DESC, created_at ASC);
