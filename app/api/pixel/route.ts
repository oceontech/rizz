import { after } from "next/server";
import { z } from "zod";

import { paginaDoCaminho } from "@/lib/pixel";
import { enviarConversao, visitanteDa } from "@/lib/pixel-servidor";

const esquema = z.object({
  // A reserva feita (Schedule) sai da rota da reserva, com o WhatsApp; aqui não entra.
  evento: z.enum(["PageView", "ViewContent", "InitiateCheckout", "Contact"]),
  id: z.string().min(8).max(64),
  url: z.string().url().max(2000),
  dados: z.record(z.string().max(40), z.union([z.string().max(100), z.number()])).optional(),
});

/**
 * Cópia pelo servidor dos eventos do Pixel (API de Conversões). Rota
 * pública, chamada pelo próprio site: aceita só eventos conhecidos, vindos de
 * uma página deste domínio, e responde na hora; o envio à Meta vem depois.
 */
export async function POST(req: Request) {
  // Navegadores atuais dizem de onde veio a chamada: só o próprio site.
  const origem = req.headers.get("sec-fetch-site");
  if (origem && origem !== "same-origin") return new Response(null, { status: 403 });

  const corpo = esquema.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return new Response(null, { status: 400 });
  const d = corpo.data;

  const pagina = new URL(d.url);
  if (pagina.host !== new URL(req.url).host) return new Response(null, { status: 403 });

  const visitante = visitanteDa(req, d.url);
  after(() =>
    enviarConversao({ evento: d.evento, id: d.id, pagina: paginaDoCaminho(pagina.pathname), url: d.url, visitante, dados: d.dados }),
  );
  return new Response(null, { status: 204 });
}
