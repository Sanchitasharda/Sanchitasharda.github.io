(() => {
  const E = window.EDITS || [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Split hero title into letters that rise in one by one.
  document.querySelectorAll("[data-split]").forEach((el) => {
    const text = el.textContent.trim();
    el.textContent = "";
    [...text].forEach((c, i) => {
      const outer = document.createElement("span");
      outer.className = "ch";
      outer.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span");
      inner.textContent = c;
      inner.style.animationDelay = 0.15 + i * 0.06 + "s";
      outer.appendChild(inner);
      el.appendChild(outer);
    });
  });

  // Fit big titles edge to edge.
  const fit = () => document.querySelectorAll(".hero-title").forEach((t) => {
    const w = t.parentElement.clientWidth - parseFloat(getComputedStyle(t.parentElement).paddingLeft) * 2;
    t.style.fontSize = "100px";
    const max = t.closest(".v-hero") ? 0.62 : 0.5; // cap by viewport height
    t.style.fontSize = Math.min((100 * w) / t.scrollWidth, innerHeight * max) + "px";
  });
  document.fonts.ready.then(fit);
  addEventListener("resize", fit);

  const vid = (e) =>
    `<video src="assets/edits/${e.id}-prev.mp4" poster="assets/edits/${e.id}.jpg" muted loop playsinline preload="none" aria-label="${e.title}"></video>`;

  // Lazy-play any video when it is on screen.
  const playIO = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) { v.preload = "auto"; if (!reduce) v.play().catch(() => {}); }
        else v.pause();
      }),
    { rootMargin: "100px" }
  );

  // Hero reel strip (duplicated for a seamless loop).
  const strip = document.getElementById("strip");
  if (strip) {
    const html = E.map((e) => `<a href="video.html#${e.id}" title="${e.title}">${vid(e)}</a>`).join("");
    strip.innerHTML = html + html;
    strip.querySelectorAll("video").forEach((v) => playIO.observe(v));
  }

  const teaser = document.getElementById("teaserReels");
  if (teaser) {
    teaser.innerHTML = [E[1], E[2], E[4]].map((e) => `<a href="video.html#${e.id}">${vid(e)}</a>`).join("");
    teaser.querySelectorAll("video").forEach((v) => playIO.observe(v));
  }

  // Scroll reveals.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }),
    { threshold: 0.12 }
  );
  document.querySelectorAll(".rv").forEach((el) => io.observe(el));

  // Floating image preview on work rows that have one.
  const hm = document.getElementById("hoverMedia");
  if (hm && matchMedia("(hover: hover)").matches) {
    const img = hm.querySelector("img");
    let x = 0, y = 0, tx = 0, ty = 0, raf;
    const loop = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      hm.style.transform = `translate(${x + 24}px, ${y - 110}px)`;
      raf = requestAnimationFrame(loop);
    };
    document.querySelectorAll(".work a[data-media]").forEach((a) => {
      a.addEventListener("mouseenter", (ev) => {
        img.src = a.dataset.media; x = tx = ev.clientX; y = ty = ev.clientY;
        hm.classList.add("on"); cancelAnimationFrame(raf); loop();
      });
      a.addEventListener("mousemove", (ev) => { tx = ev.clientX; ty = ev.clientY; });
      a.addEventListener("mouseleave", () => { hm.classList.remove("on"); setTimeout(() => cancelAnimationFrame(raf), 400); });
    });
  }

  // ----- Video page -----
  const grid = document.getElementById("grid");
  if (!grid) return;

  const label = { editsogoated: "@editsogoated", founderspawn: "@founderspawn" };
  grid.innerHTML = E.map(
    (e) => `
    <button class="card rv" data-ch="${e.ch}" data-id="${e.id}" id="${e.id}" aria-label="Play: ${e.title}">
      <div class="frame">
        <img src="assets/edits/${e.id}.jpg" alt="" loading="lazy" />
        <video data-src="assets/edits/${e.id}-prev.mp4" muted loop playsinline preload="none"></video>
        <span class="views">${e.views} views</span>
        <span class="play" aria-hidden="true"></span>
      </div>
      <div class="meta"><h3>${e.title}</h3><span>${e.show} — ${label[e.ch]}</span></div>
    </button>`
  ).join("");

  const cards = [...grid.querySelectorAll(".card")];
  cards.forEach((c) => io.observe(c));

  const touch = !matchMedia("(hover: hover)").matches;
  cards.forEach((c) => {
    const v = c.querySelector("video");
    const load = () => { if (!v.src) v.src = v.dataset.src; };
    if (touch) { load(); playIO.observe(v); }
    else {
      c.addEventListener("mouseenter", () => { load(); v.currentTime = 0; v.play().catch(() => {}); });
      c.addEventListener("mouseleave", () => v.pause());
    }
  });

  // Filters.
  document.querySelectorAll(".filters button").forEach((b) =>
    b.addEventListener("click", () => {
      document.querySelectorAll(".filters button").forEach((x) => x.classList.toggle("on", x === b));
      const f = b.dataset.f;
      cards.forEach((c) => (c.hidden = f !== "all" && c.dataset.ch !== f));
    })
  );

  // Lightbox with the full edit from YouTube.
  const lb = document.getElementById("lightbox");
  const player = lb.querySelector(".player");
  const ytLink = lb.querySelector(".yt");
  const open = (id) => {
    player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Edit"></iframe>`;
    ytLink.href = `https://www.youtube.com/shorts/${id}`;
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    lb.querySelector(".close").focus();
  };
  const close = () => {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    setTimeout(() => (player.innerHTML = ""), 300);
  };
  cards.forEach((c) => c.addEventListener("click", () => open(c.dataset.id)));
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest(".close")) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.classList.contains("open")) close(); });

  const hash = location.hash.slice(1);
  if (hash && E.some((e) => e.id === hash)) setTimeout(() => open(hash), 600);
})();
