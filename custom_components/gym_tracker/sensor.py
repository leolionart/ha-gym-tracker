"""Summary of the most recent workout."""
from __future__ import annotations

from datetime import date

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import DOMAIN, SIGNAL_UPDATE
from .store import GymStore


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities) -> None:
    async_add_entities([LastWorkoutSensor(entry.runtime_data)])


class LastWorkoutSensor(SensorEntity):
    """Date of the last workout, with top weight per exercise as attributes."""

    _attr_name = "Gym last workout"
    _attr_unique_id = f"{DOMAIN}_last_workout"
    _attr_icon = "mdi:weight-lifter"
    _attr_device_class = SensorDeviceClass.DATE
    _attr_should_poll = False

    def __init__(self, store: GymStore) -> None:
        self._store = store

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_UPDATE, self.async_write_ha_state)
        )

    def _last_sets(self) -> list[dict]:
        sets = self._store.data["sets"]
        if not sets:
            return []
        last = max(s["date"] for s in sets)
        return [s for s in sets if s["date"] == last]

    @property
    def native_value(self) -> date | None:
        sets = self._last_sets()
        return date.fromisoformat(sets[0]["date"]) if sets else None

    @property
    def extra_state_attributes(self) -> dict:
        names = {e["id"]: e["name"] for e in self._store.data["exercises"]}
        top: dict[str, float] = {}
        sets = self._last_sets()
        for item in (s for s in sets if "minutes" not in s):
            name = names.get(item["exercise_id"], item["exercise_id"])
            top[name] = max(top.get(name, 0), item["weight"])
        return {
            "sets": len(sets),
            "volume_kg": round(sum(s["weight"] * s["reps"] for s in sets), 1),
            "top_weight_kg": top,
            "cardio_minutes": sum(s.get("minutes", 0) for s in sets),
            "cardio_km": round(sum(s.get("distance", 0) for s in sets), 2),
        }
