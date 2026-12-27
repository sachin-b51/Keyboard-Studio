"""SQLite database helpers for Keyboard Studio."""

from datetime import datetime, timezone
import json
from pathlib import Path
import re
import secrets
import sqlite3

BASE_DIR = Path(__file__).resolve().parent
SCHEMA_PATH = BASE_DIR / "schema.sql"
DEFAULT_DB_PATH = BASE_DIR / "keyboard_studio.db"


def get_connection(db_path):
    """Open a SQLite connection with row dictionary access enabled."""
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path):
    """Create database tables from schema.sql if they do not exist."""
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    conn = get_connection(db_path)
    try:
        conn.executescript(schema_sql)
        conn.commit()
    finally:
        conn.close()


def _utc_now_iso():
    """Return the current UTC timestamp as an ISO-8601 string."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _slugify_name(name):
    """Turn a build name into a short URL-safe prefix."""
    cleaned = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return (cleaned or "build")[:18].strip("-")


def generate_unique_slug(db_path, name):
    """Generate a URL slug that does not collide with an existing build."""
    prefix = _slugify_name(name)
    for _ in range(10):
        candidate = f"{prefix}-{secrets.token_hex(3)}"
        if get_build_by_slug(db_path, candidate) is None:
            return candidate
    return f"build-{secrets.token_hex(6)}"


def create_build(db_path, name, theme, switch_type, keycaps):
    """Persist a new keyboard build and return its stored record."""
    slug = generate_unique_slug(db_path, name)
    created_at = _utc_now_iso()
    keycaps_json = json.dumps(keycaps, sort_keys=True)

    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO builds (slug, name, theme, switch_type, keycaps, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (slug, name, theme, switch_type, keycaps_json, created_at),
        )
        conn.commit()
    finally:
        conn.close()

    return {
        "slug": slug,
        "name": name,
        "theme": theme,
        "switch_type": switch_type,
        "keycaps": keycaps,
        "created_at": created_at,
    }


def get_build_by_slug(db_path, slug):
    """Fetch a single saved build by slug, or return None if missing."""
    conn = get_connection(db_path)
    try:
        row = conn.execute(
            """
            SELECT slug, name, theme, switch_type, keycaps, created_at
            FROM builds
            WHERE slug = ?
            """,
            (slug,),
        ).fetchone()
    finally:
        conn.close()

    if row is None:
        return None

    return {
        "slug": row["slug"],
        "name": row["name"],
        "theme": row["theme"],
        "switch_type": row["switch_type"],
        "keycaps": json.loads(row["keycaps"]),
        "created_at": row["created_at"],
    }


def save_score(db_path, build_slug, wpm, accuracy):
    """Persist a typing challenge score and return the saved record."""
    created_at = _utc_now_iso()
    conn = get_connection(db_path)
    try:
        cursor = conn.execute(
            """
            INSERT INTO scores (build_slug, wpm, accuracy, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (build_slug, wpm, accuracy, created_at),
        )
        score_id = cursor.lastrowid
        conn.commit()
    finally:
        conn.close()

    return {
        "id": score_id,
        "build_slug": build_slug,
        "wpm": wpm,
        "accuracy": accuracy,
        "created_at": created_at,
    }


def get_top_scores(db_path, limit=5):
    """Return the highest typing scores ordered by WPM then accuracy."""
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            """
            SELECT s.id, s.build_slug, s.wpm, s.accuracy, s.created_at,
                   COALESCE(b.name, 'Guest build') AS build_name,
                   COALESCE(b.theme, 'retro') AS build_theme
            FROM scores AS s
            LEFT JOIN builds AS b ON s.build_slug = b.slug
            ORDER BY s.wpm DESC, s.accuracy DESC, s.created_at ASC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    finally:
        conn.close()

    return [
        {
            "id": row["id"],
            "build_slug": row["build_slug"],
            "build_name": row["build_name"],
            "build_theme": row["build_theme"],
            "wpm": row["wpm"],
            "accuracy": row["accuracy"],
            "created_at": row["created_at"],
        }
        for row in rows
    ]
