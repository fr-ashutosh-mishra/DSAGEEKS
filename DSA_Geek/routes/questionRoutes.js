const express = require("express");
const { solveQuestion } = require("../controllers/questionController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.post("/:id/solve", solveQuestion);

module.exports = router;
