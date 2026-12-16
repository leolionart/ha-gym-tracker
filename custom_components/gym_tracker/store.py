"""Workout data kept in Home Assistant's own storage (.storage/gym_tracker)."""
from __future__ import annotations

from copy import deepcopy
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DEFAULT_EXERCISES, SIGNAL_UPDATE, STORAGE_KEY, STORAGE_VERSION


class GymStore:
    """Exercises and logged sets."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = Store(hass, STORAGE_VERSION, STORAGE_KEY, atomic_writes=True)
        self.data: dict = {"exercises": [], "sets": []}

    async def async_load(self) -> None:
        stored = await self._store.async_load()
        if stored:
            self.data = stored
        self.data.setdefault("intake", [])
        # Add built-in exercises that appeared in a newer version.
        known = {e["id"] for e in self.data["exercises"]}
        names = {e["name"].casefold() for e in self.data["exercises"]}
        new = [
            {"id": i, "name": n, "group": g, "step": s, "start": w, "hidden": False}
            for i, n, g, s, w in DEFAULT_EXERCISES
            if i not in known and n.casefold() not in names
        ]
        if new:
            self.data["exercises"].extend(new)
            await self._store.async_save(self.data)

    @callback
    def snapshot(self) -> dict:
        return deepcopy(self.data)

    async def _async_changed(self) -> None:
        # Saved immediately: a logged set must survive a restart.
        await self._store.async_save(self.data)
        async_dispatcher_send(self.hass, SIGNAL_UPDATE)

    def find_exercise(self, key: str) -> dict:
        wanted = key.strip().casefold()
        for exercise in self.data["exercises"]:
            if wanted in (exercise["id"].casefold(), exercise["name"].casefold()):
                return exercise
        raise HomeAssistantError(f"Unknown exercise: {key}")

    async def async_log_set(
        self,
        exercise: str,
        weight: float | None = None,
        reps: int | None = None,
        minutes: float | None = None,
        distance: float | None = None,
    ) -> dict:
        found = self.find_exercise(exercise)
        if found["group"] == "cardio":
            if minutes is None:
                raise HomeAssistantError("Cardio needs minutes")
            values = {
                "weight": 0,
                "reps": 0,
                "minutes": round(float(minutes), 1),
                "distance": round(float(distance or 0), 2),
            }
        else:
            if weight is None or reps is None:
                raise HomeAssistantError("Strength exercises need weight and reps")
            values = {"weight": round(float(weight), 2), "reps": int(reps)}
        now = dt_util.now()
        entry = {
            "id": uuid.uuid4().hex,
            "exercise_id": found["id"],
            **values,
            "date": now.date().isoformat(),
            "ts": now.isoformat(timespec="seconds"),
        }
        self.data["sets"].append(entry)
        await self._async_changed()
        return entry

    async def async_log_intake(self, kind: str, **values) -> dict:
        if kind == "water" and not values.get("ml"):
            raise HomeAssistantError("Water needs an amount")
        if kind == "meal" and not values.get("name", "").strip():
            raise HomeAssistantError("Meal needs a name")
        now = dt_util.now()
        entry = {
            "id": uuid.uuid4().hex,
            "kind": kind,
            **values,
            "date": now.date().isoformat(),
            "ts": now.isoformat(timespec="seconds"),
        }
        self.data["intake"].append(entry)
        await self._async_changed()
        return entry

    async def async_delete_intake(self, intake_id: str) -> None:
        kept = [i for i in self.data["intake"] if i["id"] != intake_id]
        if len(kept) == len(self.data["intake"]):
            raise HomeAssistantError("Entry not found")
        self.data["intake"] = kept
        await self._async_changed()

    async def async_delete_set(self, set_id: str) -> None:
        kept = [s for s in self.data["sets"] if s["id"] != set_id]
        if len(kept) == len(self.data["sets"]):
            raise HomeAssistantError("Set not found")
        self.data["sets"] = kept
        await self._async_changed()

    async def async_add_exercise(self, name: str, group: str, step: float) -> dict:
        name = name.strip()
        if not name:
            raise HomeAssistantError("Exercise name is empty")
        for exercise in self.data["exercises"]:
            if exercise["name"].casefold() == name.casefold():
                # Adding a hidden exercise again brings it back with its history.
                exercise.update(hidden=False, group=group, step=step)
                await self._async_changed()
                return exercise
        exercise = {
            "id": uuid.uuid4().hex,
            "name": name,
            "group": group,
            "step": step,
            "start": 0,
            "hidden": False,
        }
        self.data["exercises"].append(exercise)
        await self._async_changed()
        return exercise

    async def async_hide_exercise(self, exercise_id: str) -> None:
        """Hide from the picker; logged history stays."""
        self.find_exercise(exercise_id)["hidden"] = True
        await self._async_changed()
