import os

import requests
from flask import Flask, abort, render_template, request

from extract import suggest
from timeline import analyze

SOURCES = {
    "S1": "The yard bell rang before the blue van left.",
    "S2": "The blue van left before the lights went out.",
    "S3": "The lights went out before the yard bell rang.",
}
SAMPLE = {"S1": ("Bell", "Van"), "S2": ("Van", "Blackout"), "S3": ("Blackout", "Bell")}



app = Flask(__name__)
app.config.update(MAX_CONTENT_LENGTH=32768, TRUSTED_HOSTS=["localhost", "127.0.0.1"])
IDS = {f"S{i}" for i in range(1, 6)}


@app.get("/")
def index():
    return render_template("index.html", sample=dict(sources=SOURCES, results=analyze(SAMPLE)))


@app.post("/review")
def review():
    data = request.get_json()
    if not isinstance(data, dict) or not data.keys() <= IDS:
        abort(400)
    pairs = {}
    for key, pair in data.items():
        if (not isinstance(pair, list) or len(pair) != 2
                or any(not isinstance(name, str) or len(name) > 50 or not name.isprintable()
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
    if (not isinstance(sources, dict) or not 2 <= len(sources) <= 5
            or set(sources) != {f"S{i+1}" for i in range(len(sources))}
            or any(not isinstance(s, str) or not s.strip() or len(s) > 400 for s in sources.values())):
        abort(400)
    if not all(os.getenv(key) for key in ("ADAPTION_API_KEY", "ADAPTION_MODEL")):
        return {"error": "Adaption is not configured here."}, 503
    try:
        return {"pairs": suggest(sources)}
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError, AttributeError):
        return {"error": "Adaption could not return valid suggestions."}, 502


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5070)
