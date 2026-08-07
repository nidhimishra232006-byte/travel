"""
Wanderline Travel Planner
==========================
A Flask backend that serves a multi-page travel planning website.

Notes for reviewers:
- User accounts, saved trips and bookings are demo-level only (in-memory /
  session based). There is no real database or payment processor wired up.
  Swap `USERS`, `BOOKINGS` for a real DB (SQLAlchemy, etc.) in production.
- Destination / package / testimonial content lives in /data as JSON so it
  is easy to edit without touching Python code.
"""

import json
import random
from datetime import datetime, timedelta
from pathlib import Path

from flask import (
    Flask, render_template, request, jsonify, redirect,
    url_for, session, flash
)

app = Flask(__name__)
app.secret_key = "wanderline-dev-secret-key"  # demo only, replace in production

DATA_DIR = Path(__file__).parent / "data"


# ---------------------------------------------------------------------------
# Helpers: load JSON "database" fixtures
# ---------------------------------------------------------------------------
def load_json(filename):
    with open(DATA_DIR / filename, encoding="utf-8") as f:
        return json.load(f)


def get_destinations():
    return load_json("destinations.json")


def get_packages():
    return load_json("packages.json")


def get_testimonials():
    return load_json("testimonials.json")


# In-memory "database" for the demo auth flow. Resets on server restart.
USERS = {
    # email: {name, password}
    "demo@wanderline.com": {"name": "Demo Traveler", "password": "demo1234"}
}

# In-memory bookings list for the demo booking flow.
BOOKINGS = []


# ---------------------------------------------------------------------------
# Itinerary generation engine
# ---------------------------------------------------------------------------
ACTIVITY_POOL = {
    "low": [
        "Free walking tour of the old town",
        "Local street-food market crawl",
        "Public beach / viewpoint visit",
        "Self-guided museum afternoon (free entry day)",
        "Sunset watching at a public lookout",
        "Explore the central market & try local snacks",
    ],
    "mid": [
        "Guided half-day city tour",
        "Boutique restaurant tasting dinner",
        "Bike or scooter rental exploration day",
        "Small-group day trip to a nearby landmark",
        "Cooking class with a local chef",
        "Boat ride or river cruise",
    ],
    "high": [
        "Private guided excursion with driver",
        "Fine-dining tasting menu experience",
        "Helicopter or scenic flight tour",
        "Spa & wellness retreat day",
        "Exclusive access tour of a historic site",
        "Private sunset yacht or catamaran cruise",
    ],
}

MEAL_POOL = [
    "Breakfast at a rooftop cafe with skyline views",
    "Brunch at a local favorite bakery",
    "Lunch at a family-run bistro",
    "Dinner featuring regional specialties",
    "Street-food tasting for lunch",
    "Farewell dinner at a highly-rated restaurant",
]


def budget_tier(budget, days):
    """Classify the trip into low / mid / high spend tier per day."""
    per_day = budget / max(days, 1)
    if per_day < 100:
        return "low"
    if per_day < 250:
        return "mid"
    return "high"


def generate_itinerary(destination_name, start_date, end_date, budget, travelers):
    """
    Build a simple day-by-day sample itinerary.
    This is a rule-based generator (no external AI call) so the demo works
    fully offline -- swap in a real recommendation engine later if desired.
    """
    try:
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")
        days = max((end - start).days, 1)
    except (ValueError, TypeError):
        start = datetime.today()
        days = 5

    tier = budget_tier(float(budget or 0), days)
    per_person_per_day = round(float(budget or 0) / max(days, 1) / max(int(travelers or 1), 1), 2)

    itinerary = []
    for i in range(days):
        day_date = start + timedelta(days=i)
        activities = random.sample(ACTIVITY_POOL[tier], k=min(2, len(ACTIVITY_POOL[tier])))
        meal = random.choice(MEAL_POOL)
        itinerary.append({
            "day": i + 1,
            "date": day_date.strftime("%a, %d %b %Y"),
            "title": f"Day {i + 1}: Discovering {destination_name}",
            "activities": activities,
            "meal": meal,
        })

    return {
        "destination": destination_name,
        "days": days,
        "tier": tier,
        "travelers": int(travelers or 1),
        "budget": float(budget or 0),
        "per_person_per_day": per_person_per_day,
        "itinerary": itinerary,
    }


# ---------------------------------------------------------------------------
# Page routes
# ---------------------------------------------------------------------------
@app.route("/")
def home():
    destinations = get_destinations()
    packages = get_packages()
    testimonials = get_testimonials()
    popular = sorted(destinations, key=lambda d: d["rating"], reverse=True)[:6]
    return render_template(
        "index.html",
        destinations=popular,
        packages=packages,
        testimonials=testimonials,
    )


@app.route("/destinations")
def destinations():
    all_destinations = get_destinations()
    continent = request.args.get("continent", "All")
    query = request.args.get("q", "").strip().lower()

    filtered = all_destinations
    if continent and continent != "All":
        filtered = [d for d in filtered if d["continent"] == continent]
    if query:
        filtered = [
            d for d in filtered
            if query in d["name"].lower() or query in d["country"].lower()
        ]

    continents = ["All"] + sorted({d["continent"] for d in all_destinations})
    return render_template(
        "destinations.html",
        destinations=filtered,
        continents=continents,
        active_continent=continent or "All",
        query=request.args.get("q", ""),
    )


@app.route("/trip-planner")
def trip_planner():
    destinations = get_destinations()
    return render_template("trip_planner.html", destinations=destinations)


@app.route("/api/generate-itinerary", methods=["POST"])
def api_generate_itinerary():
    """AJAX endpoint used by the Trip Planner page to build a sample itinerary."""
    payload = request.get_json(force=True, silent=True) or {}
    result = generate_itinerary(
        destination_name=payload.get("destination", "Your Destination"),
        start_date=payload.get("start_date"),
        end_date=payload.get("end_date"),
        budget=payload.get("budget"),
        travelers=payload.get("travelers"),
    )
    return jsonify(result)


@app.route("/my-trips")
def my_trips():
    # Saved trips are stored client-side (localStorage) via JS since this
    # demo has no persistent per-user database. See static/js/my-trips.js
    return render_template("my_trips.html")


@app.route("/booking", methods=["GET", "POST"])
def booking():
    destinations = get_destinations()
    if request.method == "POST":
        booking_data = {
            "name": request.form.get("full_name"),
            "email": request.form.get("email"),
            "destination": request.form.get("destination"),
            "checkin": request.form.get("checkin"),
            "checkout": request.form.get("checkout"),
            "guests": request.form.get("guests"),
            "package": request.form.get("package"),
        }
        BOOKINGS.append(booking_data)
        flash(f"Booking confirmed for {booking_data['destination']}! A confirmation email would be sent to {booking_data['email']}.", "success")
        return redirect(url_for("booking"))

    preselect = request.args.get("destination", "")
    return render_template("booking.html", destinations=destinations, preselect=preselect)


@app.route("/about")
def about():
    return render_template("about.html")


@app.route("/contact", methods=["GET", "POST"])
def contact():
    if request.method == "POST":
        name = request.form.get("name")
        flash(f"Thanks {name}! Your message has been received. Our team will reply within 24 hours.", "success")
        return redirect(url_for("contact"))
    return render_template("contact.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        user = USERS.get(email)
        if user and user["password"] == password:
            session["user_email"] = email
            session["user_name"] = user["name"]
            flash(f"Welcome back, {user['name']}!", "success")
            return redirect(url_for("home"))
        flash("Invalid email or password. Try demo@wanderline.com / demo1234", "error")
    return render_template("login.html")


@app.route("/signup", methods=["GET", "POST"])
def signup():
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if not name or not email or not password:
            flash("Please fill in all fields.", "error")
        elif email in USERS:
            flash("An account with this email already exists.", "error")
        else:
            USERS[email] = {"name": name, "password": password}
            session["user_email"] = email
            session["user_name"] = name
            flash(f"Account created! Welcome to Wanderline, {name}.", "success")
            return redirect(url_for("home"))
    return render_template("signup.html")


@app.route("/logout")
def logout():
    session.clear()
    flash("You have been logged out.", "success")
    return redirect(url_for("home"))


# ---------------------------------------------------------------------------
# Small JSON API used by the navbar live search
# ---------------------------------------------------------------------------
@app.route("/api/search")
def api_search():
    query = request.args.get("q", "").strip().lower()
    if not query:
        return jsonify([])
    results = [
        d for d in get_destinations()
        if query in d["name"].lower() or query in d["country"].lower()
    ][:6]
    return jsonify(results)


@app.context_processor
def inject_globals():
    """Make the logged-in user's name available to every template."""
    return {
        "current_user": session.get("user_name"),
        "current_year": datetime.now().year,
    }


if __name__ == "__main__":
    app.run(debug=True)
