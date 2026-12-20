"""Constants for Gym Tracker."""
DOMAIN = "gym_tracker"
STORAGE_KEY = "gym_tracker"
STORAGE_VERSION = 1
SIGNAL_UPDATE = "gym_tracker_update"

GROUPS = ["chest", "back", "shoulders", "arms", "legs", "core", "cardio"]

# Built-in exercises live in exercises.json; their figures are drawn by www/figures.js.
# Both are read again every time the integration is set up, so they can be updated with a reload.
