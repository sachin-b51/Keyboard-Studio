"""Automated tests for Keyboard Studio routes, validation, and database."""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app import create_app


class KeyboardStudioTestCase(unittest.TestCase):
    """Verify core API contracts, input validation, and page rendering."""

    def setUp(self):
        self.db_fd, self.db_path = tempfile.mkstemp(suffix=".db")
        self.app = create_app({"TESTING": True, "DATABASE": self.db_path})
        self.client = self.app.test_client()

    def tearDown(self):
        os.close(self.db_fd)
        if os.path.exists(self.db_path):
            os.remove(self.db_path)

    def test_home_page_returns_200(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Keyboard Studio", response.data)
        self.assertIn(b"Choose your vibe", response.data)
        self.assertIn(b"15-second typing challenge", response.data)

    def test_save_valid_build_and_reopen_share_link(self):
        payload = {
            "name": "Midnight Clicker",
            "theme": "neon",
            "switch_type": "tactile",
            "keycaps": {"esc": "#FF2E97", "space": "#00F5D4"},
        }
        post_res = self.client.post("/api/builds", json=payload)
        self.assertEqual(post_res.status_code, 201)

        data = post_res.get_json()
        self.assertIn("slug", data)
        self.assertIn("url", data)
        self.assertEqual(data["build"]["theme"], "neon")
        self.assertEqual(data["build"]["switch_type"], "tactile")
        self.assertEqual(data["build"]["keycaps"]["esc"], "#FF2E97")

        share_res = self.client.get(f"/b/{data['slug']}")
        self.assertEqual(share_res.status_code, 200)
        self.assertIn(b"Midnight Clicker", share_res.data)
        self.assertIn(b"theme-neon", share_res.data)
        self.assertIn(b"#00F5D4", share_res.data)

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
                res = self.client.post("/api/builds", json=payload)
                self.assertEqual(res.status_code, 400)
                self.assertIn("error", res.get_json())

    def test_unknown_slug_returns_404(self):
        res = self.client.get("/b/does-not-exist-999")
        self.assertEqual(res.status_code, 404)
        self.assertIn(b"Build not found", res.data)

    def test_unknown_api_route_returns_json_404(self):
        res = self.client.get("/api/nonexistent")
        self.assertEqual(res.status_code, 404)
        self.assertIn("error", res.get_json())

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
                res = self.client.post("/api/scores", json=payload)
                self.assertEqual(res.status_code, 400)
                self.assertIn("error", res.get_json())

    def test_score_with_unknown_build_slug_returns_404(self):
        res = self.client.post(
            "/api/scores",
            json={"build_slug": "missing-build", "wpm": 65, "accuracy": 98},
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
            res = self.client.post("/api/scores", json={"wpm": wpm, "accuracy": accuracy})
            self.assertEqual(res.status_code, 201)

        top_res = self.client.get("/api/scores")
        self.assertEqual(top_res.status_code, 200)
        scores = top_res.get_json()["scores"]

        self.assertEqual(len(scores), 5)
        self.assertEqual(scores[0]["wpm"], 110.5)
        self.assertEqual(scores[0]["accuracy"], 99.5)
        self.assertEqual(scores[1]["wpm"], 110.5)
        self.assertEqual(scores[1]["accuracy"], 97.0)
        self.assertEqual(scores[2]["wpm"], 88.0)
        self.assertEqual(scores[3]["wpm"], 74.8)
        self.assertEqual(scores[4]["wpm"], 63.2)


if __name__ == "__main__":
    unittest.main()
