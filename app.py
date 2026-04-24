from collections import deque
from datetime import datetime
import re

from flask import Flask, jsonify, render_template, request


app = Flask(__name__)

# Command categories are represented as graph nodes.
COMMAND_GRAPH = {
    "greet": ["time", "date", "help"],
    "time": ["day", "status"],
    "date": ["day", "thanks"],
    "day": ["exit"],
    "help": ["thanks", "name"],
    "status": ["thanks"],
    "thanks": ["exit"],
    "exit": ["name"],
    "name": ["greet"],
}

COMMAND_KEYWORDS = {
    "greet": ["hello", "hi", "hey"],
    "time": ["time", "current time", "now", "time now"],
    "date": ["date", "today", "current date"],
    "day": ["day", "weekday", "what day", "current day"],
    "name": ["name", "who", "you", "your", "what is your name", "what is you name"],
    "help": ["help", "features", "do"],
    "status": ["how", "are", "fine"],
    "thanks": ["thank", "thanks"],
    "exit": ["bye", "goodbye", "exit"],
}

UNKNOWN_RESPONSE = (
    "Sorry, I only support greeting, time, date, and day commands."
)


def build_search_terms(user_text):
    """Normalize the text and add single-word and two-word search terms."""
    normalized = " ".join(user_text.lower().strip().split())
    words = re.findall(r"[a-z0-9']+", normalized)

    search_terms = set(words)
    for index in range(len(words) - 1):
        search_terms.add(f"{words[index]} {words[index + 1]}")

    return normalized, search_terms


def bfs_match_command(user_text):
    """Traverse the command graph with BFS and return the highest scoring match."""
    normalized, search_terms = build_search_terms(user_text)
    if not normalized or not search_terms:
        return None

    queue = deque([("greet", 0)])
    visited = set()
    best_match = None
    best_score = 0
    best_depth = float("inf")

    # BFS still drives the traversal, but each node is scored by how many
    # keywords appear in the normalized input terms.
    while queue:
        node, depth = queue.popleft()
        if node in visited:
            continue

        visited.add(node)
        score = sum(1 for keyword in COMMAND_KEYWORDS[node] if keyword in search_terms)

        if score > best_score or (score == best_score and score > 0 and depth < best_depth):
            best_match = node
            best_score = score
            best_depth = depth

        for neighbor in COMMAND_GRAPH.get(node, []):
            if neighbor not in visited:
                queue.append((neighbor, depth + 1))

    return best_match


def build_response(command):
    now = datetime.now()
    time_text = now.strftime("%I:%M %p").lstrip("0")
    date_text = now.strftime("%B %d, %Y")
    day_text = now.strftime("%A")

    response_map = {
        "greet": "Hello, how can I help you?",
        "time": f"The current time is {time_text}.",
        "date": f"Today's date is {date_text}.",
        "day": f"Today is {day_text}.",
        "name": "Hello, Im Oriva.",
        "help": "I can tell time, date, day and respond to greetings.",
        "status": "I am functioning perfectly.",
        "thanks": "You're welcome.",
        "exit": "Goodbye.",
    }

    return response_map.get(command, UNKNOWN_RESPONSE)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/process", methods=["POST"])
def process():
    payload = request.get_json(silent=True) or {}
    user_message = str(payload.get("message", "")).strip()
    matched_command = bfs_match_command(user_message)

    return jsonify(
        {
            "input": user_message,
            "command": matched_command or "unknown",
            "response": build_response(matched_command),
            "status": "responded",
        }
    )


if __name__ == "__main__":
    app.run(debug=True)
