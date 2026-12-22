/* ============================================================
   HIMASTI Publikasi & Berita — 100% dikelola dari Admin CMS
   (Tanpa dependensi WordPress eksternal)
   ============================================================ */

function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  return (div.textContent || div.innerText || "").trim();
}

function escText(s) {
  return String(s ?? "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  }[m]));
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

let CMS_POST_CACHE = [];

function ensureReaderModal() {
  if (document.getElementById("postReaderModal")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div class="modal fade" id="postReaderModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div class="modal-content rounded-4 border-0 shadow-lg">
          <div class="modal-header">
            <div>
              <span class="badge badge-soft mb-1" id="prCategory">Berita</span>
              <h5 class="modal-title fw-bold mb-0" id="prTitle">Judul Publikasi</h5>
              <small class="text-muted" id="prMeta"></small>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
          </div>
          <div class="modal-body">
            <img id="prImage" src="" alt="" class="w-100 rounded-3 mb-3 d-none" style="max-height:360px;object-fit:cover;" />
            <div id="prContent" style="white-space:pre-line;line-height:1.8;"></div>
          </div>
          <div class="modal-footer">
            <a id="prExtLink" href="#" target="_blank" rel="noopener" class="btn btn-outline-primary d-none">Buka Tautan Sumber</a>
            <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Tutup</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap.firstElementChild);
}

function openPostReader(idx) {
  const p = CMS_POST_CACHE[idx];
  if (!p) return;
  ensureReaderModal();

  document.getElementById("prCategory").textContent = String(p.category || "berita").toUpperCase();
  document.getElementById("prTitle").textContent = p.title || "(Tanpa Judul)";
  document.getElementById("prMeta").textContent = `${formatDate(p.publishedAt)} • ${p.author || "HIMASTI"}`;

  const imgEl = document.getElementById("prImage");
  const isFallback = !p.imageUrl || p.imageUrl.includes("himastilogo.png");
  if (p.imageUrl && !isFallback) {
    imgEl.src = p.imageUrl;
    imgEl.style.objectFit = "cover";
    imgEl.style.background = "";
    imgEl.style.padding = "";
    imgEl.classList.remove("d-none");
  } else {
    imgEl.classList.add("d-none");
  }

  document.getElementById("prContent").textContent = p.content || p.excerpt || "Belum ada isi artikel.";

  const ext = document.getElementById("prExtLink");
  if (p.url && p.url !== "#" && p.url.startsWith("http")) {
    ext.href = p.url;
    ext.classList.remove("d-none");
  } else {
    ext.classList.add("d-none");
  }

  new bootstrap.Modal(document.getElementById("postReaderModal")).show();
}

function renderPosts(posts) {
  const grid = document.getElementById("wpGrid");
  if (!grid) return;
  CMS_POST_CACHE = posts;
  grid.innerHTML = "";

  posts.forEach((p, idx) => {
    const img = p.imageUrl || "assets/img/himastilogo.png";
    const isLogo = img.includes("himastilogo.png");
    const imgStyle = isLogo
      ? "height:180px;object-fit:contain;padding:20px;background:#f1f5f9;"
      : "height:180px;object-fit:cover;";
    const title = stripHtml(p.title) || "(Tanpa Judul)";
    const excerpt = stripHtml(p.excerpt || p.content || "");
    const shortExcerpt = excerpt.length > 130 ? excerpt.slice(0, 130) + "..." : excerpt;

    const col = document.createElement("div");
    col.className = "col-12 col-sm-6 col-lg-3";
    col.setAttribute("data-aos", "fade-up");
    col.setAttribute("data-aos-delay", String(50 * Math.min(idx, 6)));

    col.innerHTML = `
      <div class="wp-card h-100 shadow-sm rounded-4 overflow-hidden d-flex flex-column">
        <div class="wp-img-wrap position-relative">
          <img src="${escText(img)}" alt="${escText(title)}" class="w-100" style="${imgStyle}" onerror="this.src='assets/img/himastilogo.png';this.style.objectFit='contain';this.style.padding='20px';this.style.background='#f1f5f9';">
          <span class="wp-meta position-absolute top-0 end-0 m-2 px-2 py-1 bg-dark bg-opacity-75 text-white rounded small">
            ${escText(formatDate(p.publishedAt))} • ${escText(p.author || "HIMASTI")}
          </span>
        </div>
        <div class="pad flex-grow-1 d-flex flex-column">
          <h5 class="fw-bold mb-2 mt-1 text-primary fs-6">${escText(title)}</h5>
          <p class="wp-excerpt small flex-grow-1">${escText(shortExcerpt)}</p>
          <button type="button" class="wp-link mt-2 btn btn-outline-primary btn-sm rounded-pill align-self-start" data-read-idx="${idx}">
            Baca selengkapnya →
          </button>
        </div>
      </div>
    `;
    grid.appendChild(col);
  });

  grid.querySelectorAll("[data-read-idx]").forEach((btn) => {
    btn.addEventListener("click", () => openPostReader(Number(btn.dataset.readIdx)));
  });

  if (window.AOS) AOS.refresh();
}

async function loadWpCategory(category) {
  const status = document.getElementById("wpStatus");
  const grid = document.getElementById("wpGrid");
  if (!status || !grid) return;
  status.textContent = "Memuat publikasi dari Admin CMS...";

  try {
    const res = await fetch(`${API_URL}?action=posts&category=${encodeURIComponent(category)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json || !json.ok || !Array.isArray(json.data)) {
      throw new Error(json?.message || "Endpoint posts belum aktif.");
    }

    const rawPosts = json.data
      .filter((p) => String(p.status || "published").toLowerCase() === "published")
      .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));

    // Hapus duplikat berdasarkan URL atau Judul
    const seen = new Set();
    const posts = rawPosts.filter((p) => {
      const urlKey = String(p.url || "").trim().toLowerCase();
      const titleKey = stripHtml(p.title || "").toLowerCase();
      const key = (urlKey && urlKey !== "#") ? `url:${urlKey}` : `title:${titleKey}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (!posts.length) {
      status.textContent = `Belum ada publikasi pada kategori "${category}". Kelola & tambahkan melalui Admin CMS.`;
      grid.innerHTML = "";
      return;
    }

    status.textContent = `Menampilkan ${posts.length} publikasi kategori "${category}".`;
    renderPosts(posts);
  } catch (err) {
    status.textContent = `Belum dapat memuat publikasi CMS (${err.message}).`;
    grid.innerHTML = "";
  }
}

function activateWpCategory(category) {
  const tabs = document.querySelectorAll(".wp-tab");
  let found = false;
  tabs.forEach((btn) => {
    const match = btn.dataset.cat === category;
    btn.classList.toggle("active", match);
    if (match) found = true;
  });
  if (found) loadWpCategory(category);
  return found;
}

function initWpTabs() {
  const tabs = document.querySelectorAll(".wp-tab");
  if (!tabs.length) return;
  tabs.forEach((btn) => {
    btn.addEventListener("click", async () => {
      tabs.forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      await loadWpCategory(btn.dataset.cat);
    });
  });

  // Any menu link with data-open-cat switches tab smoothly
  document.querySelectorAll("[data-open-cat]").forEach((link) => {
    link.addEventListener("click", () => {
      const cat = link.dataset.openCat;
      if (cat) activateWpCategory(cat);
    });
  });

  // Support opening directly via ?cat=prestasi or #kegiatan-prestasi
  const params = new URLSearchParams(window.location.search);
  const initialCat = params.get("cat") || "berita";
  activateWpCategory(initialCat);
}

document.addEventListener("DOMContentLoaded", initWpTabs);
