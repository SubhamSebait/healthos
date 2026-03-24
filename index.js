const express = require("express");
const cors = require("cors");
require("dotenv").config();
require("./src/db/index");

const authRoutes = require("./src/routes/auth.routes");
const metricsRoutes = require("./src/routes/metrics.routes");  // ← add this
const protect = require("./src/middleware/auth.middleware");
const workoutRoutes = require("./src/routes/workout.routes");
const dietRoutes = require("./src/routes/diet.routes");
const habitRoutes = require("./src/routes/habit.routes");
const scoreRoutes = require("./src/routes/score.routes");


const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "HealthOS API Running ✅" });
});

app.use("/api/auth", authRoutes);
app.use("/api/metrics", metricsRoutes);  // ← add this

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

app.use("/api/workout", workoutRoutes);
app.use("/api/diet", dietRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/score", scoreRoutes);
