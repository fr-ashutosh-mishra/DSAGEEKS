const User = require("../models/User");
const Sheet = require("../models/Sheet");
const Question = require("../models/Question");

const defaultQuestions = [
  {
    title: "Two Sum",
    description: "Find indices of two numbers in an array that add up to a target value.",
    difficulty: "easy",
    tags: ["arrays", "hashmap"],
    solution: "Use a hash map to store previously seen numbers and check target - current in O(n)."
  },
  {
    title: "Best Time to Buy and Sell Stock",
    description: "Return the maximum profit by choosing a single buy day and a later sell day.",
    difficulty: "easy",
    tags: ["arrays", "greedy"],
    solution: "Track the lowest value so far and update the best profit while scanning once."
  },
  {
    title: "Longest Substring Without Repeating Characters",
    description: "Find the length of the longest substring without duplicate characters.",
    difficulty: "medium",
    tags: ["strings", "sliding-window"],
    solution: "Use a sliding window and map of last seen indexes to shrink when duplicates appear."
  },
  {
    title: "Valid Anagram",
    description: "Check whether two strings are anagrams of one another.",
    difficulty: "easy",
    tags: ["strings", "sorting"],
    solution: "Count characters in one pass or sort both strings and compare the results."
  },
  {
    title: "Binary Tree Level Order Traversal",
    description: "Return level order traversal of a binary tree.",
    difficulty: "medium",
    tags: ["trees", "bfs"],
    solution: "Use a queue and process nodes level by level."
  },
  {
    title: "Lowest Common Ancestor of a Binary Tree",
    description: "Return the lowest common ancestor of two nodes in a binary tree.",
    difficulty: "medium",
    tags: ["trees", "dfs"],
    solution: "Use recursion to return the first subtree that contains both targets."
  },
  {
    title: "Number of Islands",
    description: "Count the number of connected components of land in a grid.",
    difficulty: "medium",
    tags: ["graphs", "dfs", "bfs"],
    solution: "Traverse the grid and run DFS or BFS whenever an unvisited land cell is found."
  },
  {
    title: "Clone Graph",
    description: "Return a deep copy of a connected graph.",
    difficulty: "medium",
    tags: ["graphs", "dfs", "bfs"],
    solution: "Use DFS or BFS with a map from original nodes to cloned nodes."
  },
  {
    title: "Merge k Sorted Lists",
    description: "Merge multiple sorted linked lists into one sorted list.",
    difficulty: "hard",
    tags: ["heap", "linked-list"],
    solution: "Use a min-heap to always pull the smallest current node across lists."
  },
  {
    title: "Word Ladder",
    description: "Find the shortest transformation sequence from beginWord to endWord.",
    difficulty: "hard",
    tags: ["graphs", "bfs"],
    solution: "Perform BFS over generated one-letter transformations while tracking visited words."
  }
];

const defaultSheets = [
  {
    title: "Arrays Master Sheet",
    description: "Warm up your array fundamentals and pattern recognition.",
    category: "Arrays",
    questionTitles: ["Two Sum", "Best Time to Buy and Sell Stock"]
  },
  {
    title: "Strings Practice Sheet",
    description: "Build confidence with string processing and sliding window problems.",
    category: "Strings",
    questionTitles: ["Longest Substring Without Repeating Characters", "Valid Anagram"]
  },
  {
    title: "Trees Interview Sheet",
    description: "Cover common traversal and ancestor problems for binary trees.",
    category: "Trees",
    questionTitles: ["Binary Tree Level Order Traversal", "Lowest Common Ancestor of a Binary Tree"]
  },
  {
    title: "Graphs Challenge Sheet",
    description: "Practice traversal, connectivity, and shortest path thinking.",
    category: "Graphs",
    questionTitles: ["Number of Islands", "Clone Graph", "Word Ladder"]
  }
];

const seedInitialData = async () => {
  let adminUser = await User.findOne({ email: "admin@dsageek.com" }).select("+password");

  if (!adminUser) {
    adminUser = await User.create({
      name: "Platform Admin",
      email: "admin@dsageek.com",
      password: "Admin@123",
      role: "admin"
    });
    console.log("Default admin seeded: admin@dsageek.com / Admin@123");
  }

  const sheetCount = await Sheet.countDocuments();

  if (sheetCount > 0) {
    return;
  }

  const createdQuestions = await Question.insertMany(defaultQuestions);
  const questionMap = new Map(createdQuestions.map((question) => [question.title, question._id]));

  const sheetsToCreate = defaultSheets.map((sheet) => ({
    title: sheet.title,
    description: sheet.description,
    category: sheet.category,
    createdBy: adminUser._id,
    isPublic: true,
    isCustom: false,
    questions: sheet.questionTitles.map((title) => questionMap.get(title))
  }));

  await Sheet.insertMany(sheetsToCreate);
  console.log("Default DSA sheets seeded.");
};

module.exports = {
  seedInitialData
};
