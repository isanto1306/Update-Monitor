"""Regression tests for the low-cost Docker discovery and ZimaOS metadata cache.

These tests extract only the relevant functions from main.py, so they do not
connect to Docker, ZimaOS or external registries and do not modify any apps.
"""
import ast
import json
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace

SOURCE = Path(__file__).resolve().parents[1].joinpath("app/main.py").read_text(
    encoding="utf-8"
)
TREE = ast.parse(SOURCE)
FUNCTIONS = {node.name: node for node in TREE.body if isinstance(node, ast.FunctionDef)}


def load(name, env):
    module = ast.Module(body=[FUNCTIONS[name]], type_ignores=[])
    ast.fix_missing_locations(module)
    exec(compile(module, "<performance-tests>", "exec"), env)
    return env[name]


class DockerDiscoveryTests(unittest.TestCase):
    def make_scope(self, inventory, inspected=None, apps=None):
        calls = []
        scans = []
        invalidations = []
        inspected = inspected if inspected is not None else []
        state = {"state": "idle", "apps": list(apps or [])}

        def runner(args, timeout=60):
            calls.append(tuple(args))
            if args[:2] == ["docker", "ps"]:
                return 0, inventory, ""
            if args[:2] == ["docker", "inspect"]:
                return 0, json.dumps(inspected), ""
            raise AssertionError(f"Unexpected command: {args}")

        def metadata(container):
            labels = (container.get("Config") or {}).get("Labels") or {}
            project = labels.get("com.docker.compose.project")
            return {
                "stack_key": f"project:{project}" if project else "container:" + container["Name"].lstrip("/"),
                "stack_name": project or container["Name"].lstrip("/"),
                "compose_project": project,
                "compose_service": labels.get("com.docker.compose.service"),
                "compose_working_dir": None,
                "compose_config_files": None,
                "icon_url": None,
            }

        env = {
            "docker_discovery_lock": threading.Lock(),
            "scan_lock": threading.RLock(),
            "app_update_lock": threading.Lock(),
            "has_pending_app_scan": lambda: False,
            "scan_state": state,
            "run": runner,
            "json": json,
            "select_current_compose_containers": lambda rows: rows,
            "container_stack_metadata": metadata,
            "container_published_ports": lambda container: [],
            "save_json": lambda path, data: None,
            "SCAN_FILE": "unused",
            "schedule_app_scan": lambda key, delay: scans.append((key, delay)),
            "invalidate_zimaos_compose_metadata": lambda: invalidations.append(1),
            "_docker_discovery_unknown_signature": None,
        }
        fn = load("discover_local_docker_stacks", env)
        return fn, env, state, calls, scans, invalidations

    def test_existing_stack_does_not_inspect_or_call_zimaos(self):
        # The final empty labels are stripped by the normal subprocess helper.
        fn, env, state, calls, scans, invalidations = self.make_scope(
            "id1\tplex\tplex",
            apps=[{"stack_key": "project:plex", "containers": [{"name": "plex"}]}],
        )
        fn()
        fn()
        self.assertEqual(len([c for c in calls if c[:2] == ("docker", "ps")]), 2)
        self.assertEqual(len([c for c in calls if c[:2] == ("docker", "inspect")]), 0)
        self.assertFalse(scans)
        self.assertFalse(invalidations)

    def test_new_stack_is_inspected_only_once_and_scheduled(self):
        container = {
            "Name": "/music",
            "Config": {
                "Image": "test/music:latest",
                "Labels": {
                    "com.docker.compose.project": "music",
                    "com.docker.compose.service": "music",
                },
            },
            "State": {"Status": "running"},
        }
        fn, env, state, calls, scans, invalidations = self.make_scope(
            "id2\tmusic\tmusic", [container]
        )
        fn()
        fn()
        self.assertEqual(len([c for c in calls if c[:2] == ("docker", "inspect")]), 1)
        self.assertEqual(state["apps"][0]["stack_key"], "project:music")
        self.assertEqual(scans, [("project:music", 0.5)])
        self.assertEqual(len(invalidations), 1)

    def test_unrecognized_container_is_not_reinspected_each_minute(self):
        fn, env, state, calls, scans, invalidations = self.make_scope(
            "id3\torphan", []
        )
        fn()
        fn()
        self.assertEqual(len([c for c in calls if c[:2] == ("docker", "inspect")]), 1)


class MetadataCacheTests(unittest.TestCase):
    def test_one_request_for_all_readers_until_invalidated(self):
        calls = []
        tick = [0.0]
        cache = {"data": None, "expires_at": 0.0}
        lock = threading.Lock()
        env = {
            "_zimaos_compose_metadata_lock": lock,
            "_zimaos_compose_metadata_cache": cache,
            "ZIMAOS_COMPOSE_METADATA_TTL_SECONDS": 900,
            "time": SimpleNamespace(monotonic=lambda: tick[0]),
            "casaos_request": lambda *args, **kwargs: (
                calls.append(args[0]) or 200,
                '{"data":{"example":{"compose":{}}}}',
            ),
            "json": json,
        }
        get_data = load("zimaos_compose_metadata", env)
        invalidate = load("invalidate_zimaos_compose_metadata", env)
        self.assertIn("example", get_data())
        self.assertIn("example", get_data())
        tick[0] = 800
        self.assertIn("example", get_data())
        self.assertEqual(len(calls), 1)
        invalidate()
        self.assertIn("example", get_data())
        self.assertEqual(len(calls), 2)
        tick[0] = 1801
        self.assertIn("example", get_data())
        self.assertEqual(len(calls), 3)


if __name__ == "__main__":
    unittest.main()
