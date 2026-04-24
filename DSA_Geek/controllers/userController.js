const User = require("../models/User");
const Sheet = require("../models/Sheet");

const getUserProgress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("createdSheets", "title category isPublic")
      .populate("publishedSheets", "title category isPublic")
      .populate("solvedQuestions", "title difficulty tags");

    const sheetProgress = await Promise.all(
      user.sheetProgress.map(async (item) => {
        const sheet = await Sheet.findById(item.sheet).select("title category");

        return {
          sheetId: item.sheet,
          sheetTitle: sheet ? sheet.title : "Removed Sheet",
          category: sheet ? sheet.category : "Unknown",
          score: item.score,
          completedCount: item.completedCount,
          totalQuestions: item.totalQuestions,
          progressPercentage: item.progressPercentage,
          lastUpdated: item.lastUpdated
        };
      })
    );

    return res.status(200).json({
      success: true,
      progress: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          points: user.points
        },
        totalSolved: user.solvedQuestions.length,
        solvedQuestions: user.solvedQuestions,
        createdSheets: user.createdSheets,
        publishedSheets: user.publishedSheets,
        sheetProgress
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch user progress.", error: error.message });
  }
};

module.exports = {
  getUserProgress
};
