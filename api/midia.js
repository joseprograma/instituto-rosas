// GET /api/midia — lista pública das fotos e vídeos enviados pelo admin (o site usa para montar a galeria).
import { lerLista, json } from "./_comum.js";

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ itens: [] }, 200, { "cache-control": "public, s-maxage=300" });
  try {
    const { itens } = await lerLista({ fresca: false });
    // A Vercel guarda a resposta por 60 s: o site fica rápido e a novidade aparece em até 1 minuto.
    return json({ itens }, 200, { "cache-control": "public, s-maxage=60, stale-while-revalidate=600" });
  } catch {
    return json({ itens: [] }, 200, { "cache-control": "public, s-maxage=30" });
  }
}
