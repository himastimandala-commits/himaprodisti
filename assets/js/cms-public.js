/* Optional public CMS hydration from Google Apps Script (graceful fallback) */
(async function hydratePublicFromCms() {
  if (typeof API_URL !== "string" || !API_URL.startsWith("http")) return;
  try {
    const res = await fetch(`${API_URL}?action=public_cms`);
    if (!res.ok) return;
    const json = await res.json();
    if (!json || !json.ok || !json.data) return;

    const { settings = {}, content = [] } = json.data;
    const setText = (sel, val) => {
      if (!val) return;
      const el = document.querySelector(sel);
      if (el) el.textContent = val;
    };

    if (settings.hero_badge) setText(".hero-eyebrow span:last-child", settings.hero_badge);
    if (settings.hero_motto) setText("#home b.text-primary", `"${settings.hero_motto}"`);
    if (settings.mascot_caption) setText("#home .hero-mascot-wrap p", settings.mascot_caption);
    if (settings.mascot_url) {
      const m = document.querySelector(".animated-maskot");
      if (m) m.src = settings.mascot_url;
    }
    if (settings.video_profile_url) {
      const iframe = document.querySelector("#about iframe");
      if (iframe) iframe.src = settings.video_profile_url;
    }
    if (settings.db_banner_title) setText(".db-banner h3", settings.db_banner_title);
    if (settings.db_banner_desc) setText(".db-banner p", settings.db_banner_desc);
    if (settings.contact_email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
        a.href = `mailto:${settings.contact_email}`;
        a.textContent = settings.contact_email;
      });
    }
    if (settings.contact_phone) {
      document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
        a.href = `tel:${settings.contact_phone}`;
        a.textContent = settings.contact_phone;
      });
    }
    if (settings.contact_wa) {
      const waLink = document.querySelector('#waPopupBox a.wa-chat-btn');
      if (waLink) {
        waLink.href = `https://wa.me/${settings.contact_wa}?text=Halo%20HIMA%20STI%2C%20saya%20ingin%20bertanya...`;
      }
    }

    // Store bundle globally for inspection / custom templates
    window.HIMASTI_CMS = json.data;
    if (content.length) {
      document.dispatchEvent(new CustomEvent("himasti:cms-ready", { detail: json.data }));
    }
  } catch {
    // Silent fallback to static HTML content
  }
})();
