"""Build the public GitHub Pages demo from the same template as Flask."""
from pathlib import Path
from shutil import copyfile

from flask import render_template
from app import DEMO, app


def build(dest):
    (dest / "static").mkdir(parents=True, exist_ok=True)
    for asset in ("veritas.svg", "app.css", "graph.js", "app.js", "review.js"):
        copyfile(Path(app.static_folder) / asset, dest / "static" / asset)
    with app.app_context():
        html = render_template("index.html", sample=DEMO, api="https://veritas-ai-for07.onrender.com")
    (dest / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build(Path("_site"))
