"""Gym Tracker: workout log with its own Lovelace card."""
from __future__ import annotations

from pathlib import Path

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import DOMAIN, GROUPS, SIGNAL_UPDATE
from .store import GymStore

PLATFORMS = [Platform.SENSOR]
STATIC_URL = f"/{DOMAIN}_static"
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

WEIGHT = vol.All(vol.Coerce(float), vol.Range(min=0, max=500))
REPS = vol.All(vol.Coerce(int), vol.Range(min=1, max=200))
MINUTES = vol.All(vol.Coerce(float), vol.Range(min=1, max=600))
DISTANCE = vol.All(vol.Coerce(float), vol.Range(min=0, max=500))
VALUES = {
    vol.Optional("weight"): WEIGHT,
    vol.Optional("reps"): REPS,
    vol.Optional("minutes"): MINUTES,
    vol.Optional("distance"): DISTANCE,
}


async def async_setup(hass: HomeAssistant, config) -> bool:
    """Register the card, websocket commands and service once."""
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "www"), False)]
    )
    # The loader imports the card with a fresh URL, so card edits only need a page reload.
    add_extra_js_url(hass, f"{STATIC_URL}/loader.js")

    for command in (ws_subscribe, ws_log_set, ws_delete_set, ws_add_exercise, ws_hide_exercise, ws_log_intake, ws_delete_intake):
        websocket_api.async_register_command(hass, command)

    async def log_set(call: ServiceCall) -> None:
        await _store(hass).async_log_set(**call.data)

    hass.services.async_register(
        DOMAIN,
        "log_set",
        log_set,
        schema=vol.Schema({vol.Required("exercise"): cv.string, **VALUES}),
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    store = GymStore(hass)
    await store.async_load()
    entry.runtime_data = store
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


@callback
def _store(hass: HomeAssistant) -> GymStore:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise HomeAssistantError("Gym Tracker is not set up")
    return entries[0].runtime_data


@websocket_api.websocket_command({vol.Required("type"): "gym_tracker/subscribe"})
@callback
def ws_subscribe(hass, connection, msg):
    """Send all data now and again after every change."""
    store = _store(hass)

    @callback
    def push() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], store.snapshot()))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_UPDATE, push)
    connection.send_result(msg["id"])
    push()


@websocket_api.websocket_command(
    {
        vol.Required("type"): "gym_tracker/log_set",
        vol.Required("exercise_id"): str,
        **VALUES,
    }
)
@websocket_api.async_response
async def ws_log_set(hass, connection, msg):
    values = {k: msg[k] for k in ("weight", "reps", "minutes", "distance") if k in msg}
    entry = await _store(hass).async_log_set(msg["exercise_id"], **values)
    connection.send_result(msg["id"], entry)


@websocket_api.websocket_command(
    {vol.Required("type"): "gym_tracker/delete_set", vol.Required("set_id"): str}
)
@websocket_api.async_response
async def ws_delete_set(hass, connection, msg):
    await _store(hass).async_delete_set(msg["set_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "gym_tracker/add_exercise",
        vol.Required("name"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("group"): vol.In(GROUPS),
        vol.Optional("step", default=2.5): vol.All(vol.Coerce(float), vol.Range(min=0.5, max=20)),
    }
)
@websocket_api.async_response
async def ws_add_exercise(hass, connection, msg):
    exercise = await _store(hass).async_add_exercise(msg["name"], msg["group"], msg["step"])
    connection.send_result(msg["id"], exercise)


@websocket_api.websocket_command(
    {vol.Required("type"): "gym_tracker/hide_exercise", vol.Required("exercise_id"): str}
)
@websocket_api.async_response
async def ws_hide_exercise(hass, connection, msg):
    await _store(hass).async_hide_exercise(msg["exercise_id"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "gym_tracker/log_intake",
        vol.Required("kind"): vol.In(["water", "meal"]),
        vol.Optional("ml"): vol.All(vol.Coerce(int), vol.Range(min=1, max=5000)),
        vol.Optional("name"): vol.All(str, vol.Length(min=1, max=120)),
        vol.Optional("kcal"): vol.All(vol.Coerce(float), vol.Range(min=0, max=10000)),
        vol.Optional("protein"): vol.All(vol.Coerce(float), vol.Range(min=0, max=1000)),
    }
)
@websocket_api.async_response
async def ws_log_intake(hass, connection, msg):
    values = {k: msg[k] for k in ("ml", "name", "kcal", "protein") if k in msg}
    connection.send_result(msg["id"], await _store(hass).async_log_intake(msg["kind"], **values))


@websocket_api.websocket_command(
    {vol.Required("type"): "gym_tracker/delete_intake", vol.Required("intake_id"): str}
)
@websocket_api.async_response
async def ws_delete_intake(hass, connection, msg):
    await _store(hass).async_delete_intake(msg["intake_id"])
    connection.send_result(msg["id"])
