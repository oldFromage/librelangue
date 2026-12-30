const selectView = document.getElementById("select-view");
const quizView = document.getElementById("quiz-view");
const languageFiltersEl = document.getElementById("language-filters");
const quizListBody = document.getElementById("quiz-list-body");

const backLink = document.getElementById("back-link");
const quizTitleEl = document.getElementById("quiz-title");
const quizLanguageEl = document.getElementById("quiz-language");
const quizDescriptionEl = document.getElementById("quiz-description");
const answerInput = document.getElementById("answer-input");
const ignoreAccentsCheckbox = document.getElementById("ignore-accents");
const scoreEl = document.getElementById("score");
const timerEl = document.getElementById("timer");
const giveUpBtn = document.getElementById("give-up-btn");
const resetBtn = document.getElementById("reset-btn");
const statusMsgEl = document.getElementById("status-msg");
const quizTablesEl = document.getElementById("quiz-tables");

let allQuizzes = [];
let activeLanguage = "All";
let currentQuiz = null;
let solvedFlags = [];
let answerCells = [];
let timerHandle = null;
let startTimestamp = 0;
let isFinished = false;
let isComposing = false;

const api = {
  async listQuizzes() {
    return window.pywebview.api.list_quizzes();
  },
  async getQuiz(quizId) {
    return window.pywebview.api.get_quiz(quizId);
  },
};

function normalizeText(value, ignoreAccents) {
  let text = value.trim().toLowerCase().replace(/\s+/g, " ");
  if (ignoreAccents) {
    text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  return text;
}

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function stopTimer() {
  if (timerHandle !== null) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function startTimer() {
  stopTimer();
  startTimestamp = Date.now();
  timerEl.textContent = "00:00";
  timerHandle = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTimestamp) / 1000);
    timerEl.textContent = formatDuration(elapsed);
  }, 250);
}

function updateScore() {
  const solvedCount = solvedFlags.filter(Boolean).length;
  const total = currentQuiz ? currentQuiz.items.length : 0;
  scoreEl.textContent = `${solvedCount} / ${total}`;
}

function renderLanguageFilters() {
  const languages = [...new Set(allQuizzes.map((q) => q.language))];
  if (languages.length <= 1) {
    languageFiltersEl.hidden = true;
    languageFiltersEl.innerHTML = "";
    return;
  }

  languageFiltersEl.hidden = false;
  languageFiltersEl.innerHTML = "";
  const options = ["All", ...languages];

  options.forEach((lang) => {
    const link = document.createElement("a");
    link.href = "#";
    link.textContent = lang;
    if (lang === activeLanguage) {
      link.className = "active";
    }
    link.addEventListener("click", (event) => {
      event.preventDefault();
      activeLanguage = lang;
      renderLanguageFilters();
      renderQuizList();
    });
    languageFiltersEl.appendChild(link);
  });
}

function renderQuizList() {
  const visible =
    activeLanguage === "All"
      ? allQuizzes
      : allQuizzes.filter((q) => q.language === activeLanguage);

  quizListBody.innerHTML = "";

  if (visible.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 3;
    cell.textContent = "Aucun quiz trouvé dans quizzes/";
    row.appendChild(cell);
    quizListBody.appendChild(row);
    return;
  }

  visible.forEach((quiz) => {
    const row = document.createElement("tr");

    const langCell = document.createElement("td");
    langCell.textContent = quiz.language;

    const titleCell = document.createElement("td");
    const link = document.createElement("a");
    link.href = "#";
    link.textContent = quiz.title;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openQuiz(quiz.id);
    });
    titleCell.appendChild(link);

    const countCell = document.createElement("td");
    countCell.className = "num";
    countCell.textContent = String(quiz.item_count);

    row.append(langCell, titleCell, countCell);
    quizListBody.appendChild(row);
  });
}

function buildQuizTables(quiz) {
  quizTablesEl.innerHTML = "";
  answerCells = new Array(quiz.items.length);

  const items = quiz.items;
  const splitThreshold = 12;
  const midpoint = items.length > splitThreshold ? Math.ceil(items.length / 2) : items.length;
  const chunks =
    midpoint < items.length
      ? [
          { start: 0, slice: items.slice(0, midpoint) },
          { start: midpoint, slice: items.slice(midpoint) },
        ]
      : [{ start: 0, slice: items }];

  chunks.forEach(({ start, slice }) => {
    const table = document.createElement("table");
    table.className = "data-table quiz-table";

    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");

    const thPrompt = document.createElement("th");
    thPrompt.textContent = quiz.prompt_header || "Question";

    const thAnswer = document.createElement("th");
    thAnswer.textContent = quiz.answer_header || "Réponse";

    headRow.append(thPrompt, thAnswer);
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    slice.forEach((item, offset) => {
      const index = start + offset;
      const row = document.createElement("tr");

      const promptCell = document.createElement("td");
      promptCell.textContent = item.prompt;

      const ansCell = document.createElement("td");
      ansCell.className = "answer-cell";
      ansCell.textContent = "";

      answerCells[index] = ansCell;
      row.append(promptCell, ansCell);
      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    quizTablesEl.appendChild(table);
  });
}

function startQuizSession() {
  if (!currentQuiz) return;

  solvedFlags = new Array(currentQuiz.items.length).fill(false);
  isFinished = false;
  statusMsgEl.hidden = true;
  statusMsgEl.textContent = "";

  answerInput.value = "";
  answerInput.disabled = false;
  giveUpBtn.disabled = false;

  buildQuizTables(currentQuiz);
  updateScore();
  startTimer();
  answerInput.focus();
}

async function openQuiz(quizId) {
  const quiz = await api.getQuiz(quizId);
  if (!quiz) return;

  currentQuiz = quiz;
  quizTitleEl.textContent = quiz.title;
  quizLanguageEl.textContent = quiz.language;
  const description = (quiz.description || "").trim();
  quizDescriptionEl.textContent = description;
  quizDescriptionEl.hidden = description === "";

  selectView.hidden = true;
  quizView.hidden = false;
  startQuizSession();
}

function showQuizList() {
  stopTimer();
  currentQuiz = null;
  quizView.hidden = true;
  selectView.hidden = false;
}

function checkInput() {
  if (!currentQuiz || isFinished || isComposing) return;

  const ignoreAccents = ignoreAccentsCheckbox.checked;
  const typed = normalizeText(answerInput.value, ignoreAccents);
  if (!typed) return;

  let matchedAny = false;
  currentQuiz.items.forEach((item, index) => {
    if (solvedFlags[index]) return;
    const isMatch = item.answers.some(
      (ans) => normalizeText(ans, ignoreAccents) === typed
    );
    if (isMatch) {
      solvedFlags[index] = true;
      answerCells[index].textContent = item.answers[0];
      answerCells[index].classList.add("solved");
      matchedAny = true;
    }
  });

  if (!matchedAny) return;

  answerInput.value = "";
  updateScore();

  if (solvedFlags.every(Boolean)) {
    isFinished = true;
    stopTimer();
    answerInput.disabled = true;
    giveUpBtn.disabled = true;
    statusMsgEl.textContent = `Completed ${currentQuiz.items.length}/${currentQuiz.items.length} in ${timerEl.textContent}.`;
    statusMsgEl.hidden = false;
  }
}

function giveUp() {
  if (!currentQuiz || isFinished) return;

  isFinished = true;
  stopTimer();
  answerInput.disabled = true;
  giveUpBtn.disabled = true;

  currentQuiz.items.forEach((item, index) => {
    if (!solvedFlags[index]) {
      answerCells[index].textContent = item.answers[0];
      answerCells[index].classList.add("missed");
    }
  });

  const solvedCount = solvedFlags.filter(Boolean).length;
  statusMsgEl.textContent = `Gave up at ${timerEl.textContent}. Final score: ${solvedCount} / ${currentQuiz.items.length}.`;
  statusMsgEl.hidden = false;
}

backLink.addEventListener("click", (event) => {
  event.preventDefault();
  showQuizList();
});

answerInput.addEventListener("compositionstart", () => {
  isComposing = true;
});

answerInput.addEventListener("compositionend", () => {
  isComposing = false;
  checkInput();
});

answerInput.addEventListener("input", checkInput);
giveUpBtn.addEventListener("click", giveUp);
resetBtn.addEventListener("click", startQuizSession);

async function init() {
  allQuizzes = await api.listQuizzes();
  renderLanguageFilters();
  renderQuizList();
}

if (window.pywebview && window.pywebview.api) {
  init();
} else {
  window.addEventListener("pywebviewready", init);
}
