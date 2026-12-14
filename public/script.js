const appShell = document.getElementById("app-shell");
const chatEl = document.getElementById("chat");
const formEl = document.getElementById("chat-form");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("send");
const newChatBtn = document.getElementById("new-chat");
const statusTextEl = document.getElementById("status-text");

const STARTER_QUESTIONS = [
  "What is deep learning?",
  "How do neural networks learn?",
  "What is backpropagation?"
];

const PENGUIN_PATH =
  "M15.5 3C18.5 3 20.5 4.8 20.8 7.2L24.8 8.3L20.8 9.6C22.4 13 22.8 18.5 20.8 23.5C20.2 25 19.2 26 18.2 26.5L20.8 28.2C21.3 28.6 21 29 20.2 29H15.8C15.2 29 15 28.5 15.4 27.9L15.8 27C14.8 27.1 13.8 27.1 12.8 26.9L13.4 28.1C13.7 28.6 13.4 29 12.7 29H9.2C8.5 29 8.3 28.5 8.9 28.1L11 26.2C9.6 25.5 8.2 24.6 7.2 23.6C8.2 23.2 9 22.6 9.5 21.8C8.2 19.8 7.2 17.5 7.5 14.8C7.7 13 8.8 11.4 10.6 10.4C10.3 6.2 12.4 3 15.5 3Z";

let sessionId = createSessionId();
let isSending = false;

function createSessionId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return "session-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function createPenguinSvg() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("fill", "none");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", PENGUIN_PATH);
  svg.appendChild(path);

  return svg;
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function updateSendReadyState() {
  sendBtn.classList.toggle("ready", inputEl.value.trim().length > 0 && !isSending);
}

function renderWelcomeState() {
  chatEl.innerHTML = "";

  const card = document.createElement("div");
  card.className = "welcome-card";

  const emblem = document.createElement("div");
  emblem.className = "welcome-emblem";
  emblem.setAttribute("aria-hidden", "true");
  emblem.appendChild(createPenguinSvg());

  const badge = document.createElement("span");
  badge.className = "welcome-badge";
  badge.textContent = "DP PENGUIN";

  const heading = document.createElement("h2");
  heading.textContent = "ask the smart deep learning assistant";

  const description = document.createElement("p");
  description.textContent =
    "drop a question below or pick a prompt. short, plain-English answers—no noise.";

  const chipList = document.createElement("div");
  chipList.className = "chip-list";

  STARTER_QUESTIONS.forEach((question) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "prompt-chip";
    chip.textContent = question;
    chip.addEventListener("click", () => {
      if (isSending) return;
      inputEl.value = question;
      autoResizeInput();
      sendMessage();
    });
    chipList.appendChild(chip);
  });

  card.append(emblem, badge, heading, description, chipList);
  chatEl.appendChild(card);
}

function clearWelcomeState() {
  const welcome = chatEl.querySelector(".welcome-card");
  if (welcome) {
    welcome.remove();
  }
}

function createCopyButton(getText) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn";
  btn.textContent = "Copy";

  btn.addEventListener("click", async () => {
    const text = getText();
    if (!text) return;

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      } finally {
        helper.remove();
      }
    }

    btn.textContent = copied ? "Copied!" : "Copy failed";
    btn.classList.toggle("copied", copied);
    setTimeout(() => {
      btn.textContent = "Copy";
      btn.classList.remove("copied");
    }, 1600);
  });

  return btn;
}

function buildMessageRow(who) {
  clearWelcomeState();

  const row = document.createElement("div");
  row.className = `msg-row ${who}`;

  if (who === "bot") {
    const badge = document.createElement("div");
    badge.className = "msg-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.appendChild(createPenguinSvg());
    row.appendChild(badge);
  }

  const content = document.createElement("div");
  content.className = "msg-content";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";

  const meta = document.createElement("div");
  meta.className = "msg-meta";

  const time = document.createElement("span");
  time.className = "msg-time";
  time.textContent = formatTime();
  meta.appendChild(time);

  content.append(bubble, meta);
  row.appendChild(content);
  chatEl.appendChild(row);

  return { row, bubble, meta, time };
}

function addMessage(text, who) {
  const { row, bubble, meta } = buildMessageRow(who);
  bubble.textContent = text;

  if (who === "bot") {
    meta.appendChild(createCopyButton(() => bubble.textContent));
  }

  chatEl.scrollTop = chatEl.scrollHeight;
  return { row, bubble, meta };
}

function addTypingIndicator() {
  const { row, bubble, meta, time } = buildMessageRow("bot");
  bubble.setAttribute("aria-label", "Deep Learning Assistant is thinking");
  time.textContent = "overthinking...";

  const dots = document.createElement("div");
  dots.className = "typing-dots";
  for (let i = 0; i < 3; i += 1) {
    dots.appendChild(document.createElement("span"));
  }

  bubble.appendChild(dots);
  chatEl.scrollTop = chatEl.scrollHeight;

  return { row, bubble, meta, time };
}

function autoResizeInput() {
  inputEl.style.height = "auto";
  inputEl.style.height = `${Math.min(inputEl.scrollHeight, 120)}px`;
  updateSendReadyState();
}

function setSendingState(sending) {
  isSending = sending;
  sendBtn.disabled = sending;
  newChatBtn.disabled = sending;
  appShell.classList.toggle("is-thinking", sending);
  statusTextEl.textContent = sending ? "overthinking..." : "awake";
  updateSendReadyState();
}

async function sendMessage() {
  if (isSending) return;

  const message = inputEl.value.trim();
  if (!message) return;

  addMessage(message, "user");
  inputEl.value = "";
  autoResizeInput();
  setSendingState(true);

  const typing = addTypingIndicator();

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, session_id: sessionId })
    });

    if (!response.ok) {
      throw new Error(`Server error ${response.status}`);
    }

    const data = await response.json();
    const answer = typeof data.answer === "string" ? data.answer.trim() : "";
    typing.bubble.removeAttribute("aria-label");
    typing.bubble.textContent = answer || "No response received.";
    typing.time.textContent = formatTime();
    typing.meta.appendChild(createCopyButton(() => typing.bubble.textContent));
  } catch (error) {
    typing.row.classList.add("error");
    typing.bubble.removeAttribute("aria-label");
    typing.bubble.textContent = `ugh, something broke: ${error.message}`;
    typing.time.textContent = formatTime();
  } finally {
    setSendingState(false);
    chatEl.scrollTop = chatEl.scrollHeight;
    inputEl.focus();
  }
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage();
});

inputEl.addEventListener("input", autoResizeInput);

inputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendMessage();
  }
});

document.addEventListener("keydown", (event) => {
  const active = document.activeElement;
  const isEditing =
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    (active && active.isContentEditable);

  if (event.key === "/" && !isEditing && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    inputEl.focus();
  }
});

newChatBtn.addEventListener("click", () => {
  if (isSending) return;
  sessionId = createSessionId();
  renderWelcomeState();
  inputEl.value = "";
  autoResizeInput();
  inputEl.focus();
});

renderWelcomeState();
updateSendReadyState();
inputEl.focus();
