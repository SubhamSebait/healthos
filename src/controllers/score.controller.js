const pool = require("../db/index");

const calculateWeeklyScore = async (req, res) => {
  const user_id = req.user.id;

  try {
    // ── Fetch last 7 days of habit logs ─────────────
    const result = await pool.query(
      `SELECT * FROM habit_logs
       WHERE user_id = $1
       AND log_date >= CURRENT_DATE - INTERVAL '7 days'`,
      [user_id]
    );

    const logs = result.rows;

    if (logs.length === 0) {
      return res.status(404).json({ error: "No habit logs found for this week. Start logging daily habits first!" });
    }

    const totalDays = logs.length;

    // ── 1. Workout Score (20%) ───────────────────────
    const workoutDays = logs.filter(l => l.workout_done).length;
    const workout_score = ((workoutDays / 7) * 100).toFixed(1);

    // ── 2. Sleep Score (20%) ─────────────────────────
    const goodSleepDays = logs.filter(l => 
      parseFloat(l.sleep_hours) >= 6 && parseFloat(l.sleep_hours) <= 9
    ).length;
    const sleep_score = ((goodSleepDays / totalDays) * 100).toFixed(1);

    // ── 3. Diet Score (20%) ──────────────────────────
    const homeCookedDays = logs.filter(l => l.meal_type === "home_cooked").length;
    const mixedDays      = logs.filter(l => l.meal_type === "mixed").length;
    const diet_score = (((homeCookedDays + mixedDays * 0.5) / totalDays) * 100).toFixed(1);

    // ── 4. Habit Score (15%) ─────────────────────────
    const avgWater   = logs.reduce((sum, l) => sum + l.water_ml, 0) / totalDays;
    const avgScreen  = logs.reduce((sum, l) => sum + parseFloat(l.screen_time_hours), 0) / totalDays;
    let habit_score  = 100;
    if (avgWater < 2000)   habit_score -= 20;
    if (avgWater >= 2500)  habit_score += 10;
    if (avgScreen > 6)     habit_score -= 20;
    if (avgScreen > 8)     habit_score -= 20;
    habit_score = Math.min(100, Math.max(0, habit_score));

    // ── 5. Step Score (10%) ──────────────────────────
    const goodStepDays = logs.filter(l => l.steps >= 7000).length;
    const step_score   = ((goodStepDays / totalDays) * 100).toFixed(1);

    // ── 6. Lifestyle Score — smoking/alcohol (10%) ───
    const cleanDays      = logs.filter(l => l.alcohol_units === 0 && l.cigarettes === 0).length;
    const lifestyle_score = ((cleanDays / totalDays) * 100).toFixed(1);

    // ── 7. AQI Score (5%) ───────────────────────────
    const goodAQIDays = logs.filter(l => l.aqi <= 100).length;
    const aqi_score   = ((goodAQIDays / totalDays) * 100).toFixed(1);

    // ── Final Weighted Score ─────────────────────────
    const total_score = (
      workout_score   * 0.20 +
      sleep_score     * 0.20 +
      diet_score      * 0.20 +
      habit_score     * 0.15 +
      step_score      * 0.10 +
      lifestyle_score * 0.10 +
      aqi_score       * 0.05
    ).toFixed(1);

    // ── Grade ────────────────────────────────────────
    let grade, message;
    if (total_score >= 90)      { grade = "A+"; message = "🏆 Excellent! You're crushing your health goals!"; }
    else if (total_score >= 75) { grade = "A";  message = "💪 Great week! Keep up the good work!"; }
    else if (total_score >= 60) { grade = "B";  message = "👍 Good effort! Small improvements will make a big difference."; }
    else if (total_score >= 45) { grade = "C";  message = "⚠️ Average week. Focus on sleep, steps and diet."; }
    else                        { grade = "D";  message = "❗ Needs improvement. Start with small daily habits."; }

    // ── Save to DB ───────────────────────────────────
    const week_start = new Date();
    week_start.setDate(week_start.getDate() - 6);
    const week_start_date = week_start.toISOString().split("T")[0];

    await pool.query(
      `INSERT INTO health_scores
        (user_id, week_start, workout_score, sleep_score, diet_score,
         habit_score, step_score, lifestyle_score, aqi_score, total_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (user_id, week_start) DO UPDATE SET
         workout_score   = EXCLUDED.workout_score,
         sleep_score     = EXCLUDED.sleep_score,
         diet_score      = EXCLUDED.diet_score,
         habit_score     = EXCLUDED.habit_score,
         step_score      = EXCLUDED.step_score,
         lifestyle_score = EXCLUDED.lifestyle_score,
         aqi_score       = EXCLUDED.aqi_score,
         total_score     = EXCLUDED.total_score`,
      [user_id, week_start_date, workout_score, sleep_score, diet_score,
       habit_score, step_score, lifestyle_score, aqi_score, total_score]
    );

    res.json({
      message: "Weekly health score calculated!",
      week: `${week_start_date} → ${new Date().toISOString().split("T")[0]}`,
      days_logged: totalDays,
      breakdown: {
        workout_score:   `${workout_score}/100  (weight: 20%)`,
        sleep_score:     `${sleep_score}/100  (weight: 20%)`,
        diet_score:      `${diet_score}/100  (weight: 20%)`,
        habit_score:     `${habit_score}/100  (weight: 15%)`,
        step_score:      `${step_score}/100  (weight: 10%)`,
        lifestyle_score: `${lifestyle_score}/100  (weight: 10%)`,
        aqi_score:       `${aqi_score}/100  (weight: 5%)`
      },
      total_score: parseFloat(total_score),
      grade,
      message
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getScoreHistory = async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await pool.query(
      `SELECT * FROM health_scores
       WHERE user_id = $1
       ORDER BY week_start DESC
       LIMIT 10`,
      [user_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No scores found. Calculate your weekly score first!" });
    }
    res.json({ score_history: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { calculateWeeklyScore, getScoreHistory };