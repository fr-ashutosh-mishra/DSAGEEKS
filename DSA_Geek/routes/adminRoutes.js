const express = require("express");
const {
  createSheet,
  createQuestion,
  updateSheet,
  deleteSheet,
  updateQuestion,
  deleteQuestion,
  getAdminOverview
} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, adminOnly);
router.get("/overview", getAdminOverview);
router.post("/sheets", createSheet);
router.post("/questions", createQuestion);
router.put("/sheets/:id", updateSheet);
router.delete("/sheets/:id", deleteSheet);
router.put("/questions/:id", updateQuestion);
router.delete("/questions/:id", deleteQuestion);

module.exports = router;
