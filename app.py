"""Rol 7: backend van de website. Start met: uv run python app.py"""
from flask import Flask, jsonify, render_template, request

import bot

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10_000  # kleine verzoeken, de bot kapt zelf af op 500 tekens


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/vraag")
def vraag():
    data = request.get_json(silent=True) or {}
    return jsonify(bot.antwoord_met_link(data.get("vraag")))


if __name__ == "__main__":
    app.run(debug=False, port=5000)
