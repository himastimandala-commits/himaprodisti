/**
 * ============================================================
 * HIMASTI — FULL ADMIN CMS (Google Apps Script Backend)
 * ============================================================
 * Mengelola seluruh konten website HIMASTI dari Google Sheets:
 *   1. settings       (Identitas, Hero, Kontak, Sosmed, Video, WA)
 *   2. content_items  (Misi, Nilai Utama, Divisi, Kegiatan, Feature, Statistik)
 *   3. posts          (Berita, Artikel, Opini, Prestasi)
 *   4. members        (Database Anggota + KTA)
 *   5. officers       (Struktur Kepengurusan)
 *   6. alumni         (Database Alumni)
 *   7. agenda         (Agenda & Kegiatan)
 *   8. users          (Akun Admin & Operator)
 *   9. sessions       (Token sesi login)
 *
 * Cara Setup:
 *   1. Buat Google Spreadsheet baru.
 *   2. Buka Extensions > Apps Script, tempel seluruh kode ini.
 *   3. Jalankan fungsi `setupDatabase()` sekali (pilih dari dropdown > Run).
 *   4. Klik Deploy > New deployment > Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   5. Salin URL Web App ke `assets/js/api.js` (variabel `API_URL`).
 *
 * Akun default setelah setupDatabase():
 *   username : admin
 *   password : admin123   (segera ganti setelah login pertama!)
 */

const SHEETS = {
  SETTINGS: 'settings',
  CONTENT: 'content_items',
  POSTS: 'posts',
  MEMBERS: 'members',
  OFFICERS: 'officers',
  ALUMNI: 'alumni',
  AGENDA: 'agenda',
  USERS: 'users',
  SESSIONS: 'sessions',
};

const SCHEMAS = {
  settings: ['key', 'value', 'group', 'label', 'updatedAt'],
  content_items: ['id', 'type', 'title', 'subtitle', 'description', 'icon', 'badge', 'url', 'order', 'status', 'updatedAt'],
  posts: ['id', 'title', 'category', 'excerpt', 'content', 'imageUrl', 'url', 'publishedAt', 'status', 'author', 'updatedAt'],
  members: ['id', 'nama', 'nim', 'ttl', 'alamat', 'angkatan', 'divisi', 'jabatan', 'kontak', 'fotoUrl', 'status', 'updatedAt'],
  officers: ['id', 'nama', 'nim', 'divisi', 'jabatan', 'periode', 'angkatan', 'kontak', 'fotoUrl', 'order', 'status', 'updatedAt'],
  alumni: ['id', 'nama', 'nim', 'ttl', 'alamat', 'angkatan', 'tahunLulus', 'pekerjaan', 'kontak', 'fotoUrl', 'status', 'updatedAt'],
  agenda: ['id', 'judul', 'tanggal', 'waktu', 'lokasi', 'deskripsi', 'coverUrl', 'status', 'updatedAt'],
  users: ['id', 'username', 'passwordHash', 'nama', 'role', 'memberId', 'status', 'updatedAt'],
  sessions: ['token', 'userId', 'username', 'role', 'memberId', 'createdAt', 'expiresAt'],
};

const SESSION_TTL_HOURS = 72;

// ============================================================
// ENTRY POINTS
// ============================================================
function doGet(e) {
  return handleRequest_(e, 'GET');
}

function doPost(e) {
  return handleRequest_(e, 'POST');
}

function handleRequest_(e, httpMethod) {
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    const action = String(p.action || 'health').toLowerCase().trim();
    const method = String(p._method || (httpMethod === 'GET' ? 'LIST' : 'CREATE')).toUpperCase().trim();

    // Parse body if JSON was sent alongside form params
    let body = Object.assign({}, p);
    if (e && e.postData && e.postData.contents) {
      const ct = String(e.postData.type || '');
      if (ct.indexOf('application/json') !== -1) {
        try {
          body = Object.assign(body, JSON.parse(e.postData.contents));
        } catch (err) {}
      }
    }

    // Public read endpoints
    if (action === 'health') {
      return json_({ ok: true, message: 'HIMASTI CMS API aktif', timestamp: nowIso_() });
    }
    if (action === 'public_cms' || action === 'bootstrap') {
      return json_({ ok: true, data: getPublicCmsBundle_() });
    }
    if (action === 'stats') {
      return json_({ ok: true, data: getStats_() });
    }
    if (action === 'login') {
      return login_(body);
    }
    if (action === 'logout') {
      return logout_(body);
    }

    // Resource endpoints
    if (action === 'settings') {
      return handleSettings_(method, body);
    }
    if (action === 'content') {
      return handleCrud_(SHEETS.CONTENT, method, body, { publicRead: true, adminOnlyDelete: false });
    }
    if (action === 'posts') {
      return handleCrud_(SHEETS.POSTS, method, body, { publicRead: true, adminOnlyDelete: false });
    }
    if (action === 'members') {
      return handleCrud_(SHEETS.MEMBERS, method, body, { publicRead: true, adminOnlyDelete: true });
    }
    if (action === 'officers') {
      return handleCrud_(SHEETS.OFFICERS, method, body, { publicRead: true, adminOnlyDelete: true });
    }
    if (action === 'alumni') {
      return handleCrud_(SHEETS.ALUMNI, method, body, { publicRead: true, adminOnlyDelete: true });
    }
    if (action === 'agenda') {
      return handleCrud_(SHEETS.AGENDA, method, body, { publicRead: true, adminOnlyDelete: true });
    }
    if (action === 'users') {
      return handleUsers_(method, body);
    }
    if (action === 'upload') {
      return handleUpload_(body);
    }
    if (action === 'me') {
      const auth = verifyToken_(body.token);
      if (!auth) return json_({ ok: false, message: 'Sesi tidak valid / kadaluarsa.' });
      return json_({ ok: true, user: auth });
    }

    return json_({ ok: false, message: 'Action tidak dikenali: ' + action });
  } catch (err) {
    return json_({ ok: false, message: 'Server error: ' + (err.message || err) });
  }
}

// ============================================================
// SETUP & SEED DATABASE
// ============================================================
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(SCHEMAS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SCHEMAS[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#1d4ed8')
        .setFontColor('#ffffff');
    } else {
      // Ensure missing header columns exist at the end
      const existing = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
      headers.forEach(function (h) {
        if (existing.indexOf(h) === -1) {
          sh.getRange(1, existing.length + 1).setValue(h);
          existing.push(h);
        }
      });
    }
  });

  // Seed default admin user if empty
  const usersSh = getSheet_(SHEETS.USERS);
  if (usersSh.getLastRow() < 2) {
    appendRow_(SHEETS.USERS, {
      id: 'USR-ADMIN',
      username: 'admin',
      passwordHash: hashPassword_('admin123'),
      nama: 'Administrator HIMASTI',
      role: 'admin',
      memberId: '',
      status: 'aktif',
      updatedAt: nowIso_(),
    });
  }

  // Seed default settings if empty
  const setSh = getSheet_(SHEETS.SETTINGS);
  if (setSh.getLastRow() < 2) {
    const defaults = [
      ['org_name', 'HIMASTI', 'brand', 'Nama Singkat Organisasi'],
      ['org_full_name', 'Himpunan Mahasiswa Sistem & Teknologi Informasi', 'brand', 'Nama Lengkap Organisasi'],
      ['org_subtitle', 'SISTEM & TEKNOLOGI INFORMASI', 'brand', 'Subjudul Navbar'],
      ['campus_name', 'Institut Teknologi dan Sains Mandala', 'brand', 'Nama Kampus'],
      ['faculty_name', 'Fakultas Sains, Teknologi, dan Industri', 'brand', 'Nama Fakultas'],
      ['founded_year', '2022', 'brand', 'Tahun Berdiri'],
      ['hero_badge', 'Himpunan Mahasiswa Sistem & Teknologi Informasi', 'hero', 'Badge Hero'],
      ['hero_title', 'Membangun Kultur Digital, Prestasi, dan Kolaborasi.', 'hero', 'Judul Utama Hero'],
      ['hero_desc', 'Wadah resmi mahasiswa Program Studi Sistem & Teknologi Informasi Institut Teknologi dan Sains Mandala untuk berkembang, berinovasi, dan memberikan dampak nyata melalui kegiatan akademik, riset, komunitas, serta pengabdian.', 'hero', 'Deskripsi Hero'],
      ['hero_motto', 'Berkarya, Berinovasi, Berdampak!', 'hero', 'Motto Organisasi'],
      ['logo_url', 'assets/img/himastilogo.png', 'media', 'URL Logo'],
      ['mascot_url', 'assets/img/maskod.png', 'media', 'URL Maskot'],
      ['mascot_caption', 'Maskot HIMASTI melambangkan semangat, kreativitas, dan kebersamaan mahasiswa dalam setiap kegiatan organisasi.', 'media', 'Keterangan Maskot'],
      ['video_profile_url', 'https://www.youtube.com/embed/zRrj-34UFas', 'media', 'URL Embed Video Profil'],
      ['about_profile', 'Himpunan Mahasiswa Sistem dan Teknologi Informasi (HIMASTI) didirikan pada tanggal 12 Oktober 2022 sebagai wadah organisasi mahasiswa yang bertujuan untuk meningkatkan kualitas akademik, pengembangan keilmuan, serta mempererat solidaritas antar mahasiswa Program Studi Sistem dan Teknologi Informasi (STI).', 'about', 'Profil Organisasi'],
      ['about_vision', 'Mewujudkan HIMASTI yang unggul, solid, dan profesional dalam berkarya serta berkontribusi nyata bagi kemajuan kampus.', 'about', 'Visi Organisasi'],
      ['contact_email', 'hmjsti.mandala@gmail.com', 'contact', 'Email Resmi'],
      ['contact_phone', '085236398673', 'contact', 'Nomor Telepon'],
      ['contact_wa', '6285227821434', 'contact', 'Nomor WhatsApp (628...)'],
      ['contact_address', 'Jl. Sumatra No.118-120, Tegal Boto Lor, Sumbersari, Kabupaten Jember, Jawa Timur 68121', 'contact', 'Alamat Sekretariat'],
      ['social_instagram', 'https://www.instagram.com/himasti_itsm/', 'social', 'Instagram URL'],
      ['social_tiktok', 'https://www.tiktok.com/@himasti.itsm?is_from_webapp=1&sender_device=pc', 'social', 'TikTok URL'],
      ['social_youtube', 'https://www.youtube.com/channel/UCMZ8ZuleQ4FjHVtzClYaRGg', 'social', 'YouTube URL'],
      ['social_github', 'https://github.com/himastimandala-commits', 'social', 'GitHub URL'],
      ['db_banner_title', 'Kelola & Akses Database Anggota HIMASTI', 'cms', 'Judul Banner Database'],
      ['db_banner_desc', 'Pusat pendataan resmi anggota, angkatan, divisi, jabatan, status keaktifan, alumni, agenda organisasi, hingga cetak Kartu Tanda Anggota (KTA) digital.', 'cms', 'Deskripsi Banner Database'],
    ];
    defaults.forEach(function (d) {
      appendRow_(SHEETS.SETTINGS, { key: d[0], value: d[1], group: d[2], label: d[3], updatedAt: nowIso_() });
    });
  }

  // Seed default content items if empty
  const contentSh = getSheet_(SHEETS.CONTENT);
  if (contentSh.getLastRow() < 2) {
    const items = [
      { type: 'feature', title: 'Program Kerja', subtitle: '', description: 'Agenda rutin, event besar, dan kolaborasi lintas organisasi.', icon: 'fas fa-tasks', order: 1 },
      { type: 'feature', title: 'Pengembangan', subtitle: '', description: 'Pelatihan web, desain, data, public speaking, dan kepemimpinan.', icon: 'fas fa-chart-line', order: 2 },
      { type: 'feature', title: 'Media & Humas', subtitle: '', description: 'Dokumentasi, publikasi, branding, dan informasi kampus.', icon: 'fas fa-bullhorn', order: 3 },
      { type: 'misi', title: 'Meningkatkan kualitas dan kompetensi anggota.', subtitle: '', description: '', icon: 'fas fa-check', order: 1 },
      { type: 'misi', title: 'Menumbuhkan solidaritas dan jiwa kekeluargaan.', subtitle: '', description: '', icon: 'fas fa-check', order: 2 },
      { type: 'misi', title: 'Membangun profesionalitas tata kelola organisasi.', subtitle: '', description: '', icon: 'fas fa-check', order: 3 },
      { type: 'misi', title: 'Berperan aktif dalam dinamika akademik dan kampus.', subtitle: '', description: '', icon: 'fas fa-check', order: 4 },
      { type: 'misi', title: 'Menciptakan citra positif dan berdampak bagi HIMASTI.', subtitle: '', description: '', icon: 'fas fa-check', order: 5 },
      { type: 'nilai', title: 'Integritas', subtitle: '', description: 'Jujur, bertanggung jawab, dan transparan.', icon: 'fas fa-shield-halved', order: 1 },
      { type: 'nilai', title: 'Kolaborasi', subtitle: '', description: 'Kerja tim solid dan saling menguatkan.', icon: 'fas fa-handshake', order: 2 },
      { type: 'nilai', title: 'Inovasi', subtitle: '', description: 'Solusi kreatif bagi kebutuhan mahasiswa.', icon: 'fas fa-lightbulb', order: 3 },
      { type: 'nilai', title: 'Impact', subtitle: '', description: 'Program nyata yang terasa manfaatnya.', icon: 'fas fa-chart-simple', order: 4 },
      { type: 'divisi', title: 'SDM', subtitle: 'Sumber Daya Manusia', description: 'Bertanggung jawab atas pengembangan anggota, kaderisasi, rekrutmen, serta peningkatan skill organisasi melalui pelatihan dan pembinaan internal.', icon: 'fas fa-users-gear', order: 1 },
      { type: 'divisi', title: 'INFOKOM', subtitle: 'Informasi & Komunikasi', description: 'Berfokus pada desain, pembuatan konten, publikasi, dokumentasi, serta pengelolaan media sosial dan komunikasi eksternal himpunan.', icon: 'fas fa-tower-broadcast', order: 2 },
      { type: 'divisi', title: 'LITBANG', subtitle: 'Penelitian & Pengembangan', description: 'Menyelenggarakan pelatihan teknologi seperti web development, data science, UI/UX, serta riset terapan untuk inovasi kampus.', icon: 'fas fa-laptop-code', order: 3 },
      { type: 'kegiatan', title: 'Web Programming Training', subtitle: '', description: 'Pelatihan rutin untuk meningkatkan skill web development dan membangun portofolio digital mahasiswa.', icon: 'fas fa-code', order: 1 },
      { type: 'kegiatan', title: 'Seminar & Webinar', subtitle: '', description: 'Topik terkini seputar AI, cloud computing, keamanan data, dan tren industri teknologi digital.', icon: 'fas fa-chalkboard-user', order: 2 },
      { type: 'kegiatan', title: 'Pengabdian Masyarakat', subtitle: '', description: 'Edukasi literasi digital untuk sekolah dan komunitas sekitar lingkungan kampus.', icon: 'fas fa-hands-holding-circle', order: 3 },
    ];
    items.forEach(function (it) {
      appendRow_(SHEETS.CONTENT, {
        id: genId_('CNT'),
        type: it.type,
        title: it.title,
        subtitle: it.subtitle,
        description: it.description,
        icon: it.icon,
        badge: '',
        url: '',
        order: it.order,
        status: 'aktif',
        updatedAt: nowIso_(),
      });
    });
  }

  // Trigger FULL Google Drive write authorization (auth/drive)
  authorizeDrive();

  return 'Setup database HIMASTI CMS selesai! Login default: admin / admin123';
}

function authorizeDrive() {
  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const tmp = folder.createFile('._auth_check.txt', 'ok', MimeType.PLAIN_TEXT);
  try {
    tmp.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // Abaikan jika kebijakan akun/organisasi membatasi sharing otomatis
  }
  tmp.setTrashed(true);
  return 'Izin Google Drive penuh aktif! (Jika folder sudah di-share Anyone with link: Viewer, gambar akan langsung tampil.)';
}

// ============================================================
// AUTHENTICATION
// ============================================================
function login_(body) {
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!username || !password) {
    return json_({ ok: false, message: 'Username dan password wajib diisi.' });
  }

  const users = readAll_(SHEETS.USERS);
  const hash = hashPassword_(password);
  const found = users.find(function (u) {
    return String(u.username || '').trim().toLowerCase() === username
      && String(u.status || 'aktif').toLowerCase() !== 'nonaktif'
      && (String(u.passwordHash || '') === hash || String(u.passwordHash || '') === password);
  });

  if (!found) {
    return json_({ ok: false, message: 'Username atau password salah.' });
  }

  // Auto-upgrade plain-text password to SHA-256 hash on login
  if (String(found.passwordHash || '') === password) {
    updateById_(SHEETS.USERS, found.id, { passwordHash: hash, updatedAt: nowIso_() });
  }

  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_HOURS * 3600 * 1000);

  appendRow_(SHEETS.SESSIONS, {
    token: token,
    userId: found.id,
    username: found.username,
    role: found.role || 'operator',
    memberId: found.memberId || '',
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  });

  return json_({
    ok: true,
    message: 'Login berhasil.',
    token: token,
    user: {
      id: found.id,
      username: found.username,
      nama: found.nama || found.username,
      role: found.role || 'operator',
      memberId: found.memberId || '',
    },
  });
}

function logout_(body) {
  const token = String(body.token || '').trim();
  if (token) {
    const sh = getSheet_(SHEETS.SESSIONS);
    const data = sh.getDataRange().getValues();
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]) === token) {
        sh.deleteRow(i + 1);
      }
    }
  }
  return json_({ ok: true, message: 'Logout berhasil.' });
}

function verifyToken_(token) {
  const t = String(token || '').trim();
  if (!t) return null;
  const sessions = readAll_(SHEETS.SESSIONS);
  const nowMs = Date.now();
  const s = sessions.find(function (row) {
    return String(row.token || '') === t;
  });
  if (!s) return null;
  if (s.expiresAt && new Date(s.expiresAt).getTime() < nowMs) return null;
  return {
    id: s.userId,
    username: s.username,
    role: s.role || 'operator',
    memberId: s.memberId || '',
  };
}

function requireAuth_(body, adminOnly) {
  const auth = verifyToken_(body.token);
  if (!auth) {
    return { ok: false, message: 'Akses ditolak. Silakan login ulang.' };
  }
  if (adminOnly && String(auth.role).toLowerCase() !== 'admin') {
    return { ok: false, message: 'Fitur ini hanya untuk role Admin.' };
  }
  return { ok: true, user: auth };
}

function hashPassword_(plain) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(plain), Utilities.Charset.UTF_8);
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

// ============================================================
// SETTINGS HANDLER
// ============================================================
function handleSettings_(method, body) {
  if (method === 'LIST' || method === 'GET' || method === 'GETONE') {
    const rows = readAll_(SHEETS.SETTINGS);
    const map = {};
    rows.forEach(function (r) {
      map[r.key] = r.value;
    });
    return json_({ ok: true, data: rows, map: map });
  }

  if (method === 'SAVE' || method === 'UPDATE' || method === 'CREATE') {
    const auth = requireAuth_(body, false);
    if (!auth.ok) return json_(auth);

    let items = [];
    if (body.items) {
      items = typeof body.items === 'string' ? JSON.parse(body.items) : body.items;
    } else if (body.key) {
      items = [{ key: body.key, value: body.value || '', group: body.group || 'general', label: body.label || body.key }];
    }

    const sh = getSheet_(SHEETS.SETTINGS);
    const all = readAll_(SHEETS.SETTINGS);
    const indexByKey = {};
    all.forEach(function (r, idx) { indexByKey[String(r.key)] = idx + 2; });

    items.forEach(function (it) {
      const k = String(it.key || '').trim();
      if (!k) return;
      const val = String(it.value !== undefined && it.value !== null ? it.value : '');
      const grp = String(it.group || 'general');
      const lbl = String(it.label || k);
      if (indexByKey[k]) {
        const rowNum = indexByKey[k];
        sh.getRange(rowNum, 2).setValue(val);
        sh.getRange(rowNum, 5).setValue(nowIso_());
      } else {
        appendRow_(SHEETS.SETTINGS, { key: k, value: val, group: grp, label: lbl, updatedAt: nowIso_() });
      }
    });

    return json_({ ok: true, message: 'Pengaturan situs berhasil disimpan.' });
  }

  return json_({ ok: false, message: 'Method settings tidak valid: ' + method });
}

// ============================================================
// GENERIC CRUD HANDLER
// ============================================================
function handleCrud_(sheetName, method, body, opts) {
  opts = opts || {};

  if (method === 'LIST' || method === 'GET') {
    let rows = readAll_(sheetName);
    if (body.type) {
      rows = rows.filter(function (r) { return String(r.type || '') === String(body.type); });
    }
    if (body.category) {
      rows = rows.filter(function (r) { return String(r.category || '').toLowerCase() === String(body.category).toLowerCase(); });
    }
    return json_({ ok: true, data: rows });
  }

  if (method === 'GETONE') {
    const id = String(body.id || '').trim();
    const row = readAll_(sheetName).find(function (r) { return String(r.id) === id; });
    if (!row) return json_({ ok: false, message: 'Data tidak ditemukan.' });
    return json_({ ok: true, data: row });
  }

  // Protected mutations
  if (method === 'CREATE') {
    const auth = requireAuth_(body, false);
    if (!auth.ok) return json_(auth);
    const data = Object.assign({}, body);
    delete data.action; delete data._method; delete data.token;

    // Server-side duplicate check
    const norm = function (v) { return String(v || '').trim().toLowerCase(); };
    const existing = readAll_(sheetName);
    if (sheetName === SHEETS.MEMBERS || sheetName === SHEETS.ALUMNI) {
      const isDup = existing.some(function (r) {
        return (data.nim && norm(r.nim) === norm(data.nim))
          || (data.nama && norm(r.nama) === norm(data.nama) && norm(r.angkatan) === norm(data.angkatan));
      });
      if (isDup) return json_({ ok: false, message: 'Data ganda terdeteksi (NIM atau Nama + Angkatan sudah terdaftar).' });
    } else if (sheetName === SHEETS.OFFICERS) {
      const isDup = existing.some(function (r) {
        return data.nama && norm(r.nama) === norm(data.nama) && norm(r.periode) === norm(data.periode);
      });
      if (isDup) return json_({ ok: false, message: 'Data pengurus ganda terdeteksi (Nama + Periode sudah ada).' });
    } else if (sheetName === SHEETS.CONTENT && String(data.type || '') === 'ketua_umum') {
      const isDup = existing.some(function (r) {
        return r.type === 'ketua_umum' && norm(r.title) === norm(data.title) && norm(r.subtitle) === norm(data.subtitle);
      });
      if (isDup) return json_({ ok: false, message: 'Data Ketua Umum ganda terdeteksi (Nama + Periode sudah ada).' });
    }

    data.id = data.id || genId_(sheetName.slice(0, 3).toUpperCase());
    data.updatedAt = nowIso_();
    appendRow_(sheetName, data);
    return json_({ ok: true, message: 'Data berhasil ditambahkan.', data: data });
  }

  if (method === 'UPDATE') {
    const auth = requireAuth_(body, false);
    if (!auth.ok) return json_(auth);
    const id = String(body.id || '').trim();
    if (!id) return json_({ ok: false, message: 'ID wajib diisi untuk update.' });
    const data = Object.assign({}, body);
    delete data.action; delete data._method; delete data.token;
    data.updatedAt = nowIso_();
    const updated = updateById_(sheetName, id, data);
    if (!updated) return json_({ ok: false, message: 'Data dengan ID tersebut tidak ditemukan.' });
    return json_({ ok: true, message: 'Data berhasil diperbarui.', data: updated });
  }

  if (method === 'DELETE') {
    const auth = requireAuth_(body, !!opts.adminOnlyDelete);
    if (!auth.ok) return json_(auth);
    const id = String(body.id || '').trim();
    if (!id) return json_({ ok: false, message: 'ID wajib diisi untuk hapus.' });
    const ok = deleteById_(sheetName, id);
    if (!ok) return json_({ ok: false, message: 'Data tidak ditemukan.' });
    return json_({ ok: true, message: 'Data berhasil dihapus.' });
  }

  return json_({ ok: false, message: 'Method tidak dikenali: ' + method });
}

// ============================================================
// USERS HANDLER (ADMIN ONLY)
// ============================================================
function handleUsers_(method, body) {
  const auth = requireAuth_(body, true);
  if (!auth.ok) return json_(auth);

  if (method === 'LIST' || method === 'GET') {
    const users = readAll_(SHEETS.USERS).map(function (u) {
      return {
        id: u.id,
        username: u.username,
        nama: u.nama,
        role: u.role,
        memberId: u.memberId,
        status: u.status,
        updatedAt: u.updatedAt,
      };
    });
    return json_({ ok: true, data: users });
  }

  if (method === 'CREATE') {
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!username || !password) return json_({ ok: false, message: 'Username dan password wajib diisi.' });
    const exists = readAll_(SHEETS.USERS).some(function (u) {
      return String(u.username || '').trim().toLowerCase() === username;
    });
    if (exists) return json_({ ok: false, message: 'Username sudah digunakan.' });
    const row = {
      id: genId_('USR'),
      username: username,
      passwordHash: hashPassword_(password),
      nama: body.nama || username,
      role: body.role || 'operator',
      memberId: body.memberId || '',
      status: body.status || 'aktif',
      updatedAt: nowIso_(),
    };
    appendRow_(SHEETS.USERS, row);
    delete row.passwordHash;
    return json_({ ok: true, message: 'User berhasil ditambahkan.', data: row });
  }

  if (method === 'UPDATE') {
    const id = String(body.id || '').trim();
    if (!id) return json_({ ok: false, message: 'ID user wajib diisi.' });
    const patch = {
      nama: body.nama,
      role: body.role,
      memberId: body.memberId,
      status: body.status,
      updatedAt: nowIso_(),
    };
    if (body.password) {
      patch.passwordHash = hashPassword_(body.password);
    }
    const updated = updateById_(SHEETS.USERS, id, patch);
    if (!updated) return json_({ ok: false, message: 'User tidak ditemukan.' });
    delete updated.passwordHash;
    return json_({ ok: true, message: 'User berhasil diperbarui.', data: updated });
  }

  if (method === 'DELETE') {
    const id = String(body.id || '').trim();
    if (id === auth.user.id) return json_({ ok: false, message: 'Tidak dapat menghapus akun sendiri.' });
    const ok = deleteById_(SHEETS.USERS, id);
    if (!ok) return json_({ ok: false, message: 'User tidak ditemukan.' });
    return json_({ ok: true, message: 'User berhasil dihapus.' });
  }

  return json_({ ok: false, message: 'Method users tidak valid.' });
}

const DRIVE_FOLDER_ID = '19FnVkvWkzcO8r0P9DlAXWh_VwPMmaDFb';

// ============================================================
// IMAGE UPLOAD TO GOOGLE DRIVE
// ============================================================
function handleUpload_(body) {
  const auth = requireAuth_(body, false);
  if (!auth.ok) return json_(auth);

  const b64 = String(body.data || '').trim();
  if (!b64) return json_({ ok: false, message: 'Data gambar kosong.' });

  const mimeType = String(body.mimeType || 'image/jpeg').trim();
  const safeName = String(body.filename || ('upload-' + Date.now() + '.jpg')).replace(/[^a-zA-Z0-9._-]/g, '_');

  const raw = b64.indexOf('base64,') !== -1 ? b64.split('base64,')[1] : b64;
  const decoded = Utilities.base64Decode(raw);
  const blob = Utilities.newBlob(decoded, mimeType, safeName);

  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);

  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // Folder induk sudah di-share Anyone with link: Viewer
  }
  const id = file.getId();
  const directUrl = 'https://lh3.googleusercontent.com/d/' + id + '=w1200';

  return json_({
    ok: true,
    message: 'Foto berhasil diunggah ke Google Drive.',
    data: {
      id: id,
      url: directUrl,
      viewUrl: 'https://drive.google.com/uc?export=view&id=' + id,
      name: file.getName(),
    },
  });
}

// ============================================================
// PUBLIC BUNDLE & STATS
// ============================================================
function getPublicCmsBundle_() {
  const settingsRows = readAll_(SHEETS.SETTINGS);
  const settings = {};
  settingsRows.forEach(function (r) { settings[r.key] = r.value; });

  const content = readAll_(SHEETS.CONTENT)
    .filter(function (c) { return String(c.status || 'aktif').toLowerCase() === 'aktif'; })
    .sort(function (a, b) { return Number(a.order || 0) - Number(b.order || 0); });

  const posts = readAll_(SHEETS.POSTS)
    .filter(function (p) { return String(p.status || 'published').toLowerCase() === 'published'; })
    .sort(function (a, b) { return String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')); });

  const agenda = readAll_(SHEETS.AGENDA)
    .sort(function (a, b) { return String(b.tanggal || '').localeCompare(String(a.tanggal || '')); });

  return {
    settings: settings,
    content: content,
    posts: posts,
    agenda: agenda,
    stats: getStats_(),
    generatedAt: nowIso_(),
  };
}

function getStats_() {
  const members = readAll_(SHEETS.MEMBERS);
  const officers = readAll_(SHEETS.OFFICERS);
  const alumni = readAll_(SHEETS.ALUMNI);
  const agenda = readAll_(SHEETS.AGENDA);
  const posts = readAll_(SHEETS.POSTS);

  const byAng = {};
  members.forEach(function (m) {
    const a = String(m.angkatan || 'Lainnya').trim() || 'Lainnya';
    byAng[a] = (byAng[a] || 0) + 1;
  });

  const byAngkatan = Object.keys(byAng).sort().map(function (k) {
    return { angkatan: k, total: byAng[k] };
  });

  let topAngkatan = '-';
  let topCount = -1;
  byAngkatan.forEach(function (x) {
    if (x.total > topCount) { topCount = x.total; topAngkatan = x.angkatan; }
  });

  const upcomingAgenda = agenda.filter(function (e) {
    return String(e.status || '').toLowerCase() === 'upcoming';
  }).length;

  return {
    totalMembers: members.length,
    totalOfficers: officers.length,
    totalAlumni: alumni.length,
    upcomingAgenda: upcomingAgenda,
    totalPosts: posts.length,
    byAngkatan: byAngkatan,
    topAngkatan: topAngkatan,
    generatedAt: nowIso_(),
  };
}

// ============================================================
// SHEET HELPERS
// ============================================================
function getSheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    setupDatabase();
    sh = ss.getSheetByName(name);
  }
  return sh;
}

function readAll_(sheetName) {
  const sh = getSheet_(sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i] === undefined ? '' : row[i]; });
    return obj;
  }).filter(function (obj) {
    const firstKey = headers[0];
    return obj[firstKey] !== '' && obj[firstKey] !== null && obj[firstKey] !== undefined;
  });
}

function appendRow_(sheetName, obj) {
  const sh = getSheet_(sheetName);
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const row = headers.map(function (h) { return obj[h] !== undefined ? obj[h] : ''; });
  sh.appendRow(row);
  return obj;
}

function updateById_(sheetName, id, patch) {
  const sh = getSheet_(sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return null;
  const headers = values[0].map(String);
  const idIdx = headers.indexOf('id');
  if (idIdx === -1) return null;

  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idIdx]) === String(id)) {
      const updated = {};
      headers.forEach(function (h, c) {
        const val = (patch[h] !== undefined && h !== 'id') ? patch[h] : values[r][c];
        sh.getRange(r + 1, c + 1).setValue(val);
        updated[h] = val;
      });
      return updated;
    }
  }
  return null;
}

function deleteById_(sheetName, id) {
  const sh = getSheet_(sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return false;
  const headers = values[0].map(String);
  const idIdx = headers.indexOf('id');
  if (idIdx === -1) return false;

  for (let r = values.length - 1; r >= 1; r--) {
    if (String(values[r][idIdx]) === String(id)) {
      sh.deleteRow(r + 1);
      return true;
    }
  }
  return false;
}

function genId_(prefix) {
  return prefix + '-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
}

function nowIso_() {
  return new Date().toISOString();
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
