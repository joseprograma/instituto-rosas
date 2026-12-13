// Funções usadas pelas rotas /api (arquivos que começam com "_" não viram rota na Vercel).
import { createHash, timingSafeEqual } from "node:crypto";
import { get, put, head, BlobNotFoundError } from "@vercel/blob";

export const LISTA = "midia/lista.json";
export const CATEGORIAS = ["encontros", "oficinas", "acoes", "festas"];
export const LIMITE_VIDEO_MB = 60;

export const json = (dados, status = 200, extra = {}) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra }
  });

// A senha fica na variável ADMIN_SENHA da Vercel (nunca no código).
// Só liga se a senha cadastrada for forte (10 caracteres ou mais) e o armazenamento estiver conectado.
export const SENHA_MINIMA = 10;
export const adminConfigurado = () =>
  !!(process.env.ADMIN_SENHA && process.env.ADMIN_SENHA.length >= SENHA_MINIMA && process.env.BLOB_READ_WRITE_TOKEN);

export const senhaOk = senha => {
  const certa = process.env.ADMIN_SENHA || "";
  if (certa.length < SENHA_MINIMA || typeof senha !== "string" || !senha) return false;
  const a = createHash("sha256").update(senha).digest();
  const b = createHash("sha256").update(certa).digest();
  return timingSafeEqual(a, b);
};

// Espera em senha errada, para dificultar quem tenta adivinhar.
export const esperar = ms => new Promise(r => setTimeout(r, ms));

// Lê a lista sempre da origem (sem cache), para nunca salvar por cima de uma versão antiga.
export async function lerLista({ fresca = true } = {}) {
  // A gravação condicional precisa da ETag da API, não da resposta de leitura.
  let meta;
  try { meta = await head(LISTA); }
  catch (err) { if (!(err instanceof BlobNotFoundError)) throw err; }
  if (!meta) return { itens: [], etag: null };
  const r = await get(LISTA, { access: "public", useCache: !fresca });
  if (!r || r.statusCode !== 200) return { itens: [], etag: null };
  const texto = await new Response(r.stream).text();
  let itens = [];
  try { itens = JSON.parse(texto); } catch { itens = []; }
  return { itens: Array.isArray(itens) ? itens : [], etag: meta.etag };
}

export async function gravarLista(itens, etag) {
  await put(LISTA, JSON.stringify(itens), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : {})
  });
}

// Só aceita endereços de arquivos que estão no armazenamento do site, dentro da pasta "midia/".
export const urlDoSite = u => {
  try {
    const url = new URL(u);
    const hostOk = url.hostname.endsWith(".public.blob.vercel-storage.com") ||
      (process.env.BLOB_TESTE_HOST && url.host === process.env.BLOB_TESTE_HOST);
    return url.protocol.startsWith("http") && hostOk && url.pathname.startsWith("/midia/") ? url.toString() : null;
  } catch { return null; }
};

export const texto = (v, max) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);
export const numero = v => { const n = Math.round(Number(v)); return n > 0 && n < 20000 ? n : null; };

// Regras do envio direto do navegador para o armazenamento.
export function regrasDeEnvio(pathname, clientPayload) {
  let senha = "";
  try { senha = JSON.parse(clientPayload || "{}").senha; } catch {}
  if (!senhaOk(senha)) throw new Error("Senha inválida");
  const foto = /^midia\/fotos\/[a-z0-9-]+\.(webp|jpg)$/.test(pathname);
  const video = /^midia\/videos\/[a-z0-9-]+\.(mp4|mov|webm)$/.test(pathname);
  const capa = /^midia\/videos\/[a-z0-9-]+-capa\.(webp|jpg)$/.test(pathname);
  if (!foto && !video && !capa) throw new Error("Caminho não permitido");
  return video
    ? { allowedContentTypes: ["video/mp4", "video/quicktime", "video/webm"], maximumSizeInBytes: LIMITE_VIDEO_MB * 1024 * 1024, addRandomSuffix: true }
    : { allowedContentTypes: ["image/webp", "image/jpeg"], maximumSizeInBytes: 8 * 1024 * 1024, addRandomSuffix: true };
}

// Trava contra quem tenta adivinhar a senha: depois de 8 erros seguidos do mesmo endereço,
// aquele endereço fica bloqueado por 15 minutos (quem acerta a senha não é afetado).
const FALHAS = new Map();
const JANELA_MS = 15 * 60 * 1000, MAX_FALHAS = 8;
export const ipDe = request =>
  request.headers.get("x-real-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
export function bloqueado(ip) {
  const f = FALHAS.get(ip);
  if (!f) return false;
  if (Date.now() > f.ate) { FALHAS.delete(ip); return false; }
  return f.n >= MAX_FALHAS;
}
export function registrarFalha(ip) {
  const agora = Date.now();
  let f = FALHAS.get(ip);
  if (!f || agora > f.ate) f = { n: 0, ate: agora + JANELA_MS };
  f.n++; FALHAS.set(ip, f);
  if (FALHAS.size > 5000) FALHAS.clear();
}
export const limparFalhas = ip => FALHAS.delete(ip);
export const MSG_BLOQUEIO = "Muitas tentativas com senha errada. Espere 15 minutos e tente de novo.";
