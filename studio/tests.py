"""Automated Django tests for Keyboard Studio routes, validation, and models."""

import json
import os
import tempfile
from unittest.mock import patch

from django.test import Client, TestCase

from keyboard_studio.settings import _get_database_path


class KeyboardStudioTestCase(TestCase):
    """Verify core API contracts, input validation, and page rendering."""

    def setUp(self):
        self.client = Client()

    def test_home_page_returns_200(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Keyboard Studio")
        self.assertContains(response, "Choose your vibe")
        self.assertContains(response, "15-second typing challenge")

    def test_save_valid_build_and_reopen_share_link(self):
        payload = {
            "name": "Midnight Clicker",
            "theme": "neon",
            "switch_type": "tactile",
            "keycaps": {"esc": "#FF2E97", "space": "#00F5D4"},
        }
        post_res = self.client.post(
            "/api/builds",
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(post_res.status_code, 201)

        data = post_res.json()
        self.assertIn("slug", data)
        self.assertIn("url", data)
        self.assertEqual(data["build"]["theme"], "neon")
        self.assertEqual(data["build"]["switch_type"], "tactile")
        self.assertEqual(data["build"]["keycaps"]["esc"], "#FF2E97")

        share_res = self.client.get(f"/b/{data['slug']}")
        self.assertEqual(share_res.status_code, 200)
        self.assertContains(share_res, "Midnight Clicker")
        self.assertContains(share_res, "theme-neon")
        self.assertContains(share_res, "#00F5D4")

    def test_invalid_builds_return_400(self):
        bad_payloads = [
            {"name": "   ", "theme": "retro", "switch_type": "clicky", "keycaps": {}},
            {"name": "x" * 31, "theme": "retro", "switch_type": "clicky", "keycaps": {}},
            {"name": "Valid", "theme": "lava", "switch_type": "clicky", "keycaps": {}},
            {"name": "Valid", "theme": "retro", "switch_type": "bouncy", "keycaps": {}},
            {"name": "Valid", "theme": "retro", "switch_type": "clicky", "keycaps": {"a": "red"}},
            {"name": "Valid", "theme": "retro", "switch_type": "clicky", "keycaps": {"bad key!": "#FF6F91"}},
        ]
        for payload in bad_payloads:
            with self.subTest(payload=payload):
                res = self.client.post(
                    "/api/builds",
                    data=json.dumps(payload),
                    content_type="application/json",
                )
                self.assertEqual(res.status_code, 400)
                self.assertIn("error", res.json())

    def test_unknown_slug_returns_404(self):
        res = self.client.get("/b/does-not-exist-999")
        self.assertEqual(res.status_code, 404)
        self.assertContains(res, "Build not found", status_code=404)

    def test_unknown_api_route_returns_json_404(self):
        res = self.client.get("/api/nonexistent")
        self.assertEqual(res.status_code, 404)
        self.assertIn("error", res.json())

    def test_impossible_scores_are_rejected(self):
        bad_scores = [
            {"wpm": -5, "accuracy": 95},
            {"wpm": 300, "accuracy": 95},
            {"wpm": 80, "accuracy": 105},
            {"wpm": 80, "accuracy": -1},
            {"wpm": True, "accuracy": 90},
            {"wpm": "fast", "accuracy": 90},
        ]
        for payload in bad_scores:
            with self.subTest(payload=payload):
                res = self.client.post(
                    "/api/scores",
                    data=json.dumps(payload),
                    content_type="application/json",
                )
                self.assertEqual(res.status_code, 400)
                self.assertIn("error", res.json())

    def test_score_with_unknown_build_slug_returns_404(self):
        res = self.client.post(
            "/api/scores",
            data=json.dumps({"build_slug": "missing-build", "wpm": 65, "accuracy": 98}),
            content_type="application/json",
        )
        self.assertEqual(res.status_code, 404)

    def test_top_scores_are_ordered_and_limited_to_five(self):
        entries = [
            (42.0, 95.0),
            (110.5, 97.0),
            (88.0, 92.0),
            (110.5, 99.5),
            (63.2, 100.0),
            (74.8, 96.0),
        ]
        for wpm, accuracy in entries:
            res = self.client.post(
                "/api/scores",
                data=json.dumps({"wpm": wpm, "accuracy": accuracy}),
                content_type="application/json",
            )
            self.assertEqual(res.status_code, 201)

        top_res = self.client.get("/api/scores")
        self.assertEqual(top_res.status_code, 200)
        scores = top_res.json()["scores"]

        self.assertEqual(len(scores), 5)
        self.assertEqual(scores[0]["wpm"], 110.5)
        self.assertEqual(scores[0]["accuracy"], 99.5)
        self.assertEqual(scores[1]["wpm"], 110.5)
        self.assertEqual(scores[1]["accuracy"], 97.0)
        self.assertEqual(scores[2]["wpm"], 88.0)
        self.assertEqual(scores[3]["wpm"], 74.8)
        self.assertEqual(scores[4]["wpm"], 63.2)

    def test_serverless_env_uses_temp_db_path(self):
        with patch.dict(os.environ, {"VERCEL": "1"}, clear=False):
            os.environ.pop("DATABASE_PATH", None)
            path = _get_database_path()
            self.assertTrue(path.endswith("keyboard_studio.sqlite3"))
            self.assertTrue(path.startswith(tempfile.gettempdir()))

    def test_database_path_env_overrides_default(self):
        custom = os.path.join(tempfile.gettempdir(), "custom_django_env.sqlite3")
        with patch.dict(os.environ, {"DATABASE_PATH": custom}, clear=False):
            self.assertEqual(_get_database_path(), custom)

    def test_proxy_headers_generate_https_share_url(self):
        payload = {
            "name": "Vercel Board",
            "theme": "ocean",
            "switch_type": "linear",
            "keycaps": {},
        }
        res = self.client.post(
            "/api/builds",
            data=json.dumps(payload),
            content_type="application/json",
            HTTP_X_FORWARDED_PROTO="https",
            HTTP_X_FORWARDED_HOST="keyboard-studio-vert.vercel.app",
        )
        self.assertEqual(res.status_code, 201)
        self.assertTrue(
            res.json()["url"].startswith("https://keyboard-studio-vert.vercel.app/b/")
        )
