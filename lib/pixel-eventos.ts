/**
 * Eventos do Pixel da Meta disparados no navegador. Se o Pixel não carregou
 * na página (desligado no painel, sem código ou bloqueado pelo navegador),
 * tudo aqui vira nada: o site nunca depende dele.
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: Fbq;
  loaded: boolean;
  version: string;
  /** Desliga o PageView automático a cada troca de endereço (o site conta por conta própria). */
  disablePushState?: boolean;
  /** Sem isto, o script descarta o PageView das trocas de página internas (só conta o primeiro). */
  allowDuplicatePageViews?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

/** Eventos padrão da Meta usados no site (nomes exatos que o Gerenciador de Eventos reconhece). */
export type EventoPixel = "PageView" | "ViewContent" | "InitiateCheckout" | "Schedule" | "Contact";

/** Com a API de Conversões ligada no painel, cada evento também segue pelo servidor do site. */
let copiaPeloServidor = false;

const novoId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Dispara um evento. Todo evento leva um `eventID`: a cópia que vai pelo
 * servidor usa o mesmo, e a Meta conta os dois como um só. A reserva usa o
 * próprio código (`reserva-<código>`) e a cópia dela sai da rota da reserva.
 */
export function eventoPixel(nome: EventoPixel, dados?: Record<string, string | number>, id?: string) {
  if (typeof window === "undefined" || !window.fbq) return;
  const eventID = id ?? novoId();
  try {
    window.fbq("track", nome, dados ?? {}, { eventID });
  } catch {
    // Falha do script da Meta não pode quebrar a página.
  }
  if (copiaPeloServidor && nome !== "Schedule") {
    void fetch("/api/pixel", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ evento: nome, id: eventID, url: location.href, dados }),
      keepalive: true,
    }).catch(() => {});
  }
}

/**
 * Instala o `fbq` (o mesmo trecho que a Meta manda colar no site) e carrega
 * o script uma vez só. Chamar de novo com o mesmo código não faz nada.
 */
export function carregarPixel(idPixel: string, servidor: boolean) {
  copiaPeloServidor = servidor;
  if (typeof window === "undefined" || window.fbq) return;

  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  fbq.disablePushState = true;
  fbq.allowDuplicatePageViews = true;
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  fbq("init", idPixel);
}
