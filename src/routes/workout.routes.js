const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { generateWorkout, getWorkout } = require("../controllers/workout.controller");

router.post("/generate", protect, generateWorkout);
router.get("/", protect, getWorkout);

module.exports = router;