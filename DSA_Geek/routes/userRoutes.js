const express = require("express");
const { getUserProgress } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/progress", getUserProgress);

module.exports = router;
