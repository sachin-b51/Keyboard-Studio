"""Flask application and API routes for Keyboard Studio."""

from pathlib import Path

from flask import Flask, jsonify, render_template, request, url_for
from werkzeug.middleware.proxy_fix import ProxyFix

import db
from validators import (
    VALID_SWITCHES,
    VALID_THEMES,
    validate_build_payload,
    validate_score_payload,
)

BASE_DIR = Path(__file__).resolve().parent


def create_app(test_config=None):
    """Create and configure the Keyboard Studio Flask application."""
    app = Flask(
        __name__,
        template_folder=str(BASE_DIR / "templates"),
        static_folder=str(BASE_DIR / "static"),
    )
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
    app.config["DATABASE"] = str(db.get_default_db_path())
    app.config["MAX_CONTENT_LENGTH"] = 64 * 1024  # 64 KB safety limit

    if test_config:
        app.config.update(test_config)

    db.init_db(app.config["DATABASE"])

    @app.before_request
    def _ensure_database():
        """Recreate the SQLite schema if ephemeral temp storage was cleared."""
        db.ensure_db(app.config["DATABASE"])

    @app.get("/")
    def home():
        """Render the single-page Keyboard Studio experience."""
        top_scores = db.get_top_scores(app.config["DATABASE"], limit=5)
        return render_template(
            "index.html",
            initial_build=None,
            top_scores=top_scores,
            valid_themes=VALID_THEMES,
            valid_switches=VALID_SWITCHES,
        )

    @app.get("/b/<slug>")
    def view_build(slug):
        """Render a previously saved keyboard design by its share slug."""
        build = db.get_build_by_slug(app.config["DATABASE"], slug)
        if build is None:
            return render_template("404.html", missing_slug=slug), 404

        top_scores = db.get_top_scores(app.config["DATABASE"], limit=5)
        return render_template(
            "index.html",
            initial_build=build,
            top_scores=top_scores,
            valid_themes=VALID_THEMES,
            valid_switches=VALID_SWITCHES,
        )

    @app.post("/api/builds")
    def api_create_build():
        """Validate and save a keyboard build, returning its share slug."""
        payload = request.get_json(silent=True)
        cleaned, error = validate_build_payload(payload)
        if error:
            return jsonify({"error": error}), 400

        build = db.create_build(
            app.config["DATABASE"],
            name=cleaned["name"],
            theme=cleaned["theme"],
            switch_type=cleaned["switch_type"],
            keycaps=cleaned["keycaps"],
        )
        share_url = url_for("view_build", slug=build["slug"], _external=True)
        return jsonify({"slug": build["slug"], "url": share_url, "build": build}), 201

    @app.post("/api/scores")
    def api_create_score():
        """Validate and store a typing challenge result."""
        payload = request.get_json(silent=True)
        cleaned, error = validate_score_payload(payload)
        if error:
            return jsonify({"error": error}), 400

        build_slug = cleaned["build_slug"]
        if build_slug is not None:
            if db.get_build_by_slug(app.config["DATABASE"], build_slug) is None:
                return jsonify({"error": "Referenced build was not found."}), 404

        score = db.save_score(
            app.config["DATABASE"],
            build_slug=build_slug,
            wpm=cleaned["wpm"],
            accuracy=cleaned["accuracy"],
        )
        top_scores = db.get_top_scores(app.config["DATABASE"], limit=5)
        return jsonify({"score": score, "scores": top_scores}), 201

    @app.get("/api/scores")
    def api_top_scores():
        """Return the top five typing challenge scores."""
        scores = db.get_top_scores(app.config["DATABASE"], limit=5)
        return jsonify({"scores": scores}), 200

    @app.errorhandler(400)
    def handle_bad_request(_error):
        """Return JSON for malformed HTTP 400 requests."""
        return jsonify({"error": "Bad request."}), 400

    @app.errorhandler(404)
    def handle_not_found(_error):
        """Return JSON for unknown API paths and 404.html for pages."""
        if request.path.startswith("/api/"):
            return jsonify({"error": "Resource not found."}), 404
        return render_template("404.html", missing_slug=None), 404

    @app.errorhandler(500)
    def handle_server_error(_error):
        """Return a safe JSON error response for unexpected server failures."""
        if request.path.startswith("/api/"):
            return jsonify({"error": "Internal server error."}), 500
        return render_template("404.html", missing_slug=None), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
