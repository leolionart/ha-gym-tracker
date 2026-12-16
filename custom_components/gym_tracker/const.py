"""Constants for Gym Tracker."""
DOMAIN = "gym_tracker"
STORAGE_KEY = "gym_tracker"
STORAGE_VERSION = 1
SIGNAL_UPDATE = "gym_tracker_update"

GROUPS = ["chest", "back", "shoulders", "arms", "legs", "core", "cardio"]

# id, name, group, weight step (kg), starting weight (kg)
DEFAULT_EXERCISES = [
    ("bench_press", "Bench Press", "chest", 2.5, 40),
    ("incline_db_press", "Incline Dumbbell Press", "chest", 2, 14),
    ("chest_fly", "Chest Fly", "chest", 2.5, 25),
    ("cable_crossover", "Cable Crossover", "chest", 2.5, 15),
    ("lat_pulldown", "Lat Pulldown", "back", 2.5, 35),
    ("seated_row", "Seated Cable Row", "back", 2.5, 35),
    ("barbell_row", "Barbell Row", "back", 2.5, 40),
    ("deadlift", "Deadlift", "back", 5, 60),
    ("pull_up", "Pull Up", "back", 2.5, 0),
    ("shoulder_press", "Shoulder Press", "shoulders", 2, 12),
    ("lateral_raise", "Lateral Raise", "shoulders", 1, 6),
    ("face_pull", "Face Pull", "shoulders", 2.5, 20),
    ("biceps_curl", "Biceps Curl", "arms", 1, 8),
    ("hammer_curl", "Hammer Curl", "arms", 1, 10),
    ("triceps_pushdown", "Triceps Pushdown", "arms", 2.5, 20),
    ("squat", "Squat", "legs", 5, 50),
    ("leg_press", "Leg Press", "legs", 10, 80),
    ("leg_extension", "Leg Extension", "legs", 5, 30),
    ("leg_curl", "Leg Curl", "legs", 5, 25),
    ("romanian_deadlift", "Romanian Deadlift", "legs", 5, 40),
    ("calf_raise", "Calf Raise", "legs", 5, 40),
    ("cable_crunch", "Cable Crunch", "core", 2.5, 25),
    ("hanging_leg_raise", "Hanging Leg Raise", "core", 2.5, 0),
    # Cardio is logged as minutes and distance; step and start weight are unused.
    ("treadmill", "Chạy bộ (Treadmill)", "cardio", 1, 0),
    ("incline_walk", "Đi bộ dốc", "cardio", 1, 0),
    ("cycling", "Đạp xe", "cardio", 1, 0),
    ("elliptical", "Elliptical", "cardio", 1, 0),
    ("rowing_machine", "Máy chèo thuyền", "cardio", 1, 0),
    ("stair_climber", "Leo cầu thang", "cardio", 1, 0),
    ("jump_rope", "Nhảy dây", "cardio", 1, 0),
    ("swimming", "Bơi", "cardio", 1, 0),
]
