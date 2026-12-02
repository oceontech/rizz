"use client";

import { CalendarCheck, CalendarClock, ExternalLink, Eye, MousePointerClick, Radar, Server, ShieldCheck, Wine, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

import { avisar, BarraSalvar, BotaoSalvar, CampoSwitch, CampoTexto, Confirmar } from "@/components/admin/campos";
import { Cabecalho, Secao, Selo } from "@/components/admin/ui";
import { Campo } from "@/components/sistema/formulario/campo";
import { InputSenha } from "@/components/sistema/inputs/input-senha";
import { Button } from "@/components/sistema/ui/button";
import { removerTokenPixel, salvarPixel, salvarPixelApi, type ResumoPixelApi } from "@/lib/admin/config-actions";
import { extrairIdPixel, ID_PIXEL_VALIDO, PAGINAS_PIXEL, pixelNoAr, type PaginaPixel, type PixelConfig } from "@/lib/pixel";

const GERENCIADOR = "https://business.facebook.com/events_manager2";

/** O que cada página manda para a Meta, na linguagem de quem anuncia. */
const EVENTOS: { icone: LucideIcon; titulo: string; texto: string; evento: string }[] = [
  { icone: MousePointerClick, titulo: "Visitou o site", texto: "Em todas as páginas ligadas", evento: "PageView" },
  { icone: Eye, titulo: "Abriu o cardápio", texto: "Quem se interessou pelos pratos", evento: "ViewContent" },
  { icone: Wine, titulo: "Viu a carta de vinhos", texto: "Público de quem gosta de vinho", evento: "ViewContent" },
  { icone: CalendarClock, titulo: "Começou a reservar", texto: "Escolheu o número de pessoas", evento: "InitiateCheckout" },
  { icone: CalendarCheck, titulo: "Reserva feita", texto: "O resultado que importa", evento: "Schedule" },
];

function SituacaoPixel({ config }: { config: PixelConfig }) {
  if (!config.id) return <Selo tom="atencao" ponto>Sem código</Selo>;
  if (!config.ativo) return <Selo ponto>Pausado</Selo>;
  if (!pixelNoAr(config)) return <Selo tom="atencao" ponto>Nenhuma página ligada</Selo>;
  const n = Object.values(config.paginas).filter(Boolean).length;
  return (
    <Selo tom="positivo" ponto>
      No ar em {n === PAGINAS_PIXEL.length ? "todas as páginas" : `${n} ${n === 1 ? "página" : "páginas"}`}
    </Selo>
  );
}

/**
 * API de Conversões: o mesmo Pixel, também pelo servidor. O token é conferido
 * com a Meta ao salvar e nunca volta para a tela (só "salvo" ou não).
 */
function ApiConversoes({ inicial, idSalvo }: { inicial: ResumoPixelApi; idSalvo: boolean }) {
  const [api, setApi] = useState(inicial);
  const [token, setToken] = useState("");
  const [codigoTeste, setCodigoTeste] = useState(inicial.codigoTeste);
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const alterado = Boolean(token) || codigoTeste !== api.codigoTeste;

  async function salvar() {
    setSalvando(true);
    const r = await salvarPixelApi({ token, codigoTeste });
    setSalvando(false);
    if (avisar(r, token ? "Token conferido com a Meta e salvo" : "Salvo") && r.ok && r.dados) {
      setApi(r.dados);
      setToken("");
    }
  }

  async function remover() {
    const r = await removerTokenPixel();
    setConfirmando(false);
    if (avisar(r, "Token removido: os eventos seguem só pelo navegador")) {
      setApi({ temToken: false, codigoTeste: "", nomePixel: "" });
      setCodigoTeste("");
    }
  }

  return (
    <Secao
      icone={Server}
      titulo="API de Conversões"
      descricao="Manda os mesmos eventos também pelo servidor do site. Assim a Meta conta quem usa bloqueador de anúncios ou iPhone com bloqueio de rastreio. Opcional, mas recomendado."
      acoes={api.temToken ? <Selo tom="positivo" ponto>Ligada</Selo> : <Selo ponto>Desligada</Selo>}
    >
      {api.temToken && (
        <p className="-mt-1 text-sm text-muted-foreground">
          Token salvo e conferido com a Meta{api.nomePixel ? <> para o Pixel <b className="font-medium text-foreground">{api.nomePixel}</b></> : null}.
          Por segurança, ele não aparece aqui; para trocar, cole um novo.
        </p>
      )}
      <Campo
        id="pixel-token"
        rotulo={api.temToken ? "Trocar o token" : "Token de acesso"}
        ajuda="Na Meta: Gerenciador de Eventos › seu Pixel › Configurações › API de Conversões › Gerar token de acesso."
      >
        <InputSenha
          value={token}
          onChange={(e) => setToken(e.currentTarget.value.trim())}
          autoComplete="off"
          placeholder={api.temToken ? "Cole aqui só se for trocar" : "Cole aqui o token gerado na Meta"}
          disabled={!idSalvo}
        />
      </Campo>
      <CampoTexto
        label="Código de teste (opcional)"
        value={codigoTeste}
        onChange={(v) => setCodigoTeste(v.trim())}
        placeholder="Ex.: TEST12345"
        descricao="Só para conferir: copie da aba Testar eventos e os envios do servidor aparecem lá. Apague depois do teste, senão eles não contam nos anúncios."
      />
      {!idSalvo && <p className="text-[0.8rem] text-muted-foreground">Salve o código do Pixel acima para ligar a API de Conversões.</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {api.temToken && (
          <Button variant="ghost" className="rounded-full text-negativo-texto" onClick={() => setConfirmando(true)}>
            Remover token
          </Button>
        )}
        <BotaoSalvar pendente={salvando} onClick={salvar} disabled={!alterado || !idSalvo}>
          {token ? "Conferir e salvar" : "Salvar"}
        </BotaoSalvar>
      </div>
      <Confirmar
        aberto={confirmando}
        onFechar={() => setConfirmando(false)}
        titulo="Remover o token?"
        texto="A API de Conversões desliga e os eventos seguem só pelo navegador. Para religar, gere um token novo na Meta."
        rotuloAcao="Remover"
        onConfirmar={remover}
      />
    </Secao>
  );
}

/**
 * Painel > Configurações > Pixel da Meta: o código e um interruptor por
 * página. Salvou, vale no site na hora (a configuração é lida com cache
 * marcado e o salvar invalida). Trocar de Pixel ou pausar não precisa da Oceon.
 */
export default function PainelPixel({ config: salvo, api }: { config: PixelConfig; api: ResumoPixelApi }) {
  const [config, setConfig] = useState(salvo);
  const [base, setBase] = useState(salvo);
  /** O que está no campo, como foi digitado ou colado; o código sai dele. */
  const [textoId, setTextoId] = useState(salvo.id);
  const [salvando, setSalvando] = useState(false);
  const alterado = JSON.stringify(config) !== JSON.stringify(base);
  const idInvalido = Boolean(config.id) && !ID_PIXEL_VALIDO.test(config.id);

  const mudarPagina = (p: PaginaPixel, v: boolean) => setConfig((c) => ({ ...c, paginas: { ...c.paginas, [p]: v } }));

  async function salvar() {
    setSalvando(true);
    const r = await salvarPixel(config);
    setSalvando(false);
    if (avisar(r, config.ativo ? "Pixel salvo: já vale no site" : "Pixel salvo (pausado)") && r.ok && r.dados) {
      setConfig(r.dados.config);
      setBase(r.dados.config);
      setTextoId(r.dados.config.id);
      if (r.dados.tokenRemovido) {
        toast.warning("O token da API de Conversões era do Pixel anterior e foi removido. Gere um novo para este Pixel.");
      }
    }
  }

  return (
    <>
      <Cabecalho
        titulo="Pixel da Meta"
        descricao="Mostra para a Meta quais anúncios do Instagram e do Facebook trazem visitas e reservas. Vocês escolhem em quais páginas ele fica ligado."
      />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-4">
          <Secao icone={Radar} titulo="Pixel da Meta" descricao="Código do Pixel e onde ele conta." acoes={<SituacaoPixel config={base} />}>
            <CampoSwitch
              label="Pixel ligado"
              descricao="Desligado, o site para de mandar dados para a Meta. O código e as páginas escolhidas ficam guardados."
              value={config.ativo}
              onChange={(ativo) => setConfig((c) => ({ ...c, ativo }))}
            />
            {/* Ao sair do campo, um trecho colado da Meta vira só o número. */}
            <div className="flex flex-col gap-1.5" onBlur={() => ID_PIXEL_VALIDO.test(config.id) && setTextoId(config.id)}>
              <CampoTexto
                label="Código do Pixel"
                value={textoId}
                onChange={(v) => {
                  setTextoId(v);
                  setConfig((c) => ({ ...c, id: extrairIdPixel(v) }));
                }}
                placeholder="Ex.: 123456789012345"
                descricao="Está no Gerenciador de Eventos da Meta, em Fontes de dados. Pode colar o código inteiro que a Meta mostra: o painel separa só o número."
              />
              {idInvalido && (
                <p className="text-[0.8rem] text-negativo-texto">O código do Pixel tem só números (15 ou 16 dígitos).</p>
              )}
              <a
                href={GERENCIADOR}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 self-start text-[0.8rem] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Abrir o Gerenciador de Eventos <ExternalLink className="size-3" />
              </a>
            </div>

            <div>
              <p className="mb-1 text-[0.7rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">Ligado em</p>
              <div className={config.ativo ? "divide-y" : "divide-y opacity-50"}>
                {PAGINAS_PIXEL.map((p) => (
                  <CampoSwitch
                    key={p.id}
                    label={p.rotulo}
                    descricao={p.descricao}
                    value={config.paginas[p.id]}
                    onChange={(v) => mudarPagina(p.id, v)}
                    className="py-3"
                  />
                ))}
              </div>
              {!config.ativo && <p className="mt-1 text-xs text-muted-foreground">Pixel desligado: nenhuma página manda dados.</p>}
            </div>
          </Secao>
          <BarraSalvar
            alterado={alterado}
            salvando={salvando}
            aoSalvar={salvar}
            aoDescartar={() => {
              setConfig(base);
              setTextoId(base.id);
            }}
            rotulo="Salvar Pixel"
          />
          <ApiConversoes inicial={api} idSalvo={ID_PIXEL_VALIDO.test(base.id)} />
        </div>

        <div className="flex flex-col gap-4">
          <Secao titulo="O que a Meta passa a ver" descricao="Cada passo até a mesa. O nome do cliente nunca vai; o WhatsApp só vai codificado, pela API de Conversões.">
            <ul className="-mt-1 flex flex-col">
              {EVENTOS.map((e) => (
                <li key={e.titulo} className="flex items-center gap-3 border-t py-2.5 first:border-t-0">
                  <e.icone className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 grow">
                    <span className="block text-sm font-medium">{e.titulo}</span>
                    <span className="block text-[0.8rem] text-muted-foreground">{e.texto}</span>
                  </span>
                  <code className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[0.7rem] text-muted-foreground">{e.evento}</code>
                </li>
              ))}
            </ul>
          </Secao>
          <Secao icone={ShieldCheck} titulo="Como conferir" descricao="Depois de salvar, abra o site e veja os eventos chegando.">
            <ol className="-mt-1 list-decimal space-y-1.5 pl-4 text-sm text-muted-foreground">
              <li>No Gerenciador de Eventos, abra o Pixel e a aba <b className="font-medium text-foreground">Testar eventos</b>.</li>
              <li>Coloque o endereço do site e navegue: cardápio, carta de vinhos, reservas.</li>
              <li>Os eventos aparecem lá em poucos segundos.</li>
            </ol>
          </Secao>
        </div>
      </div>
    </>
  );
}
