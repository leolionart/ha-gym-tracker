"""Built-in exercises, read from files next to the integration.

Kept free of Home Assistant imports so it can be tested on its own.
"""
from __future__ import annotations

import json
from pathlib import Path

from .const import GROUPS

CATALOG_FILE = "exercises.json"


def load_catalog(base: Path) -> list[dict]:
    """Return the built-in exercises. Blocking: run in an executor.

    Raises ValueError when exercises.json is unusable.
    """
    try:
        raw = json.loads((base / CATALOG_FILE).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as err:
        raise ValueError(f"Cannot read {CATALOG_FILE}: {err}") from err
    if not isinstance(raw, list):
        raise ValueError(f"{CATALOG_FILE} must be a list")

    exercises, seen = [], set()
    for index, item in enumerate(raw):
        try:
            exercise = {
                "id": str(item["id"]),
                "name": str(item["name"]).strip(),
                "group": item["group"],
                "step": float(item["step"]),
                "start": float(item["start"]),
                "hidden": False,
            }
        except (KeyError, TypeError, ValueError) as err:
            raise ValueError(f"{CATALOG_FILE} entry {index} is invalid: {err!r}") from err
        if not exercise["id"] or not exercise["name"] or exercise["group"] not in GROUPS:
            raise ValueError(f"{CATALOG_FILE} entry {index} ({exercise['id']!r}) is invalid")
        if exercise["id"] in seen:
            raise ValueError(f"{CATALOG_FILE} repeats id {exercise['id']!r}")
        seen.add(exercise["id"])
        exercises.append(exercise)

    return exercises
