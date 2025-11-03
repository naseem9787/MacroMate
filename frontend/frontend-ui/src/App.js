import React, { useState, useEffect } from "react";
import "./App.css";

/*
  Unified MacroMate App
  - Uses backend /api/calculate, /api/save_plan, /api/get_plans, /api/remaining
  - Responsive results page with right-side Track box
*/

const API_BASE = "http://127.0.0.1:5000/api";

const mealDatabase = {
  breakfast: [
    { name: "Oatmeal & banana", calories: 320, protein: 12 },
    { name: "Greek yogurt parfait", calories: 280, protein: 18 },
    { name: "Scrambled eggs & toast", calories: 350, protein: 20 },
    { name: "Protein smoothie bowl", calories: 310, protein: 25 },
  ],
  lunch: [
    { name: "Grilled chicken & rice", calories: 550, protein: 42 },
    { name: "Salmon & quinoa bowl", calories: 520, protein: 38 },
    { name: "Turkey sandwich wrap", calories: 480, protein: 35 },
    { name: "Beef stir-fry with veggies", calories: 560, protein: 40 },
  ],
  dinner: [
    { name: "Paneer wrap + salad", calories: 480, protein: 28 },
    { name: "Grilled fish & vegetables", calories: 450, protein: 35 },
    { name: "Chicken pasta primavera", calories: 490, protein: 32 },
    { name: "Tofu curry with rice", calories: 470, protein: 26 },
  ],
  snack: [
    { name: "Greek yogurt & almonds", calories: 220, protein: 18 },
    { name: "Protein bar", calories: 200, protein: 15 },
    { name: "Apple & peanut butter", calories: 180, protein: 8 },
    { name: "Cottage cheese & berries", calories: 190, protein: 20 },
  ],
};

// ---------------- Track Box logic ----------------
// ✅ Final unified TrackBox — combines both versions
const TrackBox = ({ calculated }) => {
  const [intake, setIntake] = useState({
    calories: "",
    protein: "",
    carbs: "",
    fat: "",
  });
  const [mealsTaken, setMealsTaken] = useState(0);
  const [totalMeals, setTotalMeals] = useState(4);
  const [remaining, setRemaining] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleIntakeChange = (e) => {
    const { name, value } = e.target;
    setIntake((s) => ({ ...s, [name]: value }));
  };

  const fetchRemaining = async (mealsTakenOverride = null) => {
    if (!calculated) return;
    const meals = mealsTakenOverride !== null ? mealsTakenOverride : mealsTaken;
    setLoading(true);
    try {
      const payload = {
        tdee: Number(calculated.tdee),
        protein: Number(calculated.protein),
        carbs: Number(calculated.carbs),
        fat: Number(calculated.fat),
        total_meals: parseInt(totalMeals) || 4,
        meals_taken: parseInt(meals) || 0,
        calories_consumed: Number(intake.calories) || 0,
        protein_consumed: Number(intake.protein) || 0,
        carbs_consumed: Number(intake.carbs) || 0,
        fat_consumed: Number(intake.fat) || 0,
      };
      const res = await fetch(`${API_BASE}/remaining`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      console.log("Backend responded:", data);
      setRemaining(data);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch remaining. Is backend running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (calculated) fetchRemaining();
  }, [mealsTaken, totalMeals, calculated]);

  return (
    <div className="track-box black-box">
      <h3 className="track-title">📊 Track Your Day</h3>
      <p className="track-sub">
        Input intake or adjust meals eaten — backend calculates remaining.
      </p>

      <div className="track-inputs">
        <label>Meals per day</label>
        <input
          type="number"
          min="1"
          value={totalMeals}
          onChange={(e) => setTotalMeals(e.target.value)}
        />

        <label>Meals taken</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            className="btn-cyan-small"
            onClick={() => setMealsTaken((m) => Math.max(0, m - 1))}
          >
            -
          </button>
          <input
            type="number"
            min="0"
            value={mealsTaken}
            onChange={(e) => setMealsTaken(Number(e.target.value))}
            style={{
              width: 72,
              padding: "0.6rem",
              borderRadius: 10,
              background: "#111",
              color: "#fff",
              border: "1px solid #222",
            }}
          />
          <button
            className="btn-cyan-small"
            onClick={() => setMealsTaken((m) => m + 1)}
          >
            +
          </button>
          <button
            className="btn-primary"
            style={{
              marginLeft: "auto",
              padding: "0.6rem 1rem",
              fontSize: "0.9rem",
            }}
            onClick={() => fetchRemaining()}
          >
            {loading ? "..." : "Calculate"}
          </button>
        </div>

        {/* ✅ Intake Fields */}
        <div style={{ marginTop: 12 }}>
          <label>Calories Consumed (optional)</label>
          <input
            name="calories"
            value={intake.calories}
            onChange={handleIntakeChange}
            type="number"
          />
          <label>Protein Consumed (g)</label>
          <input
            name="protein"
            value={intake.protein}
            onChange={handleIntakeChange}
            type="number"
          />
          <label>Carbs Consumed (g)</label>
          <input
            name="carbs"
            value={intake.carbs}
            onChange={handleIntakeChange}
            type="number"
          />
          <label>Fat Consumed (g)</label>
          <input
            name="fat"
            value={intake.fat}
            onChange={handleIntakeChange}
            type="number"
          />
        </div>
      </div>

      {/* ✅ Output Section */}
      {remaining ? (
        <div className="remaining-results-box">
          <p>
            🔥 <strong>Remaining Calories:</strong>{" "}
            {remaining.remaining_calories}
          </p>
          <p>
            💪 <strong>Protein:</strong> {remaining.remaining_protein}g
          </p>
          <p>
            🥔 <strong>Carbs:</strong> {remaining.remaining_carbs}g
          </p>
          <p>
            🧈 <strong>Fat:</strong> {remaining.remaining_fat}g
          </p>
          <p style={{ opacity: 0.8, marginTop: 8 }}>
            {remaining.meals_left} meals left today
          </p>

          {/* Optional per-meal info */}
          {remaining.calories_per_meal && (
            <div
              style={{
                marginTop: 10,
                fontSize: "0.9rem",
                color: "#00d9ff",
                textAlign: "center",
              }}
            >
              ⚡ Per Meal: {remaining.calories_per_meal} kcal •{" "}
              {remaining.protein_per_meal}g protein •{" "}
              {remaining.carbs_per_meal}g carbs • {remaining.fat_per_meal}g fat
            </div>
          )}
        </div>
      ) : (
        <div style={{ marginTop: 12, color: "#999" }}>
          No remaining data yet — press Calculate or adjust meals eaten
        </div>
      )}
    </div>
  );
};




function App() {
  const [currentPage, setCurrentPage] = useState("landing");

  const [userProfile, setUserProfile] = useState({
    name: "",
    age: "",
    gender: "male",
    height: "",
    weight: "",
    activity: "moderate",
    goal: "lose",
  });

  const [calculatedData, setCalculatedData] = useState(null); // backend /api/calculate returns tdee, protein, carbs, fat
  const [savedPlans, setSavedPlans] = useState([]);
  const [currentMealPlan, setCurrentMealPlan] = useState({
    breakfast: mealDatabase.breakfast[0],
    lunch: mealDatabase.lunch[0],
    dinner: mealDatabase.dinner[0],
    snack: mealDatabase.snack[0],
  });

  

  useEffect(() => {
    // fetch saved plans on load
    fetch(`${API_BASE}/get_plans`)
      .then((r) => r.json())
      .then((data) => {
        // backend returns an array of stringified plans (your current backend stores str(data))
        // attempt parse where possible
        const parsed = data.map((p) => {
          try {
            return JSON.parse(p.replace(/'/g, '"')); // crude attempt if saved as Python str
          } catch (e) {
            return p;
          }
        });
        setSavedPlans(parsed);
      })
      .catch(() => {
        console.log("No saved plans or backend unreachable");
      });
  }, []);

  // Profile handlers
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setUserProfile((s) => ({ ...s, [name]: value }));
  };

  // calculate nutrition via backend
  const calculateNutrition = async () => {
    try {
      const res = await fetch(`${API_BASE}/calculate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weight: parseFloat(userProfile.weight),
          height: parseFloat(userProfile.height),
          age: parseFloat(userProfile.age),
          gender: userProfile.gender,
          activity: userProfile.activity,
          goal: userProfile.goal,
        }),
      });
      if (!res.ok) throw new Error("Calculate API error");
      const data = await res.json();
      // backend used keys like 'tdee', 'protein', 'carbs', 'fat'
      setCalculatedData(data);
      setCurrentPage("results");
    } catch (err) {
      console.error(err);
      alert("Failed to calculate. Ensure Flask backend is running at http://127.0.0.1:5000");
    }
  };

  // meal swapping
  const swapMeal = (mealType) => {
    const meals = mealDatabase[mealType];
    const currentIndex = meals.findIndex((m) => m.name === currentMealPlan[mealType].name);
    const nextIndex = (currentIndex + 1) % meals.length;
    setCurrentMealPlan((s) => ({ ...s, [mealType]: meals[nextIndex] }));
  };

  // save plan to backend
  const savePlan = async () => {
    if (!calculatedData) {
      alert("Generate a plan first.");
      return;
    }
    const plan = {
      profile: userProfile,
      macros: calculatedData,
      meals: currentMealPlan,
      date: new Date().toLocaleDateString(),
    };
    try {
      const res = await fetch(`${API_BASE}/save_plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      });
      const json = await res.json();
      // re-fetch plans to show updated list
      const updated = await fetch(`${API_BASE}/get_plans`).then((r) => r.json());
      setSavedPlans(updated);
      alert("Plan saved!");
    } catch (err) {
      console.error(err);
      alert("Failed to save plan. Is backend running?");
    }
  };



  // ---------------- Pages ----------------
  const LandingPage = () => (
    <div className="page landing-grid">
      <div>
        <h1 className="landing-title">Fuel your goals with precision</h1>
        <p className="landing-subtitle">AI-powered calorie calculation & neon meal plans tailored for you.</p>
        <div className="button-group">
          <button className="btn-primary" onClick={() => setCurrentPage("profile")}>Start Free</button>
          <button className="btn-secondary" onClick={() => setCurrentPage("dashboard")}>View Demo</button>
        </div>
      </div>

      <div className="black-box hero-box">
        <div className="hero-emoji">🔥</div>
        <div className="hero-calories">{calculatedData ? calculatedData.tdee : "2,450"} kcal</div>
        <div className="macro-pills">
          <div className="macro-pill">
            <div className="macro-pill-label">Protein</div>
            <div className="macro-pill-value">{calculatedData ? calculatedData.protein : "180"}g</div>
          </div>
          <div className="macro-pill">
            <div className="macro-pill-label">Carbs</div>
            <div className="macro-pill-value">{calculatedData ? calculatedData.carbs : "240"}g</div>
          </div>
          <div className="macro-pill">
            <div className="macro-pill-label">Fat</div>
            <div className="macro-pill-value">{calculatedData ? calculatedData.fat : "80"}g</div>
          </div>
        </div>
      </div>
    </div>
  );

  const ProfilePage = () => (
    <div className="page">
      <h2 className="page-title">Create your profile</h2>
      <div className="profile-grid">
        <div className="black-box">
          <div className="input-group">
            <label>Name</label>
            <input name="name" value={userProfile.name} onChange={handleProfileChange} />
          </div>
          <div className="input-row">
            <div className="input-group">
              <label>Age</label>
              <input name="age" type="number" value={userProfile.age} onChange={handleProfileChange} />
            </div>
            <div className="input-group">
              <label>Gender</label>
              <select name="gender" value={userProfile.gender} onChange={handleProfileChange}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div className="input-row">
            <div className="input-group">
              <label>Height (cm)</label>
              <input name="height" type="number" value={userProfile.height} onChange={handleProfileChange} />
            </div>
            <div className="input-group">
              <label>Weight (kg)</label>
              <input name="weight" type="number" value={userProfile.weight} onChange={handleProfileChange} />
            </div>
          </div>

          <div className="input-group">
            <label>Activity Level</label>
            <select name="activity" value={userProfile.activity} onChange={handleProfileChange}>
              <option value="sedentary">Sedentary</option>
              <option value="light">Light</option>
              <option value="moderate">Moderate</option>
              <option value="active">Active</option>
              <option value="very_active">Very Active</option>
            </select>
          </div>

          <div className="input-group">
            <label>Goal</label>
            <div className="goal-buttons">
              {["lose", "maintain", "gain"].map((g) => (
                <button
                  key={g}
                  className={`goal-btn ${userProfile.goal === g ? "active" : ""}`}
                  onClick={() => setUserProfile((s) => ({ ...s, goal: g }))}
                >
                  {g.charAt(0).toUpperCase() + g.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button className="btn-cyan full-width" onClick={calculateNutrition}>Calculate</button>
        </div>

        <div className="black-box preview-box">
          <div className="preview-calories">{calculatedData ? calculatedData.tdee : "—"} kcal</div>
          <div className="preview-subtitle">Personalized target preview</div>
          <div className="preview-macros">
            <div className="preview-macro">
              <div className="preview-macro-label">Protein</div>
              <div className="preview-macro-value">{calculatedData ? calculatedData.protein : "—"} g</div>
            </div>
            <div className="preview-macro">
              <div className="preview-macro-label">Carbs</div>
              <div className="preview-macro-value">{calculatedData ? calculatedData.carbs : "—"} g</div>
            </div>
            <div className="preview-macro">
              <div className="preview-macro-label">Fat</div>
              <div className="preview-macro-value">{calculatedData ? calculatedData.fat : "—"} g</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const ResultsPage = () => (
  <div className="page app-container">
    <h1 className="page-title">Your Daily Targets</h1>

    {calculatedData && (
      <div className="results-flex">
        <div className="results-left black-box">
          <div className="results-header">
            🔥 {calculatedData.tdee} kcal per day
          </div>

          {/* ✅ Macros displayed as circles */}
          <div className="macro-circles">
            <div className="macro-circle-item">
              <div className="macro-circle protein">
                <span className="macro-circle-value">{calculatedData.protein}g</span>
              </div>
              <div className="macro-circle-label">Protein</div>
            </div>

            <div className="macro-circle-item">
              <div className="macro-circle carbs">
                <span className="macro-circle-value">{calculatedData.carbs}g</span>
              </div>
              <div className="macro-circle-label">Carbs</div>
            </div>

            <div className="macro-circle-item">
              <div className="macro-circle fat">
                <span className="macro-circle-value">{calculatedData.fat}g</span>
              </div>
              <div className="macro-circle-label">Fat</div>
            </div>
          </div>

          <div className="results-footer">
            Calories and macros personalized for you.
          </div>

          <button
            onClick={() => setCurrentPage('mealPlan')}
            className="btn-primary mt-2"
          >
            Generate Meal Plan
          </button>
        </div>

        {/* ✅ ACTUAL TRACK BOX COMPONENT (calls Flask backend) */}
        <TrackBox calculated={calculatedData} />
      </div>
    )}
  </div>
);



  const MealPlanPage = () => {
    const totalCalories = Object.values(currentMealPlan).reduce((sum, m) => sum + m.calories, 0);
    return (
      <div className="page">
        <h2 className="page-title">Today's Meal Plan</h2>
        <div className="meal-plan-grid">
          <div className="black-box">
            <div className="meal-plan-subtitle">Meals matched to your calorie and macro targets.</div>
            {Object.entries(currentMealPlan).map(([mealType, meal]) => (
              <div key={mealType} className="meal-item">
                <div className="meal-info">
                  <div className="meal-name">{mealType.charAt(0).toUpperCase() + mealType.slice(1)} — {meal.name}</div>
                  <div className="meal-stats">{meal.calories} kcal • Protein {meal.protein}g</div>
                </div>
                <button className="btn-cyan-small" onClick={() => swapMeal(mealType)}>Swap</button>
              </div>
            ))}
            <button className="btn-primary full-width mt-2" onClick={savePlan}>Save Plan</button>
          </div>

          <div className="black-box featured-meal">
            <div className="featured-meal-card">
              <div className="featured-meal-name">{currentMealPlan.lunch.name}</div>
              <div className="featured-meal-stats">{currentMealPlan.lunch.calories} kcal • Protein {currentMealPlan.lunch.protein}g</div>
              <div style={{ marginTop: 12, color: "#eee" }}>Total plan calories: {totalCalories} kcal</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const DashboardPage = () => (
    <div className="page">
      <h2 className="page-title">Dashboard</h2>
      <div className="dashboard-grid">
        <div className="black-box">
          <h3 className="section-title">Weekly Progress</h3>
          <div className="chart-placeholder">(Line chart placeholder)</div>
        </div>
        <div className="black-box">
          <h3 className="section-title">Recent Plans</h3>
          {savedPlans.length === 0 ? (
            <div className="empty-plans">No saved plans yet</div>
          ) : (
            savedPlans.slice(0, 3).map((plan, idx) => (
              <div key={idx} className="plan-item">
                {plan.date || "Recent Plan"} — {plan.macros?.tdee || plan.calories || "N/A"} kcal — Saved
              </div>
            ))
          )}
        </div>
      </div>

      <div className="dashboard-footer">
        <div className="dashboard-subtitle">Overview of progress and saved plans.</div>
        <button className="btn-cyan" onClick={() => setCurrentPage("profile")}>+ New Plan</button>
      </div>
    </div>
  );

  return (
  <div className="app-container">
    {/* Background Graphics (goes behind everything) */}
    <div className="app-background">
      <div className="app-background">
  <div className="blob pink"></div>
  <div className="blob cyan"></div>
  <div className="blob purple"></div>
</div>

    </div>

    {/* Main Pages */}
    {currentPage === "landing" && <LandingPage />}
    {currentPage === "profile" && <ProfilePage />}
    {currentPage === "results" && <ResultsPage />}
    {currentPage === "mealPlan" && <MealPlanPage />}
    {currentPage === "dashboard" && <DashboardPage />}

    {/* Home Button */}
    {currentPage !== "landing" && (
      <button className="home-btn" onClick={() => setCurrentPage("landing")}>
        🏠 Home
      </button>
    )}
  </div>
);

}

export default App;
