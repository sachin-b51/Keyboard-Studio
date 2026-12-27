"""Django views and JSON API endpoints for Keyboard Studio."""

import json

from django.http import JsonResponse
from django.shortcuts import render
from django.urls import reverse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from .models import Build, Score, generate_unique_slug, get_top_scores
from .validators import (
    VALID_SWITCHES,
    VALID_THEMES,
    validate_build_payload,
    validate_score_payload,
)

MAX_BODY_BYTES = 64 * 1024


def _parse_json_body(request):
    """Safely parse a JSON request body up to MAX_BODY_BYTES."""
    if len(request.body) > MAX_BODY_BYTES:
        return None
    try:
        return json.loads(request.body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return None


@require_GET
def home(request):
    """Render the single-page Keyboard Studio experience."""
    top_scores = get_top_scores(limit=5)
    return render(
        request,
        "index.html",
        {
            "initial_build": None,
            "share_url": "",
            "top_scores": top_scores,
            "studio_init": {"initialBuild": None, "topScores": top_scores},
            "valid_themes": VALID_THEMES,
            "valid_switches": VALID_SWITCHES,
        },
    )


@require_GET
def view_build(request, slug):
    """Render a previously saved keyboard design by its share slug."""
    build = Build.objects.filter(slug=slug).first()
    if build is None:
        return render(request, "404.html", {"missing_slug": slug}, status=404)

    build_dict = build.to_dict()
    top_scores = get_top_scores(limit=5)
    share_url = request.build_absolute_uri(reverse("view_build", args=[build.slug]))
    return render(
        request,
        "index.html",
        {
            "initial_build": build_dict,
            "share_url": share_url,
            "top_scores": top_scores,
            "studio_init": {"initialBuild": build_dict, "topScores": top_scores},
            "valid_themes": VALID_THEMES,
            "valid_switches": VALID_SWITCHES,
        },
    )


@csrf_exempt
@require_http_methods(["POST"])
def api_builds(request):
    """Validate and save a keyboard build, returning its share slug."""
    payload = _parse_json_body(request)
    cleaned, error = validate_build_payload(payload)
    if error:
        return JsonResponse({"error": error}, status=400)

    slug = generate_unique_slug(cleaned["name"])
    build = Build.objects.create(
        slug=slug,
        name=cleaned["name"],
        theme=cleaned["theme"],
        switch_type=cleaned["switch_type"],
        keycaps=cleaned["keycaps"],
    )
    share_url = request.build_absolute_uri(reverse("view_build", args=[build.slug]))
    return JsonResponse(
        {"slug": build.slug, "url": share_url, "build": build.to_dict()},
        status=201,
    )


@csrf_exempt
@require_http_methods(["GET", "POST"])
def api_scores(request):
    """Return top 5 typing scores (GET) or store a new score (POST)."""
    if request.method == "GET":
        return JsonResponse({"scores": get_top_scores(limit=5)}, status=200)

    payload = _parse_json_body(request)
    cleaned, error = validate_score_payload(payload)
    if error:
        return JsonResponse({"error": error}, status=400)

    build = None
    if cleaned["build_slug"] is not None:
        build = Build.objects.filter(slug=cleaned["build_slug"]).first()
        if build is None:
            return JsonResponse({"error": "Referenced build was not found."}, status=404)

    score = Score.objects.create(
        build=build,
        wpm=cleaned["wpm"],
        accuracy=cleaned["accuracy"],
    )
    return JsonResponse(
        {"score": score.to_dict(), "scores": get_top_scores(limit=5)},
        status=201,
    )


def api_not_found(request, unused=""):
    """Return JSON 404 for unknown API paths."""
    return JsonResponse({"error": "Resource not found."}, status=404)


def custom_404(request, exception=None):
    """Return JSON for unknown API paths and 404.html for page routes."""
    if request.path.startswith("/api/"):
        return JsonResponse({"error": "Resource not found."}, status=404)
    return render(request, "404.html", {"missing_slug": None}, status=404)


def custom_500(request):
    """Return a safe JSON error response for unexpected server failures."""
    if request.path.startswith("/api/"):
        return JsonResponse({"error": "Internal server error."}, status=500)
    return render(request, "404.html", {"missing_slug": None}, status=500)
