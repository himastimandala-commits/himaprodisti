/* Shared mobile/tablet bottom navigation & scroll progress */
(function () {
  function initScrollProgress() {
    const bar = document.getElementById("scrollProgress");
    if (!bar) return;
    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      bar.style.width = pct + "%";
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function initMobileSheet() {
    const toggleBtn = document.getElementById("mobileMoreBtn");
    const sheet = document.getElementById("mobileMenuSheet");
    const backdrop = document.getElementById("mobileSheetBackdrop");
    if (!toggleBtn || !sheet || !backdrop) return;

    const closeSheet = () => {
      sheet.classList.remove("show");
      backdrop.classList.remove("show");
      toggleBtn.classList.remove("active");
      toggleBtn.setAttribute("aria-expanded", "false");
    };

    const openSheet = () => {
      sheet.classList.add("show");
      backdrop.classList.add("show");
      toggleBtn.classList.add("active");
      toggleBtn.setAttribute("aria-expanded", "true");
    };

    toggleBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (sheet.classList.contains("show")) closeSheet();
      else openSheet();
    });

    backdrop.addEventListener("click", closeSheet);

    sheet.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeSheet);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSheet();
    });
  }

  function initBottomNavScrollSpy() {
    const items = Array.from(
      document.querySelectorAll(".bottom-nav a.bottom-nav-item[href^='#']")
    );
    if (!items.length) return;

    const updateActive = () => {
      let activeItem = items[0];
      const y = window.scrollY + 140;
      items.forEach((item) => {
        const href = item.getAttribute("href");
        const sec = href && document.querySelector(href);
        if (sec && sec.offsetTop <= y) {
          activeItem = item;
        }
      });
      items.forEach((it) => it.classList.remove("active"));
      if (activeItem) activeItem.classList.add("active");
    };

    window.addEventListener("scroll", updateActive, { passive: true });
    updateActive();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initScrollProgress();
    initMobileSheet();
    initBottomNavScrollSpy();
  });
})();
