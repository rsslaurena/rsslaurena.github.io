// Portfolio — maquettes : mouvements et petites interactions.
// Tout le contenu reste visible sans JavaScript.
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Titre principal : mot à mot, depuis le flou ---------- */
  const splitWords = (el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.append(p); return; }
            const s = document.createElement("span");
            s.className = "w";
            s.style.setProperty("--i", i++);
            s.textContent = p;
            frag.append(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          if (child.matches("[data-unit]")) {
            child.classList.add("w");
            child.style.setProperty("--i", i++);
          } else {
            walk(child);
          }
        }
      });
    };
    walk(el);
    return i;
  };
  document.querySelectorAll("[data-words]").forEach(splitWords);

  /* ---------- Révélations au défilement ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

  /* ---------- Illustrations, expériences, progression : jouées une fois à l’arrivée ---------- */
  const fillIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); fillIO.unobserve(e.target); }
    });
  }, { threshold: 0.35 });
  document.querySelectorAll("[data-anim], .jobs, .progress").forEach((el) => fillIO.observe(el));

  /* ---------- Verbe tapé + artefact qui change ---------- */
  const typed = document.querySelector("[data-typed]");
  if (typed) {
    const wordEl = typed.querySelector(".word");
    const chip = document.querySelector("[data-chip]");
    const words = JSON.parse(typed.dataset.typed);
    const art = (k) => document.getElementById("chip-" + k);
    let idx = 0;

    const setChip = (key) => {
      if (!chip) return;
      const tpl = art(key);
      if (tpl) chip.innerHTML = tpl.innerHTML;
    };
    setChip(words[0].chip);

    if (!reduce) {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const run = async () => {
        await sleep(3200);
        for (;;) {
          const current = words[idx].text;
          for (let n = current.length; n >= 0; n--) {
            wordEl.textContent = current.slice(0, n);
            await sleep(45);
          }
          idx = (idx + 1) % words.length;
          chip && chip.classList.add("is-out");
          await sleep(260);
          setChip(words[idx].chip);
          chip && chip.classList.remove("is-out");
          const next = words[idx].text;
          for (let n = 1; n <= next.length; n++) {
            wordEl.textContent = next.slice(0, n);
            await sleep(85 + Math.random() * 60);
          }
          await sleep(2600);
        }
      };
      run();
    }
  }

  /* ---------- Copier l'adresse ---------- */
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const status = btn.parentElement.querySelector("[data-copy-status]");
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const t = document.createElement("textarea");
        t.value = value; document.body.append(t); t.select();
        document.execCommand("copy"); t.remove();
      }
      btn.classList.add("is-done");
      if (status) status.textContent = "Adresse copiée dans le presse-papiers";
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.classList.remove("is-done");
        if (status) status.textContent = "";
      }, 2200);
    });
  });

  /* ---------- Heure locale dans le pied de page ---------- */
  document.querySelectorAll("[data-clock]").forEach((el) => {
    const tick = () => {
      el.textContent = new Intl.DateTimeFormat("fr-FR", {
        hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris",
      }).format(new Date());
    };
    tick();
    setInterval(tick, 20000);
  });

  /* ---------- Sommaire de l'étude de cas ---------- */
  const toc = document.querySelector("[data-toc]");
  if (toc) {
    const links = [...toc.querySelectorAll("a")];
    const indicator = toc.querySelector(".indicator");
    const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
    const place = (a) => {
      indicator.style.translate = `0 ${a.offsetTop}px`;
      indicator.style.height = `${a.offsetHeight}px`;
      indicator.classList.add("on");
    };
    let hovered = null;
    const current = () => links.find((l) => l.getAttribute("aria-current") === "true") || links[0];
    const activate = (i) => {
      links.forEach((l, j) => l.setAttribute("aria-current", j === i ? "true" : "false"));
      place(hovered || links[i]);
    };
    const pulse = (el) => { el.classList.remove("is-pulse"); void el.offsetWidth; el.classList.add("is-pulse"); };
    links.forEach((a) => {
      a.addEventListener("pointerenter", () => { hovered = a; place(a); });
      a.addEventListener("click", () => { hovered = a; place(a); pulse(indicator); });
    });
    toc.addEventListener("pointerleave", () => { hovered = null; place(current()); });
    const onScroll = () => {
      const y = window.innerHeight * 0.35;
      let current = 0;
      sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < y) current = i; });
      activate(current);
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    onScroll();
  }

  /* ---------- Onglets Level up ---------- */
  document.querySelectorAll("[data-tabs]").forEach((wrap) => {
    const tabs = [...wrap.querySelectorAll('[role="tab"]')];
    const thumb = wrap.querySelector(".thumb");
    const move = (t) => {
      thumb.style.width = `${t.offsetWidth}px`;
      thumb.style.translate = `${t.offsetLeft}px 0`;
    };
    const select = (t, focus) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute("aria-selected", on);
        x.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(x.getAttribute("aria-controls"));
        if (on && panel.hidden) {
          panel.hidden = false;
          panel.classList.remove("is-entering");
          void panel.offsetWidth;
          panel.classList.add("is-entering");
        } else if (!on) {
          panel.hidden = true;
        }
      });
      move(t);
      if (focus) t.focus();
    };
    const selected = () => tabs.find((x) => x.getAttribute("aria-selected") === "true") || tabs[0];
    wrap.addEventListener("pointerleave", () => move(selected()));
    tabs.forEach((t, i) => {
      t.addEventListener("pointerenter", () => move(t));
      t.addEventListener("click", () => { select(t); thumb.classList.remove("is-pulse"); void thumb.offsetWidth; thumb.classList.add("is-pulse"); });
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const d = e.key === "ArrowRight" ? 1 : -1;
          select(tabs[(i + d + tabs.length) % tabs.length], true);
          e.preventDefault();
        }
      });
    });
    const start = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
    requestAnimationFrame(() => move(start));
    addEventListener("resize", () => move(tabs.find((t) => t.getAttribute("aria-selected") === "true")));
    document.fonts && document.fonts.ready.then(() => move(tabs.find((t) => t.getAttribute("aria-selected") === "true")));
  });


  /* ---------- Sélecteur de palette (outil de maquette) ---------- */
  const themes = [
    { id: "", label: "Papier", sw: ["#f4f2ee", "#151413", "#f6d743"] },
    { id: "vin", label: "Lie-de-vin", sw: ["#e3ddcf", "#591e21", "#51471b"] },
    { id: "chartreuse", label: "Chartreuse", sw: ["#e5e3da", "#5a1d22", "#bfb065"] },
    { id: "terre", label: "Terre", sw: ["#f5eee2", "#86554f", "#9f844d"] },
    { id: "teal", label: "Teal 2026", sw: ["#f3f1ec", "#1f5c63", "#f4b693"] },
    { id: "beurre", label: "Vin & beurre", sw: ["#f7f2e9", "#6a1f29", "#f2d36b"] },
    { id: "cacao", label: "Cacao & wasabi", sw: ["#f4efe8", "#4a3a32", "#d6e46a"] },
    { id: "marine", label: "Marine & taupe", sw: ["#f1f0e6", "#243956", "#a6b7c9"] },
    { id: "pierre", label: "Pierre & graphite", sw: ["#f3f1ec", "#2e2c29", "#dccfb4"] },
    { id: "pierre-etain", label: "Pierre étain", sw: ["#f3f1ec", "#2e2c29", "#cfc7b8"] },
    { id: "pierre-chrome", label: "Pierre chrome", sw: ["#f1f1ef", "#2d2f32", "#b4bcc6"] },
    { id: "pierre-champagne", label: "Pierre champagne", sw: ["#f3f1ec", "#2e2c29", "#d8c393"] },
    { id: "pierre-holo", label: "Pierre holo", sw: ["#f1f1ef", "#2d2f32", "#c9e8e4"] },
    { id: "pierre-vin", label: "Pierre + bordeaux", sw: ["#f3f1ec", "#2e2c29", "#7a1f2b"] },
    { id: "pierre-cobalt", label: "Pierre + cobalt", sw: ["#f3f1ec", "#2e2c29", "#2a45c4"] },
    { id: "pierre-citron", label: "Pierre + citron", sw: ["#f3f1ec", "#2e2c29", "#d4e05a"] },
    { id: "sauge", label: "Lin & sauge", sw: ["#f2f1ea", "#46564a", "#cfdcc0"] },
  ];
  const fromUrl = new URLSearchParams(location.search).get("palette");
  const applyTheme = (id) => {
    if (id) root.dataset.theme = id; else delete root.dataset.theme;
    try { localStorage.setItem("palette", id); } catch {}
    document.querySelectorAll(".palette-picker button[data-id]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
  };
  const picker = document.createElement("div");
  picker.className = "palette-picker";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "Palette de la maquette");
  picker.innerHTML = "<span>Palette</span>" + themes.map((t) =>
    `<button type="button" data-id="${t.id}" aria-pressed="false"><i aria-hidden="true">${t.sw.map((c) => `<b style="background:${c}"></b>`).join("")}</i>${t.label}</button>`).join("")
    + '<span class="sep-v" aria-hidden="true"></span><button type="button" class="grain-toggle" aria-pressed="true">Grain</button>';
  // barre de palettes retirée (outil de maquette) : document.body.append(picker);
  const grainBtn = picker.querySelector(".grain-toggle");
  const setGrain = (on) => {
    root.classList.toggle("no-grain", !on);
    grainBtn.setAttribute("aria-pressed", String(on));
    try { localStorage.setItem("grain", on ? "1" : "0"); } catch {}
  };
  setGrain(new URLSearchParams(location.search).get("grain") !== "0" && localStorage.getItem("grain") !== "0");
  grainBtn.addEventListener("click", (e) => { e.stopPropagation(); setGrain(root.classList.contains("no-grain")); });
  picker.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    if (document.startViewTransition && !reduce) document.startViewTransition(() => applyTheme(b.dataset.id));
    else applyTheme(b.dataset.id);
  });
  applyTheme(fromUrl !== null ? fromUrl : (root.dataset.theme || ""));

  /* ---------- Morphing carte → étude de cas (View Transitions) ---------- */
  // Seul le visuel cliqué porte le nom partagé, pour que le navigateur
  // sache quel élément doit se transformer en image d'en-tête.
  const KEY = "vt-project";
  document.querySelectorAll("[data-project]").forEach((card) => {
    card.addEventListener("click", () => {
      const v = card.querySelector(".visual");
      if (v) v.style.viewTransitionName = "case-visual";
      sessionStorage.setItem(KEY, card.dataset.project);
    });
  });
  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    const id = sessionStorage.getItem(KEY);
    const card = id && document.querySelector(`[data-project="${id}"]`);
    if (!card) return;
    const v = card.querySelector(".visual");
    v.style.viewTransitionName = "case-visual";
    e.viewTransition.finished.finally(() => {
      v.style.viewTransitionName = "";
    });
  });
  // En quittant une page : un visuel ou un titre partagé hors de l'écran
  // ne doit pas « voler » depuis le haut de la page vers la suivante.
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    document.querySelectorAll(".case-visual, [data-project] .visual").forEach((el) => {
      const r = el.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < innerHeight;
      if (!visible) el.style.viewTransitionName = "none";
    });
  });

  // Retour arrière depuis le cache : on retire les noms laissés par le clic.
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    document.querySelectorAll("[data-project] .visual").forEach((el) => {
      el.style.viewTransitionName = "";
    });
  });
})();

/* ---------- Agrandir une image au clic ---------- */
(() => {
  const imgs = document.querySelectorAll(".case-visual img, .steps figure img, .steps .grid2 img, .steps .trio img, .steps .bs-row img, .steps .fixes img, .steps .insights img");
  if (!imgs.length || typeof HTMLDialogElement === "undefined") return;

  const dlg = document.createElement("dialog");
  dlg.className = "lightbox";
  dlg.setAttribute("aria-label", "Image agrandie");
  dlg.innerHTML = '<button class="lb-close" type="button" aria-label="Fermer l’image agrandie"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><figure><img alt=""><figcaption></figcaption></figure>';
  document.body.append(dlg);
  const big = dlg.querySelector("img");
  const cap = dlg.querySelector("figcaption");
  let opener = null;

  const open = (img) => {
    opener = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    const fc = img.closest("figure")?.querySelector("figcaption");
    cap.textContent = fc ? fc.textContent : "";
    cap.hidden = !cap.textContent;
    dlg.showModal();
  };
  dlg.addEventListener("close", () => { opener?.focus({ preventScroll: true }); });
  dlg.addEventListener("click", (e) => { if (e.target !== big) dlg.close(); });

  imgs.forEach((img) => {
    img.classList.add("zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Agrandir l’image" + (img.alt ? " : " + img.alt : ""));
    img.addEventListener("click", () => open(img));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img); }
    });
  });
})();


/* ---------- Mode clair / sombre ---------- */
(() => {
  const root = document.documentElement;
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const icon = (dark) => dark
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8 8 0 0 1 9.4 4a8 8 0 1 0 10.6 10.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  let btn = document.querySelector(".mode-toggle");
  const created = !btn;
  if (created) { btn = document.createElement("button"); btn.type = "button"; btn.className = "mode-toggle"; }
  const sync = () => {
    const dark = root.dataset.mode === "dark";
    btn.innerHTML = icon(dark);
    btn.setAttribute("aria-label", dark ? "Passer en mode clair" : "Passer en mode sombre");
    btn.setAttribute("aria-pressed", String(dark));
  };
  btn.addEventListener("click", () => {
    const go = () => {
      if (root.dataset.mode === "dark") delete root.dataset.mode; else root.dataset.mode = "dark";
      try { localStorage.setItem("mode", root.dataset.mode || "light"); } catch {}
      sync();
    };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(go); else go();
  });
  sync();
  // hors de la barre de navigation, tout à droite
  if (created) document.body.append(btn);
})();

/* ---------- Reflet holographique qui suit la souris (palette Pierre holo) ---------- */
(() => {
  const set = (el, e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
    el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
  };
  document.querySelectorAll(".project .visual, .next .art, .case-visual .art").forEach((el) => {
    el.classList.add("foil");
    el.addEventListener("pointermove", (e) => set(el, e));
  });
})();

/* ---------- Boutons en métal chromatique : la lumière suit la souris ---------- */
(() => {
  document.querySelectorAll(".nav .cta, .copy, .btn-cta").forEach((el) => {
    el.classList.add("metal-btn");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--bx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      el.style.setProperty("--by", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });
  });
})();

/* ---------- Nav : le fond de la page en cours glisse vers le lien survolé, comme une bulle ----------
   Le bord qui part en premier file vite, l autre suit un peu plus tard : la pastille s étire puis se resserre. */
(() => {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a:not(.cta)")];
  const pill = document.createElement("span");
  pill.className = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  nav.prepend(pill);
  const current = () => nav.querySelector("a[aria-current=\"page\"]");
  let lastLeft = null;
  const place = (a, instant) => {
    if (!a || !a.offsetWidth) { pill.classList.remove("on"); return; }
    const left = a.offsetLeft;
    const right = nav.clientWidth - (a.offsetLeft + a.offsetWidth);
    const toRight = lastLeft !== null && left > lastLeft;
    const toLeft = lastLeft !== null && left < lastLeft;
    pill.classList.toggle("go-right", toRight);
    pill.classList.toggle("go-left", toLeft);
    if (instant) pill.classList.add("instant");
    pill.style.left = left + "px";
    pill.style.right = right + "px";
    pill.classList.add("on");
    lastLeft = left;
    if (instant) requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.remove("instant")));
  };
  links.forEach((a) => a.addEventListener("pointerenter", () => place(a)));
  nav.addEventListener("pointerleave", () => place(current()));
  const init = () => place(current(), true);
  init();
  addEventListener("resize", init);
  document.fonts && document.fonts.ready.then(init);
})();


/* ---------- Couper les animations : bouton à côté de la lune + détection des appareils qui peinent ---------- */
(() => {
  const root = document.documentElement;
  const btn = document.querySelector(".motion-toggle");
  const icons = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11M15 6.5v11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.2v11.6l9.2-5.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  };
  const off = () => root.classList.contains("no-motion");
  const sync = () => {
    if (!btn) return;
    btn.innerHTML = off() ? icons.play : icons.pause;
    btn.setAttribute("aria-pressed", String(off()));
    btn.setAttribute("aria-label", off() ? "Remettre les animations" : "Couper les animations");
    btn.title = off() ? "Remettre les animations" : "Couper les animations";
  };
  const set = (isOff, remember) => {
    root.classList.toggle("no-motion", isOff);
    if (remember) { try { localStorage.setItem("motion", isOff ? "off" : "on"); } catch {} }
    sync();
  };

  /* Message affiché quand le site coupe lui-même les animations */
  let toast = null;
  const hideToast = () => {
    if (!toast) return;
    const t = toast; toast = null;
    t.classList.remove("on");
    setTimeout(() => t.remove(), 400);
  };
  const showToast = () => {
    toast = document.createElement("div");
    toast.className = "motion-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = '<p>Votre appareil semble ralentir : j’ai coupé les animations pour que la navigation reste fluide.</p><div><button type="button" data-act="on">Les remettre</button><button type="button" data-act="ok">D’accord</button></div>';
    toast.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.act === "on") set(false, true);
      if (b.dataset.act === "ok") { try { localStorage.setItem("motion", "off"); } catch {} }
      hideToast();
    });
    document.body.append(toast);
    requestAnimationFrame(() => toast && toast.classList.add("on"));
  };

  if (btn) btn.addEventListener("click", () => { set(!off(), true); hideToast(); });
  sync();

  /* Détection : seulement si la personne n'a encore rien choisi */
  let choice = null;
  try { choice = localStorage.getItem("motion"); } catch {}
  if (choice) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const conn = navigator.connection;
  if ((conn && conn.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2)) { set(true, false); showToast(); return; }
  // on mesure la fluidité pendant 1,5 s, une seconde après le chargement
  setTimeout(() => {
    // onglet en arrière-plan : le navigateur ralentit tout exprès, la mesure ne voudrait rien dire
    if (document.hidden) return;
    let aborted = false;
    document.addEventListener("visibilitychange", () => { aborted = true; }, { once: true });
    const times = [];
    let last = performance.now();
    const start = last;
    const tick = (t) => {
      if (aborted) return;
      times.push(t - last); last = t;
      if (t - start < 1500) { requestAnimationFrame(tick); return; }
      times.sort((a, b) => a - b);
      const median = times[Math.floor(times.length / 2)] || 16;
      const slow = times.filter((d) => d > 50).length / times.length;
      if (median > 45 || slow > 0.35) { set(true, false); showToast(); }
    };
    requestAnimationFrame(tick);
  }, 1000);
})();

/* ---------- Métal « mercure » : un filtre d'ondulation lente pour les surfaces métal (boutons, carte du pied de page) ---------- */
(() => {
  if (document.getElementById("mercury")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <filter id="mercury" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="3" result="t">
        <animate attributeName="baseFrequency" dur="18s" values="0.008 0.012;0.012 0.008;0.008 0.012" repeatCount="indefinite"/>
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="90" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="mercury-sm" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.04" numOctaves="2" seed="5" result="t">
        <animate attributeName="baseFrequency" dur="10s" values="0.02 0.04;0.035 0.025;0.02 0.04" repeatCount="indefinite"/>
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="26" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs></svg>`;
  const svg = wrap.firstElementChild;
  svg.id = "mercury-defs";
  document.body.prepend(svg);
})();

/* ---------- Survol des projets : le visuel s'incline légèrement vers la souris et capte la lumière ---------- */
(() => {
  if (!matchMedia("(pointer: fine)").matches) return;
  document.querySelectorAll(".project").forEach((card) => {
    const visual = card.querySelector(".visual");
    if (!visual) return;
    card.addEventListener("pointermove", (e) => {
      if (document.documentElement.classList.contains("no-motion")) return;
      const r = visual.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      visual.style.setProperty("--ry", ((x - 0.5) * 5).toFixed(2) + "deg");
      visual.style.setProperty("--rx", ((0.5 - y) * 4).toFixed(2) + "deg");
      visual.style.setProperty("--lx", (x * 100).toFixed(1) + "%");
      visual.style.setProperty("--ly", (y * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", () => {
      visual.style.setProperty("--ry", "0deg");
      visual.style.setProperty("--rx", "0deg");
    });
  });
})();

/* ---------- Flou progressif en bas de l écran : le contenu se dissout doucement en défilant dessous ---------- */
(() => {
  const edge = document.createElement("div");
  edge.className = "edge-blur";
  edge.setAttribute("aria-hidden", "true");
  edge.innerHTML = "<i></i><i></i><i></i>";
  document.body.append(edge);
})();

/* ---------- Curseur : un cercle léger qui suit la souris, s'agrandit sur ce qui est cliquable ----------
   Le curseur du système reste visible (précision, accessibilité) ; le cercle n'est qu'un accompagnement. */
(() => {
  if (!matchMedia("(pointer: fine)").matches) return;
  const ring = document.createElement("div");
  ring.className = "cursor-ring";
  ring.setAttribute("aria-hidden", "true");
  document.body.append(ring);
  // un point qui suit la souris exactement, à la place de la flèche du système (masquée)
  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.append(dot);
  document.documentElement.classList.add("has-cursor");
  const clickable = "a, button, [role='tab'], label, select, summary, input, textarea, .project, .zoomable";
  let x = -100, y = -100, cx = -100, cy = -100, raf = null;
  const loop = () => {
    const still = document.documentElement.classList.contains("no-motion");
    cx += (x - cx) * (still ? 1 : 0.42);
    cy += (y - cy) * (still ? 1 : 0.42);
    ring.style.translate = `${cx}px ${cy}px`;
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.2 ? requestAnimationFrame(loop) : null;
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    dot.style.translate = `${x}px ${y}px`;
    ring.classList.add("on"); dot.classList.add("on");
    const t = e.target.closest && e.target.closest(clickable);
    ring.classList.toggle("is-link", !!t); dot.classList.toggle("is-link", !!t);
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  addEventListener("pointerdown", () => ring.classList.add("is-down"));
  addEventListener("pointerup", () => ring.classList.remove("is-down"));
  const hide = () => { ring.classList.remove("on"); dot.classList.remove("on"); };
  document.addEventListener("pointerleave", hide);
  addEventListener("blur", hide);
})();

/* ---------- Tout le contenu arrive en douceur au défilement ----------
   On marque automatiquement les blocs de contenu (paragraphes, visuels, cartes, listes…) ;
   les frères d'un même groupe arrivent légèrement décalés. L'en-tête de chaque page a déjà sa propre arrivée. */
(() => {
  const sel = [
    ".step > *", ".brief > div", ".work > li", ".jobs > li", ".levels > li", ".tools2 > div",
    ".tl-col > .section-head", ".tl-col > .lu-intro", ".tl-col > .tabs", ".section-head", ".band-title",
    ".cv", ".contact-card", ".contact .colophon", ".legal > section", ".next",
    ".bs-row > *", ".bs-swatches > li", ".fixes > li", ".decisions > li", ".insights > figure",
    ".boards > img", ".stats > *", ".exp-grid > *", ".exp-head > *"
  ].join(", ");
  const skip = ".hero, .about-hero, .case-head, [data-reveal]";
  const items = [...document.querySelectorAll(sel)].filter((el) => !el.closest(skip) && !el.hasAttribute("data-reveal"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
  items.forEach((el) => {
    // décalage selon la place parmi les frères marqués (plafonné pour ne pas attendre)
    const sibs = [...el.parentElement.children].filter((c) => items.includes(c));
    el.style.setProperty("--i", Math.min(sibs.indexOf(el), 5));
    el.setAttribute("data-reveal", "");
    io.observe(el);
  });
})();

/* ---------- Flèches : remonter tout en haut / descendre tout en bas (dans la barre des préférences) ---------- */
(() => {
  const bar = document.querySelector(".prefs-bar");
  if (!bar) return;
  const mk = (cls, label, path) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "jump " + cls; b.setAttribute("aria-label", label); b.title = label;
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    return b;
  };
  const up = mk("jump-up", "Remonter tout en haut", "M12 19V5M6 11l6-6 6 6");
  const down = mk("jump-down", "Descendre tout en bas", "M12 5v14M6 13l6 6 6-6");
  const sep = document.createElement("span"); sep.className = "prefs-sep"; sep.setAttribute("aria-hidden", "true");
  bar.prepend(up, down, sep);
  const go = (top) => {
    const still = document.documentElement.classList.contains("no-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: still ? "instant" : "smooth" });
  };
  up.addEventListener("click", () => go(0));
  down.addEventListener("click", () => go(document.documentElement.scrollHeight));
  const sync = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    up.disabled = scrollY < 40;
    down.disabled = scrollY > max - 40;
  };
  addEventListener("scroll", sync, { passive: true });
  addEventListener("resize", sync);
  sync();
})();

/* ---------- Icône du bouton d'animations : une petite étincelle (barrée quand elles sont coupées) ---------- */
(() => {
  const btn = document.querySelector(".motion-toggle");
  if (!btn) return;
  const on = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M18.5 16.5c.2 1.3.9 2 2.2 2.2-1.3.2-2 .9-2.2 2.2-.2-1.3-.9-2-2.2-2.2 1.3-.2 2-.9 2.2-2.2z" fill="currentColor"/></svg>';
  const off = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity=".55"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const paint = () => { btn.innerHTML = document.documentElement.classList.contains("no-motion") ? off : on; };
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
})();

/* ---------- Frises qui défilent sur le côté : le fondu à droite disparaît une fois arrivé au bout ---------- */
(() => {
  document.querySelectorAll(".week").forEach((w) => {
    const sync = () => w.classList.toggle("at-end", w.scrollLeft + w.clientWidth >= w.scrollWidth - 2);
    w.addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", sync);
    sync();
  });
})();
