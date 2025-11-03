from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3

app = Flask(__name__)
CORS(app)

# --- Helper functions ---
def calculate_tdee(data):
    weight = data.get('weight')
    height = data.get('height')
    age = data.get('age')
    gender = data.get('gender')
    activity = data.get('activity')
    goal = data.get('goal')

    # Mifflin-St Jeor Equation
    if gender == 'male':
        bmr = 10 * weight + 6.25 * height - 5 * age + 5
    else:
        bmr = 10 * weight + 6.25 * height - 5 * age - 161

    activity_factor = {
        'sedentary': 1.2,
        'light': 1.375,
        'moderate': 1.55,
        'active': 1.725,
        'very_active': 1.9
    }

    tdee = bmr * activity_factor.get(activity, 1.2)

    if goal == 'lose':
        tdee -= 500
    elif goal == 'gain':
        tdee += 300

    # Macronutrient breakdown
    protein = weight * 1.8  # grams
    fat = weight * 0.8      # grams
    carbs = (tdee - ((protein * 4) + (fat * 9))) / 4

    return {
        "tdee": round(tdee),
        "protein": round(protein),
        "carbs": round(carbs),
        "fat": round(fat)
    }

# --- Routes ---
@app.route("/api/calculate", methods=["POST"])
def calculate():
    data = request.get_json() or {}

    try:
        # Convert safely to floats
        data["weight"] = float(data.get("weight", 0))
        data["height"] = float(data.get("height", 0))
        data["age"] = float(data.get("age", 0))
        data["gender"] = data.get("gender", "male")
        data["activity"] = data.get("activity", "moderate")
        data["goal"] = data.get("goal", "maintain")

        # Guard against missing or zero values
        if data["weight"] <= 0 or data["height"] <= 0 or data["age"] <= 0:
            return jsonify({"error": "Invalid input values"}), 400

        results = calculate_tdee(data)
        return jsonify(results)
    except Exception as e:
        print("Error in /api/calculate:", e)
        return jsonify({"error": "Calculation failed"}), 500


@app.route("/api/save_plan", methods=["POST"])
def save_plan():
    data = request.get_json()
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    c.execute('CREATE TABLE IF NOT EXISTS plans (id INTEGER PRIMARY KEY AUTOINCREMENT, plan TEXT)')
    c.execute('INSERT INTO plans (plan) VALUES (?)', (str(data),))
    conn.commit()
    conn.close()
    return jsonify({"status": "Plan saved successfully"})

@app.route("/api/get_plans", methods=["GET"])
def get_plans():
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    c.execute('CREATE TABLE IF NOT EXISTS plans (id INTEGER PRIMARY KEY AUTOINCREMENT, plan TEXT)')
    plans = c.execute('SELECT plan FROM plans').fetchall()
    conn.close()
    return jsonify([p[0] for p in plans])

# --- New: Remaining intake calculation ---

@app.route("/api/remaining", methods=["POST"])
def remaining():
    data = request.get_json()

    # Extract total targets
    tdee = float(data.get("tdee", 0))
    protein = float(data.get("protein", 0))
    carbs = float(data.get("carbs", 0))
    fat = float(data.get("fat", 0))

    # Extract how much user already consumed
    calories_consumed = float(data.get("calories_consumed", 0))
    protein_consumed = float(data.get("protein_consumed", 0))
    carbs_consumed = float(data.get("carbs_consumed", 0))
    fat_consumed = float(data.get("fat_consumed", 0))

    total_meals = int(data.get("total_meals", 4))
    meals_taken = int(data.get("meals_taken", 0))
    remaining_meals = max(total_meals - meals_taken, 0)

    if total_meals <= 0:
        return jsonify({"error": "total_meals cannot be 0"}), 400

    # ✅ Subtract what user already consumed
    remaining_calories = max(0, tdee - calories_consumed)
    remaining_protein = max(0, protein - protein_consumed)
    remaining_carbs = max(0, carbs - carbs_consumed)
    remaining_fat = max(0, fat - fat_consumed)

    # ✅ Distribute remaining nutrients across meals left
    if remaining_meals > 0:
        per_meal = {
            "calories_per_meal": round(remaining_calories / remaining_meals, 1),
            "protein_per_meal": round(remaining_protein / remaining_meals, 1),
            "carbs_per_meal": round(remaining_carbs / remaining_meals, 1),
            "fat_per_meal": round(remaining_fat / remaining_meals, 1),
        }
    else:
        per_meal = {
            "calories_per_meal": 0,
            "protein_per_meal": 0,
            "carbs_per_meal": 0,
            "fat_per_meal": 0,
        }

    return jsonify({
        "remaining_calories": round(remaining_calories, 1),
        "remaining_protein": round(remaining_protein, 1),
        "remaining_carbs": round(remaining_carbs, 1),
        "remaining_fat": round(remaining_fat, 1),
        "meals_left": remaining_meals,
        **per_meal
    })



if __name__ == '__main__':
    app.run(host="127.0.0.1", port=5000, debug=True)
