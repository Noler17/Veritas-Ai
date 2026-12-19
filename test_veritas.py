import unittest
from itertools import combinations
from timeline import inspect_order

class TimelineTests(unittest.TestCase):
    def test_all_loops_including_shared_edges(self):
        from timeline import analyze
        result = analyze(dict(S1=["Alarm","Police"], S2=["Police","Alarm"],
                              S3=["Car","Shots"], S4=["Shots","Car"],
                              S5=["Alarm","Call"], S6=["Call","Police"],
                              S7=["Car","Exit"]))
        self.assertEqual(len(result["review"]["loops"]), 3)
        self.assertEqual([e["ids"] for e in result["review"]["edges"] if not e["conflict"]], [["S7"]])
        self.assertEqual(result["exclude:S2"]["loops"], [["Car","Shots","Car"]])

    def test_parallel_events(self):
        from timeline import describe
        self.assertTrue(describe(dict(S1=["A","B"], S2=["C","D"]))["partialOrder"])
        self.assertTrue(describe(dict(S1=["A","B"], S2=["A","C"]))["partialOrder"])
        self.assertFalse(describe(dict(S1=["A","B"], S2=["B","C"]))["partialOrder"])

    def test_collective_conflict(self):
        pairs = {"S1": ("Bell", "Van"), "S2": ("Van", "Blackout"), "S3": ("Blackout", "Bell")}
        for subset in combinations(pairs.items(), 2):
            self.assertFalse(inspect_order(dict(subset))[1])
        self.assertEqual(set(inspect_order(pairs)[1]), set(pairs.values()))
        changed = {**pairs, "S3": ("Blackout", "Bell 2")}
        self.assertEqual(inspect_order(changed)[2], ["Bell", "Van", "Blackout", "Bell 2"])
        self.assertEqual(pairs["S3"], ("Blackout", "Bell"))

    def test_duplicate_sources_and_reverse(self):
        pairs = {"S1": ("A", "B"), "S2": ("A", "B"), "S3": ("B", "A")}
        graph, cycle, _ = inspect_order(pairs)
        self.assertEqual(graph["A"]["B"]["sources"], ["S1", "S2"])
        self.assertEqual(len(cycle), 2)

    def test_empty_and_identical(self):
        self.assertEqual(inspect_order({})[2], [])
        self.assertRaises(ValueError, inspect_order, {"S1": ("A", " a")})

    def test_scenarios_keep_reviewed_pairs(self):
        from timeline import analyze
        pairs = {"S1": ["Bell", "Van"], "S2": ["Van", "Blackout"], "S3": ["Blackout", "Bell"]}
        result = analyze(pairs)
        self.assertEqual(result["review"]["path"], ["Bell", "Van", "Blackout", "Bell"])
        self.assertEqual(result["exclude:S3"]["path"], ["Bell", "Van", "Blackout"])
        self.assertEqual(result["later:S3"]["path"], ["Bell 1", "Van", "Blackout", "Bell 2"])
        self.assertEqual(pairs["S3"][1], "Bell")
from extract import checked_pairs

class ExtractionTests(unittest.TestCase):
    def test_unknown_duplicate_and_uncertain_rows(self):
        sources = {"S1": "A before B.", "S2": "I could not tell."}
        row = dict(source="S1", status="explicit", earlier="A", later="B")
        unclear = dict(source="S2", status="uncertain", earlier="", later="")
        self.assertEqual(checked_pairs(sources, [row, unclear]), {"S1": ("A", "B")})
        for invalid in ([row, row], [dict(row, source="S9")], [dict(row, later="A")]):
            self.assertRaises(ValueError, checked_pairs, sources, invalid)

import os
from unittest.mock import patch
import requests
from extract import suggest

class OfflineTests(unittest.TestCase):
    @patch.dict(os.environ, ADAPTION_API_KEY="dummy", ADAPTION_MODEL="dummy")
    @patch("extract.requests.post", side_effect=requests.Timeout)
    def test_timeout(self, post):
        self.assertRaises(requests.Timeout, suggest, {"S1": "A before B", "S2": "B before C"})
        post.assert_called_once()

    @patch.dict(os.environ, ADAPTION_API_KEY="dummy", ADAPTION_MODEL="dummy")
    @patch("extract.requests.post")
    def test_reviewable_suggestions(self, post):
        import json
        sources = {"S1": "The doors opened after the train stopped.", "S2": "Unclear."}
        message = {"content": json.dumps({"claims": [
            dict(source="S1", status="explicit", earlier="Train", later="Doors")
        ]})}
        choice = dict(finish_reason="stop", message=message)
        post.return_value.json.return_value = {"choices": [choice]}
        self.assertEqual(suggest(sources), {"S1": ("Train", "Doors")})
        body = post.call_args.kwargs["json"]
        self.assertEqual(json.loads(body["messages"][1]["content"]), sources)
        self.assertFalse(body["store"])
        choice["finish_reason"] = "length"
        self.assertRaises(ValueError, suggest, sources)


class AppTests(unittest.TestCase):
    def setUp(self):
        from app import app
        self.client = app.test_client()

    def test_pages_build(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        from build_site import build
        from app import SOURCES
        with TemporaryDirectory() as folder:
            root = Path(folder)
            build(root)
            html = (root / "index.html").read_text(encoding="utf-8")
            self.assertIn('data-api="https://veritas-ai-for07.onrender.com"', html)
            self.assertIn("Bell → Van → Blackout → Bell", html)
            for text in SOURCES.values():
                self.assertIn(text, html.split("<body>")[1])
            self.assertEqual(len(list(root.rglob("*.*"))), 6)

    def test_pages_origin(self):
        from app import PAGES
        origin = {"Origin": PAGES}
        key = "Access-Control-Allow-Origin"
        with patch.dict("os.environ", {"RENDER":"true"}):
            self.assertTrue(self.client.get("/ready", headers=origin).json["ready"])
            for route in ("/review", "/suggest"):
                self.assertEqual(self.client.options(route, headers=origin).headers[key], PAGES)
                self.assertNotIn(key, self.client.options(route, headers={"Origin":PAGES+".example.org"}).headers)
            self.assertEqual(self.client.post("/review", json={}, headers=origin).headers[key], PAGES)
        with patch.dict("os.environ", {"RENDER":""}):
            self.assertNotIn(key, self.client.options("/suggest", headers=origin).headers)

    @patch("extract.requests.post")
    def test_local_review_only(self, post):
        self.assertEqual(self.client.get("/").status_code, 200)
        result = self.client.post("/review", json={"S1": ["A", "B"], "S2": ["B", "A"]})
        self.assertTrue(result.json["review"]["conflict"])
        for data in ({"S9": ["A", "B"]}, {"S1": "AB"}, {"S2": ["a", "A"]}, [], {"S1": [3, "a"]}):
            self.assertEqual(self.client.post("/review", json=data).status_code, 400)
        post.assert_not_called()

    @patch.dict(os.environ, ADAPTION_API_KEY="", ADAPTION_MODEL="")
    @patch("extract.requests.post")
    def test_invalid_input_and_missing_key(self, post):
        response = self.client.post("/suggest", json={"S1":"A, then B, then C", "S2":"A before C"})
        self.assertEqual(response.status_code, 422)
        self.assertIn("S1", response.json["error"])
        self.assertEqual(self.client.post("/review", json={"S8":["a"*100,"b"]}).status_code, 200)
        for data in ({"S1": "A"}, {"S1": "A", "S2": " "}, {"S1": "x"*401, "S2": "B"},
                     {"S1": "A", "S9": "B"}, {"S1": [], "S2": "B"}):
            self.assertEqual(self.client.post("/suggest", json=data).status_code, 400)
        self.assertEqual(self.client.post("/suggest", json={"S1": "A", "S2": "B"}).status_code, 503)
        post.assert_not_called()


class SyntheticTrials(unittest.TestCase):
    def test_six_reviewed_cases(self):
        from timeline import analyze
        cases = [
            ([("Whistle", "Jump"), ("Jump", "Whistle")], 2, True),
            ([("Chime", "Lift"), ("Lift", "Arrival"), ("Arrival", "Chime")], 3, True),
            ([("Rain", "Hail"), ("Hail", "Wind"), ("Wind", "Snow"), ("Snow", "Rain")], 4, True),
            ([("Knock", "Door"), ("Door", "Call"), ("Knock", "Call")], 3, False),
            ([("Start", "Finish"), ("Start", "Finish"), ("Lunch", "Dinner")], 3, False),
            ([("Signal", "Launch")], 2, False),
        ]
        for i, (pairs, total, conflict) in enumerate(cases):
            with self.subTest(trial=i+1):
                review = analyze({f"S{j+1}": pair for j, pair in enumerate(pairs)})["review"]
                self.assertEqual(review["conflict"], conflict)
                self.assertEqual(len(review["pairs"]) < total, i == 5)
                if i == 4:
                    self.assertEqual(review["edges"][0]["ids"], ["S1", "S2"])

    @patch.dict(os.environ, ADAPTION_API_KEY="dummy", ADAPTION_MODEL="dummy")
    @patch("extract.requests.post", side_effect=requests.Timeout)
    def test_timeout_allows_manual_review(self, post):
        from app import app
        client = app.test_client()
        response = client.post("/suggest", json={"S1": "A before B", "S2": "B before C"})
        self.assertEqual(response.status_code, 502)
        self.assertNotIn("dummy", response.text)
        self.assertEqual(client.post("/review", json={"S1": ["A", "B"]}).json["review"]["path"], ["A", "B"])
        post.assert_called_once()

class DeploymentTests(unittest.TestCase):
    @patch.dict(os.environ, {}, clear=True)
    @patch("extract.requests.post")
    def test_local_key_stays_on_server(self, post):
        from app import app
        from tempfile import TemporaryDirectory
        from pathlib import Path
        with TemporaryDirectory() as folder:
            path = Path(folder) / ".env"
            path.write_text("ADAPTION_API_KEY=local-dummy\nADAPTION_MODEL=fixture\n")
            with patch("extract.ENV_FILE", path):
                client = app.test_client()
                self.assertNotIn("local-dummy", client.get("/").text)
                post.assert_not_called()
                post.return_value.json.return_value = {"choices": [{
                    "finish_reason": "stop", "message": {"content": '{"claims":[]}'}
                }]}
                response = client.post("/suggest", json={"S1":"A before B", "S2":"C after B"})
                self.assertEqual(response.status_code, 200)
                self.assertNotIn("local-dummy", response.text)
                self.assertEqual(post.call_args.kwargs["headers"]["Authorization"], "Bearer local-dummy")
                self.assertEqual(post.call_args.kwargs["json"]["model"], "fixture")

    @patch.dict(os.environ, {"RENDER":"true"}, clear=True)
    @patch("extract.requests.post")
    def test_hosted_never_reads_local_key(self, post):
        from app import app
        with patch("extract.dotenv_values") as read:
            self.assertEqual(app.test_client().post("/suggest", json={"S1":"A","S2":"B"}).status_code, 503)
            read.assert_not_called()
            post.assert_not_called()

    @patch.dict(os.environ, RENDER="true", ADAPTION_API_KEY="dummy", ADAPTION_MODEL="fixture")
    @patch("extract.requests.post", side_effect=requests.Timeout)
    def test_public_budget(self, post):
        import app
        from collections import deque
        with patch.object(app, "calls", deque()):
            client = app.app.test_client()
            for _ in range(12):
                self.assertEqual(client.post("/suggest", json={"S1":"A","S2":"B"}).status_code, 502)
            limited = client.post("/suggest", json={"S1":"A","S2":"B"})
            self.assertEqual(limited.status_code, 429)
            self.assertEqual(int(limited.headers["Retry-After"]), limited.json["retryAfter"])
            self.assertTrue(0 < limited.json["retryAfter"] <= 3600)
            self.assertEqual(post.call_count, 12)
            self.assertEqual(client.post("/review", json={"S1":["A","B"]}).status_code, 200)
