const User = require("../models/User");
const Sheet = require("../models/Sheet");
const Question = require("../models/Question");
const { difficultyPoints, calculateSheetScore } = require("../utils/helpers");

const solveQuestion = async (req, res) => {
  try {
    const { sheetId } = req.body;
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    let sheet = null;

    if (sheetId) {
      sheet = await Sheet.findById(sheetId).populate("questions");

      if (!sheet) {
        return res.status(404).json({ success: false, message: "Sheet not found." });
      }

      const isOwner = sheet.createdBy.toString() === req.user._id.toString();

      if (!sheet.isPublic && !isOwner && req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "You cannot solve questions from this sheet." });
      }

      const hasQuestion = sheet.questions.some(
        (sheetQuestion) => sheetQuestion._id.toString() === question._id.toString()
      );

      if (!hasQuestion) {
        return res.status(400).json({ success: false, message: "Question is not part of the selected sheet." });
      }
    }

    const alreadySolved = req.user.solvedQuestions.some(
      (solvedId) => solvedId.toString() === question._id.toString()
    );

    let awardedPoints = 0;

    if (!alreadySolved) {
      awardedPoints = difficultyPoints[question.difficulty] || 0;
      req.user.solvedQuestions.push(question._id);
      req.user.points += awardedPoints;
    }

    if (sheet) {
      // Sheet-level progress is maintained independently from the global solved list.
      const progressIndex = req.user.sheetProgress.findIndex(
        (item) => item.sheet.toString() === sheet._id.toString()
      );
      const solvedSet = new Set(
        progressIndex >= 0
          ? req.user.sheetProgress[progressIndex].solvedQuestions.map((item) => item.toString())
          : []
      );

      solvedSet.add(question._id.toString());

      const solvedInSheet = sheet.questions
        .filter((sheetQuestion) => solvedSet.has(sheetQuestion._id.toString()))
        .map((sheetQuestion) => sheetQuestion._id);

      const progressPayload = {
        sheet: sheet._id,
        solvedQuestions: solvedInSheet,
        score: calculateSheetScore(sheet.questions, solvedInSheet),
        completedCount: solvedInSheet.length,
        totalQuestions: sheet.questions.length,
        progressPercentage: sheet.questions.length
          ? Math.round((solvedInSheet.length / sheet.questions.length) * 100)
          : 0,
        lastUpdated: new Date()
      };

      if (progressIndex >= 0) {
        req.user.sheetProgress[progressIndex] = progressPayload;
      } else {
        req.user.sheetProgress.push(progressPayload);
      }
    }

    await req.user.save();

    return res.status(200).json({
      success: true,
      message: alreadySolved
        ? "Question was already solved. Progress has been synced for this sheet."
        : "Question marked as solved.",
      awardedPoints,
      totalPoints: req.user.points
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to solve question.", error: error.message });
  }
};

module.exports = {
  solveQuestion
};
