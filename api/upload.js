// POST /api/upload — autoriza o navegador do admin a enviar o arquivo direto para o armazenamento
// (assim vídeos grandes não esbarram no limite de tamanho do servidor).
import { handleUpload } from "@vercel/blob/client";
import { adminConfigurado, regrasDeEnvio, json, esperar, ipDe, bloqueado, registrarFalha, MSG_BLOQUEIO } from "./_comum.js";

export async function POST(request) {
  if (!adminConfigurado()) return json({ erro: "A área de administração ainda não foi configurada." }, 503);
  const ip = ipDe(request);
  if (bloqueado(ip)) return json({ erro: MSG_BLOQUEIO }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ erro: "Pedido inválido." }, 400); }
  try {
    const resposta = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => regrasDeEnvio(pathname, clientPayload)
    });
    return json(resposta);
  } catch (e) {
    if (String(e.message).includes("Senha")) { registrarFalha(ip); await esperar(1500); }
    return json({ erro: e.message || "Não foi possível autorizar o envio." }, 400);
  }
}
