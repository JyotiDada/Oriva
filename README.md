# Oriva – Graph-Based Web Assistant (BFS)

Oriva is a lightweight, fully local web-based assistant built using Flask and browser technologies.
It accepts user input (text or voice), processes it using a graph-based command system, and returns instant responses without relying on any external API.

This project focuses on clarity, reliability, and explainable logic rather than pretending to be a large-scale AI system.

---

## Features

* Text-based input with instant response
* Optional browser voice input (SpeechRecognition)
* BFS-based command matching
* Graph-structured intent modeling
* Clean and responsive web UI
* No external API or internet dependency
* Deterministic and predictable behavior

---

## How It Works

The system follows a simple but structured pipeline:

1. User input is captured (text or voice)
2. Input is normalized and tokenized
3. A command graph is traversed using **Breadth-First Search (BFS)**
4. Each node is scored based on keyword matches
5. The best matching command is selected
6. A predefined response is returned instantly

This approach models the problem as a **search problem**, not a generative AI system.

---

## Command Categories

The assistant supports the following intents:

| Category | Example Input   | Output             |
| -------- | --------------- | ------------------ |
| Greeting | hello, hi       | Welcome message    |
| Time     | what time is it | Current time       |
| Date     | today date      | Current date       |
| Day      | what day is it  | Weekday            |
| Name     | who are you     | “My name is Oriva” |
| Help     | what can you do | Feature list       |
| Status   | how are you     | System status      |
| Thanks   | thank you       | Acknowledgment     |
| Exit     | goodbye         | Farewell           |

---

## Project Structure

```
project/
│── app.py
│── templates/
│     └── index.html
│── static/
      ├── style.css
      └── script.js
```

---

## Installation

```bash
pip install flask
```

---

## Run the Project

```bash
python app.py
```

Then open:

```
http://127.0.0.1:5000
```

---

## Technologies Used

* Python (Flask)
* HTML, CSS, JavaScript
* Browser SpeechRecognition API
* BFS (Breadth-First Search)

---

## Algorithm Used

The core decision-making is based on:

* Graph modeling of commands
* Breadth-First Search (BFS) traversal
* Keyword-based scoring for intent detection

This makes the system:

* Explainable
* Deterministic
* Easy to debug and extend

---

## Limitations

* Not a full natural language understanding system
* Limited to predefined commands
* No learning or adaptation
* Voice input depends on browser support
* No persistent memory

---

## Future Improvements

* Natural language understanding (NLP)
* Persistent conversation memory
* Improved intent classification
* Text-to-speech output
* Expanded command set

---

## Why This Project?

Instead of building a complex but fragile system, this project demonstrates:

* A complete end-to-end application
* Clean integration of frontend and backend
* Practical use of search algorithms (BFS)
* A system that is easy to explain and reliable in live demos

---

## Author

Joyti Chakraborty
CSE, Green University of Bangladesh

---

## License

This project is for academic and educational use.
