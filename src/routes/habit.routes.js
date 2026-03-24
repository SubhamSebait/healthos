const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { logHabit, getHabits, getWeeklyHabitSummary } = require("../controllers/habit.controller");

router.post("/log", protect, logHabit);
router.get("/", protect, getHabits);
router.get("/weekly", protect, getWeeklyHabitSummary);

module.exports = router;