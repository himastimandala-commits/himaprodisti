/* ============================================================
   HIMASTI FULL ADMIN CMS CONTROLLER
   ============================================================ */
const CMS = {
  user: null,
  settings: [],
  content: [],
  posts: [],
  members: [],
  officers: [],
  alumni: [],
  agenda: [],
  users: [],
  editContentId: null,
  editPostId: null,
  modalEntity: null,
  modalEditId: null,
  modalInstance: null,
};

const SETTING_GROUPS = {
  brand: "Identitas Organisasi",
  hero: "Hero / Banner Utama",
  media: "Media, Logo & Video",
  about: "Tentang & Visi",
  contact: "Kontak & WhatsApp",
  social: "Media Sosial",
  cms: "Banner Database Anggota",
};

const MODAL_SCHEMAS = {
  member: {
    action: "members",
    title: "Anggota",
    fields: [
      { key: "nama", label: "Nama Lengkap", required: true, col: 6 },
      { key: "nim", label: "NIM", required: true, col: 6 },
      { key: "ttl", label: "TTL", col: 6, placeholder: "Jember, 12 Januari 2004" },
      { key: "angkatan", label: "Angkatan", col: 3, placeholder: "2024" },
      { key: "status", label: "Status", type: "select", options: ["aktif", "nonaktif"], col: 3 },
      { key: "divisi", label: "Divisi", col: 6, placeholder: "SDM / INFOKOM / LITBANG" },
      { key: "jabatan", label: "Jabatan", col: 6, placeholder: "Anggota / Kadiv" },
      { key: "kontak", label: "Kontak (WA/IG/Email)", col: 6 },
      { key: "fotoUrl", label: "URL Foto", col: 6 },
      { key: "alamat", label: "Alamat", type: "textarea", col: 12 },
    ],
  },
  officer: {
    action: "officers",
    title: "Pengurus",
    fields: [
      { key: "nama", label: "Nama Lengkap", required: true, col: 6 },
      { key: "nim", label: "NIM", col: 6 },
      { key: "divisi", label: "Divisi", required: true, col: 4, placeholder: "BPH / SDM / INFOKOM / LITBANG" },
      { key: "jabatan", label: "Jabatan", required: true, col: 4, placeholder: "Ketua / Sekretaris / Staff" },
      { key: "periode", label: "Periode", col: 4, placeholder: "2025/2026" },
      { key: "angkatan", label: "Angkatan", col: 3 },
      { key: "order", label: "Urutan Tampil", type: "number", col: 3 },
      { key: "status", label: "Status", type: "select", options: ["aktif", "nonaktif"], col: 6 },
      { key: "kontak", label: "No HP / Kontak", col: 6 },
      { key: "fotoUrl", label: "URL Foto", col: 6 },
    ],
  },
  ketua: {
    action: "content",
    title: "Ketua Umum",
    fields: [
      { key: "title", label: "Nama Ketua Umum", required: true, col: 6 },
      { key: "subtitle", label: "Periode", required: true, col: 6, placeholder: "Periode 2025 – 2026" },
      { key: "order", label: "Urutan", type: "number", col: 4, placeholder: "1" },
      { key: "status", label: "Status", type: "select", options: ["aktif", "nonaktif"], col: 4 },
      { key: "icon", label: "Icon", col: 4, placeholder: "fas fa-crown" },
      { key: "url", label: "Foto Ketua Umum", col: 12 },
      { key: "description", label: "Catatan / Keterangan", type: "textarea", col: 12 },
    ],
  },
  alumni: {
    action: "alumni",
    title: "Alumni",
    fields: [
      { key: "nama", label: "Nama Lengkap", required: true, col: 6 },
      { key: "nim", label: "NIM", col: 6 },
      { key: "angkatan", label: "Angkatan", col: 4 },
      { key: "tahunLulus", label: "Tahun Lulus", col: 4 },
      { key: "status", label: "Status", type: "select", options: ["aktif", "nonaktif"], col: 4 },
      { key: "pekerjaan", label: "Pekerjaan / Instansi", col: 6 },
      { key: "kontak", label: "Kontak", col: 6 },
      { key: "ttl", label: "TTL", col: 6 },
      { key: "fotoUrl", label: "URL Foto", col: 6 },
      { key: "alamat", label: "Alamat", type: "textarea", col: 12 },
    ],
  },
  agenda: {
    action: "agenda",
    title: "Agenda",
    fields: [
      { key: "judul", label: "Judul Agenda", required: true, col: 8 },
      { key: "status", label: "Status", type: "select", options: ["upcoming", "done"], col: 4 },
      { key: "tanggal", label: "Tanggal", type: "date", required: true, col: 4 },
      { key: "waktu", label: "Waktu", col: 4, placeholder: "09:00 WIB" },
      { key: "lokasi", label: "Lokasi", col: 4 },
      { key: "coverUrl", label: "URL Cover", col: 12 },
      { key: "deskripsi", label: "Deskripsi", type: "textarea", col: 12 },
    ],
  },
  user: {
    action: "users",
    title: "Pengguna Admin",
    fields: [
      { key: "username", label: "Username", required: true, col: 6 },
      { key: "password", label: "Password (kosongkan jika tidak ubah)", type: "password", col: 6 },
      { key: "nama", label: "Nama Tampilan", required: true, col: 6 },
      { key: "role", label: "Role", type: "select", options: ["admin", "operator"], col: 3 },
      { key: "status", label: "Status", type: "select", options: ["aktif", "nonaktif"], col: 3 },
      { key: "memberId", label: "Member ID (opsional, untuk KTA)", col: 12 },
    ],
  },
};

function notify(type, msg) {
  const el = document.getElementById("cmsToast");
  if (!el) return;
  el.className = `alert alert-${type} mb-3`;
  el.textContent = msg;
  el.classList.remove("d-none");
  clearTimeout(notify._t);
  notify._t = setTimeout(() => el.classList.add("d-none"), 4200);
}

function switchTab(tab) {
  document.querySelectorAll(".cms-tab-pane").forEach((p) => p.classList.remove("active"));
  document.getElementById(`tab-${tab}`)?.classList.add("active");

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });

  // Close mobile sheet if open
  document.getElementById("mobileMenuSheet")?.classList.remove("show");
  document.getElementById("mobileSheetBackdrop")?.classList.remove("show");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function badge(val) {
  const v = String(val || "").toLowerCase();
  if (["aktif", "published", "upcoming", "admin"].includes(v)) {
    return `<span class="badge text-bg-success">${esc(val)}</span>`;
  }
  if (["done"].includes(v)) return `<span class="badge text-bg-primary">${esc(val)}</span>`;
  return `<span class="badge text-bg-secondary">${esc(val || "-")}</span>`;
}

// ============================================================
// IMAGE UPLOAD HELPER (Google Drive via Apps Script)
// ============================================================
function compressImageToDataUrl(file, maxSize = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve({ dataUrl: canvas.toDataURL(mime, quality), mimeType: mime });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadPhotoToDrive(file, targetInput) {
  if (!file || !targetInput) return;
  notify("info", `Mengunggah foto "${file.name}" ke Google Drive...`);
  try {
    const { dataUrl, mimeType } = await compressImageToDataUrl(file);
    const res = await api("upload", {
      filename: file.name,
      mimeType,
      data: dataUrl,
    }, "POST");

    if (!res.ok) {
      notify("danger", res.message || "Gagal upload. Pastikan Code.gs terbaru sudah di-deploy ulang (New version).");
      return;
    }
    const url = res.data?.url || res.data?.viewUrl || "";
    targetInput.value = url;
    notify("success", "Foto berhasil diunggah & URL otomatis terisi! Klik Simpan untuk menyimpan perubahan.");
  } catch (err) {
    notify("danger", err.message || "Upload foto gagal.");
  }
}

function bindUploadInputs(root = document) {
  root.querySelectorAll("input[type='file'][data-upload-target]").forEach((inp) => {
    if (inp.dataset.bound === "1") return;
    inp.dataset.bound = "1";
    inp.addEventListener("change", () => {
      const file = inp.files && inp.files[0];
      const targetId = inp.dataset.uploadTarget;
      const target = document.getElementById(targetId) || root.querySelector(`[name="${targetId}"]`);
      if (file && target) uploadPhotoToDrive(file, target);
      inp.value = "";
    });
  });
}

// ============================================================
// RENDERERS
// ============================================================
function renderSettings() {
  const form = document.getElementById("formSettings");
  if (!form) return;

  const grouped = {};
  CMS.settings.forEach((s) => {
    const g = s.group || "general";
    if (!grouped[g]) grouped[g] = [];
    grouped[g].push(s);
  });

  if (!CMS.settings.length) {
    form.innerHTML = `<div class="alert alert-warning mb-0">Belum ada data pengaturan. Jalankan fungsi <code>setupDatabase()</code> di Google Apps Script terlebih dahulu.</div>`;
    return;
  }

  form.innerHTML = Object.keys(grouped).map((g) => {
    const title = SETTING_GROUPS[g] || g.toUpperCase();
    const fields = grouped[g].map((s) => {
      const isLong = String(s.value || "").length > 90 || ["about_profile", "about_vision", "hero_desc", "contact_address", "db_banner_desc"].includes(s.key);
      const isImage = /logo_url|mascot_url|foto|image|cover/i.test(s.key);
      const fieldId = `setting_${s.key}`;
      return `
        <div class="col-md-${isLong ? "12" : "6"} mb-2">
          <label class="form-label small fw-semibold mb-1">${esc(s.label || s.key)} <code class="text-muted fw-normal">${esc(s.key)}</code></label>
          ${isLong
            ? `<textarea id="${esc(fieldId)}" class="form-control" rows="2" data-setting-key="${esc(s.key)}" data-setting-group="${esc(g)}" data-setting-label="${esc(s.label || s.key)}">${esc(s.value)}</textarea>`
            : isImage
              ? `<div class="input-group">
                   <input id="${esc(fieldId)}" class="form-control" value="${esc(s.value)}" data-setting-key="${esc(s.key)}" data-setting-group="${esc(g)}" data-setting-label="${esc(s.label || s.key)}" />
                   <label class="btn btn-outline-primary mb-0" title="Upload gambar ke Google Drive">
                     <i class="fas fa-upload"></i>
                     <input type="file" accept="image/*" hidden data-upload-target="${esc(fieldId)}" />
                   </label>
                 </div>`
              : `<input id="${esc(fieldId)}" class="form-control" value="${esc(s.value)}" data-setting-key="${esc(s.key)}" data-setting-group="${esc(g)}" data-setting-label="${esc(s.label || s.key)}" />`
          }
        </div>
      `;
    }).join("");
    return `<div class="settings-group-title">${esc(title)}</div><div class="row g-2">${fields}</div>`;
  }).join("");
  bindUploadInputs(form);
}

function renderContent() {
  const filter = document.getElementById("filterContentType").value;
  const rows = CMS.content
    .filter((x) => !filter || x.type === filter)
    .sort((a, b) => String(a.type).localeCompare(String(b.type)) || Number(a.order || 0) - Number(b.order || 0));

  document.getElementById("tbodyContent").innerHTML = rows.map((c) => `
    <tr>
      <td><span class="badge badge-soft">${esc(c.type)}</span></td>
      <td>
        <div class="fw-semibold"><i class="${esc(c.icon || "fas fa-circle")} text-primary me-1"></i> ${esc(c.title)}</div>
        ${c.subtitle ? `<div class="small text-primary">${esc(c.subtitle)}</div>` : ""}
        ${c.description ? `<div class="small text-muted line-clamp-2">${esc(c.description)}</div>` : ""}
      </td>
      <td>${esc(c.order)}</td>
      <td>${badge(c.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-content="${esc(c.id)}"><i class="fas fa-pen"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-del-content="${esc(c.id)}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="text-center text-muted py-3">Belum ada konten.</td></tr>`;

  document.querySelectorAll("[data-edit-content]").forEach((b) => b.addEventListener("click", () => startEditContent(b.dataset.editContent)));
  document.querySelectorAll("[data-del-content]").forEach((b) => b.addEventListener("click", () => deleteItem("content", b.dataset.delContent)));
}

function renderPosts() {
  const cat = document.getElementById("filterPostCat").value;
  const rows = CMS.posts.filter((p) => !cat || String(p.category).toLowerCase() === cat);

  document.getElementById("tbodyPosts").innerHTML = rows.map((p) => `
    <tr>
      <td>
        <div class="fw-semibold">${esc(p.title)}</div>
        <div class="small text-muted">${esc(String(p.publishedAt || "").slice(0, 10))} • ${esc(p.author || "HIMASTI")}</div>
      </td>
      <td><span class="badge badge-soft">${esc(p.category)}</span></td>
      <td>${badge(p.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-post="${esc(p.id)}"><i class="fas fa-pen"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-del-post="${esc(p.id)}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="4" class="text-center text-muted py-3">Belum ada publikasi.</td></tr>`;

  document.querySelectorAll("[data-edit-post]").forEach((b) => b.addEventListener("click", () => startEditPost(b.dataset.editPost)));
  document.querySelectorAll("[data-del-post]").forEach((b) => b.addEventListener("click", () => deleteItem("posts", b.dataset.delPost)));
}

function renderMembers() {
  const q = (document.getElementById("searchMembers")?.value || "").trim().toLowerCase();
  const rows = CMS.members.filter((m) => !q || JSON.stringify(m).toLowerCase().includes(q));
  document.getElementById("tbodyMembers").innerHTML = rows.map((m) => `
    <tr>
      <td><img class="avatar" src="${esc(m.fotoUrl || "assets/img/himastilogo.png")}" alt="" /></td>
      <td><div class="fw-semibold">${esc(m.nama)}</div><div class="small text-muted">NIM: ${esc(m.nim || "-")} • HP: ${esc(m.kontak || "-")}</div><div class="small text-muted line-clamp-2">${esc(m.alamat || "-")}</div></td>
      <td>${esc(m.angkatan || "-")}</td>
      <td><div class="fw-semibold small">${esc(m.divisi || "-")}</div><div class="small text-muted">${esc(m.jabatan || "-")}</div></td>
      <td>${badge(m.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-modal="member:${esc(m.id)}"><i class="fas fa-pen"></i></button>
        ${isAdmin() ? `<button class="btn btn-sm btn-outline-danger" data-del-modal="members:${esc(m.id)}"><i class="fas fa-trash"></i></button>` : ""}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="text-center text-muted py-3">Belum ada data anggota.</td></tr>`;
  bindModalButtons();
}

function renderKetua() {
  const tbody = document.getElementById("tbodyKetua");
  if (!tbody) return;
  const rows = CMS.content
    .filter((c) => c.type === "ketua_umum")
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  tbody.innerHTML = rows.map((k) => `
    <tr>
      <td><img class="avatar" src="${esc(k.url || "assets/img/himastilogo.png")}" alt="" /></td>
      <td><div class="fw-semibold">${esc(k.title)}</div><div class="small text-muted line-clamp-2">${esc(k.description || "")}</div></td>
      <td><span class="badge badge-soft">${esc(k.subtitle || "-")}</span></td>
      <td>${esc(k.order || "-")}</td>
      <td>${badge(k.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-modal="ketua:${esc(k.id)}"><i class="fas fa-pen"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-del-modal="content:${esc(k.id)}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="text-center text-muted py-3">Belum ada data Ketua Umum. Klik <b>Tambah Ketua Umum</b> atau impor di Ringkasan.</td></tr>`;
  bindModalButtons();
}

function renderOfficers() {
  document.getElementById("tbodyOfficers").innerHTML = CMS.officers.map((o) => `
    <tr>
      <td><img class="avatar" src="${esc(o.fotoUrl || "assets/img/himastilogo.png")}" alt="" /></td>
      <td><div class="fw-semibold">${esc(o.nama)}</div><div class="small text-muted">${esc(o.nim || "-")}</div></td>
      <td><div class="fw-semibold small">${esc(o.divisi)}</div><div class="small text-muted">${esc(o.jabatan)}</div></td>
      <td>${esc(o.periode || "-")}</td>
      <td>${badge(o.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-modal="officer:${esc(o.id)}"><i class="fas fa-pen"></i></button>
        ${isAdmin() ? `<button class="btn btn-sm btn-outline-danger" data-del-modal="officers:${esc(o.id)}"><i class="fas fa-trash"></i></button>` : ""}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="text-center text-muted py-3">Belum ada data pengurus.</td></tr>`;
  bindModalButtons();
}

function renderAlumni() {
  document.getElementById("tbodyAlumni").innerHTML = CMS.alumni.map((a) => `
    <tr>
      <td><img class="avatar" src="${esc(a.fotoUrl || "assets/img/himastilogo.png")}" alt="" /></td>
      <td><div class="fw-semibold">${esc(a.nama)}</div><div class="small text-muted">${esc(a.pekerjaan || a.kontak || "-")}</div></td>
      <td>${esc(a.angkatan || "-")} / ${esc(a.tahunLulus || "-")}</td>
      <td>${badge(a.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-modal="alumni:${esc(a.id)}"><i class="fas fa-pen"></i></button>
        ${isAdmin() ? `<button class="btn btn-sm btn-outline-danger" data-del-modal="alumni:${esc(a.id)}"><i class="fas fa-trash"></i></button>` : ""}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="text-center text-muted py-3">Belum ada data alumni.</td></tr>`;
  bindModalButtons();
}

function renderAgenda() {
  document.getElementById("tbodyAgenda").innerHTML = CMS.agenda.map((e) => `
    <tr>
      <td><div class="fw-semibold">${esc(e.judul)}</div><div class="small text-muted line-clamp-2">${esc(e.deskripsi || "")}</div></td>
      <td class="small">${esc(String(e.tanggal || "").slice(0, 10))}<br><span class="text-muted">${esc(e.waktu || "")}</span></td>
      <td class="small">${esc(e.lokasi || "-")}</td>
      <td>${badge(e.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-modal="agenda:${esc(e.id)}"><i class="fas fa-pen"></i></button>
        ${isAdmin() ? `<button class="btn btn-sm btn-outline-danger" data-del-modal="agenda:${esc(e.id)}"><i class="fas fa-trash"></i></button>` : ""}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="text-center text-muted py-3">Belum ada agenda.</td></tr>`;
  bindModalButtons();
}

function renderUsers() {
  document.getElementById("tbodyUsers").innerHTML = CMS.users.map((u) => `
    <tr>
      <td class="fw-semibold">${esc(u.username)}</td>
      <td>${esc(u.nama)}</td>
      <td>${badge(u.role)}</td>
      <td>${badge(u.status)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-secondary" data-edit-modal="user:${esc(u.id)}"><i class="fas fa-pen"></i></button>
        <button class="btn btn-sm btn-outline-danger" data-del-modal="users:${esc(u.id)}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="text-center text-muted py-3">Tidak ada data pengguna (khusus role Admin).</td></tr>`;
  bindModalButtons();
}

function updateKPIs() {
  document.getElementById("kpiMembers").textContent = CMS.members.length;
  document.getElementById("kpiOfficers").textContent = CMS.officers.length;
  document.getElementById("kpiPosts").textContent = CMS.posts.length;
  document.getElementById("kpiAgenda").textContent = CMS.agenda.filter((a) => String(a.status).toLowerCase() === "upcoming").length;
}

// ============================================================
// DATA LOADING
// ============================================================
async function loadAll() {
  notify("info", "Menyinkronkan seluruh data CMS...");
  const [rSet, rCnt, rPst, rMem, rOff, rAlu, rAgd, rUsr] = await Promise.all([
    api("settings", {}, "GET"),
    api("content", {}, "GET"),
    api("posts", {}, "GET"),
    api("members", {}, "GET"),
    api("officers", {}, "GET"),
    api("alumni", {}, "GET"),
    api("agenda", {}, "GET"),
    isAdmin() ? api("users", {}, "GET") : Promise.resolve({ ok: true, data: [] }),
  ]);

  CMS.settings = rSet.ok ? (rSet.data || []) : [];
  CMS.content = rCnt.ok ? (rCnt.data || []) : [];
  CMS.posts = rPst.ok ? (rPst.data || []) : [];
  CMS.members = rMem.ok ? (rMem.data || []).slice().reverse() : [];
  CMS.officers = rOff.ok ? (rOff.data || []) : [];
  CMS.alumni = rAlu.ok ? (rAlu.data || []).slice().reverse() : [];
  CMS.agenda = rAgd.ok ? (rAgd.data || []) : [];
  CMS.users = rUsr.ok ? (rUsr.data || []) : [];

  renderSettings();
  renderContent();
  renderPosts();
  renderMembers();
  renderOfficers();
  renderKetua();
  renderAlumni();
  renderAgenda();
  renderUsers();
  updateKPIs();

  const infoEl = document.getElementById("backendInfo");
  if (rSet.ok) {
    infoEl.innerHTML = `<span class="badge text-bg-success me-1">Terhubung</span> Backend CMS Apps Script siap digunakan.`;
    notify("success", "Seluruh data CMS berhasil dimuat.");
  } else {
    infoEl.innerHTML = `<span class="badge text-bg-warning me-1">Perlu Update Script</span> Endpoint belum mendukung aksi <code>settings</code>. Deploy <code>apps-script/Code.gs</code> terbaru agar seluruh fitur CMS aktif.`;
    notify("warning", "Sebagian endpoint CMS belum tersedia di Apps Script lama. Lihat apps-script/README-SETUP.md.");
  }
}

// ============================================================
// SAVE / DELETE ACTIONS
// ============================================================
async function saveSettings() {
  const inputs = Array.from(document.querySelectorAll("[data-setting-key]"));
  const items = inputs.map((el) => ({
    key: el.dataset.settingKey,
    value: el.value,
    group: el.dataset.settingGroup,
    label: el.dataset.settingLabel,
  }));
  notify("info", "Menyimpan pengaturan situs...");
  const res = await api("settings", { items: JSON.stringify(items) }, "POST", "&_method=SAVE");
  if (!res.ok) return notify("danger", res.message || "Gagal menyimpan pengaturan.");
  notify("success", "Pengaturan situs berhasil disimpan!");
  await loadAll();
}

function resetContentForm() {
  CMS.editContentId = null;
  document.getElementById("contentFormTitle").textContent = "Tambah Konten";
  document.getElementById("contentMode").textContent = "CREATE";
  document.getElementById("formContent").reset();
  document.getElementById("cnt_order").value = 1;
}

function startEditContent(id) {
  const item = CMS.content.find((c) => String(c.id) === String(id));
  if (!item) return;
  CMS.editContentId = id;
  document.getElementById("contentFormTitle").textContent = "Edit Konten";
  document.getElementById("contentMode").textContent = "UPDATE";
  document.getElementById("cnt_type").value = item.type || "divisi";
  document.getElementById("cnt_title").value = item.title || "";
  document.getElementById("cnt_subtitle").value = item.subtitle || "";
  document.getElementById("cnt_description").value = item.description || "";
  document.getElementById("cnt_icon").value = item.icon || "";
  if (document.getElementById("cnt_url")) document.getElementById("cnt_url").value = item.url || "";
  document.getElementById("cnt_order").value = item.order || 1;
  document.getElementById("cnt_status").value = item.status || "aktif";
}

async function submitContent(e) {
  e.preventDefault();
  const payload = {
    type: document.getElementById("cnt_type").value,
    title: document.getElementById("cnt_title").value.trim(),
    subtitle: document.getElementById("cnt_subtitle").value.trim(),
    description: document.getElementById("cnt_description").value.trim(),
    icon: document.getElementById("cnt_icon").value.trim(),
    url: (document.getElementById("cnt_url")?.value || "").trim(),
    order: document.getElementById("cnt_order").value || 1,
    status: document.getElementById("cnt_status").value,
  };
  const res = CMS.editContentId
    ? await api("content", { id: CMS.editContentId, ...payload }, "POST", "&_method=UPDATE")
    : await api("content", payload, "POST", "&_method=CREATE");
  if (!res.ok) return notify("danger", res.message || "Gagal menyimpan konten.");
  notify("success", res.message || "Konten tersimpan.");
  resetContentForm();
  await loadAll();
}

function resetPostForm() {
  CMS.editPostId = null;
  document.getElementById("postFormTitle").textContent = "Tambah Publikasi";
  document.getElementById("postMode").textContent = "CREATE";
  document.getElementById("formPost").reset();
  document.getElementById("pst_publishedAt").value = new Date().toISOString().slice(0, 10);
}

function startEditPost(id) {
  const p = CMS.posts.find((x) => String(x.id) === String(id));
  if (!p) return;
  CMS.editPostId = id;
  document.getElementById("postFormTitle").textContent = "Edit Publikasi";
  document.getElementById("postMode").textContent = "UPDATE";
  document.getElementById("pst_title").value = p.title || "";
  document.getElementById("pst_category").value = p.category || "berita";
  document.getElementById("pst_status").value = p.status || "published";
  document.getElementById("pst_publishedAt").value = String(p.publishedAt || "").slice(0, 10);
  document.getElementById("pst_author").value = p.author || "";
  document.getElementById("pst_excerpt").value = p.excerpt || "";
  document.getElementById("pst_content").value = p.content || "";
  document.getElementById("pst_imageUrl").value = p.imageUrl || "";
  document.getElementById("pst_url").value = p.url || "";
}

async function submitPost(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById("pst_title").value.trim(),
    category: document.getElementById("pst_category").value,
    status: document.getElementById("pst_status").value,
    publishedAt: document.getElementById("pst_publishedAt").value || new Date().toISOString().slice(0, 10),
    author: document.getElementById("pst_author").value.trim() || "HIMASTI",
    excerpt: document.getElementById("pst_excerpt").value.trim(),
    content: document.getElementById("pst_content").value.trim(),
    imageUrl: document.getElementById("pst_imageUrl").value.trim(),
    url: document.getElementById("pst_url").value.trim(),
  };
  const res = CMS.editPostId
    ? await api("posts", { id: CMS.editPostId, ...payload }, "POST", "&_method=UPDATE")
    : await api("posts", payload, "POST", "&_method=CREATE");
  if (!res.ok) return notify("danger", res.message || "Gagal menyimpan publikasi.");
  notify("success", res.message || "Publikasi tersimpan.");
  resetPostForm();
  await loadAll();
}

async function deleteItem(action, id) {
  if (!confirm("Yakin ingin menghapus data ini?")) return;
  const res = await api(action, { id }, "POST", "&_method=DELETE");
  if (!res.ok) return notify("danger", res.message || "Gagal menghapus data.");
  notify("success", "Data berhasil dihapus.");
  await loadAll();
}

const DEFAULT_STRUKTUR_OFFICERS = [
  { nama: "Muhamat Abdul Rohim, S.Kom., M.Si.", nim: "", divisi: "PEMBINA", jabatan: "Dosen Pembina", periode: "2025/2026", angkatan: "", fotoUrl: "assets/img/rohim.jpeg", order: 1 },
  { nama: "MOHAMMAD ZULFAN SYAFIQI", nim: "23060022", divisi: "BPH", jabatan: "Ketua Umum", periode: "2025/2026", angkatan: "2023", fotoUrl: "assets/img/zulfan.jpeg", order: 2 },
  { nama: "Tiara Maharani", nim: "24060054", divisi: "BPH", jabatan: "Sekretaris Umum", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/tiara.jpeg", order: 3 },
  { nama: "Naila Zulfa Armelia", nim: "24060005", divisi: "BPH", jabatan: "Bendahara", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/naila.jpeg", order: 4 },
  { nama: "Pritha Widya Anggita", nim: "24060039", divisi: "SDM", jabatan: "Kabid SDM", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/anggi.jpeg", order: 5 },
  { nama: "Salsa Ramadhani", nim: "24060002", divisi: "SDM", jabatan: "Koordinator Rekrutmen", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/salsa.jpeg", order: 6 },
  { nama: "Alvius Jonathan Denis K.", nim: "24060013", divisi: "SDM", jabatan: "Administrasi SDM", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/captain.jpeg", order: 7 },
  { nama: "Hanif Dhiya'ulhaq", nim: "24060038", divisi: "SDM", jabatan: "Pengembangan SDM", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/hanif.jpeg", order: 8 },
  { nama: "Moh. Irfandi", nim: "24060058", divisi: "INFOKOM", jabatan: "Kabid INFOKOM", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/irfandi.png", order: 9 },
  { nama: "Jane Gwenogia Jandoko", nim: "24060017", divisi: "INFOKOM", jabatan: "Website & Media Sosial", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/jane.jpeg", order: 10 },
  { nama: "Adhityanes Hizkia A. W.", nim: "24060010", divisi: "INFOKOM", jabatan: "Desain & Multimedia", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/24060010.jpg", order: 11 },
  { nama: "Putri Ayu", nim: "24060034", divisi: "INFOKOM", jabatan: "Publikasi & Dokumentasi", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/putri.jpeg", order: 12 },
  { nama: "Nabila Ainnur Rohmah", nim: "24060015", divisi: "LITBANG", jabatan: "Kabid LITBANG", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/nabila.jpeg", order: 13 },
  { nama: "Abdis Shahid Al Amin", nim: "24060011", divisi: "LITBANG", jabatan: "Riset & Publikasi", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/abdis.jpeg", order: 14 },
  { nama: "Reyhan Catur Abdillah", nim: "24060033", divisi: "LITBANG", jabatan: "Data & Analisis", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/rehan.jpeg", order: 15 },
  { nama: "Audrey Kayla Firdaus A.H.", nim: "24060000", divisi: "LITBANG", jabatan: "Anggota LITBANG", periode: "2025/2026", angkatan: "2024", fotoUrl: "assets/img/audrey.jpeg", order: 16 },
];

async function importStrukturToCms() {
  if (!confirm("Impor seluruh 16 pengurus HIMASTI & template Ketua Umum dari Masa ke Masa ke Google Sheets? Data yang sudah ada tidak akan diduplikasi.")) return;
  notify("info", "Mengimpor struktur kepengurusan & Ketua Umum ke CMS...");

  let importedOfficers = 0;
  let importedKetua = 0;

  try {
    const existingNames = new Set(CMS.officers.map((o) => String(o.nama || "").trim().toLowerCase()));

    for (const o of DEFAULT_STRUKTUR_OFFICERS) {
      if (existingNames.has(o.nama.toLowerCase())) continue;
      const res = await api("officers", {
        ...o,
        kontak: "",
        status: "aktif",
      }, "POST", "&_method=CREATE");

      if (res.ok) {
        importedOfficers++;
        existingNames.add(o.nama.toLowerCase());
      }
    }

    // Seed Ketua Umum dari Masa ke Masa jika belum ada
    const hasKetua = CMS.content.some((c) => c.type === "ketua_umum");
    if (!hasKetua) {
      const ketuaList = [
        { title: "Ketua Umum Pertama", subtitle: "Periode 2022 – 2023", url: "assets/img/himastilogo.png", order: 1 },
        { title: "Ketua Umum Kedua", subtitle: "Periode 2023 – 2024", url: "assets/img/himastilogo.png", order: 2 },
        { title: "Ketua Umum Ketiga", subtitle: "Periode 2024 – 2025", url: "assets/img/himastilogo.png", order: 3 },
        { title: "MOHAMMAD ZULFAN SYAFIQI", subtitle: "Periode 2025 – 2026", url: "assets/img/zulfan.jpeg", order: 4 },
      ];
      for (const k of ketuaList) {
        const res = await api("content", {
          type: "ketua_umum",
          title: k.title,
          subtitle: k.subtitle,
          description: "Klik Edit di Admin CMS untuk mengisi nama lengkap & upload foto.",
          icon: "fas fa-crown",
          url: k.url,
          order: k.order,
          status: "aktif",
        }, "POST", "&_method=CREATE");
        if (res.ok) importedKetua++;
      }
    }

    notify("success", `Impor selesai! ${importedOfficers} pengurus & ${importedKetua} data Ketua Umum ditambahkan ke CMS.`);
    await loadAll();
  } catch (err) {
    notify("danger", `Gagal mengimpor struktur: ${err.message}`);
  }
}

async function dedupePosts() {
  if (!CMS.posts.length) return notify("info", "Tidak ada publikasi untuk diperiksa.");
  const seen = new Set();
  const toDelete = [];

  CMS.posts.forEach((p) => {
    const urlKey = String(p.url || "").trim().toLowerCase();
    const titleKey = String(p.title || "").trim().toLowerCase();
    const catKey = String(p.category || "").trim().toLowerCase();
    const key = (urlKey && urlKey !== "#") ? `url:${catKey}:${urlKey}` : `title:${catKey}:${titleKey}`;
    if (seen.has(key)) toDelete.push(p.id);
    else seen.add(key);
  });

  if (!toDelete.length) {
    return notify("success", "Tidak ditemukan duplikat pada Publikasi & Berita HIMA.");
  }

  if (!confirm(`Ditemukan ${toDelete.length} data duplikat. Hapus sekarang dari Google Sheets?`)) return;

  notify("info", `Menghapus ${toDelete.length} publikasi duplikat...`);
  let deleted = 0;
  for (const id of toDelete) {
    const res = await api("posts", { id }, "POST", "&_method=DELETE");
    if (res.ok) deleted++;
  }
  notify("success", `Berhasil menghapus ${deleted} publikasi duplikat.`);
  await loadAll();
}

function extractWpImage(p) {
  if (p && p.featured_image) return p.featured_image;
  if (p && p.attachments) {
    const keys = Object.keys(p.attachments);
    for (const k of keys) {
      if (p.attachments[k] && p.attachments[k].URL) return p.attachments[k].URL;
    }
  }
  if (p && p.content) {
    const div = document.createElement("div");
    div.innerHTML = p.content;
    const img = div.querySelector("img");
    if (img && img.src) return img.src;
  }
  return "assets/img/himastilogo.png";
}

async function resyncPostsFromWordPress() {
  if (!confirm("Hapus SEMUA Publikasi & Berita lama di Google Sheets lalu impor ulang dari himaprodisti.wordpress.com lengkap dengan foto aslinya?")) return;

  notify("info", "Menghapus data publikasi lama...");
  for (const p of CMS.posts) {
    await api("posts", { id: p.id }, "POST", "&_method=DELETE");
  }
  CMS.posts = [];
  await importFromWordPress(true);
}

async function importFromWordPress(skipConfirm = false) {
  const cats = ["berita", "artikel", "opini", "prestasi"];
  const wpBase = "https://public-api.wordpress.com/rest/v1.1/sites/himaprodisti.wordpress.com/posts/";
  if (!skipConfirm && !confirm("Impor postingan terbaru dari himaprodisti.wordpress.com ke CMS Google Sheets? Postingan dengan URL sama tidak akan diduplikasi.")) return;

  notify("info", "Mengambil data Publikasi & Berita dari WordPress...");
  const existingUrls = new Set(CMS.posts.map((p) => String(p.url || "").trim()).filter(Boolean));
  let imported = 0;

  for (const cat of cats) {
    try {
      const r = await fetch(`${wpBase}?category=${encodeURIComponent(cat)}&number=8`);
      if (!r.ok) continue;
      const json = await r.json();
      const posts = json.posts || [];
      for (const p of posts) {
        const url = String(p.URL || "").trim();
        if (url && existingUrls.has(url)) continue;
        const div = document.createElement("div");
        div.innerHTML = p.title || "";
        const title = (div.textContent || "").trim() || "(Tanpa Judul)";
        div.innerHTML = p.excerpt || p.content || "";
        const excerpt = (div.textContent || "").trim().slice(0, 260);
        div.innerHTML = p.content || p.excerpt || "";
        const fullText = (div.textContent || "").trim();
        const imageUrl = extractWpImage(p);

        const res = await api("posts", {
          title,
          category: cat,
          status: "published",
          publishedAt: String(p.date || "").slice(0, 10) || new Date().toISOString().slice(0, 10),
          author: p.author?.name || "HIMASTI",
          excerpt,
          content: fullText,
          imageUrl,
          url,
        }, "POST", "&_method=CREATE");

        if (res.ok) {
          imported++;
          if (url) existingUrls.add(url);
        }
      }
    } catch {}
  }

  notify("success", imported > 0
    ? `Berhasil menyinkronkan ${imported} postingan WordPress lengkap dengan fotonya!`
    : "Semua postingan WordPress sudah tersinkronisasi (tidak ada data baru).");
  await loadAll();
}

// ============================================================
// GENERIC MODAL CRUD
// ============================================================
function openCrudModal(entity, editId = null) {
  const schema = MODAL_SCHEMAS[entity];
  if (!schema) return;
  CMS.modalEntity = entity;
  CMS.modalEditId = editId;

  const listMap = {
    member: CMS.members,
    officer: CMS.officers,
    ketua: CMS.content.filter((c) => c.type === "ketua_umum"),
    alumni: CMS.alumni,
    agenda: CMS.agenda,
    user: CMS.users,
  };
  const existing = editId ? (listMap[entity] || []).find((x) => String(x.id) === String(editId)) : null;

  document.getElementById("crudModalTitle").textContent = `${existing ? "Edit" : "Tambah"} ${schema.title}`;
  document.getElementById("crudModalBody").innerHTML = `<div class="row g-2">${schema.fields.map((f) => {
    let val = existing ? (existing[f.key] ?? "") : "";
    if (f.type === "date" && val) val = String(val).slice(0, 10);
    if (f.type === "password") val = "";
    const req = f.required && !(f.type === "password" && existing) ? "required" : "";
    const disabled = entity === "user" && f.key === "username" && existing ? "disabled" : "";
    if (f.type === "select") {
      return `<div class="col-md-${f.col || 6}"><label class="form-label small fw-semibold">${esc(f.label)}</label><select class="form-select" name="${esc(f.key)}" ${req}>${f.options.map((o) => `<option value="${esc(o)}" ${String(val) === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    }
    if (f.type === "textarea") {
      return `<div class="col-md-${f.col || 12}"><label class="form-label small fw-semibold">${esc(f.label)}</label><textarea class="form-control" rows="2" name="${esc(f.key)}" ${req}>${esc(val)}</textarea></div>`;
    }
    const isImageField = /foto|cover|image|^url$/i.test(f.key);
    if (isImageField) {
      return `<div class="col-md-${f.col || 6}">
        <label class="form-label small fw-semibold">${esc(f.label)} (URL atau Upload)</label>
        <div class="input-group">
          <input class="form-control" type="text" id="modal_${esc(f.key)}" name="${esc(f.key)}" value="${esc(val)}" placeholder="https://... atau klik upload →" ${req} />
          <label class="btn btn-outline-primary mb-0" title="Upload foto langsung ke Google Drive">
            <i class="fas fa-upload"></i>
            <input type="file" accept="image/*" hidden data-upload-target="modal_${esc(f.key)}" />
          </label>
        </div>
      </div>`;
    }
    return `<div class="col-md-${f.col || 6}"><label class="form-label small fw-semibold">${esc(f.label)}</label><input class="form-control" type="${f.type || "text"}" name="${esc(f.key)}" value="${esc(val)}" placeholder="${esc(f.placeholder || "")}" ${req} ${disabled} /></div>`;
  }).join("")}</div>`;

  bindUploadInputs(document.getElementById("crudModalBody"));
  CMS.modalInstance.show();
}

function bindModalButtons() {
  document.querySelectorAll("[data-edit-modal]").forEach((btn) => {
    btn.onclick = () => {
      const [entity, id] = btn.dataset.editModal.split(":");
      openCrudModal(entity, id);
    };
  });
  document.querySelectorAll("[data-del-modal]").forEach((btn) => {
    btn.onclick = () => {
      const [action, id] = btn.dataset.delModal.split(":");
      deleteItem(action, id);
    };
  });
}

async function submitCrudModal(e) {
  e.preventDefault();
  const schema = MODAL_SCHEMAS[CMS.modalEntity];
  if (!schema) return;
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = v; });

  if (CMS.modalEntity === "ketua") {
    payload.type = "ketua_umum";
  }

  // Filter pencegahan input ganda saat CREATE
  if (!CMS.modalEditId) {
    const norm = (s) => String(s || "").trim().toLowerCase();
    if (CMS.modalEntity === "member") {
      const dup = CMS.members.some((m) =>
        (payload.nim && norm(m.nim) === norm(payload.nim)) ||
        (norm(m.nama) === norm(payload.nama) && norm(m.angkatan) === norm(payload.angkatan))
      );
      if (dup) return notify("warning", "Data anggota ganda terdeteksi (NIM atau Nama + Angkatan sudah terdaftar).");
    }
    if (CMS.modalEntity === "alumni") {
      const dup = CMS.alumni.some((a) =>
        (payload.nim && norm(a.nim) === norm(payload.nim)) ||
        (norm(a.nama) === norm(payload.nama) && norm(a.angkatan) === norm(payload.angkatan))
      );
      if (dup) return notify("warning", "Data alumni ganda terdeteksi (NIM atau Nama + Angkatan sudah terdaftar).");
    }
    if (CMS.modalEntity === "officer") {
      const dup = CMS.officers.some((o) =>
        norm(o.nama) === norm(payload.nama) && norm(o.periode) === norm(payload.periode)
      );
      if (dup) return notify("warning", "Data pengurus ganda terdeteksi (Nama + Periode sudah ada).");
    }
    if (CMS.modalEntity === "ketua") {
      const dup = CMS.content.some((c) =>
        c.type === "ketua_umum" && norm(c.title) === norm(payload.title) && norm(c.subtitle) === norm(payload.subtitle)
      );
      if (dup) return notify("warning", "Data Ketua Umum ganda terdeteksi (Nama + Periode sudah ada).");
    }
  }

  const res = CMS.modalEditId
    ? await api(schema.action, { id: CMS.modalEditId, ...payload }, "POST", "&_method=UPDATE")
    : await api(schema.action, payload, "POST", "&_method=CREATE");

  if (!res.ok) return notify("danger", res.message || "Gagal menyimpan data.");
  CMS.modalInstance.hide();
  notify("success", res.message || "Berhasil disimpan.");
  await loadAll();
}

// ============================================================
// INIT
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  CMS.user = requireAuth();
  const whoText = `${CMS.user.username} • ${CMS.user.role}`;
  document.getElementById("who").textContent = whoText;
  document.getElementById("whoMobile").textContent = whoText;
  document.getElementById("apiUrlLabel").textContent = API_URL;

  if (!isAdmin()) {
    document.getElementById("navUsersBtn")?.classList.add("d-none");
    document.getElementById("navUsersMobile")?.classList.add("d-none");
  }

  CMS.modalInstance = new bootstrap.Modal(document.getElementById("crudModal"));

  document.getElementById("btnLogout")?.addEventListener("click", logout);
  document.getElementById("btnLogoutMobile")?.addEventListener("click", logout);
  document.getElementById("btnReloadAll")?.addEventListener("click", loadAll);
  document.getElementById("btnSaveSettings")?.addEventListener("click", saveSettings);
  document.getElementById("formContent")?.addEventListener("submit", submitContent);
  document.getElementById("btnResetContent")?.addEventListener("click", resetContentForm);
  document.getElementById("filterContentType")?.addEventListener("change", renderContent);
  document.getElementById("formPost")?.addEventListener("submit", submitPost);
  document.getElementById("btnResetPost")?.addEventListener("click", resetPostForm);
  document.getElementById("filterPostCat")?.addEventListener("change", renderPosts);
  document.getElementById("btnDedupePosts")?.addEventListener("click", dedupePosts);
  document.getElementById("btnResyncWp")?.addEventListener("click", resyncPostsFromWordPress);
  document.getElementById("btnImportWp")?.addEventListener("click", () => importFromWordPress(false));
  document.getElementById("btnImportWpQuick")?.addEventListener("click", () => importFromWordPress(false));
  document.getElementById("btnImportStruktur")?.addEventListener("click", importStrukturToCms);
  document.getElementById("btnImportStrukturQuick")?.addEventListener("click", importStrukturToCms);
  document.getElementById("searchMembers")?.addEventListener("input", renderMembers);
  bindUploadInputs(document);
  document.getElementById("crudModalForm")?.addEventListener("submit", submitCrudModal);

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.jump));
  });
  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => openCrudModal(btn.dataset.openModal));
  });

  resetPostForm();
  loadAll();
});
