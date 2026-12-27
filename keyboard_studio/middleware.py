"""Middleware to auto-run migrations when serverless /tmp SQLite is fresh."""

from pathlib import Path
import threading

from django.conf import settings
from django.core.management import call_command
from django.db import connection

_MIGRATE_LOCK = threading.Lock()


class EnsureDatabaseMiddleware:
    """Create database tables automatically if the SQLite file is missing/empty."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        db_name = str(settings.DATABASES["default"]["NAME"])
        if db_name != ":memory:":
            db_file = Path(db_name)
            if not db_file.exists() or db_file.stat().st_size == 0:
                self._ensure_migrated()
            elif "studio_build" not in connection.introspection.table_names():
                self._ensure_migrated()
        return self.get_response(request)

    @staticmethod
    def _ensure_migrated():
        with _MIGRATE_LOCK:
            if "studio_build" not in connection.introspection.table_names():
                call_command("migrate", interactive=False, verbosity=0)
