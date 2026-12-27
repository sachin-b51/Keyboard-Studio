"""Input validation helpers for Keyboard Studio API payloads."""

import re

VALID_THEMES = ("retro", "neon", "candy", "ocean", "forest", "mono")
VALID_SWITCHES = ("clicky", "tactile", "linear")

MAX_NAME_LENGTH = 30
MAX_KEYCAPS = 120
MAX_WPM = 250.0
MAX_ACCURACY = 100.0

HEX_COLOR_PATTERN = re.compile(r"^#[0-9A-Fa-f]{6}$")
KEY_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,20}$")


def validate_name(raw_name):
    """Validate and trim a keyboard build name (1 to 30 characters)."""
    if not isinstance(raw_name, str):
        return None, "Build name must be text."
    name = raw_name.strip()
    if not name:
        return None, "Build name is required."
    if len(name) > MAX_NAME_LENGTH:
        return None, f"Build name must be {MAX_NAME_LENGTH} characters or fewer."
    return name, None


def validate_choice(value, allowed, label):
    """Check that a string value belongs to a fixed list of options."""
    if not isinstance(value, str):
        return None, f"{label} must be text."
    cleaned = value.strip().lower()
    if cleaned not in allowed:
        options = ", ".join(allowed)
        return None, f"{label} must be one of: {options}."
    return cleaned, None


def validate_keycaps(raw_keycaps):
    """Validate a mapping of key IDs to #RRGGBB hex colour strings."""
    if raw_keycaps is None:
        return {}, None
    if not isinstance(raw_keycaps, dict):
        return None, "Keycaps must be an object mapping key IDs to hex colours."
    if len(raw_keycaps) > MAX_KEYCAPS:
        return None, "Too many keycap colour entries."

    cleaned = {}
    for key_id, color in raw_keycaps.items():
        if not isinstance(key_id, str) or not KEY_ID_PATTERN.match(key_id):
            return None, f"Invalid key ID: {key_id!r}."
        if not isinstance(color, str) or not HEX_COLOR_PATTERN.match(color.strip()):
            return None, f"Colour for key '{key_id}' must be a #RRGGBB hex code."
        cleaned[key_id] = color.strip().upper()
    return cleaned, None


def validate_build_payload(payload):
    """Validate JSON body for creating a keyboard build."""
    if not isinstance(payload, dict):
        return None, "Request body must be a JSON object."

    name, err = validate_name(payload.get("name"))
    if err:
        return None, err

    theme, err = validate_choice(payload.get("theme"), VALID_THEMES, "Theme")
    if err:
        return None, err

    switch_type, err = validate_choice(
        payload.get("switch_type"), VALID_SWITCHES, "Switch type"
    )
    if err:
        return None, err

    keycaps, err = validate_keycaps(payload.get("keycaps"))
    if err:
        return None, err

    return {
        "name": name,
        "theme": theme,
        "switch_type": switch_type,
        "keycaps": keycaps,
    }, None


def _parse_number(value, label):
    """Parse a finite numeric value while rejecting booleans."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None, f"{label} must be a number."
    number = float(value)
    if number != number:  # NaN check
        return None, f"{label} must be a valid number."
    return number, None


def validate_score_payload(payload):
    """Validate JSON body for saving a typing challenge score."""
    if not isinstance(payload, dict):
        return None, "Request body must be a JSON object."

    wpm, err = _parse_number(payload.get("wpm"), "WPM")
    if err:
        return None, err
    if wpm < 0 or wpm > MAX_WPM:
        return None, f"WPM must be between 0 and {int(MAX_WPM)}."

    accuracy, err = _parse_number(payload.get("accuracy"), "Accuracy")
    if err:
        return None, err
    if accuracy < 0 or accuracy > MAX_ACCURACY:
        return None, f"Accuracy must be between 0 and {int(MAX_ACCURACY)}."

    raw_slug = payload.get("build_slug")
    build_slug = None
    if raw_slug is not None and raw_slug != "":
        if not isinstance(raw_slug, str) or len(raw_slug.strip()) > 64:
            return None, "Invalid build slug."
        build_slug = raw_slug.strip()

    return {
        "build_slug": build_slug,
        "wpm": round(wpm, 1),
        "accuracy": round(accuracy, 1),
    }, None
