const questionHeader = document.getElementById("question-header");
const questionContent = document.getElementById("question-content");

const questionId = getQueryParam("id");
const detailSheetId = getQueryParam("sheetId");

const loadQuestion = async () => {
  const user = await requireAuth("user");
  if (!user || !questionId || !detailSheetId) return;

  try {
    const response = await apiRequest(`/api/sheets/${detailSheetId}`);
    const sheet = response.sheet;
    const question = sheet.questions.find((item) => item._id === questionId);
    const solvedSet = new Set((sheet.progress.solvedQuestions || []).map((item) => item.toString()));

    if (!question) {
      questionContent.innerHTML = '<p class="muted">Question not found in this sheet.</p>';
      return;
    }

    questionHeader.innerHTML = `
      <div>
        <p class="eyebrow">${escapeHtml(sheet.title)}</p>
        <h1>${escapeHtml(question.title)}</h1>
      </div>
      <div class="actions-row">
        <a class="btn btn-secondary" href="/pages/sheet.html?id=${detailSheetId}">Back to Sheet</a>
      </div>
    `;

    questionContent.innerHTML = `
      <div class="meta-row">
        <span class="badge difficulty-${question.difficulty}">${formatDifficulty(question.difficulty)}</span>
        ${question.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
      </div>
      <h2>Description</h2>
      <p>${escapeHtml(question.description).replaceAll("\n", "<br />")}</p>
      <h2>Solution</h2>
      <pre>${escapeHtml(question.solution || "No solution added yet.")}</pre>
      <div class="actions-row">
        <button id="solve-question-btn" class="btn btn-primary" ${solvedSet.has(question._id) ? "disabled" : ""}>
          ${solvedSet.has(question._id) ? "Already Solved" : "Mark as Solved"}
        </button>
      </div>
    `;

    document.getElementById("solve-question-btn").addEventListener("click", async () => {
      try {
        await apiRequest(`/api/questions/${question._id}/solve`, {
          method: "POST",
          body: JSON.stringify({ sheetId: detailSheetId })
        });
        await loadQuestion();
      } catch (error) {
        alert(error.message);
      }
    });
  } catch (error) {
    questionContent.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
  }
};

loadQuestion();
