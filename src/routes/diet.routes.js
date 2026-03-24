const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { recommendMeals, getRecommendations } = require("../controllers/diet.controller");

router.post("/recommend", protect, recommendMeals);
router.get("/", protect, getRecommendations);

module.exports = router;