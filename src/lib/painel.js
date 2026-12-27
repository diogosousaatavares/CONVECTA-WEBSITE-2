import { supabase } from '@/lib/supabase';
import { emBrowserDeApp } from '@/components/AbrirNoNavegador';

/*
 * A PASSAGEM DO SITE PARA O PAINEL (27/12/2026).
 *
 * Estava dentro do /comecar. O /experimenta precisava do mesmo e não o tinha:
 * criava a conta e mandava a pessoa confirmar um email que já não é enviado
 * (a confirmação está desligada no Supabase desde outubro). Agora os dois
 * formulários acabam no mesmo sítio: dentro da app, já com sessão, a montá-la.
 */
export const PAINEL = 'https://administrador.marcacoes.app';

/*
 * A SESSÃO VAI NO ENDEREÇO (15/10/2026). O site e o painel são domínios
 * diferentes e não partilham a sessão. Leva-se a sessão no fragmento (#),
 * no formato que o supabase-js do painel já sabe ler sozinho — e ele entra
 * sem escrever a palavra-passe outra vez. O fragmento nunca vai ao servidor.
 */
function sessaoNoEndereco(session) {
  if (!session?.access_token || !session?.refresh_token) return '';
  const p = new URLSearchParams({
    access_token: session.access_token, refresh_token: session.refresh_token,
    expires_in: String(session.expires_in || 3600), token_type: 'bearer', type: 'signup',
  });
  return `#${p.toString()}`;
}

/* 01/11/2026: no fim do registo. Fora do Instagram vai direto para o painel
   (como sempre). Dentro do Instagram/Facebook/TikTok mostra-se o ecrã «Abre
   no navegador» (o #… não sobrevive à passagem para o Chrome no Android).
   02/11/2026: nesse caso a sessão JÁ NÃO viaja no endereço (?sessao= levava
   os tokens para o histórico e para a área de transferência). Pede-se à
   função ligacao-painel um código de uso único (1 hora) e o painel troca-o
   por sessão em /entrar?token_hash=…&type=magiclink. */
export async function urlDoPainel(session) {
  const h = sessaoNoEndereco(session).replace(/^#/, '');
  if (!emBrowserDeApp()) return `${PAINEL}/entrar${h ? '#' + h : ''}`;
  if (!session?.access_token) return `${PAINEL}/entrar`;
  try {
    const { data } = await supabase().functions.invoke('ligacao-painel', { body: {}, headers: { Authorization: `Bearer ${session.access_token}` } });
    if (data?.token_hash) return `${PAINEL}/entrar?token_hash=${encodeURIComponent(data.token_hash)}&type=magiclink`;
  } catch { /* sem código: entra com a palavra-passe */ }
  return `${PAINEL}/entrar`;
}
