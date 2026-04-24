const express = require("express");
const {
  getSheets,
  getSheetById,
  createCustomSheet,
  publishSheet
} = require("../controllers/sheetController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.post("/custom", createCustomSheet);
router.post("/:id/publish", publishSheet);
router.get("/", getSheets);
router.get("/:id", getSheetById);

module.exports = router;
