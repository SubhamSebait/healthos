const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");
const { calculateMetrics, getMetrics } = require("../controllers/metrics.controller");

router.post("/calculate", protect, calculateMetrics);
router.get("/", protect, getMetrics);

module.exports = router;