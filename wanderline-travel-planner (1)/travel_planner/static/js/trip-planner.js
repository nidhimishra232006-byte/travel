/* =============================================================
   WANDERLINE — trip-planner.js
   Handles the Trip Planner form: sends destination/dates/budget/
   travelers to the Flask endpoint /api/generate-itinerary and
   renders the returned day-by-day itinerary. Users can then save
   the trip to "My Trips" (stored client-side in localStorage,
   since this demo has no per-user database).
   ============================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('plannerForm');
  if (!form) return;

  const travelersInput = document.getElementById('travelersCount');
  const decreaseBtn = document.getElementById('travelersDecrease');
  const increaseBtn = document.getElementById('travelersIncrease');
  const budgetRange = document.getElementById('budgetRange');
  const budgetValue = document.getElementById('budgetValue');
  const resultBox = document.getElementById('itineraryResult');
  const generateBtn = document.getElementById('generateBtn');

  // Default date fields to today / +5 days for convenience
  const startInput = document.getElementById('startDate');
  const endInput = document.getElementById('endDate');
  const today = new Date();
  const inFive = new Date();
  inFive.setDate(today.getDate() + 5);
  startInput.value = formatDate(today);
  endInput.value = formatDate(inFive);
  startInput.min = formatDate(today);

  startInput.addEventListener('change', () => {
    endInput.min = startInput.value;
  });

  // Travelers stepper
  increaseBtn.addEventListener('click', () => {
    travelersInput.value = Math.min(20, parseInt(travelersInput.value, 10) + 1);
  });
  decreaseBtn.addEventListener('click', () => {
    travelersInput.value = Math.max(1, parseInt(travelersInput.value, 10) - 1);
  });

  // Budget range live label
  budgetRange.addEventListener('input', () => {
    budgetValue.textContent = `$${Number(budgetRange.value).toLocaleString()}`;
  });
  budgetValue.textContent = `$${Number(budgetRange.value).toLocaleString()}`;

  let lastItinerary = null;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const destination = document.getElementById('destinationSelect').value;
    const startDate = startInput.value;
    const endDate = endInput.value;
    const budget = budgetRange.value;
    const travelers = travelersInput.value;

    if (!destination) {
      shake(document.getElementById('destinationSelect').closest('.input-wrap'));
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      alert('Your return date should be after your departure date.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/generate-itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination, start_date: startDate, end_date: endDate, budget, travelers }),
      });
      const data = await res.json();
      lastItinerary = { ...data, start_date: startDate, end_date: endDate, savedAt: Date.now() };
      renderItinerary(data);
    } catch (err) {
      resultBox.innerHTML = `<div class="itinerary-placeholder"><div class="icon">⚠️</div><p>Something went wrong generating your itinerary. Please try again.</p></div>`;
      console.error(err);
    } finally {
      setLoading(false);
    }
  });

  function setLoading(isLoading) {
    generateBtn.disabled = isLoading;
    generateBtn.innerHTML = isLoading
      ? '<span class="spinner"></span> Building your trip…'
      : '✨ Generate Itinerary';
  }

  function renderItinerary(data) {
    const tierLabel = { low: 'Budget-Friendly', mid: 'Comfort', high: 'Luxury' }[data.tier] || 'Balanced';

    let html = `
      <div class="itinerary-summary reveal in-view">
        <div class="summary-chip"><strong>${data.days}</strong><span>Days</span></div>
        <div class="summary-chip"><strong>${data.travelers}</strong><span>Travelers</span></div>
        <div class="summary-chip"><strong>$${data.per_person_per_day.toLocaleString()}</strong><span>Per Person / Day</span></div>
        <div class="summary-chip"><strong>${tierLabel}</strong><span>Trip Style</span></div>
      </div>
    `;

    data.itinerary.forEach(day => {
      html += `
        <div class="day-card reveal in-view">
          <div class="day-badge">D${day.day}</div>
          <div>
            <h4>${day.title}</h4>
            <div class="date">${day.date}</div>
            <ul>
              ${day.activities.map(a => `<li>${a}</li>`).join('')}
            </ul>
            <div class="meal">🍽️ ${day.meal}</div>
          </div>
        </div>
      `;
    });

    html += `
      <div style="display:flex; gap:12px; margin-top:24px; flex-wrap:wrap;">
        <button type="button" class="btn btn-teal" id="saveTripBtn">💾 Save this trip</button>
        <a href="/booking?destination=${encodeURIComponent(data.destination)}" class="btn btn-primary">Book This Trip →</a>
      </div>
    `;

    resultBox.innerHTML = html;
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });

    document.getElementById('saveTripBtn').addEventListener('click', saveTripToLocalStorage);
  }

  function saveTripToLocalStorage() {
    if (!lastItinerary) return;
    const trips = JSON.parse(localStorage.getItem('wanderline-trips') || '[]');
    trips.unshift(lastItinerary);
    localStorage.setItem('wanderline-trips', JSON.stringify(trips));

    const btn = document.getElementById('saveTripBtn');
    btn.textContent = '✓ Saved to My Trips';
    btn.disabled = true;
  }

  function shake(el) {
    if (!el) return;
    el.style.animation = 'none';
    // eslint-disable-next-line no-unused-expressions
    el.offsetHeight;
    el.style.animation = 'shakeField 0.4s';
  }

  function formatDate(d) {
    return d.toISOString().split('T')[0];
  }
});

// Shake keyframes injected once for validation feedback
const style = document.createElement('style');
style.textContent = `
@keyframes shakeField {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}`;
document.head.appendChild(style);
