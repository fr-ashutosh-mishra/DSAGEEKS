const statsGrid = document.getElementById("stats-grid");
const sheetList = document.getElementById("sheet-list");
const toggleCustomSheetButton = document.getElementById("toggle-custom-sheet");
const customSheetCard = document.getElementById("custom-sheet-card");
const customSheetForm = document.getElementById("custom-sheet-form");
const customSheetMessage = document.getElementById("custom-sheet-message");
const customQuestionsRoot = document.getElementById("custom-questions");
const addQuestionRowButton = document.getElementById("add-question-row");

const buildQuestionRow = () => {
  const wrapper = document.createElement("article");
  wrapper.className = "builder-card";
  wrapper.innerHTML = `
    <div class="split-row">
      <h3>Question</h3>
      <button type="button" class="btn btn-danger btn-small remove-question-btn">Remove</button>
    </div>
    <input type="text" name="questionTitle" placeholder="Question title" required />
    <textarea name="questionDescription" rows="3" placeholder="Question description" required></textarea>
    <select name="questionDifficulty" required>
      <option value="">Difficulty</option>
      <option value="easy">Easy</option>
      <option value="medium">Medium</option>
      <option value="hard">Hard</option>
    </select>
    <input type="text" name="questionTags" placeholder="Comma separated tags" />
    <textarea name="questionSolution" rows="3" placeholder="Optional solution"></textarea>
  `;

  wrapper.querySelector(".remove-question-btn").addEventListener("click", () => {
    wrapper.remove();
  });

  return wrapper;
};

const renderStats = (progress) => {
  statsGrid.innerHTML = `
    <article class="stat-card">
      <p>Total Points</p>
      <h3>${progress.user.points}</h3>
    </article>
    <article class="stat-card">
      <p>Questions Solved</p>
      <h3>${progress.totalSolved}</h3>
    </article>
    <article class="stat-card">
      <p>Created Sheets</p>
      <h3>${progress.createdSheets.length}</h3>
    </article>
    <article class="stat-card">
      <p>Published Sheets</p>
      <h3>${progress.publishedSheets.length}</h3>
    </article>
  `;
};

const renderSheets = (sheets) => {
  if (!sheets.length) {
    sheetList.innerHTML = '<p class="muted">No sheets available yet.</p>';
    return;
  }

  sheetList.innerHTML = sheets
    .map(
      (sheet) => `
        <article class="sheet-card">
          <div class="meta-row">
            <span class="badge">${escapeHtml(sheet.category)}</span>
            <span class="badge">${sheet.questionCount} questions</span>
          </div>
          <h3>${escapeHtml(sheet.title)}</h3>
          <p>${escapeHtml(sheet.description)}</p>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${sheet.progress.progressPercentage}%"></div>
          </div>
          <div class="split-row">
            <span class="muted">${sheet.progress.completedCount}/${sheet.progress.totalQuestions} solved</span>
            <span class="muted">${sheet.progress.score} pts</span>
          </div>
          <div class="actions-row">
            <a class="btn btn-primary btn-small" href="/pages/sheet.html?id=${sheet._id}">Open Sheet</a>
          </div>
        </article>
      `
    )
    .join("");
};

const loadDashboard = async () => {
  const user = await requireAuth("user");
  if (!user) return;

  try {
    const [progressResponse, sheetsResponse] = await Promise.all([
      apiRequest("/api/user/progress"),
      apiRequest("/api/sheets")
    ]);

    renderStats(progressResponse.progress);
    renderSheets(sheetsResponse.sheets);
  } catch (error) {
    sheetList.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
  }
};

toggleCustomSheetButton.addEventListener("click", () => {
  customSheetCard.classList.toggle("hidden");
});

addQuestionRowButton.addEventListener("click", () => {
  customQuestionsRoot.appendChild(buildQuestionRow());
});

customSheetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(customSheetMessage);

  const questionCards = Array.from(customQuestionsRoot.querySelectorAll(".builder-card"));
  const questions = questionCards.map((card) => ({
    title: card.querySelector('[name="questionTitle"]').value.trim(),
    description: card.querySelector('[name="questionDescription"]').value.trim(),
    difficulty: card.querySelector('[name="questionDifficulty"]').value,
    tags: card
      .querySelector('[name="questionTags"]')
      .value.split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    solution: card.querySelector('[name="questionSolution"]').value.trim()
  }));

  const formData = new FormData(customSheetForm);

  try {
    await apiRequest("/api/sheets/custom", {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        category: formData.get("category"),
        description: formData.get("description"),
        questions
      })
    });

    showMessage(customSheetMessage, "Custom sheet created successfully.");
    customSheetForm.reset();
    customQuestionsRoot.innerHTML = "";
    await loadDashboard();
  } catch (error) {
    showMessage(customSheetMessage, error.message, true);
  }
});

customQuestionsRoot.appendChild(buildQuestionRow());
loadDashboard();
