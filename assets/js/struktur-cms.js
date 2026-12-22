/* Hydrate "Ketua Umum dari Masa ke Masa" directly from CMS with instant localStorage cache */
(function () {
  const CACHE_KEY = "himasti_ketua_umum_cache_v1";

  function escHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
    }[m]));
  }

  function renderKetua(list) {
    const grid = document.getElementById("ketuaUmumGrid");
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = `<div class="col-12 text-center py-3 text-muted small">Belum ada data Ketua Umum.</div>`;
      return;
    }
    grid.innerHTML = list.map((k) => {
      const photo = k.url || "assets/img/himastilogo.png";
      const periode = k.subtitle || k.badge || "Periode";
      return `
        <div class="col-12 col-sm-6 col-md-4 col-lg-3">
          <div class="ketua-history-card h-100">
            <img src="${escHtml(photo)}" alt="${escHtml(k.title)}" class="ketua-history-photo" onerror="this.src='assets/img/himastilogo.png'" />
            <span class="ketua-periode-badge">${escHtml(periode)}</span>
            <h6 class="fw-bold mb-1">${escHtml(k.title)}</h6>
            ${k.description ? `<p class="small text-muted mb-0">${escHtml(k.description)}</p>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", async () => {
    // Sync mobile theme toggle with desktop toggle
    const desktopBtn = document.getElementById("themeToggle");
    const mobileBtn = document.getElementById("themeToggleMobile");
    if (desktopBtn && mobileBtn) {
      mobileBtn.addEventListener("click", () => desktopBtn.click());
      const syncIcon = () => {
        const theme = document.body.getAttribute("data-theme") || "light";
        mobileBtn.querySelector("i").className = theme === "dark" ? "fas fa-sun" : "fas fa-moon";
      };
      desktopBtn.addEventListener("click", () => setTimeout(syncIcon, 0));
      syncIcon();
    }

    // 1. Render instant cached real data if available (no placeholder flash)
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (Array.isArray(cached) && cached.length) {
        renderKetua(cached);
      }
    } catch {}

    // 2. Fetch fresh data from CMS in background & update cache
    if (typeof API_URL !== "string" || !API_URL.startsWith("http")) return;
    try {
      const res = await fetch(`${API_URL}?action=content&type=ketua_umum`);
      if (!res.ok) return;
      const json = await res.json();
      if (!json || !json.ok || !Array.isArray(json.data)) return;

      const list = json.data
        .filter((x) => String(x.status || "aktif").toLowerCase() === "aktif")
        .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

      localStorage.setItem(CACHE_KEY, JSON.stringify(list));
      renderKetua(list);
    } catch {}
  });
})();
