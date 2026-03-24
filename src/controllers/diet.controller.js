const pool = require("../db/index");

const recommendMeals = async (req, res) => {
  const { diet_type, daily_budget, job_type, does_gym, goal, weight_kg } = req.body;
  const user_id = req.user.id;

  try {
    // ── 1. Calculate Calorie Target ──────────────────
    let calorie_target;
    if (job_type === "physical" && does_gym)        calorie_target = 2800;
    else if (job_type === "physical" && !does_gym)  calorie_target = 2400;
    else if (job_type === "sedentary" && does_gym)  calorie_target = 2200;
    else                                             calorie_target = 1800;

    if (goal === "lose_weight")   calorie_target -= 400;
    if (goal === "gain_muscle")   calorie_target += 300;

    // ── 2. Calculate Protein Target ──────────────────
    const proteinMultiplier = goal === "gain_muscle" ? 2.0 : goal === "lose_weight" ? 1.6 : 1.2;
    const protein_target = (weight_kg * proteinMultiplier).toFixed(1);

    // ── 3. Budget tiers ──────────────────────────────
    let budget_tier;
if (daily_budget < 100)       budget_tier = "low";
else if (daily_budget <= 200) budget_tier = "mid";
else if (daily_budget <= 350) budget_tier = "high";
else                          budget_tier = "premium";

// Split the ACTUAL budget proportionally across meals
const budgetSplit = {
  low:     { breakfast: 20,                        lunch: 35,                        snack: 15,                        dinner: 30 },
  mid:     { breakfast: 35,                        lunch: 55,                        snack: 20,                        dinner: 50 },
  high:    { breakfast: 60,                        lunch: 90,                        snack: 40,                        dinner: 80 },
  premium: { 
    breakfast: Math.round(daily_budget * 0.20),
    lunch:     Math.round(daily_budget * 0.35),
    snack:     Math.round(daily_budget * 0.15),
    dinner:    Math.round(daily_budget * 0.30)
  }
};
    const mealBudget = budgetSplit[budget_tier];

    // ── 4. Pick best meal for each slot ─────────────
    const pickMeal = async (category, maxCost) => {
      const query = `
        SELECT * FROM foods
        WHERE category = $1
        AND diet_type IN ($2, 'both')
        AND cost_inr <= $3
        ORDER BY protein_g DESC
        LIMIT 5
      `;
      const result = await pool.query(query, [category, diet_type, maxCost]);
      if (result.rows.length === 0) {
        // fallback — relax budget by 20%
        const fallback = await pool.query(query, [category, diet_type, maxCost * 1.2]);
        return fallback.rows[Math.floor(Math.random() * fallback.rows.length)];
      }
      // Pick randomly from top 5 so it varies each time
      return result.rows[Math.floor(Math.random() * result.rows.length)];
    };

    const breakfast = await pickMeal("breakfast", mealBudget.breakfast);
    const lunch     = await pickMeal("lunch",     mealBudget.lunch);
    const snack     = await pickMeal("snack",     mealBudget.snack);
    const dinner    = await pickMeal("dinner",    mealBudget.dinner);

    const total_calories = breakfast.calories + lunch.calories + snack.calories + dinner.calories;
    const total_protein  = (parseFloat(breakfast.protein_g) + parseFloat(lunch.protein_g) + parseFloat(snack.protein_g) + parseFloat(dinner.protein_g)).toFixed(1);
    const total_cost     = breakfast.cost_inr + lunch.cost_inr + snack.cost_inr + dinner.cost_inr;

    // ── 5. Save to DB ────────────────────────────────
    await pool.query(
      `INSERT INTO meal_recommendations
        (user_id, goal, diet_type, daily_budget, job_type, does_gym, weight_kg,
         calorie_target, protein_target, breakfast, lunch, snack, dinner,
         total_calories, total_protein, total_cost)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [user_id, goal, diet_type, daily_budget, job_type, does_gym, weight_kg,
       calorie_target, protein_target,
       JSON.stringify(breakfast), JSON.stringify(lunch),
       JSON.stringify(snack), JSON.stringify(dinner),
       total_calories, total_protein, total_cost]
    );

    res.status(201).json({
      message: "Meal plan recommended successfully!",
      targets: {
        calorie_target,
        protein_target: `${protein_target}g`,
      },
      meal_plan: {
        breakfast: { meal: breakfast.name, calories: breakfast.calories, protein: breakfast.protein_g, cost: `₹${breakfast.cost_inr}` },
        lunch:     { meal: lunch.name,     calories: lunch.calories,     protein: lunch.protein_g,     cost: `₹${lunch.cost_inr}` },
        snack:     { meal: snack.name,     calories: snack.calories,     protein: snack.protein_g,     cost: `₹${snack.cost_inr}` },
        dinner:    { meal: dinner.name,    calories: dinner.calories,    protein: dinner.protein_g,    cost: `₹${dinner.cost_inr}` }
      },
      summary: {
        total_calories,
        total_protein:  `${total_protein}g`,
        total_cost:     `₹${total_cost}`,
        calorie_status: total_calories >= calorie_target ? "✅ Goal Met" : `⚠️ ${calorie_target - total_calories} calories short`,
        protein_status: total_protein >= protein_target  ? "✅ Goal Met" : `⚠️ ${(protein_target - total_protein).toFixed(1)}g protein short`
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getRecommendations = async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await pool.query(
      "SELECT * FROM meal_recommendations WHERE user_id = $1 ORDER BY created_at DESC LIMIT 7",
      [user_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No recommendations found. Please generate one first." });
    }
    res.json({ recommendations: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { recommendMeals, getRecommendations };