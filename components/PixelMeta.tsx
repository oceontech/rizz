"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { carregarPixel, eventoPixel } from "@/lib/pixel-eventos";
import { ID_PIXEL_VALIDO, paginaDoCaminho, type PixelConfig } from "@/lib/pixel";

/**
 * Último endereço contado. Fica fora do componente para o StrictMode (que
 * monta duas vezes em dev) não contar a mesma visita em dobro.
 */
let ultimoContado: string | null = null;

/**
 * Pixel da Meta, ligado pelo painel. Vai nos dois root layouts públicos
 * (site e reservas); o painel /admin nunca carrega. Conta a visita a cada
 * troca de página, só nas páginas ligadas, e marca o cardápio e a carta de
 * vinhos como conteúdo visto. Com `servidor`, cada evento também segue pela
 * API de Conversões (lib/pixel-servidor.ts). Os eventos da reserva ficam no próprio fluxo
 * (components/reservas/ReservaOnline.tsx).
 */
export default function PixelMeta({ config, servidor }: { config: PixelConfig; servidor: boolean }) {
  const caminho = usePathname();
  const { ativo, id, paginas } = config;
  const ligadaAqui = ativo && ID_PIXEL_VALIDO.test(id) && paginas[paginaDoCaminho(caminho)];

  useEffect(() => {
    if (!ligadaAqui || ultimoContado === caminho) return;
    ultimoContado = caminho;
    carregarPixel(id, servidor);
    eventoPixel("PageView");
    const pagina = paginaDoCaminho(caminho);
    if (pagina === "cardapio") eventoPixel("ViewContent", { content_name: "Cardápio", content_category: "cardapio" });
    if (pagina === "vinhos") eventoPixel("ViewContent", { content_name: "Carta de vinhos", content_category: "vinhos" });
  }, [ligadaAqui, caminho, id, servidor]);

  return null;
}
