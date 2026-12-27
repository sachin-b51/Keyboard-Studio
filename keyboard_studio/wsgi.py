"""WSGI config for Keyboard Studio."""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "keyboard_studio.settings")

application = get_wsgi_application()
app = application
