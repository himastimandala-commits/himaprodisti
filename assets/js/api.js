const API_URL = "https://script.google.com/macros/s/AKfycbz17Yj_XbOy8ul9Gl2DBmpfC2-7fLtDqOVPc5NUp_8_YuPaLsO1wq3kq9PHDP5vNIWtkw/exec";

async function api(action, payload = {}, method = "POST", extraParams = "") {
  const token = localStorage.getItem("hima_token") || "";
  const isGet = String(method).toUpperCase() === "GET";

  let url = `${API_URL}?action=${encodeURIComponent(action)}${extraParams}`;
  let fetchOpts = { method };

  if (isGet) {
    const params = new URLSearchParams();
    Object.keys(payload || {}).forEach((k) => {
      if (payload[k] !== undefined && payload[k] !== null && payload[k] !== "") {
        params.append(k, payload[k]);
      }
    });
    if (token) params.append("token", token);
    const qs = params.toString();
    if (qs) url += `&${qs}`;
  } else {
    const body = new URLSearchParams();
    Object.keys(payload || {}).forEach((k) => {
      if (payload[k] !== undefined && payload[k] !== null) {
        body.append(k, typeof payload[k] === "object" ? JSON.stringify(payload[k]) : payload[k]);
      }
    });
    if (token && !body.has("token")) body.append("token", token);
    fetchOpts.body = body;
  }

  try {
    const res = await fetch(url, fetchOpts);
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, message: "Response bukan JSON: " + text.slice(0, 180) };
    }
  } catch (err) {
    return { ok: false, message: "Koneksi API gagal: " + (err.message || err) };
  }
}
