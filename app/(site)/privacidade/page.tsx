import type { Metadata } from "next";

import { pixelDoSite } from "@/lib/dados";
import { pixelNoAr } from "@/lib/pixel";
import { apiConversoesLigada } from "@/lib/pixel-servidor";
import { FIDELIDADE_ATIVA } from "@/lib/recursos";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacidade",
  description: `Informações sobre navegação, contato e serviços utilizados no site do ${site.nome}.`,
  alternates: { canonical: "/privacidade" },
  robots: { index: false, follow: true },
};

export default async function PrivacidadePage() {
  // A seção do Pixel só aparece enquanto ele está ligado no painel.
  const [pixel, pixelServidor] = await Promise.all([pixelDoSite().then(pixelNoAr), apiConversoesLigada()]);
  return (
    <article className="wrap max-w-2xl pb-24 pt-28 md:pb-32 md:pt-44">
      <h1 className="text-titulo text-creme">Privacidade</h1>
      <div className="mt-12 space-y-6 leading-relaxed text-creme/70">
        <p>
          Você pode conhecer o {site.nome}, consultar o cardápio e encontrar
          informações para sua visita sem criar uma conta no site.
        </p>

        <h2 className="pt-6 font-display text-2xl text-creme">Reservas</h2>
        <p>
          Ao reservar pelo site, guardamos os dados que você preencher (nome,
          WhatsApp, número de pessoas, data, horário, ocasião e observações)
          para a equipe do restaurante organizar a sua mesa. Você recebe um
          link pessoal para acompanhar, alterar ou cancelar a reserva.
        </p>
        <p>
          Pelo WhatsApp informado, o restaurante pode enviar mensagens sobre
          a sua reserva, como a confirmação, alterações e um lembrete perto
          do horário. Quando a reserva online não está disponível, o site
          prepara uma mensagem com esses dados e abre o WhatsApp para que você
          a revise e envie.
        </p>

        {FIDELIDADE_ATIVA && (
          <>
            <h2 className="pt-6 font-display text-2xl text-creme">Cartão fidelidade</h2>
            <p>
              Ao participar do cartão fidelidade, guardamos seu nome, seu celular
              e, se você informar, a data do seu aniversário, para registrar as
              visitas e o prêmio. Mensagens pelo WhatsApp só são enviadas se você
              autorizar no cadastro.
            </p>
          </>
        )}

        {pixel && (
          <>
            <h2 className="pt-6 font-display text-2xl text-creme">Medição de anúncios (Pixel da Meta)</h2>
            <p>
              Usamos o Pixel da Meta, ferramenta do Facebook e do Instagram,
              para saber quais anúncios trazem visitas e reservas e para mostrar
              nossos anúncios a quem tem interesse no restaurante. Enquanto você
              navega, seu navegador envia à Meta as páginas visitadas (como o
              cardápio e a carta de vinhos), o início de uma reserva e a reserva
              concluída, com o número de pessoas, além de dados técnicos do
              aparelho e dos cookies da própria Meta. Seu nome e as observações
              da reserva não são enviados{pixelServidor ? "." : ", nem o seu telefone."}
            </p>
            {pixelServidor && (
              <p>
                Parte dessas informações também segue do nosso servidor direto
                para a Meta (API de Conversões), para a contagem não se perder
                quando o navegador bloqueia o Pixel. Ao concluir uma reserva, o
                número de WhatsApp informado vai junto, codificado por
                criptografia (hash SHA-256), nunca o número aberto: serve só
                para a Meta relacionar a reserva ao anúncio que você viu.
              </p>
            )}
            <p>
              A Meta trata essas informações conforme a{" "}
              <a
                href="https://www.facebook.com/privacy/policy/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ambar underline-offset-4 hover:underline"
              >
                política de privacidade dela
              </a>
              . Você pode limitar o uso dessas informações em anúncios nas{" "}
              <a
                href="https://accountscenter.facebook.com/ad_preferences"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ambar underline-offset-4 hover:underline"
              >
                preferências de anúncios da sua conta
              </a>{" "}
              e bloquear cookies de terceiros nas configurações do seu navegador.
            </p>
          </>
        )}

        <h2 className="pt-6 font-display text-2xl text-creme">Serviços de terceiros</h2>
        <p>
          O mapa exibido no site é fornecido pelo Google Maps. Ao carregar o
          mapa, seu navegador se conecta ao serviço do Google. Os links para
          Google, Instagram, Facebook e WhatsApp levam a serviços externos,
          sujeitos às políticas de privacidade de seus responsáveis.
        </p>

        <h2 className="pt-6 font-display text-2xl text-creme">Contato</h2>
        <p>
          Para dúvidas sobre o uso de informações no site ou no atendimento
          de reservas, fale com a equipe pelo telefone{" "}
          <a
            href={`tel:${site.telefoneLink}`}
            className="text-ambar underline-offset-4 hover:underline"
          >
            {site.telefone}
          </a>
          .
        </p>
      </div>
    </article>
  );
}
