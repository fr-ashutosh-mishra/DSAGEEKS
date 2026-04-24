const profileStats = document.getElementById("profile-stats");
const profileProgress = document.getElementById("profile-progress");
const createdSheetsRoot = document.getElementById("created-sheets");
const publishedSheetsRoot = document.getElementById("published-sheets");

const renderSheetCards = (root, sheets, canPublish = false, userPoints = 0) => {
  if (!sheets.length) {
    root.innerHTML = '<p class="muted">Nothing here yet.</p>';
    return;
  }

  root.innerHTML = sheets
    .map(
      (sheet) => `
        <article class="item-card">
          <h3>${escapeHtml(sheet.title)}</h3>
          <div class="meta-row">
            <span class="badge">${escapeHtml(sheet.category || "General")}</span>
            <span class="badge">${sheet.isPublic ? "Public" : "Private"}</span>
          </div>
          ${
            canPublish && !sheet.isPublic
              ? `<button class="btn btn-primary btn-small publish-btn" data-sheet-id="${sheet._id}" ${
                  userPoints < 20 ? "disabled" : ""
                }>
                  ${userPoints < 20 ? "Need 20 pts to publish" : "Publish Sheet"}
                </button>`
              : ""
          }
        </article>
      `
    )
    .join("");

  root.querySelectorAll(".publish-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await apiRequest(`/api/sheets/${button.dataset.sheetId}/publish`, {
          method: "POST",
          body: JSON.stringify({})
        });
        await loadProfile();
      } catch (error) {
        alert(error.message);
      }
    });
  });
};

const loadProfile = async () => {
  const user = await requireAuth("user");
  if (!user) return;

  try {
    const response = await apiRequest("/api/user/progress");
    const { progress } = response;

    profileStats.innerHTML = `
      <article class="stat-card">
        <p>Total Points</p>
        <h3>${progress.user.points}</h3>
      </article>
      <article class="stat-card">
        <p>Solved Questions</p>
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

    profileProgress.innerHTML = progress.sheetProgress.length
      ? progress.sheetProgress
          .map(
            (item) => `
              <article class="table-row">
                <strong>${escapeHtml(item.sheetTitle)}</strong>
                <span class="muted">${escapeHtml(item.category)}</span>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${item.progressPercentage}%"></div>
                </div>
                <div class="split-row">
                  <span>${item.completedCount}/${item.totalQuestions} solved</span>
                  <span>${item.score} pts</span>
                </div>
              </article>
            `
          )
          .join("")
      : '<p class="muted">Start solving questions to see sheet progress.</p>';

    renderSheetCards(createdSheetsRoot, progress.createdSheets, true, progress.user.points);
    renderSheetCards(publishedSheetsRoot, progress.publishedSheets, false, progress.user.points);
  } catch (error) {
    profileProgress.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
  }
};

loadProfile();
