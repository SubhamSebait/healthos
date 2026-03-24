const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { calculateWeeklyScore, getScoreHistory } = require("../controllers/score.controller");

router.post("/calculate", protect, calculateWeeklyScore);
router.get("/history", protect, getScoreHistory);

module.exports = router;