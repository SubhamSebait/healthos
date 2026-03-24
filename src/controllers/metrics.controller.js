const pool = require("../db/index");

const calculateMetrics = async (req, res) => {
  const { weight_kg, height_cm, waist_cm, age, gender, activity_level, goal } = req.body;
  const user_id = req.user.id; // comes from JWT middleware

  try {
    // ── 1. BMI ──────────────────────────────────────
    const height_m = height_cm / 100;
    const bmi = (weight_kg / (height_m * height_m)).toFixed(2);

    let bmi_category;
    if (bmi < 18.5)       bmi_category = "Underweight";
    else if (bmi < 24.9)  bmi_category = "Normal";
    else if (bmi < 29.9)  bmi_category = "Overweight";
    else                  bmi_category = "Obese";

    // ── 2. BMR (Mifflin-St Jeor Formula) ────────────
    let bmr;
    if (gender === "male") {
      bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + 5;
    } else {
      bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) - 161;
    }

    // ── 3. TDEE ──────────────────────────────────────
    const activityMultipliers = {
      sedentary:         1.2,
      lightly_active:    1.375,
      moderately_active: 1.55,
      very_active:       1.725,
      super_active:      1.9
    };
    const tdee = (bmr * activityMultipliers[activity_level]).toFixed(2);

    // ── 4. Calorie Goal ──────────────────────────────
    if (goal === "lose_weight")      calorie_goal = (parseFloat(tdee) - 500).toFixed(2);
else if (goal === "gain_muscle") calorie_goal = (parseFloat(tdee) + 500).toFixed(2);
else                             calorie_goal = tdee;

    // ── 5. Health Warnings ───────────────────────────
    let health_warning = null;
    if (bmi_category === "Underweight") health_warning = "⚠️ You are underweight. Consider increasing calorie intake.";
    if (bmi_category === "Obese")       health_warning = "⚠️ Obesity detected. Consider consulting a doctor.";
    if (waist_cm && gender === "male"   && waist_cm > 94) health_warning = "⚠️ High waist circumference. Risk of heart disease.";
    if (waist_cm && gender === "female" && waist_cm > 80) health_warning = "⚠️ High waist circumference. Risk of heart disease.";

    // ── 6. Save to DB ────────────────────────────────
    const result = await pool.query(
      `INSERT INTO health_metrics 
        (user_id, weight_kg, height_cm, waist_cm, age, gender, activity_level, goal, bmi, bmi_category, bmr, tdee, calorie_goal, health_warning)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [user_id, weight_kg, height_cm, waist_cm, age, gender, activity_level, goal, bmi, bmi_category, bmr, tdee, calorie_goal, health_warning]
    );

    res.status(201).json({
      message: "Health metrics calculated successfully",
      metrics: result.rows[0]
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getMetrics = async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await pool.query(
      "SELECT * FROM health_metrics WHERE user_id = $1 ORDER BY calculated_at DESC LIMIT 1",
      [user_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No metrics found. Please calculate first." });
    }
    res.json({ metrics: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { calculateMetrics, getMetrics };