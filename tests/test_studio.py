"""Local Studio checks. Never use a real Codex session or an external network."""
import base64
import json
from io import BytesIO
from pathlib import Path
import re
import subprocess
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import studio


IMAGE = b"\xff\xd8\xff\xc0example\xff\xd9"
REFERENCE = {"brand": "Poppy", "brief": "Hold the empty center.",
             "image": "data:image/jpeg;base64," + base64.b64encode(IMAGE).decode()}


def example():
    study = json.loads((studio.STUDIO / "examples.json").read_text(encoding="utf-8"))[0]
    del study["brand"]
    return study


class Reference(unittest.TestCase):
    def test_private_profile_is_never_requested(self):
        with patch.object(studio.library, "read_library", wraps=studio.library.read_library) as read:
            prompt = studio.instructions()
        read.assert_called_once_with("standard")
        self.assertIn("Remix Brand", prompt)
        self.assertIn("Scher", prompt)

    def test_never_use_an_api_key(self):
        with patch.dict("os.environ", {"OPENAI_API_KEY": "unused", "CODEX_API_KEY": "unused"}):
            self.assertNotIn("OPENAI_API_KEY", studio.environment())
            self.assertNotIn("CODEX_API_KEY", studio.environment())
        with patch("shutil.which", return_value="codex"), patch("subprocess.run") as run:
            run.return_value = subprocess.CompletedProcess([], 0, "", "Logged in using an API key")
            with self.assertRaises(studio.StudioError) as error:
                studio.generate(REFERENCE)
        self.assertEqual(error.exception.status, 401)
        self.assertEqual(run.call_count, 1)

    def test_malformed_references_do_not_start_codex(self):
        with patch("subprocess.run") as run:
            for reference in [None, {}, {**REFERENCE, "image": "file:///home/private"},
                              {**REFERENCE, "image": "data:image/jpeg;base64,bad"},
                              {**REFERENCE, "brief": "x" * 501}, {**REFERENCE, "brand": ""}]:
                with self.assertRaises(studio.StudioError):
                    studio.generate(reference)
            run.assert_not_called()

    @patch("studio.connection", return_value="codex")
    def test_structured_request_and_cleanup(self, _connection):
        folders = []
        def run(command, **kw):
            self.assertIn("--ephemeral", command)
            self.assertIn("read-only", command)
            self.assertIn("--ignore-user-config", command)
            self.assertIn("--no-subagents", command)
            self.assertNotIn(REFERENCE["brief"], " ".join(command))
            self.assertIn(REFERENCE["brief"], kw["input"])
            folders.append(kw["cwd"])
            photo = Path(command[command.index("--image") + 1])
            self.assertEqual(photo.read_bytes(), IMAGE)
            schema = Path(command[command.index("--output-schema") + 1])
            self.assertEqual(json.loads(schema.read_text()), studio.SCHEMA)
            output = Path(command[command.index("--output-last-message") + 1])
            output.write_text(json.dumps(example()))
            return subprocess.CompletedProcess(command, 0)
        with patch("subprocess.run", side_effect=run):
            result = studio.generate(REFERENCE)
        self.assertEqual(result["brand"], "Poppy")
        self.assertNotIn("image", result)
        self.assertFalse(folders[0].exists())

    @patch("studio.connection", return_value="codex")
    def test_failure_does_not_echo_the_prompt(self, _connection):
        with patch("subprocess.run", return_value=subprocess.CompletedProcess(
                [], 1, "", "usage limit reached " + REFERENCE["brief"])):
            with self.assertRaises(studio.StudioError) as error:
                studio.generate(REFERENCE)
        self.assertEqual(error.exception.status, 429)
        self.assertNotIn(REFERENCE["brief"], str(error.exception))

    def test_reject_unusable_model_data(self):
        for field, bad in [("frames", []), ("layers", []), ("name", ""),
                           ("shape", [[20, 101]] * 12), ("palette", ["red"] * 5),
                           ("dials", []), ("layout", "unknown"), ("html", "<img>")]:
            result = example()
            result["directions"][1][field] = bad
            self.assertFalse(studio.matches(result, studio.SCHEMA), field)
        self.assertFalse(studio.matches({"copy": [], "directions": []}, studio.SCHEMA))

    def test_example_studies_are_renderable_results(self):
        examples = json.loads((studio.STUDIO / "examples.json").read_text(encoding="utf-8"))
        self.assertEqual(len(examples), 2)
        for study in examples:
            self.assertEqual(study.pop("brand"), "Postpetal")
            self.assertTrue(studio.matches(study, studio.SCHEMA))
        a, b = (study["directions"][0] for study in examples)
        self.assertNotEqual(a["frames"], b["frames"])
        self.assertNotEqual(a["dials"], b["dials"])

    def test_missing_frames_only_remove_the_affected_proposal(self):
        result = example()
        result["directions"][0]["frames"].pop()
        self.assertEqual(len(studio.checked_study(result)["directions"]), 2)
        result["copy"].pop()
        with self.assertRaises(ValueError):
            studio.checked_study(result)

    def test_reject_unsafe_or_excessive_bindings(self):
        for key, value in (("target", "__proto__.value"), ("high", 50000), ("low", True)):
            result = example()
            result["directions"][0]["dials"][0]["effects"][0][key] = value
            self.assertFalse(studio.matches(result, studio.SCHEMA))

    def test_json_examples_are_served_without_double_encoding(self):
        handler = Mock(wfile=BytesIO())
        content = (studio.STUDIO / "examples.json").read_bytes()
        studio.Handler.reply(handler, 200, content, "application/json")
        self.assertEqual(handler.wfile.getvalue(), content)

    @patch("studio.threading.Timer")
    @patch("studio.threading.Thread")
    def test_polls_never_resubmit_a_reference(self, worker, _timer):
        queue = studio.Generation()
        key = queue.start(REFERENCE)
        worker.assert_called_once()
        self.assertEqual(queue.read(key), (202, {"pending": True}))
        with self.assertRaises(studio.StudioError) as busy:
            queue.start(REFERENCE)
        self.assertEqual(busy.exception.status, 409)
        with patch("studio.generate", return_value={"brand": "Poppy"}) as generate:
            queue.run(key, REFERENCE)
            for _ in range(3):
                self.assertEqual(queue.read(key), (200, {"brand": "Poppy"}))
            generate.assert_called_once_with(REFERENCE)
        queue.expire(key)
        with self.assertRaises(studio.StudioError) as expired:
            queue.read(key)
        self.assertEqual(expired.exception.status, 404)

    @patch("studio.threading.Timer")
    def test_generation_failure_is_returned_without_private_data(self, _timer):
        queue = studio.Generation()
        with patch("studio.generate", side_effect=studio.StudioError("Limit reached", 429)):
            queue.run("first", REFERENCE)
        self.assertEqual(queue.read("first"), (429, {"error": "Limit reached"}))
        with patch("studio.generate", side_effect=RuntimeError(REFERENCE["brief"])):
            queue.run("second", REFERENCE)
        status, result = queue.read("second")
        self.assertEqual(status, 500)
        self.assertNotIn(REFERENCE["brief"], str(result))
        self.assertFalse(queue.active)

    def test_requests_require_local_origin_and_session(self):
        request = Mock()
        request.path = "/generate"
        server = request.server
        server.host, server.origin, server.token = "127.0.0.1:5000", "http://127.0.0.1:5000", "a"
        headers = {"Host": server.host, "Origin": server.origin, "X-Studio-Session": server.token}
        with patch("studio.generate") as generate:
            for field in headers:
                request.headers = {**headers, field: "other"}
                studio.Handler.do_POST(request)
                self.assertEqual(request.reply.call_args.args[0], 403)
            generate.assert_not_called()

    @patch("studio.connection", return_value="codex")
    def test_reconnect_requires_same_origin_and_a_fresh_check(self, connection):
        from email.message import Message
        request = Mock()
        request.server.host = "127.0.0.1:8765"
        request.server.origin = "http://" + request.server.host
        request.server.server_port = 8765
        request.server.token = "b" * 43
        request.headers = headers = Message()
        headers["Host"] = request.server.host
        headers["Origin"] = request.server.origin
        headers["Content-Type"] = "application/json"
        headers["Content-Length"] = "2"
        headers["X-Studio-Session"] = "a" * 43

        def submit(path):
            request.path = path
            request.rfile = BytesIO(b"{}")
            studio.Handler.do_POST(request)
            return request.reply.call_args.args[0]

        self.assertEqual(submit("/status"), 403)
        headers["Sec-Fetch-Site"] = "cross-site"
        self.assertEqual(submit("/status"), 403)
        connection.assert_not_called()
        headers.replace_header("Sec-Fetch-Site", "same-origin")
        self.assertEqual(submit("/generate"), 403)
        self.assertEqual(submit("/status"), 200)
        token = request.reply.call_args.kwargs["refresh"]
        self.assertNotEqual(token, request.server.token)
        headers["Cookie"] = "remix-8765=" + token
        self.assertEqual(submit("/generate"), 202)
        request.server.generation.start.assert_called_once_with({})
        headers.replace_header("X-Studio-Session", "c" * 43)
        self.assertEqual(submit("/generate"), 403)
        headers.replace_header("X-Studio-Session", "a" * 43)
        request.server.token = "d" * 43
        self.assertEqual(submit("/generate"), 403)

    def test_all_page_dependencies_are_served(self):
        index = (studio.STUDIO / "index.html").read_text()
        required = re.findall(r'(?:href|src)="\./([^"]+)"', index)
        self.assertIn("composition.js", required)
        self.assertIn("scene.js", required)
        self.assertGreaterEqual(studio.Studio.request_queue_size, len(studio.STATIC))
        for asset in required:
            self.assertIn("/" + asset, studio.STATIC)

    def test_only_static_assets_are_served(self):
        self.assertFalse({"/studio.py", "/.git/config", "/../README.md"} & studio.STATIC)
        for url in studio.STATIC:
            self.assertTrue((studio.STUDIO / url[1:]).is_file(), url)
