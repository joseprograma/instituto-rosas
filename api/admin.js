// POST /api/admin — entrar, salvar e apagar fotos/vídeos. Toda ação exige a senha.
import { del } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import {
  adminConfigurado, senhaOk, esperar, ipDe, bloqueado, registrarFalha, limparFalhas, MSG_BLOQUEIO, lerLista, gravarLista, urlDoSite, texto, numero, json, CATEGORIAS
} from "./_comum.js";

// Grava com controle de versão: se duas pessoas salvarem ao mesmo tempo, tenta de novo sem perder nada.
async function alterarLista(mudar) {
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const { itens, etag } = await lerLista();
    const novos = mudar(itens);
    try { await gravarLista(novos, etag); return novos; }
    catch (e) { if (!/precondition|etag/i.test(String(e.message)) || tentativa === 3) throw e; await esperar(150); }
  }
}

function montarItem(e) {
  const tipo = e.tipo === "video" ? "video" : e.tipo === "foto" ? "foto" : null;
  const src = urlDoSite(e.src);
  const w = numero(e.w), h = numero(e.h);
  if (!tipo || !src || !w || !h) return null;
  const item = { id: randomUUID(), tipo, src, w, h, cap: texto(e.cap, 90), data: new Date().toISOString() };
  if (tipo === "foto") {
    item.thumb = urlDoSite(e.thumb);
    item.cat = CATEGORIAS.includes(e.cat) ? e.cat : "encontros";
    if (!item.thumb) return null;
  } else {
    item.poster = urlDoSite(e.poster);
    if (!item.poster) return null;
  }
  return item;
}

export async function POST(request) {
  if (!adminConfigurado()) return json({ erro: "A área de administração ainda não foi configurada." }, 503);
  let dados;
  try { dados = await request.json(); } catch { return json({ erro: "Pedido inválido." }, 400); }
  const ip = ipDe(request);
  if (bloqueado(ip)) return json({ erro: MSG_BLOQUEIO }, 429);
  if (!senhaOk(dados.senha)) { registrarFalha(ip); await esperar(1500); return json({ erro: "Senha incorreta." }, 401); }
  limparFalhas(ip);

  try {
    if (dados.acao === "entrar" || dados.acao === "listar") {
      const { itens } = await lerLista();
      return json({ itens });
    }
    if (dados.acao === "salvar") {
      const lista = Array.isArray(dados.itens) ? dados.itens : [dados.item];
      const novos = lista.map(montarItem).filter(Boolean);
      if (!novos.length) return json({ erro: "Nada para salvar." }, 400);
      const itens = await alterarLista(atual => [...novos, ...atual]);
      return json({ itens, salvos: novos.length });
    }
    // fotos e vídeos que vieram com o site: não são apagados, só saem da vista (e podem voltar)
    if (dados.acao === "tirar" || dados.acao === "voltar") {
      const ref = String(dados.ref || "");
      if (!/^(rosas-\d{2}|video-\d{2})$/.test(ref)) return json({ erro: "Item desconhecido." }, 400);
      const itens = await alterarLista(atual => {
        const sem = atual.filter(i => !(i.tipo === "oculto" && i.ref === ref));
        return dados.acao === "tirar" ? [...sem, { id: "oculto-" + ref, tipo: "oculto", ref, data: new Date().toISOString() }] : sem;
      });
      return json({ itens });
    }
    if (dados.acao === "apagar") {
      let removido = null;
      const itens = await alterarLista(atual => atual.filter(i => (i.id === dados.id ? ((removido = i), false) : true)));
      if (removido) {
        const arquivos = [removido.src, removido.thumb, removido.poster].filter(Boolean);
        try { await del(arquivos); } catch {}
      }
      return json({ itens, apagado: !!removido });
    }
    return json({ erro: "Ação desconhecida." }, 400);
  } catch (e) {
    return json({ erro: "Não foi possível concluir. Tente de novo em instantes." }, 500);
  }
}
