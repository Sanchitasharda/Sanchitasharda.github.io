(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Fade sections in as they scroll into view.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }),
    { threshold: 0.15 }
  );
  document.querySelectorAll(".rv").forEach((el) => io.observe(el));

  // Instagram-style follower charts (sample curve between the start and end counts).
  const fmt = (n) => n.toLocaleString("en-US");
  document.querySelectorAll("[data-ig]").forEach((ph, k) => {
    const a = +ph.dataset.start, b = +ph.dataset.end, days = +ph.dataset.days;
    let seed = 7 + k * 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pts = [];
    for (let d = 0; d <= days; d++) {
      const t = d / days;
      const ease = t * t * (3 - 2 * t);           // smooth S-curve
      const wob = d === 0 || d === days ? 0 : (rnd() - 0.5) * 0.035;
      pts.push(a + (b - a) * Math.min(1, Math.max(0, ease + wob * t)));
    }
    for (let i = 1; i < pts.length; i++) pts[i] = Math.max(pts[i], pts[i - 1] - 15);
    pts[pts.length - 1] = b;
    const W = 250, H = 120, top = 8;
    const steps = [1000, 2000, 5000, 10000, 20000];
    const step = steps.find((st) => b / st <= 4) || 20000;
    const max = Math.ceil((b * 1.08) / step) * step;
    const x = (i) => (i / days) * W, y = (v) => top + H - (v / max) * H;
    const lbl = (g) => (g >= 1000 ? g / 1000 + "K" : g);
    const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    const grid = Array.from({ length: max / step }, (_, i) => (i + 1) * step).map((g) =>
      `<line x1="0" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="#262626" stroke-dasharray="3 4"/>` +
      `<text x="${W + 6}" y="${y(g) + 3}" fill="#a8a8a8" font-size="10">${lbl(g)}</text>`).join("");
    const id = "igg" + k;
    ph.querySelector(".ph-chart").innerHTML =
      `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#feda75"/><stop offset=".35" stop-color="#fa7e1e"/><stop offset=".65" stop-color="#d62976"/><stop offset="1" stop-color="#962fbf"/></linearGradient>` +
      `<linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d62976" stop-opacity=".28"/><stop offset="1" stop-color="#d62976" stop-opacity="0"/></linearGradient></defs>` +
      grid + `<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#363636"/>` +
      `<path d="${line} L${W} ${y(0)} L0 ${y(0)} Z" fill="url(#${id}f)"/>` +
      `<path d="${line}" fill="none" stroke="url(#${id})" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<circle cx="${W}" cy="${y(b)}" r="3.5" fill="#962fbf" stroke="#000" stroke-width="1.5"/>`;
    ph.querySelector(".ph-chart").setAttribute("viewBox", `0 0 ${W + 24} ${H + top + 2}`);
    ph.querySelector(".dates").textContent = `${ph.dataset.from} – ${ph.dataset.to}`;
    ph.querySelector(".total").textContent = fmt(b);
    ph.querySelector(".ph-delta").innerHTML = `<em>+${(((b - a) / a) * 100).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</em> vs ${ph.dataset.from}`;
    ph.querySelector(".ph-gain").innerHTML = `<b>+${fmt(b - a)}</b>new followers`;
    const d0 = new Date(ph.dataset.from + " 2026"), d1 = new Date(ph.dataset.to + " 2026");
    const mid = new Date((d0.getTime() + d1.getTime()) / 2).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    ph.querySelector(".ph-x").innerHTML = `<span>${ph.dataset.from}</span><span>${mid}</span><span>${ph.dataset.to}</span>`;
  });

  // Long-form slots: once a slot has data-src, show the real video with controls.
  document.querySelectorAll(".long[data-src]").forEach((f) => {
    if (!f.dataset.src) return;
    f.querySelector(".lframe").innerHTML =
      `<video src="${f.dataset.src}" poster="${f.dataset.poster || ""}" controls playsinline preload="none"></video>`;
  });

  // Videos play muted while on screen; tap one for sound (only one at a time).
  const vids = [...document.querySelectorAll(".vid video")];
  const playIO = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) { v.preload = "auto"; if (!reduce) v.play().catch(() => {}); }
      else v.pause();
    }),
    { rootMargin: "80px" }
  );
  vids.forEach((v) => playIO.observe(v));

  const OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
  const ON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  document.querySelectorAll(".snd").forEach((s) => (s.innerHTML = OFF));
  document.querySelectorAll(".vid").forEach((card) => {
    const v = card.querySelector("video");
    const icon = card.querySelector(".snd");
    card.addEventListener("click", () => {
      const turnOn = v.muted;
      vids.forEach((o) => { o.muted = true; o.closest(".vid").querySelector(".snd").innerHTML = OFF; });
      if (turnOn) { v.muted = false; v.currentTime = 0; v.play().catch(() => {}); icon.innerHTML = ON; }
    });
  });
})();
