/* ==========================================================
   TRL · Refrigeración y Lavadoras — script.js
   Un solo bucle rAF para scrubs; todo con respaldo si algo falla.
   ========================================================== */
"use strict";

// Número único de WhatsApp (formato internacional sin "+"). Vacío = se oculta todo lo de WhatsApp.
const WHATSAPP_NUMERO = "524421049476";

(function () {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeIO = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const vw = () => window.innerWidth;
  const vh = () => window.innerHeight;

  /* ---------- WhatsApp ---------- */
  const waUrl = (msg) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
  function applyWa(el) {
    const m = el.getAttribute("data-wa");
    if (!m) return;
    el.href = waUrl(m);
    el.target = "_blank";
    el.rel = "noopener";
  }
  if (!WHATSAPP_NUMERO) root.classList.add("no-wa");
  else $$("[data-wa]").forEach(applyWa);

  /* ---------- Cargador ---------- */
  const loader = $("#loader");
  (function initLoader() {
    if (!loader) return;
    const cnt = $("#ldCount"), bar = $("#ldBar"), txt = $("#ldText");
    const T = reduce ? 1 : 1600;
    const t0 = performance.now();
    let done = false;
    function step(now) {
      const t = clamp((now - t0) / T);
      const e = 1 - Math.pow(1 - t, 3);
      const p = Math.round(e * 100);
      if (cnt) cnt.textContent = String(p).padStart(3, "0") + "%";
      if (bar) bar.style.width = p + "%";
      if (txt) txt.textContent = p >= 100 ? "Listo" : p >= 60 ? "Probando termostato" : p >= 30 ? "Llenando el tambor" : "Calibrando compresor";
      if (t < 1) requestAnimationFrame(step);
      else if (!done) {
        done = true;
        loader.classList.add("open");
        setTimeout(() => loader.remove(), 650);
      }
    }
    requestAnimationFrame(step);
    // Respaldo: aunque rAF se detenga, el cargador se va.
    setTimeout(() => { if (loader.parentNode) loader.remove(); }, 2400);
  })();

  /* ---------- Header, menú, progreso, puntos ---------- */
  const header = $("#header"), progress = $("#progress"), burger = $("#burger"), menu = $("#menu");
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("menu-open", open);
  }
  if (burger) burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  if (menu) $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  const dotsNav = $("#dots");
  const dotSecs = $$("[data-dot]");
  const dotBtns = dotSecs.map((s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Ir a " + s.dataset.dot);
    b.innerHTML = "<span>" + s.dataset.dot + "</span>";
    b.addEventListener("click", () => s.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    if (dotsNav) dotsNav.appendChild(b);
    return b;
  });

  /* ---------- Revelados (IntersectionObserver + geometría) ---------- */
  const revs = $$(".reveal");
  function revealGeom() {
    const h = vh();
    revs.forEach((el) => {
      if (el.classList.contains("in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.94 && r.bottom > 0) el.classList.add("in");
    });
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revs.forEach((el) => io.observe(el));
  }
  let geomQueued = false;
  function queueGeom() {
    if (geomQueued) return;
    geomQueued = true;
    requestAnimationFrame(() => { geomQueued = false; revealGeom(); });
  }
  window.addEventListener("scroll", queueGeom, { passive: true });
  window.addEventListener("resize", queueGeom);
  setTimeout(revealGeom, 2000);
  setTimeout(revealGeom, 3600);
  revealGeom();

  /* ---------- Hero: palabra rotatoria ---------- */
  (function rotator() {
    const rot = $("#rot"), w = $("#rotW");
    if (!rot || !w) return;
    const words = ["refrigerador", "lavadora", "horno", "vitrina comercial"];
    let idx = 0;
    const build = (word, pre) => {
      w.textContent = "";
      word.split("").forEach((ch, i) => {
        const s = document.createElement("span");
        s.className = "lt" + (pre ? " pre" : "");
        s.style.setProperty("--i", i);
        s.textContent = ch === " " ? "\u00a0" : ch;
        w.appendChild(s);
      });
    };
    const fit = () => { rot.style.width = w.offsetWidth + 2 + "px"; };
    build(words[0], false);
    const sync = () => fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    window.addEventListener("resize", sync);
    setTimeout(sync, 300);
    if (reduce) return;
    setInterval(() => {
      if (document.hidden) return;
      $$(".lt", w).forEach((l) => l.classList.add("out"));
      setTimeout(() => {
        idx = (idx + 1) % words.length;
        build(words[idx], true);
        fit();
        void w.offsetWidth;
        $$(".lt", w).forEach((l) => l.classList.remove("pre"));
      }, 560);
    }, 2400 + 560);
  })();

  /* ---------- Hero: partículas (burbujas y escarcha) ---------- */
  const hero = $("#inicio");
  let heroVisible = true;
  const ptr = { x: -999, y: -999 };
  (function particles() {
    const cv = $("#particulas");
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, items = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    function make(initial) {
      const bubble = Math.random() < 0.6;
      return {
        t: bubble ? 0 : 1,
        x: rnd(0, W),
        y: initial ? rnd(0, H) : bubble ? H + 20 : -20,
        r: bubble ? rnd(4, 15) : rnd(6, 13),
        v: bubble ? rnd(14, 38) : rnd(10, 24),
        ph: rnd(0, 6.28), a: rnd(8, 26), rot: rnd(0, 6.28), rv: rnd(-0.6, 0.6),
        c: Math.random() < 0.55 ? "44,205,186" : "245,156,181",
        vx: 0, vy: 0
      };
    }
    function resize() {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 768 ? 34 : 70;
      items = Array.from({ length: n }, () => make(true));
    }
    function draw(it, time) {
      ctx.save();
      ctx.translate(it.x, it.y);
      if (it.t === 0) {
        ctx.beginPath(); ctx.arc(0, 0, it.r, 0, 6.283);
        ctx.fillStyle = `rgba(${it.c},.08)`; ctx.fill();
        ctx.lineWidth = 1.4; ctx.strokeStyle = `rgba(${it.c},.55)`; ctx.stroke();
        ctx.beginPath(); ctx.arc(-it.r * .35, -it.r * .35, it.r * .22, 0, 6.283);
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fill();
      } else {
        ctx.rotate(it.rot);
        ctx.strokeStyle = `rgba(${it.c},.7)`; ctx.lineWidth = 1.4; ctx.lineCap = "round";
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          ctx.save(); ctx.rotate(k * Math.PI / 3);
          ctx.moveTo(0, 0); ctx.lineTo(0, -it.r);
          ctx.moveTo(0, -it.r * .55); ctx.lineTo(it.r * .26, -it.r * .8);
          ctx.moveTo(0, -it.r * .55); ctx.lineTo(-it.r * .26, -it.r * .8);
          ctx.restore();
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (heroVisible && !document.hidden) {
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          it.ph += dt * 1.2;
          const dx = it.x - ptr.x, dy = it.y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < 14400 && d2 > 1) { const d = Math.sqrt(d2), f = (120 - d) / 120 * 90; it.vx += dx / d * f * dt; it.vy += dy / d * f * dt; }
          it.vx *= 0.94; it.vy *= 0.94;
          if (it.t === 0) { it.y -= it.v * dt; it.x += Math.sin(it.ph) * it.a * dt; }
          else { it.y += it.v * dt; it.x += Math.sin(it.ph) * it.a * 0.5 * dt; it.rot += it.rv * dt; }
          it.x += it.vx * dt; it.y += it.vy * dt;
          if (it.y < -30 || it.y > H + 30 || it.x < -30 || it.x > W + 30) items[i] = make(false);
          draw(it, now);
        }
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    resize();
    window.addEventListener("resize", resize);
    if (reduce) { items.forEach((it) => draw(it, 0)); return; }
    requestAnimationFrame(frame);
  })();
  if ("IntersectionObserver" in window && hero) {
    new IntersectionObserver((es) => es.forEach((e) => { heroVisible = e.isIntersecting; }), { threshold: 0 }).observe(hero);
  }
  if (hero) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { ptr.x = ptr.y = -999; });
  }

  /* ---------- Hero: inclinación 3D de la escena ---------- */
  const tiltEl = $("#tilt");
  const tilt = { tx: 0, ty: 0, cx: 0, cy: 0, ptr: false };
  const stage = $("#stage");
  if (stage && hero && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    hero.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / (vw() / 2), -1, 1);
      const ny = clamp((e.clientY - (r.top + r.height / 2)) / (vh() / 2), -1, 1);
      tilt.ty = nx * 8; tilt.tx = -ny * 8; tilt.ptr = true;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { tilt.ptr = false; });
  }

  /* ---------- Tarjetas con inclinación y foco de luz ---------- */
  if (window.matchMedia("(hover:hover) and (pointer:fine)").matches && !reduce) {
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", x * 100 + "%");
        el.style.setProperty("--my", y * 100 + "%");
        el.style.setProperty("--ry", (x - .5) * 10 + "deg");
        el.style.setProperty("--rx", (.5 - y) * 10 + "deg");
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Marquesina con velocidad de scroll ---------- */
  const marqRows = $$(".marq-row").map((row) => {
    const track = $(".marq-track", row);
    return { row, track, dir: parseFloat(row.dataset.dir) || -1, speed: parseFloat(row.dataset.speed) || 60, pos: 0, half: 0 };
  });
  function measureMarq() { marqRows.forEach((m) => { m.half = m.track.scrollWidth / 2; }); }
  if (!reduce && marqRows.length) {
    root.classList.add("js-marq");
    measureMarq();
    window.addEventListener("resize", measureMarq);
    window.addEventListener("load", measureMarq);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureMarq);
  }

  /* ---------- Manifiesto: palabras ---------- */
  const manifest = $("#manifest");
  const words = [];
  if (manifest) {
    const wrap = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span");
            s.className = "w"; s.textContent = part;
            words.push(s); frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(manifest);
  }
  let countStarted = false;
  const big25 = $("#big25");
  function startCount() {
    if (countStarted || !big25) return;
    countStarted = true;
    if (reduce) { big25.textContent = "25"; return; }
    const t0 = performance.now();
    (function s(now) {
      const t = clamp((now - t0) / 1500);
      big25.textContent = Math.round(25 * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(s);
    })(t0);
  }
  if (big25 && !reduce) big25.textContent = "0";

  /* ---------- Pins (secciones fijadas) ---------- */
  const sOficio = $("#oficio"), sHs = $("#servicios"), sMant = $("#mantenimiento"), sDom = $("#domicilio");
  const hsTrack = $("#hsTrack");
  let hsDist = 0;
  function setupPins() {
    const w = vw();
    const on = !reduce;
    if (sOficio) sOficio.classList.toggle("pin", on && w >= 768 && vh() >= 860);
    if (sMant) sMant.classList.toggle("pin", on && w >= 768);
    if (sDom) sDom.classList.toggle("pin", on);
    if (sHs && hsTrack) {
      const pin = on && w >= 900;
      sHs.classList.toggle("pin", pin);
      if (pin) {
        hsTrack.style.transform = "";
        hsDist = Math.max(0, hsTrack.scrollWidth - w);
        sHs.style.height = vh() + hsDist + "px";
      } else {
        sHs.style.height = ""; hsTrack.style.transform = ""; hsDist = 0;
      }
    }
    if (!on && sDom) sDom.classList.add("txt-on");
    measureMarq();
  }
  setupPins();
  let rzT;
  window.addEventListener("resize", () => { clearTimeout(rzT); rzT = setTimeout(setupPins, 120); });
  window.addEventListener("load", setupPins);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setupPins);

  /* Servicios: puntos móviles y contador */
  const svcCards = $$(".svc-card");
  const hsDots = $("#hsDots");
  const dotIs = svcCards.map(() => { const i = document.createElement("i"); if (hsDots) hsDots.appendChild(i); return i; });
  const hsCount = $("#hsCount"), hsBar = $("#hsBar");

  /* ---------- Proceso ---------- */
  const tl = $("#tl"), tlPath = $("#tlPath");
  const steps = $$(".step");

  /* ---------- Flips ---------- */
  const flips = $$(".flip");
  const canHover = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  flips.forEach((f) => f.addEventListener("click", () => { f.dataset.manual = "1"; f.classList.toggle("flipped"); }));

  /* ---------- Pie y volver arriba ---------- */
  const foot = $(".foot"), giant = $("#footGiant");
  const toTop = $("#toTop"), toTopRing = $("#toTopRing");
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  const yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Bucle principal ---------- */
  let lastY = window.scrollY, lastT = performance.now(), vel = 0;
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
    const y = window.scrollY, H = vh(), W = vw();
    vel = lerp(vel, (y - lastY) / dt, 0.15); lastY = y;
    const doc = document.documentElement.scrollHeight - H;

    // progreso y header
    if (progress) progress.style.setProperty("--sp", doc > 0 ? clamp(y / doc).toFixed(4) : 0);
    if (header) header.classList.toggle("is-scrolled", y > 24);
    if (toTop) {
      toTop.classList.toggle("show", y > 700);
      if (toTopRing) toTopRing.style.strokeDashoffset = 125.7 * (1 - (doc > 0 ? clamp(y / doc) : 0));
    }

    // lecturas de geometría (todas juntas)
    const r = (el) => (el ? el.getBoundingClientRect() : null);
    const rOficio = r(sOficio), rHs = r(sHs), rMant = r(sMant), rDom = r(sDom);
    const rMan = r(manifest), rTl = r(tl), rFoot = r(foot);
    const secRects = dotSecs.map((s) => s.getBoundingClientRect());
    const pinP = (rc) => clamp(-rc.top / Math.max(1, rc.height - H));

    // hero: inclinación
    if (tiltEl && !reduce) {
      if (!tilt.ptr) {
        if (canHover) { tilt.tx = Math.sin(now / 3200) * 3; tilt.ty = Math.cos(now / 2600) * 4; }
        else { const ph = (now / 10000) * 6.283; tilt.tx = Math.sin(ph) * 5; tilt.ty = Math.cos(ph) * 8; }
      }
      tilt.cx = lerp(tilt.cx, tilt.tx, 0.06); tilt.cy = lerp(tilt.cy, tilt.ty, 0.06);
      tiltEl.style.setProperty("--rx", tilt.cx.toFixed(2) + "deg");
      tiltEl.style.setProperty("--ry", tilt.cy.toFixed(2) + "deg");
    }

    // marquesina
    if (!reduce) {
      const boost = Math.min(Math.abs(vel) * 0.25, 420);
      const skew = clamp(-vel / 180, -6, 6);
      marqRows.forEach((m) => {
        if (!m.half) return;
        m.pos += m.dir * (m.speed + boost) * dt;
        if (m.pos <= -m.half) m.pos += m.half;
        if (m.pos > 0) m.pos -= m.half;
        m.track.style.transform = `translate3d(${m.pos.toFixed(1)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
      });
    }

    // manifiesto
    if (rOficio && rOficio.top < H * 0.7) startCount();
    if (words.length && rMan && rOficio) {
      let p;
      if (sOficio.classList.contains("pin")) p = clamp((pinP(rOficio) - 0.08) / 0.62);
      else p = clamp((H * 0.88 - rMan.top) / (rMan.height + H * 0.3));
      const n = words.length;
      for (let i = 0; i < n; i++) {
        const v = reduce ? 1 : clamp(p * (n + 6) - i, 0, 1);
        words[i].style.setProperty("--v", v.toFixed(3));
      }
    }

    // servicios
    if (rHs && sHs.classList.contains("pin")) {
      const p = pinP(rHs);
      hsTrack.style.transform = `translate3d(${(-p * hsDist).toFixed(1)}px,0,0)`;
      sHs.style.setProperty("--hp", p.toFixed(4));
      const idx = Math.min(svcCards.length - 1, Math.round(p * (svcCards.length - 1)));
      if (hsCount) hsCount.textContent = String(idx + 1).padStart(2, "0") + " / " + String(svcCards.length).padStart(2, "0");
      if (hsBar) hsBar.style.setProperty("--hp", p.toFixed(4));
      svcCards.forEach((c) => {
        const cr = c.getBoundingClientRect();
        const off = clamp((cr.left + cr.width / 2 - W / 2) / W, -1, 1);
        c.style.setProperty("--off", off.toFixed(3));
      });
    } else if (hsTrack && rHs && rHs.top < H && rHs.bottom > 0) {
      // móvil: puntos según el scroll horizontal nativo
      let best = 0, bd = 1e9;
      svcCards.forEach((c, i) => {
        const cr = c.getBoundingClientRect();
        const d = Math.abs(cr.left + cr.width / 2 - W / 2);
        if (d < bd) { bd = d; best = i; }
      });
      dotIs.forEach((d, i) => d.classList.toggle("on", i === best));
    }

    // mantenimiento
    if (rMant && sMant.classList.contains("pin")) {
      const p = pinP(rMant);
      sMant.style.setProperty("--p", p.toFixed(4));
      sMant.style.setProperty("--q", smooth(0.38, 0.62, p).toFixed(4));
    }

    // a domicilio: la imagen se abre
    if (rDom && sDom.classList.contains("pin")) {
      const p = pinP(rDom);
      const e = easeIO(clamp(p / 0.6));
      const t = lerp(H * 0.22, 0, e), s = lerp(W * 0.11, 0, e), rad = lerp(32, 0, e);
      const esc = $("#escena");
      esc.style.setProperty("--t", t.toFixed(1) + "px");
      esc.style.setProperty("--s", s.toFixed(1) + "px");
      esc.style.setProperty("--r", rad.toFixed(1) + "px");
      esc.style.setProperty("--z", lerp(1.15, 1, e).toFixed(3));
      sDom.classList.toggle("txt-on", p > 0.6);
    }

    // proceso
    if (rTl && tl) {
      const p = clamp((H * 0.62 - rTl.top) / rTl.height);
      if (tlPath) tlPath.style.strokeDashoffset = (1 - p).toFixed(4);
      tl.style.setProperty("--tp", p.toFixed(4));
      steps.forEach((s) => {
        const nr = s.getBoundingClientRect();
        s.classList.toggle("active", nr.top < H * 0.62);
      });
    }

    // flips en móvil
    if (!canHover) {
      flips.forEach((f) => {
        if (f.dataset.manual) return;
        const fr = f.getBoundingClientRect();
        const c = fr.top + fr.height / 2;
        f.classList.toggle("flipped", c > H * 0.3 && c < H * 0.62);
      });
    }

    // pie
    if (rFoot && giant) {
      const p = clamp((H - rFoot.top) / (H + rFoot.height));
      giant.style.setProperty("--fx", ((0.5 - p) * 160).toFixed(1) + "px");
    }

    // puntos laterales
    let act = 0;
    secRects.forEach((sr, i) => { if (sr.top <= H * 0.4) act = i; });
    dotBtns.forEach((b, i) => b.classList.toggle("on", i === act));

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* ---------- Autodiagnóstico ---------- */
  (function diagnostico() {
    const eqWrap = $("#dxEq"), chipsWrap = $("#dxChips");
    if (!eqWrap || !chipsWrap) return;
    const DATA = {
      refri: { n: "refrigerador", s: ["No enfría", "Hace hielo de más", "Gotea agua", "Ruido fuerte", "No enciende"] },
      lav: { n: "lavadora", s: ["No desagua", "No centrifuga", "Vibra o brinca", "Fuga de agua", "No enciende"] },
      horno: { n: "horno", s: ["No calienta", "Calienta de más", "No enciende", "Puerta floja"] },
      com: { n: "equipo comercial (enfriador o vitrina)", s: ["No mantiene el frío", "Compresor ruidoso", "Hace hielo de más", "Luz o display apagado"] }
    };
    const needle = $("#needle"), label = $("#gaugeL"), msgEl = $("#dxMsg"), cta = $("#dxCta");
    let eq = null; const sel = new Set();
    function update() {
      const n = sel.size;
      const ang = !eq ? -80 : n === 0 ? -55 : Math.min(80, -40 + n * 38);
      if (needle) needle.style.setProperty("--ang", ang + "deg");
      if (label) label.textContent = !eq ? "Elija un equipo y sus síntomas" : n === 0 ? "Ahora elija sus síntomas" : n === 1 ? "Revisión recomendada" : n === 2 ? "Conviene revisarlo pronto" : "Revisión urgente";
      let m = "Hola, necesito servicio para mi equipo. Los encontré en su página web.";
      if (eq) {
        m = "Hola, necesito servicio para mi " + DATA[eq].n + "." + (n ? " Síntomas: " + Array.from(sel).join(", ") + "." : "") + " Los encontré en su página web.";
      }
      if (msgEl) msgEl.textContent = m;
      if (cta) { cta.setAttribute("data-wa", m); if (WHATSAPP_NUMERO) applyWa(cta); }
    }
    eqWrap.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-eq]"); if (!b) return;
      eq = b.dataset.eq; sel.clear();
      $$("button", eqWrap).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      chipsWrap.textContent = "";
      DATA[eq].s.forEach((txt, i) => {
        const c = document.createElement("button");
        c.type = "button"; c.textContent = txt; c.style.setProperty("--i", i);
        c.setAttribute("aria-pressed", "false");
        chipsWrap.appendChild(c);
      });
      update();
    });
    chipsWrap.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      if (on) sel.add(b.textContent); else sel.delete(b.textContent);
      update();
    });
    update();
  })();

  /* ---------- Preguntas frecuentes (altura animada) ---------- */
  $$(".faq details").forEach((d) => {
    const sum = $("summary", d), body = $(".faq-b", d);
    if (!sum || !body || reduce || !body.animate) return;
    sum.addEventListener("click", (e) => {
      e.preventDefault();
      if (d.dataset.busy) return;
      d.dataset.busy = "1";
      const done = () => { delete d.dataset.busy; body.style.height = ""; };
      if (d.open) {
        const h = body.offsetHeight;
        const a = body.animate({ height: [h + "px", "0px"], opacity: [1, 0] }, { duration: 300, easing: "ease" });
        a.onfinish = () => { d.open = false; done(); };
      } else {
        d.open = true;
        const h = body.offsetHeight;
        const a = body.animate({ height: ["0px", h + "px"], opacity: [0, 1] }, { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
        a.onfinish = done;
      }
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  (function formulario() {
    const form = $("#form");
    if (!form) return;
    const sent = $("#sent"), sentLink = $("#sentLink");
    const setErr = (id, msg) => {
      const el = $("#" + id), er = $(`.err[data-for="${id}"]`);
      if (er) er.textContent = msg || "";
      if (el && el.parentNode) el.parentNode.classList.toggle("bad", !!msg);
    };
    ["f-nombre", "f-equipo"].forEach((id) => {
      const el = $("#" + id);
      if (el) el.addEventListener("input", () => setErr(id, ""));
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMERO) return;
      const nombre = $("#f-nombre").value.trim(), equipo = $("#f-equipo").value;
      const falla = $("#f-falla").value.trim(), zona = $("#f-zona").value.trim();
      let ok = true;
      if (!nombre) { setErr("f-nombre", "¿Cómo le llamamos? Escriba su nombre."); ok = false; }
      if (!equipo) { setErr("f-equipo", "Elija qué equipo necesita revisión."); ok = false; }
      if (!ok) { const bad = $(".fld.bad input, .fld.bad select", form); if (bad) bad.focus(); return; }
      let m = `Hola, soy ${nombre}. Necesito servicio para: ${equipo}.`;
      if (falla) m += ` Falla: ${falla}.`;
      if (zona) m += ` Zona: ${zona}.`;
      m += " Los encontré en su página web.";
      const url = waUrl(m);
      if (sentLink) sentLink.href = url;
      if (sent) sent.hidden = false;
      const sx = $("#sentX");
      if (sx && sent) sx.onclick = () => { sent.hidden = true; };
      window.open(url, "_blank", "noopener");
    });
  })();
})();
