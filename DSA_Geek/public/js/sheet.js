const sheetHeader = document.getElementById("sheet-header");
const sheetStats = document.getElementById("sheet-stats");
const questionGroups = document.getElementById("question-groups");

const sheetId = getQueryParam("id");

const renderSheetStats = (sheet) => {
  const solvedSet = new Set((sheet.progress.solvedQuestions || []).map((item) => item.toString()));
  const total = sheet.questions.length;
  const easyCount = sheet.questions.filter((question) => question.difficulty === "easy").length;
  const mediumCount = sheet.questions.filter((question) => question.difficulty === "medium").length;
  const hardCount = sheet.questions.filter((question) => question.difficulty === "hard").length;

  sheetHeader.innerHTML = `
    <div>
      <p class="eyebrow">${escapeHtml(sheet.category)}</p>
      <h1>${escapeHtml(sheet.title)}</h1>
      <p class="hero-copy">${escapeHtml(sheet.description)}</p>
    </div>
    <div class="actions-row">
      <span class="badge">${solvedSet.size}/${total} solved</span>
      <span class="badge">${sheet.progress.score} points</span>
    </div>
  `;

  sheetStats.innerHTML = `
    <article class="stat-card">
      <p>Progress</p>
      <h3>${sheet.progress.progressPercentage}%</h3>
    </article>
    <article class="stat-card">
      <p>Easy</p>
      <h3>${easyCount}</h3>
    </article>
    <article class="stat-card">
      <p>Medium</p>
      <h3>${mediumCount}</h3>
    </article>
    <article class="stat-card">
      <p>Hard</p>
      <h3>${hardCount}</h3>
    </article>
  `;
};

const renderQuestionGroup = (label, questions, solvedSet) => {
  if (!questions.length) {
    return "";
  }

  return `
    <section class="question-group">
      <h3 class="difficulty-title">${label}</h3>
      ${questions
        .map(
          (question) => `
            <article class="question-card">
              <div class="meta-row">
                <span class="badge difficulty-${question.difficulty}">${formatDifficulty(question.difficulty)}</span>
                ${solvedSet.has(question._id) ? '<span class="badge">Solved</span>' : ""}
              </div>
              <h3>${escapeHtml(question.title)}</h3>
              <p>${escapeHtml(question.description.slice(0, 120))}${question.description.length > 120 ? "..." : ""}</p>
              <div class="tags-row">
                ${question.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
              </div>
              <div class="actions-row">
                <a class="btn btn-secondary btn-small" href="/pages/question.html?id=${question._id}&sheetId=${sheetId}">
                  View Details
                </a>
                <button class="btn btn-primary btn-small solve-btn" data-question-id="${question._id}" ${
                  solvedSet.has(question._id) ? "disabled" : ""
                }>
                  ${solvedSet.has(question._id) ? "Solved" : "Mark Solved"}
                </button>
              </div>
            </article>
          `
        )
        .join("")}
    </section>
  `;
};

const attachSolveHandlers = () => {
  document.querySelectorAll(".solve-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await apiRequest(`/api/questions/${button.dataset.questionId}/solve`, {
          method: "POST",
          body: JSON.stringify({ sheetId })
        });
        await loadSheet();
      } catch (error) {
        alert(error.message);
      }
    });
  });
};

const loadSheet = async () => {
  const user = await requireAuth("user");
  if (!user || !sheetId) return;

  try {
    const response = await apiRequest(`/api/sheets/${sheetId}`);
    const sheet = response.sheet;
    const solvedSet = new Set((sheet.progress.solvedQuestions || []).map((item) => item.toString()));

    renderSheetStats(sheet);
    questionGroups.innerHTML = [
      renderQuestionGroup(
        "Easy",
        sheet.questions.filter((question) => question.difficulty === "easy"),
        solvedSet
      ),
      renderQuestionGroup(
        "Medium",
        sheet.questions.filter((question) => question.difficulty === "medium"),
        solvedSet
      ),
      renderQuestionGroup(
        "Hard",
        sheet.questions.filter((question) => question.difficulty === "hard"),
        solvedSet
      )
    ].join("");

    attachSolveHandlers();
  } catch (error) {
    questionGroups.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
  }
};

loadSheet();
