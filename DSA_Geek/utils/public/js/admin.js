const adminStats = document.getElementById("admin-stats");
const createQuestionForm = document.getElementById("create-question-form");
const createSheetForm = document.getElementById("create-sheet-form");
const questionSheetSelect = document.getElementById("question-sheet-select");
const sheetQuestionSelect = document.getElementById("sheet-question-select");
const adminSheetList = document.getElementById("admin-sheet-list");
const adminQuestionList = document.getElementById("admin-question-list");
const questionFormMessage = document.getElementById("question-form-message");
const sheetFormMessage = document.getElementById("sheet-form-message");

let adminState = {
  sheets: [],
  questions: []
};

const populateAdminSelects = () => {
  questionSheetSelect.innerHTML = '<option value="">Attach to a sheet later</option>';
  sheetQuestionSelect.innerHTML = "";

  adminState.sheets.forEach((sheet) => {
    questionSheetSelect.insertAdjacentHTML(
      "beforeend",
      `<option value="${sheet._id}">${escapeHtml(sheet.title)}</option>`
    );
  });

  adminState.questions.forEach((question) => {
    sheetQuestionSelect.insertAdjacentHTML(
      "beforeend",
      `<option value="${question._id}">${escapeHtml(question.title)} (${formatDifficulty(question.difficulty)})</option>`
    );
  });
};

const renderAdminStats = (overview) => {
  adminStats.innerHTML = `
    <article class="stat-card">
      <p>Total Sheets</p>
      <h3>${overview.sheetCount}</h3>
    </article>
    <article class="stat-card">
      <p>Total Questions</p>
      <h3>${overview.questionCount}</h3>
    </article>
    <article class="stat-card">
      <p>Total Users</p>
      <h3>${overview.userCount}</h3>
    </article>
  `;
};

const renderAdminLists = () => {
  adminSheetList.innerHTML = adminState.sheets
    .map(
      (sheet) => `
        <article class="item-card">
          <h3>${escapeHtml(sheet.title)}</h3>
          <div class="meta-row">
            <span class="badge">${escapeHtml(sheet.category || "General")}</span>
            <span class="badge">${sheet.questions.length} questions</span>
            <span class="badge">${sheet.isPublic ? "Public" : "Private"}</span>
          </div>
          <p>${escapeHtml(sheet.description)}</p>
          <div class="actions-row">
            <button class="btn btn-secondary btn-small edit-sheet-btn" data-sheet-id="${sheet._id}">Edit</button>
            <button class="btn btn-danger btn-small delete-sheet-btn" data-sheet-id="${sheet._id}">Delete</button>
          </div>
        </article>
      `
    )
    .join("");

  adminQuestionList.innerHTML = adminState.questions
    .map(
      (question) => `
        <article class="item-card">
          <div class="meta-row">
            <span class="badge difficulty-${question.difficulty}">${formatDifficulty(question.difficulty)}</span>
          </div>
          <h3>${escapeHtml(question.title)}</h3>
          <p>${escapeHtml(question.description.slice(0, 120))}${question.description.length > 120 ? "..." : ""}</p>
          <div class="tags-row">
            ${question.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
          </div>
          <div class="actions-row">
            <button class="btn btn-secondary btn-small edit-question-btn" data-question-id="${question._id}">Edit</button>
            <button class="btn btn-danger btn-small delete-question-btn" data-question-id="${question._id}">Delete</button>
          </div>
        </article>
      `
    )
    .join("");

  attachAdminHandlers();
};

const getMultiSelectValues = (select) =>
  Array.from(select.selectedOptions).map((option) => option.value);

const loadAdminPanel = async () => {
  const user = await requireAuth("admin");
  if (!user) return;

  try {
    const response = await apiRequest("/api/admin/overview");
    adminState = {
      sheets: response.overview.sheets,
      questions: response.overview.questions
    };

    renderAdminStats(response.overview);
    populateAdminSelects();
    renderAdminLists();
  } catch (error) {
    adminSheetList.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
  }
};

createQuestionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(questionFormMessage);

  const formData = new FormData(createQuestionForm);

  try {
    await apiRequest("/api/admin/questions", {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        description: formData.get("description"),
        difficulty: formData.get("difficulty"),
        tags: formData
          .get("tags")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        solution: formData.get("solution"),
        sheetId: formData.get("sheetId")
      })
    });

    createQuestionForm.reset();
    showMessage(questionFormMessage, "Question created successfully.");
    await loadAdminPanel();
  } catch (error) {
    showMessage(questionFormMessage, error.message, true);
  }
});

createSheetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(sheetFormMessage);

  const formData = new FormData(createSheetForm);

  try {
    await apiRequest("/api/admin/sheets", {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        description: formData.get("description"),
        category: formData.get("category"),
        questionIds: getMultiSelectValues(sheetQuestionSelect),
        isPublic: formData.get("isPublic") === "on"
      })
    });

    createSheetForm.reset();
    showMessage(sheetFormMessage, "Sheet created successfully.");
    await loadAdminPanel();
  } catch (error) {
    showMessage(sheetFormMessage, error.message, true);
  }
});

const attachAdminHandlers = () => {
  document.querySelectorAll(".delete-sheet-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      if (!window.confirm("Delete this sheet?")) return;

      try {
        await apiRequest(`/api/admin/sheets/${button.dataset.sheetId}`, { method: "DELETE" });
        await loadAdminPanel();
      } catch (error) {
        alert(error.message);
      }
    });
  });

  document.querySelectorAll(".edit-sheet-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const sheet = adminState.sheets.find((item) => item._id === button.dataset.sheetId);
      if (!sheet) return;

      const title = window.prompt("Update sheet title", sheet.title);
      if (title === null) return;
      const description = window.prompt("Update sheet description", sheet.description);
      if (description === null) return;
      const category = window.prompt("Update sheet category", sheet.category || "General");
      if (category === null) return;
      const isPublic = window.confirm("Click OK to keep the sheet public. Click Cancel to make it private.");

      try {
        await apiRequest(`/api/admin/sheets/${sheet._id}`, {
          method: "PUT",
          body: JSON.stringify({
            title,
            description,
            category,
            isPublic,
            questionIds: sheet.questions.map((question) => question._id || question)
          })
        });
        await loadAdminPanel();
      } catch (error) {
        alert(error.message);
      }
    });
  });

  document.querySelectorAll(".delete-question-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      if (!window.confirm("Delete this question?")) return;

      try {
        await apiRequest(`/api/admin/questions/${button.dataset.questionId}`, { method: "DELETE" });
        await loadAdminPanel();
      } catch (error) {
        alert(error.message);
      }
    });
  });

  document.querySelectorAll(".edit-question-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const question = adminState.questions.find((item) => item._id === button.dataset.questionId);
      if (!question) return;

      const title = window.prompt("Update question title", question.title);
      if (title === null) return;
      const description = window.prompt("Update question description", question.description);
      if (description === null) return;
      const difficulty = window.prompt("Update difficulty: easy, medium, or hard", question.difficulty);
      if (difficulty === null) return;
      const tags = window.prompt("Update comma separated tags", question.tags.join(", "));
      if (tags === null) return;
      const solution = window.prompt("Update solution text", question.solution || "");
      if (solution === null) return;

      try {
        await apiRequest(`/api/admin/questions/${question._id}`, {
          method: "PUT",
          body: JSON.stringify({
            title,
            description,
            difficulty,
            tags: tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
            solution
          })
        });
        await loadAdminPanel();
      } catch (error) {
        alert(error.message);
      }
    });
  });
};

loadAdminPanel();
