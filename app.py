import os
import re
from math import ceil
from collections import deque
from threading import Lock
from time import monotonic

import requests
from flask import Flask, abort, render_template, request

from extract import configuration, suggest
from timeline import analyze

SOURCES = {
    "S1": "The yard bell rang before the blue van left.",
    "S2": "The blue van left before the lights went out.",
    "S3": "The lights went out before the yard bell rang.",
}
SAMPLE = {"S1": ("Bell", "Van"), "S2": ("Van", "Blackout"), "S3": ("Blackout", "Bell")}
DEMO = dict(sources=SOURCES, results=analyze(SAMPLE))
PAGES = "https://noler17.github.io"

app = Flask(__name__)
hosts = ["localhost", "127.0.0.1"]
if os.getenv("RENDER_EXTERNAL_HOSTNAME"):
    hosts.append(os.environ["RENDER_EXTERNAL_HOSTNAME"])
app.config.update(MAX_CONTENT_LENGTH=32768, TRUSTED_HOSTS=hosts)
calls = deque()
budget_lock = Lock()
IDS = {f"S{i}" for i in range(1, 9)}


@app.get("/")
def index():
    return render_template("index.html", sample=DEMO)


@app.get("/ready")
def ready():
    return {"ready": True}


@app.after_request
def allow_demo(response):
    if os.getenv("RENDER") and request.path in {"/ready", "/review", "/suggest"}:
        response.vary.add("Origin")
        if request.headers.get("Origin") == PAGES:
            response.headers.update({
                "Access-Control-Allow-Origin": PAGES,
                "Access-Control-Allow-Methods": "GET, POST",
                "Access-Control-Allow-Headers": "Content-Type",
                "Access-Control-Max-Age": "600",
            })
    return response


@app.post("/review")
def review():
    data = request.get_json()
    if not isinstance(data, dict) or not data.keys() <= IDS:
        abort(400)
    pairs = {}
    for key, pair in data.items():
        if (not isinstance(pair, list) or len(pair) != 2
                or any(not isinstance(name, str) or len(name) > 100 or not name.isprintable()
                       for name in pair)):
            abort(400)
        pairs[key] = [name.strip() for name in pair]
    try:
        return analyze(pairs)
    except ValueError:
        abort(400)


@app.post("/suggest")
def suggestions():
    sources = request.get_json()
    if (not isinstance(sources, dict) or not 2 <= len(sources) <= 8
            or set(sources) != {f"S{i+1}" for i in range(len(sources))}
            or any(not isinstance(s, str) or not s.strip() or len(s) > 400 for s in sources.values())):
        abort(400)
    for key, text in sources.items():
        if len(re.findall(r"\b(?:before|after|then)\b", text, re.I)) > 1:
            return {"error": f"{key} contains several order words. Split it into separate statements, one event pair per row."}, 422
    config = configuration()
    if not all(config):
        return {"error": "Adaption is not configured here."}, 503
    # shortcut: single-worker demo budget, use shared storage before scaling out.
    if os.getenv("RENDER"):
        with budget_lock:
            now = monotonic()
            while calls and now - calls[0] >= 3600:
                calls.popleft()
            if len(calls) >= 12:
                wait = ceil(3600 - (now - calls[0]))
                return {"error": "The shared demo has used its 12 AI requests this hour.",
                        "retryAfter": wait}, 429, {"Retry-After": str(wait)}
            calls.append(now)
    try:
        return {"pairs": suggest(sources, config)}
    except requests.HTTPError as error:
        code = error.response.status_code if error.response is not None else None
        message = {401: "Adaption rejected the API key.", 403: "Adaption denied access to this model.",
                   429: "Adaption's request limit has been reached."}
        return {"error": message.get(code, "Adaption rejected the request. Check the model ID.")}, 502
    except requests.Timeout:
        return {"error": "Adaption timed out."}, 502
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError, AttributeError):
        return {"error": "Could not verify the suggested pairs. Check for multiple events or unclear names in each statement."}, 502


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5070)
