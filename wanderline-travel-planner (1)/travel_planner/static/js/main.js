/* =============================================================
   WANDERLINE — main.js
   Shared behaviour used on every page: mobile nav, dark mode,
   scroll-reveal animation, navbar live search, back-to-top button.
   ============================================================= */

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initDarkMode();
  initScrollReveal();
  initNavSearch();
  initBackToTop();
  initNewsletterForm();
});

/* ---------- Mobile hamburger menu ---------- */
function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (!hamburger || !mobileMenu) return;

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });

  // Close menu when a link is tapped
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
    });
  });
}

/* ---------- Dark mode toggle (persisted via localStorage) ---------- */
function initDarkMode() {
  const toggles = document.querySelectorAll('.dark-toggle');
  const stored = localStorage.getItem('wanderline-theme');

  if (stored === 'dark') {
    document.body.classList.add('dark-mode');
  }

  toggles.forEach(btn => {
    btn.addEventListener('click', () => {
      document.body.classList.toggle('dark-mode');
      const isDark = document.body.classList.contains('dark-mode');
      localStorage.setItem('wanderline-theme', isDark ? 'dark' : 'light');
    });
  });
}

/* ---------- Scroll-reveal animation using IntersectionObserver ---------- */
function initScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  items.forEach(item => observer.observe(item));
}

/* ---------- Navbar live destination search (calls Flask /api/search) ---------- */
function initNavSearch() {
  const input = document.getElementById('navSearchInput');
  const resultsBox = document.getElementById('navSearchResults');
  if (!input || !resultsBox) return;

  let debounceTimer;

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();

    if (!query) {
      resultsBox.classList.remove('show');
      resultsBox.innerHTML = '';
      return;
    }

    debounceTimer = setTimeout(() => runSearch(query), 250);
  });

  document.addEventListener('click', (e) => {
    if (!resultsBox.contains(e.target) && e.target !== input) {
      resultsBox.classList.remove('show');
    }
  });

  async function runSearch(query) {
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      renderResults(data);
    } catch (err) {
      console.error('Search failed:', err);
    }
  }

  function renderResults(items) {
    resultsBox.innerHTML = '';
    if (!items.length) {
      resultsBox.innerHTML = '<div class="no-results">No destinations found</div>';
    } else {
      items.forEach(dest => {
        const a = document.createElement('a');
        a.href = `/destinations?q=${encodeURIComponent(dest.name)}`;
        a.innerHTML = `<span>📍</span> <span>${dest.name}, ${dest.country}</span>`;
        resultsBox.appendChild(a);
      });
    }
    resultsBox.classList.add('show');
  }
}

/* ---------- Back to top button ---------- */
function initBackToTop() {
  const btn = document.getElementById('backToTop');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('show', window.scrollY > 480);
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ---------- Newsletter form (footer) — demo only, no backend call ---------- */
function initNewsletterForm() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input');
    if (input.value.trim()) {
      const btn = form.querySelector('button');
      const original = btn.textContent;
      btn.textContent = 'Subscribed ✓';
      input.value = '';
      setTimeout(() => (btn.textContent = original), 2200);
    }
  });
}

/* Auto-dismiss flash messages after a few seconds */
window.addEventListener('load', () => {
  document.querySelectorAll('.flash').forEach((el, i) => {
    setTimeout(() => {
      el.style.transition = 'opacity .4s ease, transform .4s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(40px)';
      setTimeout(() => el.remove(), 400);
    }, 4500 + i * 300);
  });
});
