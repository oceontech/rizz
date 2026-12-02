import "server-only";

import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";

import { pixelDoSite, TAGS } from "@/lib/dados";
import { bancoConfigurado, sql } from "@/lib/db";
import { pixelNoAr, type PaginaPixel } from "@/lib/pixel";

/**
 * API de Conversões da Meta: os mesmos eventos do Pixel, mandados também
 * pelo servidor. Conta quem usa bloqueador de anúncios ou o bloqueio de
 * rastreio do iPhone. Cada evento leva o mesmo `event_id` do navegador, e a
 * Meta junta os dois num só.
 *
 * O token fica na chave `pixel_api` de `configuracoes`, separada da `pixel`:
 * as leituras do site nunca tocam nele, e o painel só mostra se existe.
 */

/** v25 tem suporte da Meta até 29/07/2028. */
const GRAPH = "https://graph.facebook.com/v25.0";

export type PixelApiConfig = {
  token: string;
  /** Código de "Testar eventos" do Gerenciador de Eventos; vazio fora dos testes. */
  codigoTeste: string;
  /** Nome do Pixel, lido da Meta quando o token foi conferido. */
  nomePixel: string;
};

export const PIXEL_API_PADRAO: PixelApiConfig = { token: "", codigoTeste: "", nomePixel: "" };

export async function lerPixelApi(): Promise<PixelApiConfig> {
  const linhas = await sql`select valor from configuracoes where chave = 'pixel_api'`;
  return linhas[0] ? { ...PIXEL_API_PADRAO, ...(linhas[0].valor as PixelApiConfig) } : PIXEL_API_PADRAO;
}

const pixelApiDoServidor = unstable_cache(
  async (): Promise<PixelApiConfig> => {
    if (!bancoConfigurado) return PIXEL_API_PADRAO;
    try {
      return await lerPixelApi();
    } catch {
      return PIXEL_API_PADRAO;
    }
  },
  ["pixel-api"],
  { tags: [TAGS.config], revalidate: 3600 },
);

/** A API de Conversões está ligada? (Pixel no ar e token salvo.) Só o booleano vai para o navegador. */
export async function apiConversoesLigada() {
  const [pixel, api] = await Promise.all([pixelDoSite(), pixelApiDoServidor()]);
  return pixelNoAr(pixel) && Boolean(api.token);
}

/**
 * Confere com a Meta se o token abre o Pixel. Devolve o nome do Pixel ou o
 * motivo da recusa, em português.
 */
export async function conferirToken(idPixel: string, token: string): Promise<{ ok: true; nome: string } | { ok: false; erro: string }> {
  try {
    const r = await fetch(`${GRAPH}/${idPixel}?fields=name`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const j = (await r.json().catch(() => ({}))) as { name?: string; error?: { message?: string } };
    if (r.ok) return { ok: true, nome: j.name ?? "" };
    console.error("[pixel] token recusado pela Meta:", j.error?.message);
    return { ok: false, erro: "A Meta não aceitou este token para este Pixel. Gere o token na página do Pixel, em Configurações › API de Conversões." };
  } catch {
    return { ok: false, erro: "Não foi possível falar com a Meta agora. Tente de novo em instantes." };
  }
}

/** Quem fez o evento, como a Meta pede (IP, navegador e os cookies do próprio Pixel). */
export type Visitante = { ip: string | null; navegador: string | null; fbp: string | null; fbc: string | null };

function cookie(cabecalho: string, nome: string) {
  const m = cabecalho.match(new RegExp(`(?:^|;\\s*)${nome}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

/** Lê o visitante da requisição. Síncrono: dá para chamar antes do `after()`. */
export function visitanteDa(req: Request, urlPagina?: string): Visitante {
  const h = req.headers;
  const cookies = h.get("cookie") ?? "";
  let fbc = cookie(cookies, "_fbc");
  // Script da Meta bloqueado: sem o cookie, o clique do anúncio ainda vem no endereço.
  if (!fbc && urlPagina) {
    const fbclid = URL.canParse(urlPagina) ? new URL(urlPagina).searchParams.get("fbclid") : null;
    if (fbclid) fbc = `fb.1.${Date.now()}.${fbclid}`;
  }
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip"),
    navegador: h.get("user-agent"),
    fbp: cookie(cookies, "_fbp"),
    fbc,
  };
}

const sha256 = (texto: string) => createHash("sha256").update(texto).digest("hex");

export type Conversao = {
  evento: "PageView" | "ViewContent" | "InitiateCheckout" | "Schedule" | "Contact";
  /** O mesmo `eventID` do navegador (é ele que evita contar duas vezes). */
  id: string;
  pagina: PaginaPixel;
  url: string;
  visitante: Visitante;
  /** WhatsApp com DDD, só dígitos. Vai codificado (SHA-256), nunca aberto. */
  telefone?: string;
  dados?: Record<string, string | number>;
};

/**
 * Manda um evento pela API de Conversões. Respeita o painel (Pixel ligado,
 * página ligada, token salvo) e nunca lança erro: a Meta fora do ar não pode
 * atrapalhar uma reserva. Chame dentro de `after()`.
 */
export async function enviarConversao(c: Conversao) {
  try {
    const [pixel, api] = await Promise.all([pixelDoSite(), pixelApiDoServidor()]);
    if (!pixelNoAr(pixel) || !pixel.paginas[c.pagina] || !api.token) return;

    const { visitante: v } = c;
    const corpo = {
      data: [
        {
          event_name: c.evento,
          event_time: Math.floor(Date.now() / 1000),
          event_id: c.id,
          action_source: "website",
          event_source_url: c.url,
          user_data: {
            ...(v.ip && { client_ip_address: v.ip }),
            ...(v.navegador && { client_user_agent: v.navegador }),
            ...(v.fbp && { fbp: v.fbp }),
            ...(v.fbc && { fbc: v.fbc }),
            ...(c.telefone && { ph: [sha256(`55${c.telefone.replace(/\D/g, "")}`)], country: [sha256("br")] }),
          },
          ...(c.dados && { custom_data: c.dados }),
        },
      ],
      ...(api.codigoTeste && { test_event_code: api.codigoTeste }),
      access_token: api.token,
    };

    const r = await fetch(`${GRAPH}/${pixel.id}/events`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const j = (await r.json().catch(() => ({}))) as { error?: { message?: string } };
      console.error(`[pixel] API de Conversões recusou ${c.evento}:`, j.error?.message ?? r.status);
    }
  } catch (erro) {
    console.error(`[pixel] falha ao enviar ${c.evento}:`, (erro as Error).message);
  }
}
