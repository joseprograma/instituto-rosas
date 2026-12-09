/* Instituto Rosas — interações do site */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const WHATS = "5598982021697"; // (98) 98202-1697 — número da apresentação da marca

  const yEl = $("#year"); if (yEl) yEl.textContent = new Date().getFullYear();

  /* ---------- Links do WhatsApp com mensagem pronta ---------- */
  $$("[data-whats]").forEach(a => (a.href = `https://wa.me/${WHATS}?text=${encodeURIComponent(a.dataset.whats)}`));

  /* ---------- Cabeçalho, barra de progresso e índice ---------- */
  const header = $(".header");
  const bar = $(".progress span");
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle("is-solid", y > 30 || document.body.classList.contains("page-inner"));
    if (bar) {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const spyLinks = $$(".petals-nav a, .nav a:not(.btn)");
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const id = "#" + e.target.id;
      spyLinks.forEach(a => a.classList.toggle("is-current", a.getAttribute("href") === id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => spy.observe(s));

  /* ---------- Voltar ao topo (logo, índice e rodapé) ---------- */
  $$("[data-top]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname + location.search);
  }));

  /* ---------- Apoie: vai direto ao cartão de doação ---------- */
  const donate = $("#doar");
  // As fotos carregam durante a rolagem e empurram o cartão:
  // recalcula o destino enquanto a página cresce, até ela estabilizar.
  const donateTop = () => {
    const head = $("#topo").offsetHeight;
    const dock = $(".dock");
    const foot = dock && getComputedStyle(dock).display !== "none" ? dock.offsetHeight : 0;
    const room = innerHeight - head - foot;
    const r = donate.getBoundingClientRect();
    // desconta o deslize da animação de entrada, para mirar na posição final do cartão
    const t = getComputedStyle(donate).transform;
    const shift = t && t !== "none" ? new DOMMatrixReadOnly(t).m42 : 0;
    const gap = r.height < room ? (room - r.height) / 2 : 12;
    return Math.max(0, r.top - shift + scrollY - head - gap);
  };
  let stopFollow = () => {};
  const goDonate = smooth => {
    if (!donate) return;
    stopFollow();
    donate.classList.add("is-in");
    const behavior = smooth && !reduce ? "smooth" : "auto";
    const go = () => scrollTo({ top: donateTop(), behavior });
    go();
    const ro = new ResizeObserver(go);
    ro.observe(document.body);
    let timer;
    const userMoved = () => stopFollow();
    stopFollow = () => {
      ro.disconnect(); clearTimeout(timer);
      removeEventListener("wheel", userMoved); removeEventListener("touchstart", userMoved); removeEventListener("keydown", userMoved);
      stopFollow = () => {};
    };
    addEventListener("wheel", userMoved, { passive: true });
    addEventListener("touchstart", userMoved, { passive: true });
    addEventListener("keydown", userMoved);
    timer = setTimeout(() => { stopFollow(); if (Math.abs(donateTop() - scrollY) > 4) go(); }, 3000);
    donate.classList.remove("is-flash");
    void donate.offsetWidth;
    donate.classList.add("is-flash");
    donate.focus({ preventScroll: true });
  };
  $$('a[href="#doar"]').forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    setTimeout(() => goDonate(true), 0); // depois do menu do celular fechar
  }));

  /* ---------- Menu do celular ---------- */
  const toggle = $(".nav-toggle");
  const nav = $("#menu");
  if (toggle) {
    const setMenu = open => {
      toggle.setAttribute("aria-expanded", open);
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      nav.classList.toggle("is-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    };
    toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
    $$("a", nav).forEach(a => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", e => e.key === "Escape" && setMenu(false));
    addEventListener("resize", () => innerWidth > 1120 && toggle.getAttribute("aria-expanded") === "true" && setMenu(false));
  }

  /* ---------- Animação de entrada ("florescer") ---------- */
  const reveal = el => {
    if (el.classList.contains("is-in")) return;
    el.classList.add("is-in");
    grow.unobserve(el);
    // terminada a animação, tira o recorte para não cortar sombras
    setTimeout(() => el.classList.add("is-done"), 1600);
  };
  const grow = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) reveal(e.target); });
  }, { threshold: 0, rootMargin: "0px 0px -30px 0px" });
  const growEls = $$(".grow");
  growEls.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains("grow"));
    el.style.setProperty("--d", (Math.min(sibs.indexOf(el), 6) * 0.08) + "s");
    grow.observe(el);
  });
  // rede de segurança: rolagem muito rápida pode pular um bloco; tudo que já passou da tela aparece
  let growTick = false;
  const growCheck = () => {
    growTick = false;
    const H = innerHeight;
    growEls.forEach(el => { if (!el.classList.contains("is-in") && el.getBoundingClientRect().top < H) reveal(el); });
  };
  addEventListener("scroll", () => { if (!growTick) { growTick = true; setTimeout(growCheck, 120); } }, { passive: true });

  /* ---------- Fotos inteiras: fundo desfocado da própria foto ---------- */
  $$(".fit img").forEach(img => img.parentElement.style.setProperty("--src", `url("${img.currentSrc || img.src}")`));

  /* ---------- Flor de fotos do topo com profundidade ---------- */
  const collage = $("[data-parallax]");
  if (collage && !reduce && matchMedia("(pointer:fine)").matches) {
    const items = $$("[data-depth]", collage);
    let raf;
    $(".hero").addEventListener("pointermove", e => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
        items.forEach(it => {
          const d = +it.dataset.depth;
          it.style.translate = `${-x * d}px ${-y * d}px`;
        });
      });
    });
  }

  /* ---------- Pétalas do topo: foto inteira + troca de fotos, uma de cada vez, no sentido do relógio ---------- */
  // Tamanho máximo da foto para caber INTEIRA na pétala (cantos arredondados de 57%), sem cortar ninguém.
  // A foto tem cantos arredondados (RO, em fração da pétala), o que deixa ela um pouco maior sem bater na curva.
  const R = 0.57, RO = 0.065, E = R - 0.5 - RO, RR = R - RO + 0.004;
  const encaixar = foto => {
    const k = (foto.naturalHeight / foto.naturalWidth) || (foto.height / foto.width) || 0.75;
    const A = 1 + k * k, B = 2 * E * (1 + k), C = 2 * E * E - RR * RR;
    let a = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);      // meia largura (fração da pétala)
    a = Math.min(a, 0.5, 0.5 / k);
    foto.style.setProperty("--w", (a * 200).toFixed(2) + "%");
    foto.style.setProperty("--h", (a * k * 200).toFixed(2) + "%");
  };
  const petalas = ["tl", "tr", "br", "bl"].map(k => $(".petal--" + k)).filter(Boolean);
  petalas.forEach(f => {
    const foto = $(".petal__foto", f);
    if (foto.complete) encaixar(foto); else foto.addEventListener("load", () => encaixar(foto), { once: true });
  });
  if (petalas.length && !reduce) {
    petalas.forEach(f => {
      f._fotos = [$(".petal__foto", f).getAttribute("src"), ...f.dataset.fotos.split(" ").map(n => `assets/img/thumbs/rosas-${n}.webp`)];
      f._i = 0;
    });
    let vez = 0, visivel = true, ocupado = false;
    const trocar = async () => {
      if (!visivel || document.hidden || ocupado) return;
      ocupado = true;
      const f = petalas[vez % petalas.length]; vez++;
      f._i = (f._i + 1) % f._fotos.length;
      const src = f._fotos[f._i];
      const pre = new Image(); pre.src = src;
      try { await pre.decode(); } catch { ocupado = false; return; }
      const atual = $(".petal__slide:not(.is-off)", f);
      let nova = [...f.querySelectorAll(".petal__slide")].find(el => el !== atual);
      if (!nova) {
        nova = document.createElement("div"); nova.className = "petal__slide is-off";
        nova.innerHTML = '<img class="petal__fundo" alt=""><img class="petal__foto" alt="">';
        f.appendChild(nova);
      }
      const [fundo, foto] = nova.querySelectorAll("img");
      [fundo, foto].forEach(im => { im.width = pre.naturalWidth; im.height = pre.naturalHeight; im.src = src; });
      encaixar(foto);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      nova.classList.remove("is-off"); atual.classList.add("is-off");
      ocupado = false;
    };
    setTimeout(() => setInterval(trocar, 2800), 2200);
    new IntersectionObserver(es => es.forEach(e => (visivel = e.isIntersecting))).observe($(".flower"));
  }

  /* ---------- Laço "somos": fitas em onda com as palavras correndo pela curva ---------- */
  const laco = $(".laco");
  if (laco) {
    const svg = $(".laco__svg", laco);
    const fitas = [
      { path: $("#laco-fita-a"), txt: $(".laco__txt--a", laco), fase: 0, amp: 0.30, onda: 1.0, vel: -38 },
      { path: $("#laco-fita-b"), txt: $(".laco__txt--b", laco), fase: Math.PI, amp: 0.22, onda: 1.0, vel: 26 }
    ];
    let W = 0, H = 0, rodando = false, ultimo = 0;
    // onda suave feita de curvas (Q + T): sobe e desce como uma fita de cetim
    const onda = (w, h, amp, fase) => {
      const meio = h / 2, A = h * amp, L = Math.max(520, Math.min(980, w * 0.75)), meia = L / 2;
      const x0 = -meia - (fase / Math.PI) * meia;
      let d = `M${x0.toFixed(1)},${meio}`;
      d += ` Q${(x0 + meia / 2).toFixed(1)},${(meio - 2 * A).toFixed(1)} ${(x0 + meia).toFixed(1)},${meio}`;
      for (let x = x0 + 2 * meia; x < w + 2 * meia; x += meia) d += ` T${x.toFixed(1)},${meio}`;
      return d;
    };
    const montar = () => {
      const r = svg.getBoundingClientRect();
      if (!r.width || (Math.round(r.width) === W && Math.round(r.height) === H)) return;
      W = Math.round(r.width); H = Math.round(r.height);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      fitas.forEach(f => {
        f.path.setAttribute("d", onda(W, H, f.amp, f.fase));
        const tp = f.txt.firstElementChild, frase = f.txt.dataset.frase;
        tp.textContent = frase;
        f.unidade = f.txt.getComputedTextLength() || 400;
        f.total = f.path.getTotalLength();
        tp.textContent = frase.repeat(Math.ceil(f.total / f.unidade) + 2);
        f.pos = f.pos || 0;
        tp.setAttribute("startOffset", (f.pos - f.unidade).toFixed(1));
      });
    };
    const passo = t => {
      if (!rodando) return;
      const dt = Math.min(64, t - (ultimo || t)) / 1000; ultimo = t;
      fitas.forEach(f => {
        f.pos = ((f.pos + f.vel * dt) % f.unidade + f.unidade) % f.unidade; // fica entre 0 e uma frase
        f.txt.firstElementChild.setAttribute("startOffset", (f.pos - f.unidade).toFixed(1));
      });
      requestAnimationFrame(passo);
    };
    const iniciar = () => { montar(); if (reduce || rodando) return; rodando = true; ultimo = 0; requestAnimationFrame(passo); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { W = 0; montar(); });
    montar();
    new ResizeObserver(montar).observe(svg);
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) iniciar(); else rodando = false; })).observe(laco);
  }

  /* ---------- Cartões com inclinação e brilho nos botões ---------- */
  if (!reduce && matchMedia("(pointer:fine)").matches) {
    $$("[data-tilt]").forEach(card => {
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-6px)`;
      });
      card.addEventListener("pointerleave", () => (card.style.transform = ""));
    });
    $$(".btn").forEach(b => b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--mx", e.clientX - r.left + "px");
      b.style.setProperty("--my", e.clientY - r.top + "px");
    }));
  }

  /* ---------- Galeria ---------- */
  // [número, categoria, legenda, largura, altura] — o tamanho reserva o espaço antes da foto carregar
  const photos = (
    [["01","acoes","Encontro com as Rosas",560,420],
    ["02","acoes","Ação com a faixa do Instituto Rosas",560,420],
    ["03","oficinas","Entrega de certificado",560,371],
    ["04","festas","Confraternização de Natal",560,420],
    ["05","encontros","Encontro do Instituto Rosas",560,315],
    ["06","oficinas","Oficina de maquiagem",420,560],
    ["07","acoes","Atividade física em grupo",420,560],
    ["08","encontros","Encontro à noite",560,420],
    ["09","acoes","Ação com a faixa do Instituto Rosas",420,560],
    ["10","festas","Confraternização de Natal",420,560],
    ["11","encontros","Encontro do Instituto Rosas",560,420],
    ["12","oficinas","Turma reunida",560,358],
    ["13","acoes","Encontro com as Rosas",560,420],
    ["14","encontros","Momento de fala em encontro",560,374],
    ["15","acoes","Atividade física em grupo",420,560],
    ["16","festas","Dia de entregas",350,560],
    ["17","oficinas","Oficina de maquiagem",420,560],
    ["18","encontros","Encontro do Instituto Rosas",560,420],
    ["19","acoes","Ação com a faixa do Instituto Rosas",420,560],
    ["20","encontros","Palestra",421,560],
    ["21","oficinas","Turma reunida",560,420],
    ["22","acoes","Atividade física em grupo",420,560],
    ["23","encontros","Encontro do Instituto Rosas",560,420],
    ["24","festas","Dia de entregas",420,560],
    ["25","acoes","Encontro com as Rosas",420,560],
    ["26","encontros","Momento de fala em encontro",560,376],
    ["27","oficinas","Turma reunida",560,340],
    ["28","acoes","Atividade física em grupo",420,560],
    ["29","encontros","Encontro à noite",560,374],
    ["30","festas","Dia de entregas",420,560],
    ["31","acoes","Ação com a faixa do Instituto Rosas",420,560],
    ["32","encontros","Palestra",421,560],
    ["33","oficinas","Turma reunida",560,420],
    ["34","acoes","Aulão ao ar livre",560,259],
    ["35","encontros","Encontro do Instituto Rosas",560,374],
    ["36","acoes","Atividade física em grupo",420,560],
    ["37","encontros","Encontro do Instituto Rosas",315,560],
    ["38","acoes","Ação com a faixa do Instituto Rosas",420,560],
    ["39","encontros","Encontro do Instituto Rosas",560,420],
    ["40","acoes","Atividade física em grupo",560,252],
    ["41","encontros","Encontro do Instituto Rosas",560,420],
    ["42","acoes","Atividade física em grupo",420,560],
    ["43","encontros","Encontro do Instituto Rosas",420,560],
    ["44","acoes","Encontro com as Rosas",420,560],
    ["45","encontros","Momento de fala em encontro",560,369],
    ["46","acoes","Atividade física em grupo",560,252],
    ["47","encontros","Encontro do Instituto Rosas",560,420],
    ["48","acoes","Atividade física em grupo",252,560],
    ["49","encontros","Palestra",421,560],
    ["50","acoes","Atividade em grupo",560,252],
    ["51","encontros","Encontro do Instituto Rosas",315,560],
    ["52","acoes","Rosas reunidas",455,560],
    ["53","encontros","Encontro do Instituto Rosas",560,420],
    ["54","encontros","Encontro do Instituto Rosas",420,560],
    ["55","encontros","Encontro do Instituto Rosas",420,560],
    ["56","encontros","Encontro à noite",560,203],
    ["57","encontros","Palestra",560,315]]
  ).map(([n, cat, cap, w, h]) => ({ id: `rosas-${n}`, cat, cap, w, h }));

  const grid = $("#gallery-grid"), more = $("#gallery-more");
  if (grid) {
    const STEP = 12;
    let filter = "all", shown = STEP, current = [];
    const render = () => {
      current = photos.filter(p => filter === "all" || p.cat === filter);
      grid.innerHTML = current.slice(0, shown).map((p, i) =>
        `<button class="gallery__item" data-i="${i}" data-caption="${p.cap}" style="animation-delay:${(i % STEP) * 0.04}s" aria-label="Ampliar: ${p.cap}">
          <img src="assets/img/thumbs/${p.id}.webp" alt="${p.cap}" loading="lazy" width="${p.w}" height="${p.h}">
        </button>`).join("");
      more.hidden = shown >= current.length;
    };
    $$(".filter").forEach(b => b.addEventListener("click", () => {
      $$(".filter").forEach(x => { x.classList.remove("is-active"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("is-active"); b.setAttribute("aria-pressed", "true");
      filter = b.dataset.filter; shown = STEP; render();
    }));
    more.addEventListener("click", () => { shown += STEP; render(); });
    render();

    /* ---------- Foto ampliada ---------- */
    const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $("figcaption", lb);
    let idx = 0, lastFocus;
    const show = i => {
      idx = (i + current.length) % current.length;
      const p = current[idx];
      lbImg.src = `assets/img/galeria/${p.id}.webp`;
      lbImg.alt = p.cap;
      lbCap.textContent = `${p.cap} · ${idx + 1}/${current.length}`;
    };
    const open = i => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lightbox__close").focus(); };
    const close = () => { lb.hidden = true; document.body.style.overflow = ""; lastFocus && lastFocus.focus(); };
    grid.addEventListener("click", e => { const b = e.target.closest(".gallery__item"); if (b) open(+b.dataset.i); });
    $(".lightbox__close").addEventListener("click", close);
    $(".lightbox__prev").addEventListener("click", () => show(idx - 1));
    $(".lightbox__next").addEventListener("click", () => show(idx + 1));
    lb.addEventListener("click", e => (e.target === lb || e.target.tagName === "FIGURE") && close());
    addEventListener("keydown", e => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
    let sx = 0;
    lb.addEventListener("touchstart", e => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
  }

  /* ---------- Vídeos: só um tocando por vez ---------- */
  const vids = $$("video");
  vids.forEach(v => v.addEventListener("play", () => vids.forEach(o => o !== v && o.pause())));

  /* ---------- Copiar ---------- */
  const toast = $("#toast");
  const say = msg => { toast.textContent = msg; toast.classList.add("is-on"); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove("is-on"), 2200); };
  $$("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); say(b.dataset.copyMsg || "Copiado!"); }
    catch {
      // plano B para navegadores que bloqueiam a área de transferência
      const t = document.createElement("textarea");
      t.value = b.dataset.copy; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0;left:0;top:0";
      document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {}
      t.remove();
      say(ok ? (b.dataset.copyMsg || "Copiado!") : b.dataset.copy);
    }
  }));

  /* ---------- Formulário → WhatsApp ---------- */
  const form = $("#contact-form");
  if (form) form.addEventListener("submit", e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const err = $(".form__err", form);
    if (!f.nome.trim() || !f.msg.trim()) { err.hidden = false; return; }
    err.hidden = true;
    const txt = `Olá! Sou ${f.nome.trim()}.\nAssunto: ${f.assunto}\n\n${f.msg.trim()}`;
    window.open(`https://wa.me/${WHATS}?text=${encodeURIComponent(txt)}`, "_blank", "noopener");
  });
})();
