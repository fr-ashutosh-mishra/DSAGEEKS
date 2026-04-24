const Sheet = require("../models/Sheet");
const Question = require("../models/Question");
const User = require("../models/User");
const { rebuildUserSheetProgress } = require("./sheetController");
const { calculateTotalPoints } = require("../utils/helpers");

const refreshUserPoints = async (userId) => {
  const user = await User.findById(userId).populate("solvedQuestions");

  if (!user) {
    return;
  }

  user.points = calculateTotalPoints(user.solvedQuestions);
  await user.save();
};

const createSheet = async (req, res) => {
  try {
    const { title, description, category, questionIds = [], isPublic = true } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and description are required." });
    }

    const sheet = await Sheet.create({
      title,
      description,
      category: category || "General",
      createdBy: req.user._id,
      isPublic,
      isCustom: false,
      questions: questionIds
    });

    return res.status(201).json({
      success: true,
      message: "Sheet created successfully.",
      sheet
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to create sheet.", error: error.message });
  }
};

const createQuestion = async (req, res) => {
  try {
    const { title, description, difficulty, tags = [], solution = "", sheetId } = req.body;

    if (!title || !description || !difficulty) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and difficulty are required."
      });
    }

    const question = await Question.create({
      title,
      description,
      difficulty: difficulty.toLowerCase(),
      tags,
      solution
    });

    if (sheetId) {
      const sheet = await Sheet.findById(sheetId);

      if (!sheet) {
        return res.status(404).json({ success: false, message: "Target sheet not found." });
      }

      sheet.questions.push(question._id);
      await sheet.save();

      const users = await User.find({ "sheetProgress.sheet": sheet._id }).select("_id");
      for (const user of users) {
        await rebuildUserSheetProgress(user._id, sheet._id);
      }
    }

    return res.status(201).json({
      success: true,
      message: "Question created successfully.",
      question
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to create question.", error: error.message });
  }
};

const updateSheet = async (req, res) => {
  try {
    const { title, description, category, questionIds, isPublic } = req.body;
    const sheet = await Sheet.findById(req.params.id);

    if (!sheet) {
      return res.status(404).json({ success: false, message: "Sheet not found." });
    }

    if (title !== undefined) sheet.title = title;
    if (description !== undefined) sheet.description = description;
    if (category !== undefined) sheet.category = category;
    if (questionIds !== undefined) sheet.questions = questionIds;
    if (isPublic !== undefined) sheet.isPublic = isPublic;

    await sheet.save();

    const users = await User.find({
      "sheetProgress.sheet": sheet._id
    }).select("_id");

    for (const user of users) {
      await rebuildUserSheetProgress(user._id, sheet._id);
    }

    return res.status(200).json({
      success: true,
      message: "Sheet updated successfully.",
      sheet
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update sheet.", error: error.message });
  }
};

const deleteSheet = async (req, res) => {
  try {
    const sheet = await Sheet.findById(req.params.id);

    if (!sheet) {
      return res.status(404).json({ success: false, message: "Sheet not found." });
    }

    await User.updateMany(
      {},
      {
        $pull: {
          createdSheets: sheet._id,
          publishedSheets: sheet._id,
          sheetProgress: { sheet: sheet._id }
        }
      }
    );

    await sheet.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Sheet deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete sheet.", error: error.message });
  }
};

const updateQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    const { title, description, difficulty, tags, solution } = req.body;

    if (title !== undefined) question.title = title;
    if (description !== undefined) question.description = description;
    if (difficulty !== undefined) question.difficulty = difficulty.toLowerCase();
    if (tags !== undefined) question.tags = tags;
    if (solution !== undefined) question.solution = solution;

    await question.save();

    const impactedSheets = await Sheet.find({ questions: question._id }).select("_id");
    const impactedUsers = await User.find({
      $or: [{ solvedQuestions: question._id }, { "sheetProgress.solvedQuestions": question._id }]
    }).select("_id");

    for (const user of impactedUsers) {
      await refreshUserPoints(user._id);
      for (const sheet of impactedSheets) {
        await rebuildUserSheetProgress(user._id, sheet._id);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Question updated successfully.",
      question
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update question.", error: error.message });
  }
};

const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ success: false, message: "Question not found." });
    }

    await Sheet.updateMany({}, { $pull: { questions: question._id } });
    await User.updateMany(
      {},
      {
        $pull: {
          solvedQuestions: question._id,
          "sheetProgress.$[].solvedQuestions": question._id
        }
      }
    );

    const sheets = await Sheet.find({ questions: { $ne: question._id } }).select("_id");
    const users = await User.find({}).select("_id");

    for (const user of users) {
      await refreshUserPoints(user._id);
      for (const sheet of sheets) {
        await rebuildUserSheetProgress(user._id, sheet._id);
      }
    }

    await question.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Question deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete question.", error: error.message });
  }
};

const getAdminOverview = async (req, res) => {
  try {
    const [sheetCount, questionCount, userCount, sheets, questions] = await Promise.all([
      Sheet.countDocuments(),
      Question.countDocuments(),
      User.countDocuments({ role: "user" }),
      Sheet.find().populate("questions", "title difficulty").sort({ createdAt: -1 }),
      Question.find().sort({ createdAt: -1 })
    ]);

    return res.status(200).json({
      success: true,
      overview: {
        sheetCount,
        questionCount,
        userCount,
        sheets,
        questions
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch admin overview.", error: error.message });
  }
};

module.exports = {
  createSheet,
  createQuestion,
  updateSheet,
  deleteSheet,
  updateQuestion,
  deleteQuestion,
  getAdminOverview
};
