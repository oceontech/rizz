"use server";

import { z } from "zod";

import { TAGS } from "@/lib/dados";
import { sql } from "@/lib/db";
import { extrairIdPixel, ID_PIXEL_VALIDO, type PixelConfig } from "@/lib/pixel";
import { conferirToken, lerPixelApi, type PixelApiConfig } from "@/lib/pixel-servidor";
import { lerPixel } from "@/lib/dados";

import { ErroAmigavel, protegida } from "./comum";

const esquemaAviso = z.object({
  ativo: z.boolean(),
  texto: z.string().trim().max(140),
  link: z.string().trim().max(300),
  linkTexto: z.string().trim().max(30),
});

export async function salvarAviso(entrada: z.infer<typeof esquemaAviso>) {
  return protegida("configuracoes",
    async () => {
      const d = esquemaAviso.parse(entrada);
      if (d.ativo && d.texto.length < 3) throw new ErroAmigavel("Escreva o texto do aviso.");
      if (d.link && !/^(https?:\/\/|\/)/.test(d.link)) {
        throw new ErroAmigavel("O link deve começar com / ou https://");
      }
      await sql`insert into configuracoes (chave, valor, atualizado_em) values ('aviso', ${JSON.stringify(d)}::jsonb, now())
                on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()`;
    },
    { tags: [TAGS.config] },
  );
}

const esquemaPixel = z.object({
  ativo: z.boolean(),
  id: z.string().trim().max(2000),
  paginas: z.object({ site: z.boolean(), cardapio: z.boolean(), vinhos: z.boolean(), reservas: z.boolean() }),
});

export async function salvarPixel(entrada: z.infer<typeof esquemaPixel>) {
  return protegida("configuracoes",
    async () => {
      const d = esquemaPixel.parse(entrada);
      const id = extrairIdPixel(d.id);
      if (id && !ID_PIXEL_VALIDO.test(id)) {
        throw new ErroAmigavel("O código do Pixel tem só números (15 ou 16 dígitos). Confira no Gerenciador de Eventos da Meta.");
      }
      if (d.ativo && !id) throw new ErroAmigavel("Cole o código do Pixel para ligar.");
      const valor: PixelConfig = { ativo: d.ativo, id, paginas: d.paginas };
      // Trocou de Pixel com a API de Conversões ligada: o token precisa abrir o novo.
      let tokenRemovido = false;
      const anterior = await lerPixel();
      if (id !== anterior.id) {
        const api = await lerPixelApi();
        if (api.token) {
          const conferido = id ? await conferirToken(id, api.token) : null;
          if (conferido?.ok) await gravarPixelApi({ ...api, nomePixel: conferido.nome });
          else {
            await gravarPixelApi({ ...api, token: "", nomePixel: "" });
            tokenRemovido = true;
          }
        }
      }
      await sql`insert into configuracoes (chave, valor, atualizado_em) values ('pixel', ${JSON.stringify(valor)}::jsonb, now())
                on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()`;
      return { config: valor, tokenRemovido };
    },
    { tags: [TAGS.config] },
  );
}

// ─── API de Conversões (token do Pixel) ───────────────────────

async function gravarPixelApi(valor: PixelApiConfig) {
  await sql`insert into configuracoes (chave, valor, atualizado_em) values ('pixel_api', ${JSON.stringify(valor)}::jsonb, now())
            on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()`;
}

/** O que a tela do painel pode saber da API de Conversões: nunca o token. */
export type ResumoPixelApi = { temToken: boolean; codigoTeste: string; nomePixel: string };

const esquemaPixelApi = z.object({
  /** Vazio: mantém o token salvo (só troca o código de teste). */
  token: z.string().trim().max(1000),
  codigoTeste: z.string().trim().max(40),
});

export async function salvarPixelApi(entrada: z.infer<typeof esquemaPixelApi>) {
  return protegida("configuracoes",
    async (): Promise<ResumoPixelApi> => {
      const d = esquemaPixelApi.parse(entrada);
      if (/\s/.test(d.token)) throw new ErroAmigavel("O token não tem espaços. Copie de novo, inteiro, da Meta.");
      if (d.codigoTeste && !/^[A-Za-z0-9]+$/.test(d.codigoTeste)) {
        throw new ErroAmigavel("O código de teste tem só letras e números (ex.: TEST12345).");
      }
      const [pixel, atual] = await Promise.all([lerPixel(), lerPixelApi()]);
      if (!ID_PIXEL_VALIDO.test(pixel.id)) throw new ErroAmigavel("Salve primeiro o código do Pixel, acima.");
      const valor: PixelApiConfig = { ...atual, codigoTeste: d.codigoTeste };
      if (d.token) {
        const conferido = await conferirToken(pixel.id, d.token);
        if (!conferido.ok) throw new ErroAmigavel(conferido.erro);
        valor.token = d.token;
        valor.nomePixel = conferido.nome;
      } else if (!atual.token) {
        throw new ErroAmigavel("Cole o token de acesso gerado na Meta.");
      }
      await gravarPixelApi(valor);
      return { temToken: true, codigoTeste: valor.codigoTeste, nomePixel: valor.nomePixel };
    },
    { tags: [TAGS.config] },
  );
}

export async function removerTokenPixel() {
  return protegida("configuracoes",
    async () => {
      await gravarPixelApi({ token: "", codigoTeste: "", nomePixel: "" });
    },
    { tags: [TAGS.config] },
  );
}
