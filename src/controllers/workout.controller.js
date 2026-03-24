const pool = require("../db/index");

// Exercise library
const exerciseLibrary = {
  chest: {
    none:      [{ name: "Push-up", sets: 3, reps: 12 }, { name: "Wide Push-up", sets: 3, reps: 10 }, { name: "Diamond Push-up", sets: 3, reps: 8 }],
    dumbbells: [{ name: "Dumbbell Press", sets: 3, reps: 12 }, { name: "Dumbbell Flyes", sets: 3, reps: 12 }, { name: "Push-up", sets: 3, reps: 10 }],
    full_gym:  [{ name: "Bench Press", sets: 4, reps: 10 }, { name: "Incline Press", sets: 3, reps: 10 }, { name: "Cable Flyes", sets: 3, reps: 12 }]
  },
  back: {
    none:      [{ name: "Superman Hold", sets: 3, reps: 12 }, { name: "Reverse Snow Angel", sets: 3, reps: 12 }],
    dumbbells: [{ name: "Dumbbell Row", sets: 3, reps: 12 }, { name: "Dumbbell Deadlift", sets: 3, reps: 10 }],
    full_gym:  [{ name: "Pull-up", sets: 4, reps: 8 }, { name: "Lat Pulldown", sets: 3, reps: 12 }, { name: "Seated Row", sets: 3, reps: 12 }]
  },
  legs: {
    none:      [{ name: "Squat", sets: 3, reps: 15 }, { name: "Lunges", sets: 3, reps: 12 }, { name: "Glute Bridge", sets: 3, reps: 15 }],
    dumbbells: [{ name: "Dumbbell Squat", sets: 3, reps: 12 }, { name: "Dumbbell Lunges", sets: 3, reps: 12 }, { name: "Romanian Deadlift", sets: 3, reps: 10 }],
    full_gym:  [{ name: "Barbell Squat", sets: 4, reps: 10 }, { name: "Leg Press", sets: 3, reps: 12 }, { name: "Leg Curl", sets: 3, reps: 12 }]
  },
  shoulders: {
    none:      [{ name: "Pike Push-up", sets: 3, reps: 10 }, { name: "Arm Circles", sets: 3, reps: 15 }],
    dumbbells: [{ name: "Shoulder Press", sets: 3, reps: 12 }, { name: "Lateral Raise", sets: 3, reps: 12 }, { name: "Front Raise", sets: 3, reps: 12 }],
    full_gym:  [{ name: "Military Press", sets: 4, reps: 10 }, { name: "Lateral Raise", sets: 3, reps: 12 }, { name: "Face Pull", sets: 3, reps: 15 }]
  },
  triceps: {
    none:      [{ name: "Diamond Push-up", sets: 3, reps: 10 }, { name: "Tricep Dip", sets: 3, reps: 12 }],
    dumbbells: [{ name: "Overhead Extension", sets: 3, reps: 12 }, { name: "Kickback", sets: 3, reps: 12 }],
    full_gym:  [{ name: "Tricep Pushdown", sets: 3, reps: 12 }, { name: "Skull Crusher", sets: 3, reps: 10 }]
  },
  biceps: {
    none:      [{ name: "Chin-up", sets: 3, reps: 8 }, { name: "Isometric Curl", sets: 3, reps: 12 }],
    dumbbells: [{ name: "Dumbbell Curl", sets: 3, reps: 12 }, { name: "Hammer Curl", sets: 3, reps: 12 }],
    full_gym:  [{ name: "Barbell Curl", sets: 4, reps: 10 }, { name: "Cable Curl", sets: 3, reps: 12 }]
  },
  cardio: {
    none:      [{ name: "Jumping Jacks", sets: 3, reps: 30 }, { name: "High Knees", sets: 3, reps: 30 }, { name: "Burpees", sets: 3, reps: 10 }],
    dumbbells: [{ name: "Dumbbell Thrusters", sets: 3, reps: 15 }, { name: "Jumping Jacks", sets: 3, reps: 30 }],
    full_gym:  [{ name: "Treadmill 20min", sets: 1, reps: 1 }, { name: "Cycling 15min", sets: 1, reps: 1 }]
  },
  core: {
    none:      [{ name: "Plank", sets: 3, reps: 30 }, { name: "Crunches", sets: 3, reps: 20 }, { name: "Leg Raise", sets: 3, reps: 15 }],
    dumbbells: [{ name: "Dumbbell Russian Twist", sets: 3, reps: 20 }, { name: "Plank", sets: 3, reps: 30 }],
    full_gym:  [{ name: "Cable Crunch", sets: 3, reps: 15 }, { name: "Hanging Leg Raise", sets: 3, reps: 12 }]
  }
};

// Workout splits based on goal and days
const getSplit = (goal, days_per_week) => {
  const splits = {
    gain_muscle: {
      3: [
        { day: "Monday",    focus: "Chest & Triceps",    muscles: ["chest", "triceps"] },
        { day: "Wednesday", focus: "Back & Biceps",      muscles: ["back", "biceps"] },
        { day: "Friday",    focus: "Legs & Shoulders",   muscles: ["legs", "shoulders"] }
      ],
      4: [
        { day: "Monday",   focus: "Chest & Triceps",  muscles: ["chest", "triceps"] },
        { day: "Tuesday",  focus: "Back & Biceps",    muscles: ["back", "biceps"] },
        { day: "Thursday", focus: "Legs",             muscles: ["legs"] },
        { day: "Friday",   focus: "Shoulders & Core", muscles: ["shoulders", "core"] }
      ],
      5: [
        { day: "Monday",    focus: "Chest",           muscles: ["chest"] },
        { day: "Tuesday",   focus: "Back",            muscles: ["back"] },
        { day: "Wednesday", focus: "Legs",            muscles: ["legs"] },
        { day: "Thursday",  focus: "Shoulders",       muscles: ["shoulders"] },
        { day: "Friday",    focus: "Arms & Core",     muscles: ["biceps", "triceps", "core"] }
      ]
    },
    lose_weight: {
      3: [
        { day: "Monday",    focus: "Full Body + Cardio", muscles: ["chest", "legs", "cardio"] },
        { day: "Wednesday", focus: "Cardio + Core",      muscles: ["cardio", "core"] },
        { day: "Friday",    focus: "Full Body + Cardio", muscles: ["back", "legs", "cardio"] }
      ],
      4: [
        { day: "Monday",   focus: "Upper Body + Cardio", muscles: ["chest", "back", "cardio"] },
        { day: "Tuesday",  focus: "Lower Body + Cardio", muscles: ["legs", "cardio"] },
        { day: "Thursday", focus: "Full Body Circuit",   muscles: ["chest", "legs", "core"] },
        { day: "Friday",   focus: "Cardio + Core",       muscles: ["cardio", "core"] }
      ],
      5: [
        { day: "Monday",    focus: "Upper Body",         muscles: ["chest", "back"] },
        { day: "Tuesday",   focus: "Cardio + Core",      muscles: ["cardio", "core"] },
        { day: "Wednesday", focus: "Lower Body",         muscles: ["legs"] },
        { day: "Thursday",  focus: "Cardio + Shoulders", muscles: ["cardio", "shoulders"] },
        { day: "Friday",    focus: "Full Body Circuit",  muscles: ["chest", "legs", "core"] }
      ]
    },
    maintain_weight: {
      3: [
        { day: "Monday",    focus: "Upper Body", muscles: ["chest", "back", "shoulders"] },
        { day: "Wednesday", focus: "Lower Body", muscles: ["legs", "core"] },
        { day: "Friday",    focus: "Full Body",  muscles: ["chest", "legs", "cardio"] }
      ],
      4: [
        { day: "Monday",   focus: "Push",       muscles: ["chest", "shoulders", "triceps"] },
        { day: "Tuesday",  focus: "Pull",       muscles: ["back", "biceps"] },
        { day: "Thursday", focus: "Legs",       muscles: ["legs"] },
        { day: "Friday",   focus: "Full Body",  muscles: ["chest", "legs", "core"] }
      ],
      5: [
        { day: "Monday",    focus: "Chest & Shoulders", muscles: ["chest", "shoulders"] },
        { day: "Tuesday",   focus: "Back & Biceps",     muscles: ["back", "biceps"] },
        { day: "Wednesday", focus: "Legs",              muscles: ["legs"] },
        { day: "Thursday",  focus: "Arms & Core",       muscles: ["biceps", "triceps", "core"] },
        { day: "Friday",    focus: "Full Body",         muscles: ["chest", "legs", "cardio"] }
      ]
    }
  };
  return splits[goal][days_per_week];
};

const generateWorkout = async (req, res) => {
  const { goal, experience_level, equipment, days_per_week } = req.body;
  const user_id = req.user.id;

  try {
    const split = getSplit(goal, days_per_week);

    // Build exercises for each day
    const plan = split.map(day => {
      let exercises = [];
      day.muscles.forEach(muscle => {
        const muscleExercises = exerciseLibrary[muscle][equipment];
        // Beginners get fewer exercises
        const limit = experience_level === "beginner" ? 2 : experience_level === "intermediate" ? 3 : 4;
        exercises = exercises.concat(muscleExercises.slice(0, limit));
      });
      return { day: day.day, focus: day.focus, exercises };
    });

    // Save each day to DB
    for (const day of plan) {
      await pool.query(
        `INSERT INTO workout_plans (user_id, goal, experience_level, equipment, days_per_week, day_of_week, focus, exercises)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [user_id, goal, experience_level, equipment, days_per_week, day.day, day.focus, JSON.stringify(day.exercises)]
      );
    }

    res.status(201).json({
      message: "Workout plan generated successfully!",
      days_per_week,
      goal,
      experience_level,
      equipment,
      plan
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getWorkout = async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await pool.query(
      `SELECT * FROM workout_plans WHERE user_id = $1 ORDER BY created_at DESC LIMIT 7`,
      [user_id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No workout plan found. Please generate one first." });
    }
    res.json({ plan: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { generateWorkout, getWorkout };