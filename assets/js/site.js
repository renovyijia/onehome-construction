// OneHome Construction — site behaviour (no dependencies)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

// ---- Header: shadow on scroll + mobile menu
const header = $("[data-header]");
const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

const toggle = $("[data-menu-toggle]");
if (toggle) {
  const setOpen = (open) => {
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => setOpen(!document.body.classList.contains("menu-open")));
  $$("#site-nav a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
}

// ---- Language switch remembers the choice (prevents auto-redirect loops)
$$("[data-lang]").forEach((a) =>
  a.addEventListener("click", () => {
    try { localStorage.setItem("oh-lang", a.dataset.lang); } catch (e) {}
  })
);

// ---- WeChat dialog + copy buttons
const wechat = $("[data-wechat-dialog]");
$$("[data-wechat-open]").forEach((b) =>
  b.addEventListener("click", () => {
    if (wechat && wechat.showModal) wechat.showModal();
    track("wechat_open");
  })
);
wechat && wechat.addEventListener("click", (e) => { if (e.target === wechat) wechat.close(); });

$$("[data-copy]").forEach((b) =>
  b.addEventListener("click", async () => {
    const label = b.textContent;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
    } catch (e) {
      const t = document.createElement("textarea");
      t.value = b.dataset.copy; document.body.appendChild(t); t.select();
      document.execCommand("copy"); t.remove();
    }
    b.textContent = b.dataset.copied || "Copied";
    track("wechat_copy");
    setTimeout(() => (b.textContent = label), 1800);
  })
);

// ---- Quote form (AJAX to Formspree, graceful fallback to normal POST)
$$("[data-quote-form]").forEach((form) => {
  const status = $(".form-status", form);
  const btn = $("button[type=submit]", form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const original = btn.innerHTML;
    btn.disabled = true; btn.textContent = form.dataset.sending;
    status.className = "form-status"; status.textContent = "";
    // Formspree refuses AJAX when the form has reCAPTCHA on (403) — then fall back to a
    // normal POST, which shows Formspree's check page and still delivers the message.
    const nativeSubmit = () => { track("generate_lead", { form: "quote", mode: "redirect" }); HTMLFormElement.prototype.submit.call(form); };
    try {
      const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (res.ok) {
        form.reset();
        status.classList.add("ok"); status.textContent = form.dataset.success;
        track("generate_lead", { form: "quote" });
      } else if (res.status === 422) {
        status.classList.add("err"); status.textContent = form.dataset.error;
      } else {
        return nativeSubmit();
      }
    } catch (err) {
      return nativeSubmit();
    } finally {
      btn.disabled = false; btn.innerHTML = original;
    }
  });
});

// ---- Gallery filter + lightbox
$$(".filters").forEach((bar) => {
  const items = $$(".g-item", bar.nextElementSibling);
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (!b) return;
    $$("[data-filter]", bar).forEach((x) => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    items.forEach((it) => (it.hidden = b.dataset.filter !== "all" && it.dataset.cat !== b.dataset.filter));
  });
});

$$("[data-gallery]").forEach((gal) => {
  const dlg = gal.nextElementSibling;
  if (!dlg || !dlg.matches("[data-lightbox-dialog]")) return;
  const img = $("[data-lb-img]", dlg), cap = $("[data-lb-cap]", dlg);
  let list = [], i = 0;
  const show = (n) => {
    i = (n + list.length) % list.length;
    const a = list[i];
    img.src = a.getAttribute("href"); img.alt = a.dataset.caption || ""; cap.textContent = a.dataset.caption || "";
  };
  gal.addEventListener("click", (e) => {
    const a = e.target.closest("[data-lightbox]");
    if (!a) return;
    e.preventDefault();
    list = $$("[data-lightbox]", gal).filter((x) => !x.closest(".g-item").hidden);
    show(list.indexOf(a));
    dlg.showModal();
  });
  dlg.addEventListener("click", (e) => {
    const act = e.target.closest("[data-lb]")?.dataset.lb;
    if (act === "close" || e.target === dlg || e.target.tagName === "FIGURE") dlg.close();
    if (act === "prev") show(i - 1);
    if (act === "next") show(i + 1);
  });
  dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
});

// ---- Lazy-load third-party embeds (Facebook page plugin)
const lazyIO = "IntersectionObserver" in window
  ? new IntersectionObserver((entries, io) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target; io.unobserve(el);
      if (el.dataset.src) el.src = el.dataset.src;
      if (el.dataset.map !== undefined) initMap(el);
    }), { rootMargin: "300px" })
  : null;
$$("iframe[data-src], [data-map]").forEach((el) => (lazyIO ? lazyIO.observe(el) : el.dataset.src ? (el.src = el.dataset.src) : initMap(el)));

// ---- Service-area map (Leaflet + OpenStreetMap, loaded on demand)
function initMap(el, tries = 0) {
  if (!window.L) { if (tries < 60) setTimeout(() => initMap(el, tries + 1), 150); return; }
  const pts = JSON.parse(el.dataset.map || "[]");
  const map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 16,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  // Approximate service region: north & east GTA (no Mississauga / downtown / far-north York Region)
  const region = [[43.93, -79.60], [43.93, -79.30], [43.90, -79.05], [43.86, -78.98], [43.80, -78.98], [43.76, -79.12], [43.70, -79.24], [43.68, -79.36], [43.73, -79.47], [43.79, -79.56], [43.86, -79.62]];
  L.polygon(region, { color: "#B8692E", weight: 1.5, fillColor: "#B8692E", fillOpacity: 0.1, dashArray: "4 4" }).addTo(map);
  const bounds = [];
  pts.forEach((p, idx) => {
    const hq = idx === 1;
    L.circleMarker([p.lat, p.lng], { radius: hq ? 8 : 6, color: "#FFFDF9", weight: 2, fillColor: hq ? "#B8692E" : "#31200C", fillOpacity: 1 })
      .bindTooltip(p.name, { direction: "top", offset: [0, -6], className: "oh-tip", permanent: hq })
      .addTo(map);
    bounds.push([p.lat, p.lng]);
  });
  map.invalidateSize();
  map.fitBounds(L.latLngBounds(bounds).pad(0.08));
  map.on("focus", () => map.scrollWheelZoom.enable());
}

// ---- Reveal on scroll
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const els = $$(".section-head, .service-card, .steps li, .timeline li, .phase, .mosaic li, .card.plain");
  const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => { el.classList.add("reveal"); io.observe(el); });
}

// ---- Analytics helper (no-op unless GA4 is configured)
function track(name, params = {}) { try { window.gtag && window.gtag("event", name, params); } catch (e) {} }
$$("[data-track]").forEach((a) => a.addEventListener("click", () => track("contact_click", { method: a.dataset.track })));
