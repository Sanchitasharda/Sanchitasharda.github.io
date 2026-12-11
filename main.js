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

  // Instagram-style insight screens: daily charts (spiky, like real Insights), status bars, hour bars.
  const fmt = (n) => n.toLocaleString("en-US");
  const mkRnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spike = (d, at, h, k) => (d < at ? 0 : h * Math.pow(k, d - at));
  const shapes = {
    steady: (t, d, r) => 0.5 + 0.9 * t + 0.22 * Math.sin((d * 2 * Math.PI) / 7) + (r() - 0.5) * 0.75 + (r() < 0.07 ? r() * 1.5 : 0),
    spikes: (t, d, r) => 0.32 + (r() - 0.5) * 0.3 + spike(d, 22, 7, 0.5) + spike(d, 61, 13, 0.56) + (r() < 0.05 ? r() * 1.1 : 0),
    surge: (t, d, r) => 0.22 + 3.4 * t ** 3 + (r() - 0.5) * (0.25 + 0.9 * t) + spike(d, 71, 4.5, 0.45),
  };
  const nice = (v) => {
    const p = 10 ** Math.floor(Math.log10(v));
    return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= v);
  };
  const day = (from, i) => {
    const d = new Date(from + " 2026"); d.setDate(d.getDate() + i);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };
  document.querySelectorAll(".ig-line").forEach((svg) => {
    const days = +svg.dataset.days, total = +svg.dataset.total, r = mkRnd(+svg.dataset.seed);
    const w = Array.from({ length: days }, (_, d) => Math.max(0.04, shapes[svg.dataset.shape](d / (days - 1), d, r)));
    const sum = w.reduce((a, b) => a + b, 0);
    const raw = w.map((v) => (v / sum) * total), vals = raw.map(Math.floor);
    let left = total - vals.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => vals[i]++);
    const peak = vals.indexOf(Math.max(...vals));
    const step = nice(vals[peak] / 2), top = step * 2;
    const W = 230, H = 88, T = 6, R = 30;
    const x = (i) => (i / (days - 1)) * W, y = (v) => T + H - (v / top) * H;
    const path = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    const lbl = (g) => (g >= 1000 ? +(g / 1000).toFixed(1) + "K" : g);
    let out = [0, step, top].map((g) =>
      `<line x1="0" x2="${W}" y1="${y(g)}" y2="${y(g)}" style="stroke:var(--grid)"/><text x="${W + 5}" y="${y(g) + 3}">${lbl(g)}</text>`).join("");
    out += `<path d="${path}" fill="none" stroke="#c837ab" stroke-width="1.5" stroke-linejoin="round"/>`;
    out += `<text x="0" y="${T + H + 16}">${svg.dataset.from}</text><text x="${W}" y="${T + H + 16}" text-anchor="end">${svg.dataset.to}</text>`;
    if (svg.dataset.shape === "spikes") {
      const px = x(peak), py = y(vals[peak]), label = `${day(svg.dataset.from, peak)} · ${fmt(vals[peak])}`;
      const bw = label.length * 6.4 + 14, bx = Math.min(Math.max(px - bw / 2, 0), W - bw);
      out += `<line x1="${px}" x2="${px}" y1="${py}" y2="${T + H}" style="stroke:var(--sub)" stroke-dasharray="2 2"/>` +
        `<circle cx="${px}" cy="${py}" r="3" fill="#c837ab" style="stroke:var(--bg)" stroke-width="1.5"/>` +
        `<rect x="${bx}" y="${py - 25}" width="${bw}" height="19" rx="5" style="fill:var(--chip)"/>` +
        `<text x="${bx + bw / 2}" y="${py - 11.5}" text-anchor="middle" style="fill:var(--fg);font-weight:600">${label}</text>`;
      const note = svg.closest(".phone").querySelector(".ph-note b");
      if (note) note.textContent = day(svg.dataset.from, peak);
    }
    svg.setAttribute("viewBox", `0 -16 ${W + R} ${T + H + 38}`);
    svg.innerHTML = out;
  });

  document.querySelectorAll(".ph-hours").forEach((el) => {
    const v = el.dataset.v.split(" ").map(Number), l = el.dataset.l.split(" "), m = Math.max(...v);
    el.innerHTML = v.map((n, i) => `<div><i style="height:${(n / m) * 100}%"></i><small>${l[i]}</small></div>`).join("");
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
