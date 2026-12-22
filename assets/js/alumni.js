const AL = { list: [] };

function row(a, i) {
  const foto = a.fotoUrl || "assets/img/himastilogo.png";
  return `
    <tr>
      <td class="fw-semibold text-muted">${i + 1}</td>
      <td><img class="avatar" src="${esc(foto)}" alt="${esc(a.nama || "Foto Alumni")}" onerror="this.src='assets/img/himastilogo.png'"></td>
      <td class="fw-semibold">${esc(a.nama || "-")}</td>
      <td>${esc(a.angkatan || "-")}</td>
      <td>${esc(a.kontak || "-")}</td>
      <td>${esc(a.alamat || "-")}</td>
    </tr>
  `;
}

function fillAngkatan(list) {
  const sel = document.getElementById("filterAngkatan");
  const angs = [...new Set(list.map((x) => String(x.angkatan || "").trim()).filter(Boolean))].sort();
  sel.innerHTML = `<option value="">Semua Angkatan</option>` + angs.map((a) => `<option>${esc(a)}</option>`).join("");
}

function apply() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const ang = document.getElementById("filterAngkatan").value;
  const st = document.getElementById("filterStatus").value;

  const filtered = AL.list.filter((x) => {
    const okQ = !q || JSON.stringify(x).toLowerCase().includes(q);
    const okA = !ang || String(x.angkatan || "") === ang;
    const okS = !st || String(x.status || "").toLowerCase() === st;
    return okQ && okA && okS;
  });

  document.getElementById("count").textContent = `${filtered.length} Alumni`;
  const tbody = document.getElementById("tbodyAlumni");
  tbody.innerHTML = filtered.map(row).join("") || `<tr><td colspan="6" class="text-center text-muted py-4">Data alumni belum ada.</td></tr>`;
  if (window.AOS) AOS.refresh();
}

async function init() {
  const { user } = getSession();
  const who = document.getElementById("who");
  if (who) who.textContent = user ? `${user.username} • ${user.role}` : "Tamu (Lihat Data)";
  document.getElementById("btnLogout")?.addEventListener("click", logout);

  toast("alert", "info", "Memuat data alumni...");

  const res = await api("alumni", {}, "GET");
  if (!res.ok) {
    toast("alert", "danger", res.message || "Gagal memuat data alumni.");
    return;
  }

  AL.list = (res.data || []).slice().reverse();
  fillAngkatan(AL.list);
  toast("alert", "success", `Loaded: ${AL.list.length} alumni`);
  apply();

  ["q", "filterAngkatan", "filterStatus"].forEach((id) => {
    document.getElementById(id).addEventListener("input", apply);
    document.getElementById(id).addEventListener("change", apply);
  });
}

document.addEventListener("DOMContentLoaded", init);
