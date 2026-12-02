# Estado do projeto e pendências

Atualizado em 01/12/2026. Ao resolver um item, apague-o daqui (ou mova para "Feito recentemente").

## Feito recentemente

- **Pixel da Meta** (branch `feat/pixel-meta`, proposta "Oceon x Rizz - Pixel da Meta" de 27/11/2026): painel > Configurações > **Pixel da Meta** (`/admin/configuracoes/pixel`, área `configuracoes`, chave `pixel` em `configuracoes`, sem mudança de banco). Lá ficam o código do Pixel (aceita o número ou o trecho inteiro colado da Meta), um liga/desliga geral para pausar e um interruptor por página: Site, Cardápio, Carta de vinhos e Reservas (`lib/pixel.ts`, `paginaDoCaminho`). Salvou, vale no site na hora (tag `config`).
  - Carregamento: `components/PixelMeta.tsx`, nos root layouts do site e da reserva (o `/admin` nunca carrega). O script da Meta só baixa numa página ligada; o PageView é contado pelo componente a cada troca de página (`disablePushState` + `allowDuplicatePageViews` em `lib/pixel-eventos.ts`), para respeitar os interruptores.
  - Eventos: `PageView` (todas as páginas ligadas), `ViewContent` (cardápio e carta de vinhos), `InitiateCheckout` (primeira escolha de pessoas na reserva nova), `Schedule` (reserva criada, com `eventID` `reserva-<código>` e o número de pessoas) e `Contact` (reserva online pausada, pedido segue pelo WhatsApp). Nome, telefone e observações nunca vão para a Meta.
  - **API de Conversões** (mesma tela, seção própria; `lib/pixel-servidor.ts`): com o token salvo, cada evento também segue pelo servidor, com o mesmo `event_id` do navegador (a Meta junta os dois). O navegador chama `/api/pixel` (só eventos conhecidos, só do próprio domínio, resposta 204 e envio no `after()`); a reserva feita sai da própria `POST /api/reservas`, com o WhatsApp codificado em SHA-256. O token fica na chave `pixel_api` (separada da `pixel`, que vai para o navegador), é conferido com a Meta ao salvar (Graph API v25, suporte até 07/2028) e nunca volta para a tela. Trocar o código do Pixel confere o token de novo e o remove se ele não abrir o novo Pixel. Campo opcional de código de teste (aba "Testar eventos"), que deve ser apagado depois. Erros da Meta só vão para o log (`[pixel]`), nunca atrapalham a reserva.
  - Privacidade: `/privacidade` ganha a seção "Medição de anúncios (Pixel da Meta)" enquanto o Pixel estiver no ar (com o parágrafo da API de Conversões só quando ela estiver ligada), e o texto de reservas foi atualizado para a reserva online (antes falava só do WhatsApp).
  - Fora de propósito, a pedido: aviso/consentimento de cookies.
  - Conferido localmente com um ID fictício: eventos saindo para a Meta no cardápio, carta, home, reservas e navegação interna (cada página conta uma vez); página desligada não baixa o script. A API de Conversões foi conferida com a Meta simulada por um servidor local: formato do envio, mesmo `event_id` do navegador, `fbc` montado pelo `fbclid` e recusa de chamadas de outro domínio. No localhost o script da Meta não cria o cookie `_fbp`; no domínio de produção cria. A tela do painel foi vista por uma rota temporária (já apagada), sem salvar. **Falta:** colar o código real e o token pelo painel e fazer a reserva de teste com o "Testar eventos" do Gerenciador de Eventos (o `Schedule` só foi conferido disparando a chamada à mão, para não gravar reserva no banco).

- **Configurações reorganizadas e equipe com níveis de acesso** (branch `feat/configuracoes`): Configurações tem as abas Geral (aviso do site e atalhos), Horários, Contato, Equipe, Selos, WhatsApp e Minha conta. "Horários e contato" saiu da sidebar (`/admin/funcionamento` redireciona). A semana virou uma grade com barras de almoço e jantar; tocar no dia abre o editor com "aplicar também a" outros dias.
  - **Equipe** (`/admin/configuracoes/equipe`): lista de pessoas, convites pendentes, convite por link (copiar, WhatsApp ou e-mail; página pública `/admin/convite/[token]`), link de nova senha, desconectar aparelhos, desativar/reativar e remover. Tabelas: colunas novas em `admin_usuarios` (`papel`, `permissoes`, `ativo`, `sessao_versao`, `cargo`, `convidado_por`) e `admin_convites` (só o hash do token).
  - **Permissões** (`lib/permissoes.ts`): 8 áreas, cada uma com nível "Sem acesso", "Só ver" ou "Editar". Papéis prontos: Administrador (tudo), Gerente (tudo menos a equipe), Colaborador (reservas, cardápio e vinhos) e Personalizado (matriz livre). Páginas usam `exigirAcesso(area)`; ações, `protegida(area, fn)`. A sessão relê papel e permissões do banco a cada requisição, então mudar o acesso ou desativar vale na hora.
  - **Envio automático** (`lib/admin/envio-acesso.ts`): convite, reenvio, link de nova senha e o "Esqueci minha senha" do login saem sozinhos por e-mail (`lib/email.ts`, Resend pela API HTTP) e pelo WhatsApp do restaurante, se a pessoa tiver número e a instância estiver conectada. A tela mostra o resultado de cada canal; se nada sair, mostra o link para copiar. Remetente `nao-responda@rizzcucinaevino.com.br`: o domínio `rizzcucinaevino.com.br` está verificado no Resend e `RESEND_API_KEY` (chave só de envio) está na Vercel (Production e Preview) desde 03/11/2026.

- **Feriados e datas especiais** (painel > Configurações > Horários; chave `datas_especiais` em `configuracoes`): uma data pode ficar fechada ou ter horário próprio, com motivo. `diaNaData(iso)` em `lib/hours.ts` decide o horário de uma data (a especial passa por cima da semana) e é usado no "aberto agora", nos turnos e no calendário da reserva, no executivo e no rodízio. A seção de visita da home lista as datas dos próximos 45 dias e o JSON-LD leva `specialOpeningHoursSpecification`. O painel sugere as próximas datas comemorativas (feriados nacionais, vésperas, Dia das Mães etc.).
- **Carta de vinhos no painel** (`/admin/vinhos`, tabelas `vinho_secoes` e `vinhos`, carregadas pelo `db:setup` em 02/11/2026 com 7 seções e 145 rótulos): rótulos, tipo, uvas, preço, notas, seções, disponível/indisponível (no site o rótulo fica apagado, sem preço e com a etiqueta "Indisponível") e visível. O site lê do banco (`cartaVinhosDoSite`) e cai em `data/vinhos.ts` se o banco falhar.
- **Horários, rodízio e contato no painel** (Configurações > Horários e Contato, chaves `horarios`, `rodizio` e `contato` em `configuracoes`): `lib/conteudo.ts` aplica o que foi salvo sobre os objetos que o site já lia (`horarios`, `rodizio`, `site`), no servidor (`carregarConteudo()` em layouts, páginas, rotas de reserva e `protegida()`) e no navegador (`<ConteudoSite>`). Os valores do código ficam como padrão.
- **Disponibilidade mais clara no painel:** pratos e vinhos têm um interruptor com texto ("Disponível"/"Esgotado" ou "Indisponível") e a mesma troca no menu "⋯". O reajuste de preços em lote saiu do cardápio (a pedido).
- **Página de avaliações refeita** (`app/(site)/avaliacoes/page.tsx`): o objetivo é levar a pessoa a avaliar no Google. Topo com o salão em vídeo e um cartão no estilo do Google (`components/avaliacoes/CartaoGoogle.tsx`) cujas estrelas e botão abrem direto a janela de escrever avaliação (`site.googleAvaliarUrl`, pelo Place ID). Depois: três passos, faixas com sugestões do que escrever (temas da casa, não depoimentos), depoimentos só da API e de 5 estrelas, e o fecho com a nota contando. Total de avaliações atualizado para 777 (Google Maps, 02/11/2026).
- **Entradas da home** (`components/motion/CenasHome.tsx`, montado no fim de `app/(site)/page.tsx`): as seções marcam elementos com `data-anima` e um componente só coordena as entradas, com coreografia própria para desktop e celular. `letreiro` (a cursiva se escreve da esquerda para a direita; no desktop a serifada sobe letra a letra saindo de um desfoque, no celular entra inteira), `midia` (no desktop a foto abre de baixo como cortina com o zoom assentando; no celular abre do centro para as bordas), `cascata` (filhos em sequência; carrosséis do celular entram da direita), `data-anima-contar` (a nota das avaliações conta até o valor) e `data-anima-magnetico` (botões que seguem o cursor, só com mouse). Tudo roda uma vez, não esconde o que já está à vista e não anima com movimento reduzido. As cenas presas (hero, galeria da casa, camarão, mosaico, galeria) seguem com a animação própria.
- **Home em notebooks** (telas largas e baixas, como 1366×657 e 1280×600): em `app/globals.css`, a unidade base (`rem`) segue a altura da janela a partir de 1024px de largura e abaixo de 896px de altura (16px a partir de 800px de altura, mínimo de 13px). Os vídeos e fotos em pé da home (prato mais pedido, rodízio, arcos de "Nossa cozinha" e mural) têm um teto de largura calculado pela altura da tela. Em 1920×969 nada muda. Medido no preview em 1366×657, 1280×600 e 1920×969: nenhuma mídia passa da altura da tela.
- **Versão B virou a home** (02/11/2026): `app/(site)/page.tsx` é a antiga `/b` (que agora redireciona para `/`, em `next.config.ts`), e os componentes só da home antiga foram apagados (`components/home/` guarda apenas os que a home atual usa). As avaliações da home perderam os textos de exemplo: mostram a nota real do Google e o link, e os cartões só aparecem com textos reais (API do Google ou `data/reviews.ts` com `fonte: "manual"`).
- **Carta de vinhos no celular**: o menu do header só aparece a partir de 768px e a barra inferior não tinha a carta. Entrou a aba **Vinhos** na barra inferior (`components/layout/BottomNav.tsx`) e o botão "Ver a carta de vinhos" na seção do vinho da home.
- **Domínio `rizzcucinaevino.com.br`** adicionado ao projeto na Vercel (02/11/2026), com o `www` redirecionando (308) para o domínio sem `www`. `site.url` aponta para ele. O DNS fica na Hostinger de quem registrou o domínio (Registro.br, nameservers `dns-parking.com`); ver "Domínio" em Pendências.

- **Organização do painel** (branch `feat/painel-organizacao`): Menu executivo virou aba do Cardápio; Selos e WhatsApp viraram abas de Configurações (sidebar mais curta, mesmos endereços). Nas Reservas, um selo mostra se o WhatsApp está conectado; desconectado, abre a janela já com o QR Code (`components/admin/whatsapp/conexao.tsx`, usado também na tela do WhatsApp). Página inicial: o prato é escolhido num seletor com fotos e, ao trocar, título e texto vêm do prato (antes ficavam os do camarão e parecia que nada mudava).

- **Upgrade do painel: cores, selos e página inicial** (branch `feat/painel-upgrade`).
  - Cores: o vinho ficou só em pontos de marca (logo, avatar). Ação principal em grafite; cada área do painel tem uma cor própria (`data-secao` no Shell, tokens `--secao*` em `admin.css`); switch ligado em verde; situações com cores de significado (verde, âmbar, vermelho, azul).
  - Corrigido: o painel parava de aceitar cliques depois de abrir um editor pelo menu "…" (dois modais do Radix deixavam `pointer-events: none` no body). `MenuAcoes` agora é não modal e roda a ação depois de fechar. Reproduzido e conferido no navegador.
  - **Selos** viraram cadastro (`/admin/selos`, tabela `selos`): nome, legenda, formato, símbolo e cor, desenhados em SVG (`components/ui/SeloSvg.tsx`) com entrada animada (`app/selos.css`). O VPJ e o Duroc viraram selos como os outros; a coluna `itens.vpj` fica por compatibilidade e é lida como o selo `vpj`.
  - **Página inicial** editável (`/admin/home`, configuração `home`): o prato mais pedido (com chamada, título e texto) e a seleção do cardápio. O vídeo de abertura é do camarão: com outro prato, a dobra entra sem ele.
  - Cardápio do painel: índice de categorias, selos desenhados nas linhas, botão de situação (Disponível/Esgotado) e editor com prévia de como o prato aparece no site.
  - **Fidelidade trancada** ("Em breve"): o gestor continua em `components/admin/fidelidade/`; para liberar, ver o comentário em `app/(admin)/admin/(painel)/fidelidade/page.tsx`. A visão geral não mostra mais os blocos dela.
  - Barra "alterações não salvas" no lugar do botão flutuante (WhatsApp e ajustes de reservas).
  - Conferido: lint, typecheck, build e capturas locais logado (sessão só local, sem salvar nada).

- **WhatsApp pela Evolution API** (em produção desde 26/10/2026). Guia em [`whatsapp.md`](whatsapp.md). Evolution na VPS (`https://evo.rizz.genext.group`), variáveis na Vercel, tabela `whatsapp_envios` criada e lembretes pelo cron da VPS a cada 10 min.
  - Falta: conectar o número pelo painel (QR Code), mandar a mensagem de teste e ligar **Enviar mensagens automáticas** (estava desligado).

- **Nova UI do painel e da reserva** (em produção desde 23/10/2026).
  - Painel: saiu o HeroUI; entrou o sistema visual do Ge System (cinza neutro, cards sem borda, sidebar escura flutuante e recolhível, barra inferior em pílula no celular, tema claro/escuro), com o vinho do Rizz no lugar do azul. Componentes base em `components/sistema/`, tokens em `app/(admin)/admin.css`.
  - Reserva online: saiu do layout escuro do site para `app/(reserva)/`, com root layout próprio, branco. Fluxo em etapas (pessoas → dia → horário → dados → revisão), calendário e seletores próprios, resumo ao lado no computador. Com a reserva online pausada, o mesmo fluxo termina no WhatsApp (substitui o antigo formulário com `<select>` e `input date/time` nativos).
  - Conferido: lint, typecheck, build e capturas locais (reserva completa até a revisão, sem enviar; login; telas do painel por uma rota temporária só de leitura, já apagada). **Não testado logado** no painel: salvar, excluir e mudar status pelas telas novas.
  - O pop-up promocional não aparece mais na página de reservas (ela não usa mais o layout do site). A opção "Reservas" em "Onde aparece" continua no painel, sem efeito.
  - O cartão de fidelidade do site (`components/fidelidade/CartaoFidelidade.tsx`) ainda usa `input type="date"` nativo; o site ficou fora desta mudança.

- **Reservas online** (commit `38c48d6`, em produção desde 19/10/2026). Detalhes em [`reservas.md`](reservas.md).
  - Migração aplicada no banco (`npm run db:setup`).
  - Testado ponta a ponta pela API local: reservar, link pessoal, `.ics`, alterar, cancelar e as recusas (duplicada, grupo grande, data fora do limite, robô, link inválido). A reserva de teste foi apagada.
  - **Não testado:** clicando no navegador (site e painel com login).

## Em andamento: e-mail com Resend

Objetivo: o painel mandar e-mails. Primeiro uso: **convite de administrador**. Hoje não há como cadastrar um novo usuário do painel (ver "Acesso ao painel" abaixo).

Passo a passo:

1. [x] Domínio `rizzcucinaevino.com.br` verificado no Resend (o `mail.oceontech.com.br` iniciado antes não foi usado).
2. [x] Chave da API (só envio) na Vercel (Production e Preview) e no `.env.local`, colocada pelo usuário em 03/11/2026.
3. [x] Remetente: `nao-responda@rizzcucinaevino.com.br`.
4. [x] Código: `lib/email.ts` (remetente `Rizz Cucina & Vino <nao-responda@rizzcucinaevino.com.br>`, trocável por `EMAIL_REMETENTE`), convite e recuperação de senha já mandam e-mail quando a chave existir.
5. [ ] Depois: **aviso de reserva nova** para a equipe e, se o cliente informar e-mail, a confirmação com o link pessoal.

## Acesso ao painel

- A tabela `admin_usuarios` só ganha registro pelo `npm run db:setup`, e só quando está vazia. Esse primeiro acesso já existe: o e-mail desse registro é `admin@rizzrestaurante.com.br` (o padrão do script era esse; hoje é `admin@rizzcucinaevino.com.br`, que só vale para um banco novo), e a senha apareceu uma única vez no terminal de quem rodou.
- Em Configurações → Minha conta, cada pessoa troca nome, cargo, e-mail e senha e pode sair de todos os aparelhos (`lib/admin/sessao-actions.ts`).
- Em Configurações → Equipe, quem administra convida pessoas por link e gera links de nova senha. **Não há "esqueci minha senha" no login**: quem esquecer pede um link a um administrador.
- Quem já existia antes das permissões virou Administrador.

## Pendências

### Domínio
- `rizzcucinaevino.com.br` já está no projeto da Vercel, mas **o DNS na Hostinger ainda aponta para a página de estacionamento** (A `2.57.91.91` e um AAAA). Trocar por: A `@` → `216.150.1.1` (e apagar o AAAA `@`); CNAME `www` → `5b04ce0cb676dc92.vercel-dns-017.com`. Conferir com `curl -sI https://rizzcucinaevino.com.br` ou na Vercel (Settings → Domains). Até lá, os links absolutos (`.ics`, canonical, sitemap) apontam para um endereço que ainda não abre o site.

### Reservas (ver detalhes em `reservas.md`)
- **Corrida no último lugar:** o servidor grava e só depois confere a lotação. Se duas pessoas reservarem o último lugar no mesmo instante, as duas podem ser desfeitas, mas nunca passam da lotação. A correção é uma trava (`pg_advisory_xact_lock` por data+turno, dentro de `sql.transaction`).
- **A equipe não é avisada** de reserva nova; precisa abrir o painel. Com a confirmação manual ligada, uma pendente pode passar despercebida. Resolve com o "aviso à equipe" do WhatsApp, quando estiver configurado (seção acima).
- **Sem limite de pedidos por pessoa** na API pública; a única proteção contra robôs é o campo invisível. Daria para lotar um turno com reservas falsas.
- **O cliente só recebe o link na tela** depois de reservar; se perder, a equipe reenvia pelo painel (ação "Enviar confirmação" no WhatsApp). Resolve com a confirmação automática do WhatsApp, quando estiver configurada.
- A recusa do robô devolve a mensagem crua do zod (em inglês). É inofensivo, só aparece para robôs.

### Conteúdo e dados (herdado da v2, ver `ENTREGA.md`)
- Chave do Google Places (`GOOGLE_PLACES_API_KEY`) não configurada. O Place ID do restaurante (`ChIJQx0ouuCtyZQRGY2XWWkC0uM`) já está em `site.googlePlaceId`.
- Confirmar com a casa o preço do menu executivo (R$ 75,90 × 72,90), o preço do Brownie e se segunda-feira é mesmo fechada (`lib/hours.ts`; as reservas seguem esses horários).
- Carta de vinhos (`/carta-de-vinhos`): os 145 rótulos estão em `data/vinhos.ts`, transcritos do cardápio online do restaurante (fechaconta.com.br/cardapio/rizzpinhal) em 27/10/2026. Não há sincronização: mudanças lá precisam ser transcritas de novo. `cartaVinhosUrl` em `lib/site.ts` não é mais usado pela página.
- Rodízio de risotos (`lib/rodizio.ts`): dias e etapas vêm do vídeo do restaurante (abr/2026: quartas e quintas no jantar; arancini, seis risotos à vontade, sobremesa da semana). Falta confirmar o valor; enquanto isso o site manda consultar pelo WhatsApp. O aviso "hoje/amanhã tem rodízio" usa o horário do jantar de `lib/hours.ts`.
- Avaliações da home e de `/avaliacoes` só com a nota: para mostrar textos, configurar `GOOGLE_PLACES_API_KEY` (ou preencher `data/reviews.ts` com textos reais). Em `/avaliacoes` só entram as de 5 estrelas, no mínimo três.
- Telefone divergente: o site usa (19) 3661-5503 e o perfil do Google Maps mostra (19) 3661-6524 (visto em 02/11/2026). Confirmar com o restaurante qual vale e corrigir o outro.

### Repositório
- `cardápios/` (PDFs do cardápio impresso de 2026, material de referência) fica fora do git, no `.gitignore`.
- A branch `feat/reservas` já foi mesclada na `main`; pode ser apagada (local e no GitHub) quando o usuário quiser.
