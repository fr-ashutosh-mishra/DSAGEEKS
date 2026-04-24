const difficultyPoints = {
  easy: 2,
  medium: 4,
  hard: 8
};

const calculateSheetScore = (questions, solvedQuestionIds) => {
  const solvedSet = new Set(solvedQuestionIds.map((item) => item.toString()));

  return questions.reduce((total, question) => {
    if (solvedSet.has(question._id.toString())) {
      return total + (difficultyPoints[question.difficulty] || 0);
    }

    return total;
  }, 0);
};

const calculateTotalPoints = (questions) =>
  questions.reduce((total, question) => total + (difficultyPoints[question.difficulty] || 0), 0);

module.exports = {
  difficultyPoints,
  calculateSheetScore,
  calculateTotalPoints
};
