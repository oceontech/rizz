import type { Metadata } from "next";

import PainelPixel from "@/components/admin/config/PixelMeta";
import { exigirAcesso } from "@/lib/auth";
import { lerPixel } from "@/lib/dados";
import { lerPixelApi } from "@/lib/pixel-servidor";

export const metadata: Metadata = { title: "Pixel da Meta" };

export default async function PixelPage() {
  await exigirAcesso("configuracoes");
  const [config, api] = await Promise.all([lerPixel(), lerPixelApi()]);
  // O token nunca sai do servidor: a tela só sabe se ele existe.
  return <PainelPixel config={config} api={{ temToken: Boolean(api.token), codigoTeste: api.codigoTeste, nomePixel: api.nomePixel }} />;
}
