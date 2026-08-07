/* =============================================================
   WANDERLINE — my-trips.js
   Reads trips saved from the Trip Planner (stored in localStorage
   under 'wanderline-trips') and renders them as a list. This is a
   client-only demo store; a production build would fetch these
   from a per-user database via the Flask backend instead.
   ============================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('tripsList');
  if (!list) return;
  renderTrips();

  function renderTrips() {
    const trips = JSON.parse(localStorage.getItem('wanderline-trips') || '[]');

    if (!trips.length) {
      list.innerHTML = `
        <div class="trip-empty reveal in-view">
          <div class="icon">🧳</div>
          <h3>No trips saved yet</h3>
          <p>Plan a trip and hit "Save this trip" to see it here.</p>
          <a href="/trip-planner" class="btn btn-teal" style="margin-top:20px;">Plan a Trip</a>
        </div>
      `;
      return;
    }

    list.innerHTML = trips.map((trip, index) => `
      <div class="trip-card reveal in-view">
        <div class="trip-icon">🌍</div>
        <div class="trip-card-body">
          <h4>${trip.destination}</h4>
          <span>${trip.start_date} → ${trip.end_date} · ${trip.days} days · ${trip.travelers} traveler${trip.travelers > 1 ? 's' : ''} · $${Number(trip.budget).toLocaleString()} budget</span>
        </div>
        <div class="trip-card-actions">
          <a href="/booking?destination=${encodeURIComponent(trip.destination)}" class="btn btn-outline btn-sm">Book</a>
          <button class="btn btn-ghost btn-sm" data-index="${index}" data-action="delete">Remove</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const trips = JSON.parse(localStorage.getItem('wanderline-trips') || '[]');
        trips.splice(Number(btn.dataset.index), 1);
        localStorage.setItem('wanderline-trips', JSON.stringify(trips));
        renderTrips();
      });
    });
  }
});
