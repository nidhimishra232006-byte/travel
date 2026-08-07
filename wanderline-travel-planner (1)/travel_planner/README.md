# 🧭 Wanderline — Travel Planner Website

A modern, responsive travel planning website built with **Flask (Python)**, **HTML**, **CSS**, and **vanilla JavaScript**. Features a blue/green glassmorphism design, a working itinerary generator, and 9 fully connected pages.

## ✨ Features

- **Home** — hero with animated flight-path illustration, glass search card, popular destinations, packages, offers, testimonials
- **Destinations** — filterable/searchable destination grid (by continent + keyword)
- **Trip Planner** — pick destination, dates, budget, travelers → generates a real day-by-day sample itinerary via a Flask API endpoint (`/api/generate-itinerary`)
- **My Trips** — saved trips (stored client-side in `localStorage`) with remove/book actions
- **Booking** — booking form that posts to Flask and shows a confirmation flash message
- **About / Contact** — company story, values, and a working contact form
- **Login / Sign Up** — demo session-based auth (in-memory, not for production)
- **Dark mode** toggle (persisted via `localStorage`), scroll-reveal animations, live navbar search, responsive down to mobile

## 🗂️ Folder Structure

```
travel_planner/
├── app.py                     # Flask app: routes, itinerary logic, demo auth
├── requirements.txt
├── data/
│   ├── destinations.json      # Destination cards data
│   ├── packages.json          # Travel package deals
│   └── testimonials.json      # Customer reviews
├── static/
│   ├── css/
│   │   ├── style.css          # Design tokens, reset, navbar, footer, buttons
│   │   └── components.css     # Hero, cards, forms, trip planner, auth, etc.
│   ├── js/
│   │   ├── main.js            # Navbar, dark mode, scroll reveal, live search
│   │   ├── trip-planner.js    # Itinerary generator UI logic
│   │   └── my-trips.js        # Saved trips (localStorage) rendering
│   └── images/                # (destination photos are loaded from Unsplash URLs)
└── templates/
    ├── base.html               # Shared layout: navbar, footer, flash messages
    ├── index.html               # Home
    ├── destinations.html
    ├── trip_planner.html
    ├── my_trips.html
    ├── booking.html
    ├── about.html
    ├── contact.html
    ├── login.html
    └── signup.html
```

## 🚀 Getting Started

```bash
# 1. Create a virtual environment (recommended)
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run the app
python app.py

# 4. Open your browser at:
http://127.0.0.1:5000
```

## 🔐 Demo Login

```
Email:    demo@wanderline.com
Password: demo1234
```

Or just sign up for a new (in-memory) account on `/signup`.

## 🧠 How the Itinerary Generator Works

`app.py` contains a small rule-based engine (`generate_itinerary()`):
1. Calculates trip length from your selected dates.
2. Classifies the trip into a **budget / mid / luxury** tier based on spend-per-day.
3. Builds a day-by-day plan by sampling from curated activity pools per tier, plus a featured meal each day.

This runs fully offline (no external AI API required), so the demo works out of the box. You can swap this function for a real recommendation engine or LLM call later.

## 📝 Notes for Production Use

- Replace the in-memory `USERS` / `BOOKINGS` dictionaries in `app.py` with a real database (e.g. SQLAlchemy + PostgreSQL) and hash passwords (e.g. `werkzeug.security`).
- "My Trips" currently persists in the browser's `localStorage`; wire it to a per-user database table for real accounts.
- Destination photos are loaded from Unsplash/Pravatar URLs as placeholders — swap in your own licensed images for production.
- Set a real `app.secret_key` via an environment variable before deploying.

## 🎨 Design System

- **Colors:** deep ocean blue → teal → mint gradient, warm coral accent for CTAs
- **Type:** `Fraunces` (display) + `Plus Jakarta Sans` (body/UI), loaded from Google Fonts
- **Signature element:** animated dotted "flight path" connecting destination pins in the hero
- Built with CSS custom properties for easy theming (see `:root` in `static/css/style.css`), including a full dark-mode token override

Enjoy building on top of Wanderline! ✈️
