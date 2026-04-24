const form = document.getElementById("assistant-form");
const input = document.getElementById("message-input");
const voiceButton = document.getElementById("voice-button");
const sendButton = document.getElementById("send-button");
const clearButton = document.getElementById("clear-button");
const conversation = document.getElementById("conversation");
const statusPill = document.getElementById("status-pill");
const statusText = document.getElementById("status-text");
const historyCount = document.getElementById("history-count");
const modeBanner = document.getElementById("mode-banner");
const voiceNote = document.getElementById("voice-note");

let entryCount = 0;
let isListening = false;
let recognition = null;
let heardVoiceInput = false;

const commandGraph = {
    greet: ["time", "date", "name"],
    time: ["day"],
    date: ["day"],
    day: ["greet"],
    name: ["greet"],
};

const commandKeywords = {
    greet: ["hello", "hi", "hey"],
    time: ["time", "current time", "now", "time now"],
    date: ["date", "today", "current date"],
    day: ["day", "weekday", "what day", "current day"],
    name: ["name", "who", "you", "your", "what is your name", "what is you name"],
};

const unknownResponse =
    "Sorry, I only support greeting, time, date, and day commands.";

const isPreviewMode = window.location.protocol === "file:";
const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;


function updateStatus(state, label) {
    statusPill.dataset.state = state;
    statusText.textContent = label;
}


function setVoiceNote(message) {
    if (voiceNote) {
        voiceNote.textContent = message;
    }
}


function toggleModeBanner() {
    if (modeBanner) {
        modeBanner.hidden = !isPreviewMode;
    }
}


function updateVoiceButton() {
    if (!voiceButton) {
        return;
    }

    if (!SpeechRecognition) {
        voiceButton.textContent = "Voice N/A";
        voiceButton.disabled = true;
        voiceButton.classList.add("unsupported");
        return;
    }

    voiceButton.disabled = false;
    voiceButton.classList.toggle("listening", isListening);
    voiceButton.textContent = isListening ? "Stop Voice" : "Voice";
}


function updateHistoryCount() {
    const label = entryCount === 1 ? "entry" : "entries";
    historyCount.textContent = `${entryCount} ${label}`;
}


function getEmptyState() {
    return document.getElementById("empty-state");
}


function removeEmptyState() {
    const emptyState = getEmptyState();
    if (emptyState && emptyState.parentNode) {
        emptyState.parentNode.removeChild(emptyState);
    }
}


function createExchangeCard(userText, assistantText) {
    const card = document.createElement("article");
    card.className = "exchange-card";

    card.innerHTML = `
        <div class="exchange-row">
            <span class="message-label">You</span>
            <p class="message-value message-user"></p>
        </div>
        <div class="exchange-row">
            <span class="message-label">Assistant</span>
            <p class="message-value message-assistant"></p>
        </div>
    `;

    card.querySelector(".message-user").textContent = userText;
    card.querySelector(".message-assistant").textContent = assistantText;

    return card;
}


function appendConversation(userText, assistantText) {
    removeEmptyState();
    conversation.appendChild(createExchangeCard(userText, assistantText));
    conversation.scrollTop = conversation.scrollHeight;
    entryCount += 1;
    updateHistoryCount();
}


function resetConversation() {
    conversation.innerHTML = `
        <div id="empty-state" class="empty-state">
            <div>
                <p class="empty-title">Waiting for your first command</p>
                <p class="empty-copy">
                    Use a greeting or ask for the time, date, or weekday to see the BFS assistant respond.
                </p>
            </div>
        </div>
    `;

    entryCount = 0;
    updateHistoryCount();
    updateStatus("ready", "Ready");
}


async function submitRecognizedText(userText) {
    const cleanedText = userText.trim();
    if (!cleanedText) {
        updateStatus("ready", "Ready");
        return;
    }

    input.value = cleanedText;
    await sendMessage(cleanedText);
    input.value = "";
}


function buildSearchTerms(userText) {
    const normalized = userText.toLowerCase().trim().replace(/\s+/g, " ");
    const words = normalized.match(/[a-z0-9']+/g) || [];
    const searchTerms = new Set(words);

    for (let index = 0; index < words.length - 1; index += 1) {
        searchTerms.add(`${words[index]} ${words[index + 1]}`);
    }

    return { normalized, searchTerms };
}


function bfsMatchCommand(userText) {
    const { normalized, searchTerms } = buildSearchTerms(userText);
    if (!normalized || searchTerms.size === 0) {
        return null;
    }

    const queue = [{ node: "greet", depth: 0 }];
    const visited = new Set();
    let bestMatch = null;
    let bestScore = 0;
    let bestSpecificity = 0;
    let bestPriority = -1;
    let bestDepth = Number.POSITIVE_INFINITY;

    while (queue.length > 0) {
        const { node, depth } = queue.shift();
        if (visited.has(node)) {
            continue;
        }

        visited.add(node);

        const matchedKeywords = commandKeywords[node].filter((keyword) =>
            searchTerms.has(keyword)
        );
        const score = matchedKeywords.length;
        const specificity = matchedKeywords.reduce(
            (total, keyword) => total + keyword.split(" ").length,
            0
        );
        const priority = node === "greet" ? 0 : 1;

        if (
            score > bestScore ||
            (score === bestScore && score > 0 && specificity > bestSpecificity) ||
            (
                score === bestScore &&
                score > 0 &&
                specificity === bestSpecificity &&
                priority > bestPriority
            ) ||
            (
                score === bestScore &&
                score > 0 &&
                specificity === bestSpecificity &&
                priority === bestPriority &&
                depth < bestDepth
            )
        ) {
            bestMatch = node;
            bestScore = score;
            bestSpecificity = specificity;
            bestPriority = priority;
            bestDepth = depth;
        }

        (commandGraph[node] || []).forEach((neighbor) => {
            if (!visited.has(neighbor)) {
                queue.push({ node: neighbor, depth: depth + 1 });
            }
        });
    }

    return bestMatch;
}


function buildLocalResponse(command) {
    const now = new Date();
    const timeText = now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
    });
    const dateText = now.toLocaleDateString([], {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
    const dayText = now.toLocaleDateString([], {
        weekday: "long",
    });

    const responses = {
        greet: "Hello, how can I help you?",
        time: `The current time is ${timeText}.`,
        date: `Today's date is ${dateText}.`,
        day: `Today is ${dayText}.`,
        name: "Hello, Im Oriva.",
    };

    return responses[command] || unknownResponse;
}


function processLocally(userText) {
    const command = bfsMatchCommand(userText);

    return {
        input: userText,
        command: command || "unknown",
        response: buildLocalResponse(command),
        status: "responded",
    };
}


async function sendMessage(userText) {
    updateStatus("processing", "Processing");
    sendButton.disabled = true;
    if (voiceButton && !isListening) {
        voiceButton.disabled = !SpeechRecognition;
    }

    try {
        if (isPreviewMode) {
            const localData = processLocally(userText);
            appendConversation(localData.input, localData.response);
            updateStatus("responded", "Responded");
            return;
        }

        const response = await fetch("/process", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ message: userText }),
        });

        if (!response.ok) {
            throw new Error("Request failed.");
        }

        const data = await response.json();
        appendConversation(data.input || userText, data.response);
        updateStatus("responded", "Responded");
    } catch (error) {
        const fallbackData = processLocally(userText);
        appendConversation(fallbackData.input, fallbackData.response);
        updateStatus("responded", "Responded");
    } finally {
        sendButton.disabled = false;
        updateVoiceButton();
        input.focus();
    }
}


function stopVoiceRecognition() {
    if (recognition && isListening) {
        recognition.stop();
    }
}


function setupVoiceRecognition() {
    if (!SpeechRecognition || !voiceButton) {
        setVoiceNote(
            "Voice input is not available in this browser. Text commands still work normally."
        );
        updateVoiceButton();
        return;
    }

    recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
        isListening = true;
        heardVoiceInput = false;
        updateVoiceButton();
        updateStatus("listening", "Listening");
        setVoiceNote("Listening now. Say hello, time, date, or weekday.");
    };

    recognition.onresult = async (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        heardVoiceInput = Boolean(transcript);

        if (!transcript) {
            setVoiceNote("I did not catch that. Please try speaking again.");
            return;
        }

        setVoiceNote(`Heard: "${transcript}"`);
        await submitRecognizedText(transcript);
    };

    recognition.onerror = (event) => {
        const errorMessages = {
            "no-speech": "No speech was detected. Try again and speak a little closer to the mic.",
            "audio-capture": "No microphone was detected. Check your microphone connection or browser settings.",
            "not-allowed": "Microphone permission was denied. Please allow microphone access in the browser.",
            "service-not-allowed": "Speech recognition is blocked in this browser context.",
            aborted: "Voice input was stopped.",
        };

        setVoiceNote(
            errorMessages[event.error] ||
                "Voice input could not start in this browser. Text input is still available."
        );
    };

    recognition.onend = () => {
        isListening = false;
        updateVoiceButton();

        if (!heardVoiceInput && statusPill.dataset.state === "listening") {
            updateStatus("ready", "Ready");
        }

        if (!heardVoiceInput && voiceNote && !voiceNote.textContent.startsWith("Voice input is not available")) {
            setVoiceNote("Voice input is ready. Click Voice and speak a supported command.");
        }
    };

    voiceButton.addEventListener("click", () => {
        if (isListening) {
            stopVoiceRecognition();
            return;
        }

        try {
            recognition.start();
        } catch (error) {
            setVoiceNote(
                "Voice input could not start right now. If the microphone is already active, wait a moment and try again."
            );
            updateStatus("ready", "Ready");
        }
    });

    setVoiceNote("Voice input is ready. Click Voice and speak a supported command.");
    updateVoiceButton();
}


form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const userText = input.value.trim();
    if (!userText) {
        input.focus();
        return;
    }

    input.value = "";
    await sendMessage(userText);
});


clearButton.addEventListener("click", () => {
    stopVoiceRecognition();
    resetConversation();
    input.value = "";
    setVoiceNote(
        SpeechRecognition
            ? "Voice input is ready. Click Voice and speak a supported command."
            : "Voice input is not available in this browser. Text commands still work normally."
    );
    input.focus();
});


updateHistoryCount();
toggleModeBanner();
setupVoiceRecognition();
updateStatus("ready", "Ready");
