/**
 * Pixel da Meta: configuração salva no painel (chave `pixel` em
 * `configuracoes`) e as regras que site e painel compartilham. Sem
 * "server-only": o componente do navegador e a tela do painel usam também.
 */

export type PaginaPixel = "site" | "cardapio" | "vinhos" | "reservas";

export type PixelConfig = {
  /** Liga/desliga geral: pausar sem perder o código nem as escolhas por página. */
  ativo: boolean;
  /** Código (ID) do Pixel, só dígitos. */
  id: string;
  paginas: Record<PaginaPixel, boolean>;
};

export const PIXEL_PADRAO: PixelConfig = {
  ativo: false,
  id: "",
  paginas: { site: true, cardapio: true, vinhos: true, reservas: true },
};

export const PAGINAS_PIXEL: { id: PaginaPixel; rotulo: string; descricao: string }[] = [
  { id: "site", rotulo: "Site", descricao: "Página inicial, avaliações e as demais páginas" },
  { id: "cardapio", rotulo: "Cardápio", descricao: "Conta quem abriu o cardápio" },
  { id: "vinhos", rotulo: "Carta de vinhos", descricao: "Conta quem viu a carta de vinhos" },
  { id: "reservas", rotulo: "Reservas", descricao: "Conta quem começou a reservar e as reservas feitas" },
];

/** O ID do Pixel tem 15 ou 16 dígitos hoje; a folga cobre formatos antigos e futuros. */
export const ID_PIXEL_VALIDO = /^\d{10,20}$/;

/**
 * Aceita o código digitado com espaços ou pontos e também o trecho inteiro
 * colado do Gerenciador de Eventos (`fbq('init', '123…')`): fica com o ID.
 */
export function extrairIdPixel(texto: string): string {
  const doTrecho = texto.match(/fbq\(\s*['"]init['"]\s*,\s*['"]?(\d{10,20})/);
  if (doTrecho) return doTrecho[1];
  const daUrl = texto.match(/[?&]id=(\d{10,20})/);
  if (daUrl) return daUrl[1];
  return texto.replace(/[\s.\-]/g, "");
}

/** Qual interruptor do painel vale para o endereço. */
export function paginaDoCaminho(caminho: string): PaginaPixel {
  if (caminho === "/cardapio" || caminho.startsWith("/cardapio/")) return "cardapio";
  if (caminho === "/carta-de-vinhos" || caminho.startsWith("/carta-de-vinhos/")) return "vinhos";
  if (caminho === "/reservas" || caminho.startsWith("/reservas/")) return "reservas";
  return "site";
}

/** O Pixel carrega em ao menos uma página? */
export function pixelNoAr(c: PixelConfig) {
  return c.ativo && ID_PIXEL_VALIDO.test(c.id) && Object.values(c.paginas).some(Boolean);
}
