"""Built-in exercises, their figures and the catalog loader.

Run: python3 -m unittest discover tests   (figure tests need node)
"""
import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile
import types
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "custom_components/gym_tracker"

# Load catalog.py as part of the package without running __init__.py (it needs Home Assistant).
package = types.ModuleType("gym_tracker")
package.__path__ = [str(PACKAGE)]
sys.modules["gym_tracker"] = package
for name in ("const", "catalog"):
    spec = importlib.util.spec_from_file_location(f"gym_tracker.{name}", PACKAGE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[f"gym_tracker.{name}"] = module
    spec.loader.exec_module(module)
const, catalog = sys.modules["gym_tracker.const"], sys.modules["gym_tracker.catalog"]

ENTRY = {"id": "x1", "name": "Test Lift", "group": "chest", "step": 2.5, "start": 20}


class CatalogTest(unittest.TestCase):
    def setUp(self):
        self.exercises = catalog.load_catalog(PACKAGE)

    def test_ids_and_names_are_unique(self):
        ids = [e["id"] for e in self.exercises]
        names = [e["name"].casefold() for e in self.exercises]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(len(names), len(set(names)))

    def test_values_are_sane(self):
        for e in self.exercises:
            self.assertIn(e["group"], const.GROUPS, e["name"])
            self.assertTrue(0.5 <= e["step"] <= 20 or e["group"] == "cardio", e["name"])
            self.assertGreaterEqual(e["start"], 0, e["name"])

    def test_every_exercise_has_its_own_figure(self):
        node = shutil.which("node")
        if not node:
            self.skipTest("node not installed")
        script = (
            "import {MAP, MOTIONS, GROUP_DEFAULT, figure} from process.argv[1];"
            "const ids = JSON.parse(process.argv[2]);"
            "const missing = ids.filter((id) => !MOTIONS[MAP[id]]);"
            "const stray = Object.keys(MAP).filter((id) => !ids.includes(id));"
            "const unused = Object.keys(MOTIONS).filter((m) => !Object.values(MAP).includes(m) && !Object.values(GROUP_DEFAULT).includes(m));"
            "const bad = ids.filter((id) => !/NaN|undefined/.test(figure({id}, true)) === false);"
            "console.log(JSON.stringify({missing, stray, unused, bad}));"
        )
        script = script.replace("process.argv[1]", json.dumps((PACKAGE / "www/figures.js").as_uri()))
        out = subprocess.run(
            [node, "--input-type=module", "-e", script, "-", json.dumps([e["id"] for e in self.exercises])],
            capture_output=True, text=True, check=True,
        ).stdout
        result = json.loads(out)
        self.assertEqual(result, {"missing": [], "stray": [], "unused": [], "bad": []})

    def test_every_exercise_has_unique_icon_and_animation(self):
        media = PACKAGE / "www" / "media"
        index = json.loads((media / "index.json").read_text(encoding="utf-8"))
        missing_icon, missing_anim, missing_index = [], [], []
        for e in self.exercises:
            eid = e["id"]
            if eid not in index:
                missing_index.append(eid)
            if not (media / "icons" / f"{eid}.webp").is_file():
                missing_icon.append(eid)
            if not (media / "anim" / f"{eid}.webp").is_file():
                missing_anim.append(eid)
        self.assertEqual(missing_index, [], "exercises missing from media/index.json")
        self.assertEqual(missing_icon, [], "exercises missing icon webp")
        self.assertEqual(missing_anim, [], "exercises missing animation webp")


    def test_joints_only_bend_the_natural_way(self):
        node = shutil.which("node")
        if not node:
            self.skipTest("node not installed")
        script = """
import {MOTIONS, poseAt, solve} from __FIGURES__;
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
const norm = (d) => ((d + 540) % 360) - 180;
const bad = [];
for (const [k, m] of Object.entries(MOTIONS)) for (let i = 0; i < 24; i++) {
  const p = poseAt(m.motion || m, i / 24), r = solve(p), sg = p.mir ? -1 : 1;
  for (const l of [r.near, r.far]) {
    if (!l) continue;
    const el = sg * norm(ang(r.sh, l.elbow) - ang(l.elbow, l.hand));
    const kn = sg * norm(ang(l.knee, l.ankle) - ang(r.hip, l.knee));
    if (el < -8 || el > 158 || kn < -8 || kn > 158) bad.push(k);
  }
}
console.log(JSON.stringify([...new Set(bad)]));
""".replace("__FIGURES__", json.dumps((PACKAGE / "www/figures.js").as_uri()))
        out = subprocess.run([node, "--input-type=module", "-e", script], capture_output=True, text=True, check=True).stdout
        self.assertEqual(json.loads(out), [], "elbows/knees bend backwards in these motions")


class LoaderTest(unittest.TestCase):
    def write(self, base, data):
        (base / "exercises.json").write_text(data if isinstance(data, str) else json.dumps(data), encoding="utf-8")

    def test_changes_are_picked_up_without_reimport(self):
        # This is what makes "edit the file, then reload the integration" work.
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            self.write(base, [ENTRY])
            self.assertEqual([e["id"] for e in catalog.load_catalog(base)], ["x1"])
            self.write(base, [ENTRY, {**ENTRY, "id": "x2", "name": "Another"}])
            self.assertEqual([e["id"] for e in catalog.load_catalog(base)], ["x1", "x2"])

    def test_bad_files_are_rejected(self):
        bad = [
            "not json",
            {"id": "x"},
            [{**ENTRY, "group": "wings"}],
            [{**ENTRY, "name": " "}],
            [ENTRY, ENTRY],
            [{k: v for k, v in ENTRY.items() if k != "step"}],
            [{**ENTRY, "step": "heavy"}],
        ]
        for data in bad:
            with tempfile.TemporaryDirectory() as tmp:
                self.write(Path(tmp), data)
                with self.assertRaises(ValueError, msg=repr(data)):
                    catalog.load_catalog(Path(tmp))

    def test_missing_file_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            catalog.load_catalog(Path(tmp))


if __name__ == "__main__":
    unittest.main()
