import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";

import "lenis/dist/lenis.css";
import "../globals.css";

import { BootProvider } from "@/components/motion/Boot";
import Preloader from "@/components/motion/Preloader";
import ScrollRefresh from "@/components/motion/ScrollRefresh";
import SmoothAnchors from "@/components/motion/SmoothAnchors";
import SmoothScroll from "@/components/motion/SmoothScroll";
import BottomNav from "@/components/layout/BottomNav";
import FloatingCta from "@/components/layout/FloatingCta";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import PopupPromocional from "@/components/promo/PopupPromocional";
import { SelosProvider } from "@/components/ui/Selos";
import { resumoAvaliacoes } from "@/data/reviews";
import { avisoDoSite, pixelDoSite, promocoesDoSite, selosDoSite } from "@/lib/dados";
import PixelMeta from "@/components/PixelMeta";
import { apiConversoesLigada } from "@/lib/pixel-servidor";
import ConteudoSite from "@/components/ConteudoSite";
import { carregarConteudo } from "@/lib/conteudo-servidor";
import { openingHoursSpecification, specialOpeningHoursSpecification } from "@/lib/hours";
import { instrument, pinyon } from "@/lib/fontes";
import { site } from "@/lib/site";

/**
 * Serifada de traço fino e itálico muito desenhado — os títulos do site são
 * em itálico, e é aí que ela brilha. Não compete com a Didone do logo: fica
 * um grau mais delicada, o que é o tom que a marca pede.
 */
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

/** Geométrica, como a usada nas peças impressas do cardápio. */
const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.nome} em Espírito Santo do Pinhal`,
    template: `%s · ${site.nomeCurto}`,
  },
  description: site.descricao,
  applicationName: site.nome,
  keywords: [
    "restaurante em Espírito Santo do Pinhal",
    "risoto",
    "massas",
    "Red Angus",
    "almoço executivo",
    site.endereco.cidade,
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: site.nome,
    title: `${site.nome} em Espírito Santo do Pinhal`,
    description: site.descricao,
    url: site.url,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#2b0710",
  colorScheme: "light",
};

/**
 * Dados estruturados do restaurante.
 *
 * O `aggregateRating` só entrou depois que os números passaram a ser reais
 * (perfil do Google, conferido em set/2026). Enquanto eram placeholder ele
 * ficou de fora de propósito: nota agregada inventada vira desinformação nos
 * resultados de busca.
 */
/** Montado a cada render: horários e contato vêm do painel. */
const dadosEstruturados = () => ({
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: site.nome,
  description: site.descricao,
  url: site.url,
  telephone: site.telefoneLink,
  servesCuisine: ["Contemporânea", "Risotos"],
  priceRange: site.faixaPreco,
  acceptsReservations: true,
  hasMenu: `${site.url}/cardapio`,
  address: {
    "@type": "PostalAddress",
    streetAddress: site.endereco.rua,
    addressLocality: site.endereco.cidade,
    addressRegion: site.endereco.uf,
    postalCode: site.endereco.cep,
    addressCountry: "BR",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: site.coordenadas.lat,
    longitude: site.coordenadas.lng,
  },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: resumoAvaliacoes.media,
    reviewCount: resumoAvaliacoes.total,
    bestRating: 5,
    worstRating: 1,
  },
  sameAs: [site.redes.instagram, site.redes.facebook],
  openingHoursSpecification: openingHoursSpecification(),
  specialOpeningHoursSpecification: specialOpeningHoursSpecification(),
});

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Publicados pelo painel (/admin). Cacheados com tag: o painel invalida.
  const [aviso, promocoes, selos, conteudo, pixel, pixelServidor] = await Promise.all([
    avisoDoSite(),
    promocoesDoSite(),
    selosDoSite(),
    carregarConteudo(),
    pixelDoSite(),
    apiConversoesLigada(),
  ]);
  const avisoAtivo = aviso.ativo && aviso.texto.trim() ? aviso : null;

  return (
    <html
      lang="pt-BR"
      className={`${cormorant.variable} ${jost.variable} ${instrument.variable} ${pinyon.variable} h-full${avisoAtivo ? " com-aviso" : ""}`}
    >
      <body className="min-h-full">
        <ConteudoSite valor={conteudo}>
        <BootProvider>
          <SmoothScroll />
          <ScrollRefresh />
          <SmoothAnchors />
          <Preloader />

          <a
            href="#conteudo"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-full focus:bg-ambar focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-noite"
          >
            Pular para o conteúdo
          </a>

          <Header aviso={avisoAtivo} />

          <main id="conteudo">
            <SelosProvider selos={selos}>{children}</SelosProvider>
          </main>

          <Footer />
          <BottomNav />
          <FloatingCta />
          <PopupPromocional
            promocoes={promocoes.map((p) => ({
              id: p.id,
              titulo: p.titulo,
              subtitulo: p.subtitulo,
              texto: p.texto,
              imagemUrl: p.imagemUrl,
              cupom: p.cupom,
              ctaTexto: p.ctaTexto,
              ctaUrl: p.ctaUrl,
              inicio: p.inicio,
              fim: p.fim,
              paginas: p.paginas,
              frequencia: p.frequencia,
              atrasoSeg: p.atrasoSeg,
              estilo: p.estilo,
            }))}
          />
        </BootProvider>
        </ConteudoSite>

        <PixelMeta config={pixel} servidor={pixelServidor} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(dadosEstruturados()),
          }}
        />
      </body>
    </html>
  );
}
