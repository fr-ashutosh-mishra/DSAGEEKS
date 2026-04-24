const Sheet = require("../models/Sheet");
const Question = require("../models/Question");
const User = require("../models/User");
const { calculateSheetScore } = require("../utils/helpers");

const formatSheetWithProgress = (sheet, user) => {
  const progressItem = user.sheetProgress.find(
    (item) => item.sheet.toString() === sheet._id.toString()
  );

  return {
    _id: sheet._id,
    title: sheet.title,
    description: sheet.description,
    category: sheet.category,
    isPublic: sheet.isPublic,
    isCustom: sheet.isCustom,
    createdBy: sheet.createdBy,
    questionCount: sheet.questions.length,
    progress: progressItem
      ? {
          score: progressItem.score,
          completedCount: progressItem.completedCount,
          totalQuestions: progressItem.totalQuestions,
          progressPercentage: progressItem.progressPercentage
        }
      : {
          score: 0,
          completedCount: 0,
          totalQuestions: sheet.questions.length,
          progressPercentage: 0
        }
  };
};

const getSheets = async (req, res) => {
  try {
    const sheets = await Sheet.find({
      $or: [{ isPublic: true }, { createdBy: req.user._id }]
    })
      .populate("createdBy", "name role")
      .populate("questions", "title difficulty tags");

    const response = sheets.map((sheet) => formatSheetWithProgress(sheet, req.user));

    return res.status(200).json({ success: true, sheets: response });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch sheets.", error: error.message });
  }
};

const getSheetById = async (req, res) => {
  try {
    const sheet = await Sheet.findById(req.params.id)
      .populate("createdBy", "name role")
      .populate("questions");

    if (!sheet) {
      return res.status(404).json({ success: false, message: "Sheet not found." });
    }

    const isOwner = sheet.createdBy._id.toString() === req.user._id.toString();

    if (!sheet.isPublic && !isOwner && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "You cannot access this sheet." });
    }

    const progressItem = req.user.sheetProgress.find(
      (item) => item.sheet.toString() === sheet._id.toString()
    );

    return res.status(200).json({
      success: true,
      sheet: {
        ...sheet.toObject(),
        progress: progressItem || {
          score: 0,
          completedCount: 0,
          totalQuestions: sheet.questions.length,
          progressPercentage: 0,
          solvedQuestions: []
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch sheet.", error: error.message });
  }
};

const createCustomSheet = async (req, res) => {
  try {
    const { title, description, category, questions = [] } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and description are required." });
    }

    const manualQuestions = [];

    for (const question of questions) {
      if (!question.title || !question.description || !question.difficulty) {
        return res.status(400).json({
          success: false,
          message: "Each custom question requires title, description, and difficulty."
        });
      }

      const createdQuestion = await Question.create({
        title: question.title,
        description: question.description,
        difficulty: question.difficulty.toLowerCase(),
        tags: question.tags || [],
        solution: question.solution || ""
      });

      manualQuestions.push(createdQuestion._id);
    }

    const sheet = await Sheet.create({
      title,
      description,
      category: category || "Custom",
      createdBy: req.user._id,
      isPublic: false,
      isCustom: true,
      questions: manualQuestions
    });

    req.user.createdSheets.push(sheet._id);
    req.user.sheetProgress.push({
      sheet: sheet._id,
      solvedQuestions: [],
      score: 0,
      progressPercentage: 0,
      completedCount: 0,
      totalQuestions: manualQuestions.length
    });
    await req.user.save();

    return res.status(201).json({
      success: true,
      message: "Custom sheet created successfully.",
      sheet
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to create custom sheet.", error: error.message });
  }
};

const publishSheet = async (req, res) => {
  try {
    const sheet = await Sheet.findById(req.params.id).populate("questions");

    if (!sheet) {
      return res.status(404).json({ success: false, message: "Sheet not found." });
    }

    if (sheet.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Only the owner can publish this sheet." });
    }

    if (req.user.points < 20) {
      return res.status(400).json({
        success: false,
        message: "Reach at least 20 points before publishing your sheet."
      });
    }

    sheet.isPublic = true;
    sheet.publishedAt = new Date();
    await sheet.save();

    if (!req.user.publishedSheets.some((sheetId) => sheetId.toString() === sheet._id.toString())) {
      req.user.publishedSheets.push(sheet._id);
      await req.user.save();
    }

    return res.status(200).json({
      success: true,
      message: "Sheet published successfully.",
      sheet
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to publish sheet.", error: error.message });
  }
};

const rebuildUserSheetProgress = async (userId, sheetId) => {
  const [user, sheet] = await Promise.all([
    User.findById(userId),
    Sheet.findById(sheetId).populate("questions")
  ]);

  if (!user || !sheet) {
    return;
  }

  const solvedInSheet = user.solvedQuestions.filter((questionId) =>
    sheet.questions.some((question) => question._id.toString() === questionId.toString())
  );

  const progressIndex = user.sheetProgress.findIndex(
    (item) => item.sheet.toString() === sheet._id.toString()
  );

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
    user.sheetProgress[progressIndex] = progressPayload;
  } else {
    user.sheetProgress.push(progressPayload);
  }

  await user.save();
};

module.exports = {
  getSheets,
  getSheetById,
  createCustomSheet,
  publishSheet,
  rebuildUserSheetProgress
};
