"""Django ORM models for Keyboard Studio."""

import re
import secrets

from django.db import models


class Build(models.Model):
    """A saved custom keyboard build."""

    slug = models.SlugField(max_length=64, primary_key=True)
    name = models.CharField(max_length=30)
    theme = models.CharField(max_length=20)
    switch_type = models.CharField(max_length=20)
    keycaps = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.slug})"

    def to_dict(self):
        """Serialize the build to a JSON-friendly dictionary."""
        return {
            "slug": self.slug,
            "name": self.name,
            "theme": self.theme,
            "switch_type": self.switch_type,
            "keycaps": self.keycaps or {},
            "created_at": self.created_at.isoformat() if self.created_at else "",
        }


class Score(models.Model):
    """A 15-second typing challenge result."""

    build = models.ForeignKey(
        Build,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="scores",
    )
    wpm = models.FloatField()
    accuracy = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-wpm", "-accuracy", "created_at"]
        indexes = [
            models.Index(
                fields=["-wpm", "-accuracy", "created_at"],
                name="idx_scores_ranking",
            ),
        ]

    def __str__(self):
        label = self.build.name if self.build else "Guest build"
        return f"{label}: {self.wpm} WPM ({self.accuracy}%)"

    def to_dict(self):
        """Serialize the score to a JSON-friendly dictionary."""
        return {
            "id": self.id,
            "build_slug": self.build_id,
            "build_name": self.build.name if self.build else "Guest build",
            "build_theme": self.build.theme if self.build else "retro",
            "wpm": self.wpm,
            "accuracy": self.accuracy,
            "created_at": self.created_at.isoformat() if self.created_at else "",
        }


def _slugify_name(name):
    """Turn a build name into a short URL-safe prefix."""
    cleaned = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return (cleaned or "build")[:18].strip("-")


def generate_unique_slug(name):
    """Generate a URL slug that does not collide with an existing build."""
    prefix = _slugify_name(name)
    for _ in range(10):
        candidate = f"{prefix}-{secrets.token_hex(3)}"
        if not Build.objects.filter(slug=candidate).exists():
            return candidate
    return f"build-{secrets.token_hex(6)}"


def get_top_scores(limit=5):
    """Return the highest typing scores ordered by WPM then accuracy."""
    queryset = Score.objects.select_related("build").order_by(
        "-wpm", "-accuracy", "created_at"
    )[:limit]
    return [score.to_dict() for score in queryset]
