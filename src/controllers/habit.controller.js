const pool = require("../db/index");

const logHabit = async (req, res) => {
  const {
    steps,
    distance_km,
    sleep_hours,
    screen_time_hours,
    aqi,
    alcohol_units,
    cigarettes,
    meal_type,
    water_ml,
    workout_done
  } = req.body;
  const user_id = req.user.id;

  try {
    // Check if already logged today
    const existing = await pool.query(
      "SELECT * FROM habit_logs WHERE user_id = $1 AND log_date = CURRENT_DATE",
      [user_id]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "You already logged habits for today. Use update instead." });
    }

    // ── Health warnings ──────────────────────────────
    const warnings = [];
    if (sleep_hours < 6)          warnings.push("⚠️ Less than 6 hours sleep detected. Rest is crucial for recovery.");
    if (sleep_hours > 9)          warnings.push("⚠️ Oversleeping can cause fatigue. Aim for 7-8 hours.");
    if (screen_time_hours > 6)    warnings.push("⚠️ High screen time. Take regular breaks for eye health.");
    if (aqi > 150)                warnings.push("⚠️ Dangerous AQI! Avoid outdoor workouts today.");
    if (aqi > 100)                warnings.push("⚠️ Unhealthy AQI. Wear a mask if going outside.");
    if (alcohol_units > 2)        warnings.push("⚠️ High alcohol intake detected. This affects recovery and sleep.");
    if (cigarettes > 0)           warnings.push("⚠️ Smoking detected. This severely impacts your health score.");
    if (steps < 5000)             warnings.push("⚠️ Low step count. Try to walk at least 7000 steps daily.");
    if (water_ml < 2000)         warnings.push("⚠️ Low water intake. Aim for at least 2500ml daily.");

    // ── Calculate daily habit score ──────────────────
    let score = 100;
    if (sleep_hours < 6 || sleep_hours > 9)  score -= 15;
    if (steps < 5000)                         score -= 10;
    if (steps >= 10000)                       score += 5;
    if (screen_time_hours > 6)               score -= 10;
    if (aqi > 150)                            score -= 5;
    if (alcohol_units > 0)                    score -= (alcohol_units * 5);
    if (cigarettes > 0)                       score -= (cigarettes * 8);
    if (water_ml >= 2500)                    score += 5;
    if (workout_done)                         score += 10;
    if (meal_type === "home_cooked")          score += 5;
    if (meal_type === "processed")            score -= 10;

    // Keep score between 0 and 100
    score = Math.min(100, Math.max(0, score));

    // ── Save to DB ───────────────────────────────────
    const result = await pool.query(
      `INSERT INTO habit_logs
        (user_id, steps, distance_km, sleep_hours, screen_time_hours, aqi,
         alcohol_units, cigarettes, meal_type, water_ml, workout_done)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [user_id, steps, distance_km, sleep_hours, screen_time_hours, aqi,
       alcohol_units, cigarettes, meal_type, water_ml, workout_done]
    );

    res.status(201).json({
      message: "Habits logged successfully!",
      log: result.rows[0],
      daily_score: score,
      warnings: warnings.length > 0 ? warnings : ["✅ Great day! No health warnings."]
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getHabits = async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await pool.query(
      `SELECT * FROM habit_logs 
       WHERE user_id = $1 
       ORDER BY log_date DESC 
       LIMIT 7`,
      [user_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No habit logs found." });
    }
    res.json({ habits: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getWeeklyHabitSummary = async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await pool.query(
      `SELECT 
         ROUND(AVG(sleep_hours),1)       AS avg_sleep,
         ROUND(AVG(steps))               AS avg_steps,
         ROUND(AVG(water_ml))            AS avg_water,
         ROUND(AVG(screen_time_hours),1) AS avg_screen_time,
         SUM(alcohol_units)              AS total_alcohol,
         SUM(cigarettes)                 AS total_cigarettes,
         COUNT(*) FILTER (WHERE workout_done = true) AS workout_days,
         COUNT(*) FILTER (WHERE meal_type = 'home_cooked') AS home_cooked_days
       FROM habit_logs
       WHERE user_id = $1
       AND log_date >= CURRENT_DATE - INTERVAL '7 days'`,
      [user_id]
    );

    const summary = result.rows[0];

    res.json({
      weekly_summary: {
        avg_sleep:        `${summary.avg_sleep} hrs`,
        avg_steps:        summary.avg_steps,
        avg_water:        `${summary.avg_water} ml`,
        avg_screen_time:  `${summary.avg_screen_time} hrs`,
        total_alcohol:    summary.total_alcohol,
        total_cigarettes: summary.total_cigarettes,
        workout_days:     `${summary.workout_days}/7`,
        home_cooked_days: `${summary.home_cooked_days}/7`
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { logHabit, getHabits, getWeeklyHabitSummary };