// Área das Rosas — envio de fotos e vídeos para o site.
// As fotos são ajeitadas aqui mesmo no navegador (tamanho e peso certos, sem cortar),
// então qualquer foto de celular entra no site sem quebrar a galeria.
import { upload } from "./blob-upload.js";

const $ = s => document.querySelector(s);
const API = "/api/admin";
const LIMITE_VIDEO_MB = 60;
const CATS = { encontros: "Encontros", oficinas: "Oficinas", acoes: "Ações", festas: "Natal e entregas" };
let senha = sessionStorage.getItem("rosas-admin") || "";

/* ---------- utilidades ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("is-on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("is-on"), 3200); };
const slug = nome => (nome.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40)) || "arquivo";

async function api(acao, extra = {}) {
  let r;
  try {
    r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao, senha, ...extra }) });
  } catch { throw Object.assign(new Error("Sem internet ou servidor fora do ar. Tente de novo."), { status: 0 }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.erro || "Algo deu errado. Tente de novo."), { status: r.status });
  return d;
}

const enviarArquivo = (caminho, arquivo, tipo, progresso) =>
  upload(caminho, arquivo, {
    access: "public",
    handleUploadUrl: "/api/upload",
    clientPayload: JSON.stringify({ senha }),
    contentType: tipo,
    multipart: arquivo.size > 8 * 1024 * 1024,
    onUploadProgress: e => progresso && progresso(e.percentage)
  });

/* ---------- entrar / sair ---------- */
function mostrarPainel(itens) {
  $("#entrar").hidden = true; $("#painel").hidden = false; $("#sair").hidden = false;
  desenharLista(itens);
}
let ultimaLista = [];
async function entrar(s) {
  senha = s;
  const d = await api("entrar");
  sessionStorage.setItem("rosas-admin", senha); // some quando o navegador é fechado
  mostrarPainel(d.itens);
}
$("#form-entrar").addEventListener("submit", async e => {
  e.preventDefault();
  const b = $("#btn-entrar"), txt = b.querySelector(".btn__texto");
  b.disabled = true; txt.textContent = "Entrando…"; $("#msg-entrar").textContent = "";
  try { await entrar($("#senha").value); }
  catch (err) {
    senha = "";
    $("#msg-entrar").textContent = err.status === 401 ? "Senha incorreta. Confira letras maiúsculas e minúsculas (toque no olho para ver o que digitou)."
      : err.status === 503 ? "A área de administração ainda não foi ativada." : err.message;
    $("#senha").focus(); $("#senha").select();
  } finally { b.disabled = false; txt.textContent = "Entrar"; }
});

/* olho: mostrar / esconder a senha */
$("#ver-senha").addEventListener("click", () => {
  const campo = $("#senha"), b = $("#ver-senha"), mostrar = campo.type === "password";
  campo.type = mostrar ? "text" : "password";
  b.setAttribute("aria-pressed", String(mostrar));
  b.setAttribute("aria-label", mostrar ? "Esconder senha" : "Mostrar senha");
  b.title = mostrar ? "Esconder senha" : "Mostrar senha";
  campo.focus();
});
/* aviso de Caps Lock ligado */
["keydown", "keyup"].forEach(t => $("#senha").addEventListener(t, e => {
  if (e.getModifierState) $("#caps").hidden = !e.getModifierState("CapsLock");
}));
$("#senha").addEventListener("blur", () => ($("#caps").hidden = true));
$("#sair").addEventListener("click", () => { sessionStorage.removeItem("rosas-admin"); senha = ""; location.reload(); });
if (senha) entrar(senha).catch(() => { senha = ""; sessionStorage.removeItem("rosas-admin"); });

/* ---------- preparar fotos ---------- */
const formatoImagem = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 2;
  return c.toDataURL("image/webp").startsWith("data:image/webp") ? { tipo: "image/webp", ext: "webp", q: 0.82 } : { tipo: "image/jpeg", ext: "jpg", q: 0.85 };
})();

function abrirImagem(arquivo) {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(arquivo), img = new Image();
    img.onload = () => ok({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error("Formato de foto não aceito. Envie JPG ou PNG.")); };
    img.src = url; // o navegador já gira a foto conforme o celular gravou
  });
}
function reduzir(fonte, w, h, maior) {
  const k = Math.min(1, maior / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const ctx = c.getContext("2d"); ctx.imageSmoothingQuality = "high";
  ctx.drawImage(fonte, 0, 0, c.width, c.height);
  return new Promise((ok, falha) => c.toBlob(b => (b ? ok({ blob: b, w: c.width, h: c.height }) : falha(new Error("Não foi possível preparar a foto."))), formatoImagem.tipo, formatoImagem.q));
}

function linhaFila(fila, nome, preview) {
  const li = document.createElement("li");
  li.innerHTML = `<img alt="" ${preview ? `src="${preview}"` : ""}><div><div class="nome">${esc(nome)}</div><div class="estado">Aguardando…</div><div class="barra"><i></i></div></div>`;
  fila.appendChild(li);
  return {
    estado: (t, cls) => { li.querySelector(".estado").textContent = t; if (cls) li.className = cls; },
    barra: p => (li.querySelector(".barra i").style.width = Math.round(p) + "%"),
    capa: src => (li.querySelector("img").src = src)
  };
}

$("#fotos").addEventListener("change", e => {
  const n = e.target.files.length;
  $("#fotos-escolhidas").textContent = n ? `${n} foto${n > 1 ? "s" : ""} escolhida${n > 1 ? "s" : ""}` : "Nenhuma foto escolhida";
});
$("#video").addEventListener("change", e => {
  const f = e.target.files[0];
  $("#video-escolhido").textContent = f ? `${f.name} · ${(f.size / 1048576).toFixed(1)} MB` : "Nenhum vídeo escolhido";
});

$("#form-fotos").addEventListener("submit", async e => {
  e.preventDefault();
  const arquivos = [...$("#fotos").files];
  if (!arquivos.length) return;
  const botao = $("#enviar-fotos"); botao.disabled = true;
  const cat = $("#foto-cat").value, cap = $("#foto-cap").value.trim();
  const fila = $("#fila-fotos"); fila.innerHTML = "";
  const prontos = [];
  for (const arq of arquivos) { // uma por vez, para não pesar o celular
    const linha = linhaFila(fila, arq.name);
    let aberta;
    try {
      linha.estado("Preparando…");
      aberta = await abrirImagem(arq);
      linha.capa(aberta.url);
      const { img } = aberta, w = img.naturalWidth, h = img.naturalHeight;
      const grande = await reduzir(img, w, h, 1600);
      const mini = await reduzir(img, w, h, 560);
      const nome = slug(arq.name);
      linha.estado("Enviando…");
      const g = await enviarArquivo(`midia/fotos/${nome}.${formatoImagem.ext}`, grande.blob, formatoImagem.tipo, p => linha.barra(p * 0.85));
      const m = await enviarArquivo(`midia/fotos/${nome}-mini.${formatoImagem.ext}`, mini.blob, formatoImagem.tipo, p => linha.barra(85 + p * 0.15));
      prontos.push({ tipo: "foto", src: g.url, thumb: m.url, w: mini.w, h: mini.h, cat, cap: cap || "Instituto Rosas" });
      linha.barra(100); linha.estado("Pronta ✓", "ok");
    } catch (err) {
      linha.estado(err.message && !/fetch|network/i.test(err.message) ? err.message : "Não foi possível enviar esta foto.", "erro");
    }
  }
  if (prontos.length) {
    try {
      const d = await api("salvar", { itens: prontos });
      desenharLista(d.itens);
      toast(`${prontos.length} foto${prontos.length > 1 ? "s adicionadas" : " adicionada"}! Aparece${prontos.length > 1 ? "m" : ""} no site em até 1 minuto.`);
      $("#form-fotos").reset(); $("#fotos-escolhidas").textContent = "Nenhuma foto escolhida";
    } catch (err) { toast(err.message); }
  }
  botao.disabled = false;
});

/* ---------- preparar vídeo ---------- */
function lerVideo(arquivo) {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(arquivo), v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    const erro = () => { URL.revokeObjectURL(url); falha(new Error("Este vídeo não abre neste navegador. Envie em MP4.")); };
    const tempo = setTimeout(erro, 20000);
    v.onerror = () => { clearTimeout(tempo); erro(); };
    v.onloadeddata = () => {
      if (!v.videoWidth) { clearTimeout(tempo); return erro(); }
      v.currentTime = Math.min(1, (v.duration || 2) / 3); // pega a capa perto do 1º segundo
    };
    v.onseeked = async () => {
      clearTimeout(tempo);
      try {
        const capa = await reduzir(v, v.videoWidth, v.videoHeight, 960);
        ok({ w: v.videoWidth, h: v.videoHeight, capa, url });
      } catch (e) { falha(e); }
    };
    v.src = url;
  });
}

$("#form-video").addEventListener("submit", async e => {
  e.preventDefault();
  const arq = $("#video").files[0];
  if (!arq) return;
  const fila = $("#fila-video"); fila.innerHTML = "";
  const linha = linhaFila(fila, arq.name);
  if (arq.size > LIMITE_VIDEO_MB * 1048576) {
    linha.estado(`Vídeo muito grande (${(arq.size / 1048576).toFixed(0)} MB). O limite é ${LIMITE_VIDEO_MB} MB: grave um trecho menor ou envie pelo WhatsApp para diminuir.`, "erro");
    return;
  }
  const botao = $("#enviar-video"); botao.disabled = true;
  try {
    linha.estado("Preparando a capa…");
    const info = await lerVideo(arq);
    linha.capa(URL.createObjectURL(info.capa.blob));
    const nome = slug(arq.name);
    const tipo = /webm/.test(arq.type) ? "video/webm" : /quicktime/.test(arq.type) || /\.mov$/i.test(arq.name) ? "video/quicktime" : "video/mp4";
    const ext = { "video/webm": "webm", "video/quicktime": "mov", "video/mp4": "mp4" }[tipo];
    linha.estado("Enviando a capa…");
    const capa = await enviarArquivo(`midia/videos/${nome}-capa.${formatoImagem.ext}`, info.capa.blob, formatoImagem.tipo);
    linha.estado("Enviando o vídeo… (não feche esta página)");
    const vid = await enviarArquivo(`midia/videos/${nome}.${ext}`, arq, tipo, p => { linha.barra(p); linha.estado(`Enviando o vídeo… ${Math.round(p)}% (não feche esta página)`); });
    const d = await api("salvar", { item: { tipo: "video", src: vid.url, poster: capa.url, w: info.w, h: info.h, cap: $("#video-cap").value.trim() || "Instituto Rosas" } });
    linha.barra(100); linha.estado("Vídeo no site ✓", "ok");
    desenharLista(d.itens);
    toast("Vídeo adicionado! Aparece no site em até 1 minuto.");
    $("#form-video").reset(); $("#video-escolhido").textContent = "Nenhum vídeo escolhido";
  } catch (err) {
    linha.estado(err.message && !/fetch|network/i.test(err.message) ? err.message : "Não foi possível enviar o vídeo. Verifique a internet e tente de novo.", "erro");
  }
  botao.disabled = false;
});

/* ---------- lista do que já está no site ---------- */
function desenharLista(itens = []) {
  ultimaLista = itens;
  desenharOriginais(itens);
  itens = itens.filter(i => i.tipo === "foto" || i.tipo === "video");
  const ul = $("#lista");
  const fotos = itens.filter(i => i.tipo === "foto").length, videos = itens.length - fotos;
  $("#contador").textContent = `${fotos} foto${fotos === 1 ? "" : "s"} · ${videos} vídeo${videos === 1 ? "" : "s"}`;
  $("#vazio").hidden = itens.length > 0;
  ul.innerHTML = itens.map(i => `
    <li data-id="${esc(i.id)}">
      <div class="midia"><img src="${esc(i.tipo === "foto" ? i.thumb : i.poster)}" alt="" loading="lazy"><span class="tipo">${i.tipo === "foto" ? "Foto" : "Vídeo"}</span></div>
      <div class="info">
        <span class="cap">${esc(i.cap)}</span>
        ${i.tipo === "foto" ? `<span class="cat">${esc(CATS[i.cat] || "")}</span>` : ""}
        <button type="button" class="apagar">Apagar</button>
      </div>
    </li>`).join("");
}
$("#lista").addEventListener("click", async e => {
  const li = e.target.closest("li"); if (!li) return;
  const info = li.querySelector(".info");
  if (e.target.classList.contains("apagar")) {
    // confirmação dentro da própria página (sem janelas do navegador)
    e.target.outerHTML = `<div class="confirma"><p>Apagar do site?</p><button type="button" class="sim">Sim, apagar</button><button type="button" class="nao">Não</button></div>`;
  } else if (e.target.classList.contains("nao")) {
    info.querySelector(".confirma").outerHTML = `<button type="button" class="apagar">Apagar</button>`;
  } else if (e.target.classList.contains("sim")) {
    e.target.disabled = true; e.target.textContent = "Apagando…";
    try { const d = await api("apagar", { id: li.dataset.id }); desenharLista(d.itens); toast("Apagado do site."); }
    catch (err) { toast(err.message); e.target.disabled = false; e.target.textContent = "Sim, apagar"; }
  }
});

/* ---------- fotos e vídeos que vieram com o site: tirar / voltar ---------- */
const ACERVO = window.ROSAS_ACERVO || { fotos: [], videos: [] };
const ORIGINAIS = [
  ...ACERVO.fotos.map(([n, cat, cap]) => ({ ref: `rosas-${n}`, tipo: "foto", cap, cat, img: `../assets/img/thumbs/rosas-${n}.webp` })),
  ...ACERVO.videos.map(([ref, cap]) => ({ ref, tipo: "video", cap, img: `../assets/video/${ref}.webp` }))
];
let aba = "fotos";
function desenharOriginais(itens = ultimaLista) {
  const fora = new Set(itens.filter(i => i.tipo === "oculto").map(i => i.ref));
  const mostrar = ORIGINAIS.filter(o => aba === "fora" ? fora.has(o.ref) : (aba === "fotos" ? o.tipo === "foto" : o.tipo === "video"));
  const noSite = ORIGINAIS.length - ORIGINAIS.filter(o => fora.has(o.ref)).length;
  $("#contador-orig").textContent = `${noSite} no site · ${fora.size} fora`;
  $("#vazio-orig").hidden = mostrar.length > 0;
  $("#originais").innerHTML = mostrar.map(o => {
    const f = fora.has(o.ref);
    return `
    <li data-ref="${esc(o.ref)}" class="${f ? "is-fora" : ""}">
      <div class="midia"><img src="${esc(o.img)}" alt="" loading="lazy"><span class="tipo">${o.tipo === "foto" ? "Foto" : "Vídeo"}</span></div>
      <div class="info">
        <span class="cap">${esc(o.cap)}</span>
        ${o.tipo === "foto" ? `<span class="cat">${esc(CATS[o.cat] || "")}</span>` : ""}
        ${f ? `<button type="button" class="voltar">Voltar pro site</button>` : `<button type="button" class="apagar">Tirar do site</button>`}
      </div>
    </li>`;
  }).join("");
}
document.querySelectorAll(".aba").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".aba").forEach(x => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
  aba = b.dataset.aba; desenharOriginais();
}));
$("#originais").addEventListener("click", async e => {
  const li = e.target.closest("li"); if (!li) return;
  const info = li.querySelector(".info");
  const fazer = async (acao, botao, msg) => {
    botao.disabled = true; botao.textContent = acao === "tirar" ? "Tirando…" : "Voltando…";
    try { const d = await api(acao, { ref: li.dataset.ref }); desenharLista(d.itens); toast(msg); }
    catch (err) { toast(err.message); desenharOriginais(); }
  };
  if (e.target.classList.contains("apagar")) {
    e.target.outerHTML = `<div class="confirma"><p>Tirar do site?</p><button type="button" class="sim">Sim, tirar</button><button type="button" class="nao">Não</button></div>`;
  } else if (e.target.classList.contains("nao")) {
    info.querySelector(".confirma").outerHTML = `<button type="button" class="apagar">Tirar do site</button>`;
  } else if (e.target.classList.contains("sim")) {
    fazer("tirar", e.target, "Tirado do site. Some em até 1 minuto.");
  } else if (e.target.classList.contains("voltar")) {
    fazer("voltar", e.target, "Voltou pro site!");
  }
});
