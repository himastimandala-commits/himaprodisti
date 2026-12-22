function setActiveNav() {
  const links = document.querySelectorAll(".navbar-nav .nav-link");
  let found = false;
  links.forEach((link) => link.classList.remove("active"));
  for (const link of links) {
    const hash = link.getAttribute("href");
    if (hash && hash.startsWith("#")) {
      const section = document.querySelector(hash);
      if (section) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 80 && rect.bottom > 80) {
          link.classList.add("active");
          found = true;
          break;
        }
      }
    }
  }
  if (!found) links[0].classList.add("active");
}
window.addEventListener("scroll", setActiveNav, { passive: true });
document.querySelectorAll(".navbar-nav .nav-link").forEach((link) => {
  link.addEventListener("click", function () {
    document
      .querySelectorAll(".navbar-nav .nav-link")
      .forEach((l) => l.classList.remove("active"));
    this.classList.add("active");
  });
});
document.addEventListener("DOMContentLoaded", setActiveNav);

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// AOS
if (window.AOS) AOS.init({ once: true, duration: 800, offset: 60 });

// THEME
const themeToggle = document.getElementById("themeToggle");
const themeToggleMobile = document.getElementById("themeToggleMobile");

function setTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  const iconClass = theme === "light" ? "fas fa-moon" : "fas fa-sun";
  if (themeToggle?.querySelector("i")) {
    themeToggle.querySelector("i").className = iconClass;
  }
  if (themeToggleMobile?.querySelector("i")) {
    themeToggleMobile.querySelector("i").className = iconClass;
  }
  localStorage.setItem("theme", theme);
  if (window.AOS) AOS.refresh();
}

themeToggle?.addEventListener("click", () => {
  const current = document.body.getAttribute("data-theme") || "light";
  setTheme(current === "light" ? "dark" : "light");
});

themeToggleMobile?.addEventListener("click", () => {
  const current = document.body.getAttribute("data-theme") || "light";
  setTheme(current === "light" ? "dark" : "light");
});

const saved = localStorage.getItem("theme");
if (saved) setTheme(saved);

/* Legacy api() removed — now using global api() from assets/js/api.js (Google Apps Script) */

/* =========================
     COUNTER ANIMATION
     ========================= */
function animateTo(id, target) {
  const el = document.getElementById(id);
  if (!el) return;

  const end = Math.max(0, parseInt(target, 10) || 0);
  const start = parseInt((el.textContent || "0").replace(/\D/g, ""), 10) || 0;

  const duration = 900;
  const t0 = performance.now();

  function step(t) {
    const p = Math.min(1, (t - t0) / duration);
    const val = Math.floor(start + (end - start) * p);
    el.textContent = val.toLocaleString("id-ID");
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* =========================
     LOAD STATS (HIDUP)
     ========================= */
async function loadStats() {
  // Only fetch stats if the stat counter elements exist on this page
  if (!document.getElementById("statMembers")) return;
  if (typeof API_URL !== "string" || !API_URL.startsWith("http")) return;

  try {
    const r = await fetch(`${API_URL}?action=stats`);
    if (!r.ok) return;
    const res = await r.json();
    if (!res || !res.ok) return;
    const d = res.data || {};
    animateTo("statMembers", d.totalMembers || 0);
    animateTo("statAgenda", d.upcomingAgenda || 0);
    animateTo("statOfficers", d.totalOfficers || 0);
    animateTo("statAlumni", d.totalAlumni || 0);
    if (window.AOS) AOS.refresh();
  } catch {}
}

document.addEventListener("DOMContentLoaded", () => {
  loadStats();
});
