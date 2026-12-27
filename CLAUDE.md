# Site convecta.pt

Site público da Convecta (marcações online e gestão para barbearias). Vite + React,
publicado no Vercel a partir do GitHub. Sem Base44, sem login, sem base de dados
própria: o único pedido que o site faz é ao Supabase, para gravar contactos
(`src/lib/contactos.js`, chave pública, função `pedir_contacto`).

Regras que importam:

- **Tudo o que o site diz tem de ser verdade hoje.** A lista do que a app faz
  está em `src/lib/seo.js` (`FUNCIONALIDADES`) e na página `src/pages/Booking.jsx`
  (Funcionalidades). Não se escreve uma funcionalidade sem ela existir e gravar
  no painel. Não há lembretes por SMS/WhatsApp, assinaturas, cupões nem
  testemunhos de clientes inventados. Pagamentos online existem desde 15/10/2026
  (Stripe Connect; incluídos no Profissional e Business, +4,99 €/mês no Essencial).
  Os ícones a rolar da página inicial (`src/components/FuncionalidadesARolar.jsx`)
  seguem a mesma regra: conferidos com o menu do painel a 27/12/2026.
- **Todos os formulários de venda acabam a montar a app** (27/12/2026): o pedido
  de preço leva ao `/comecar` com o que a pessoa já escreveu; o `/comecar` e o
  `/experimenta` entram no painel já com sessão, por `src/lib/painel.js`. A
  confirmação de email está desligada no Supabase: nunca mandar ninguém ver o
  email se vier sessão.
- **O preço está num sítio só:** `PRECO_MENSAL` / `PRECO_MENSAL_TEXTO` em
  `src/lib/seo.js`. Nunca escrever "24,99" à mão numa página.
- **Contactos, morada, Instagram, endereços da demonstração:** `SITE` em
  `src/lib/seo.js`. As páginas usam `<Seo … />` (`src/components/Seo.jsx`) para
  título, descrição, canonical, Open Graph e schema.org.
- **Pré-renderização:** `npm run build` gera `dist/<rota>.html` por página
  (`scripts/prerender.mjs`, `src/entry-server.jsx`). Componentes têm de ser
  seguros em Node (nada de `window` fora de `useEffect`) e o HTML do servidor
  tem de bater certo com o do browser (nada de `<style>{…}</style>` com aspas
  dentro — CSS vai para `src/index.css`). Rotas novas entram em `ROTAS` no
  script e no `sitemap.xml`.
- **A marca (kit de dezembro de 2026):** cinzento `#EBECEE`, branco, grafite
  `#202124` e texto de apoio `#55565C`, em variáveis no `:root` de
  `src/index.css` (`--cv-…`). O amarelo fica **só no símbolo do logótipo** —
  não há variável amarela, de propósito. Letras: Manrope 400/700 e, na segunda
  parte de cada título, Cormorant Garamond itálico (classe `cv-marca`, ou
  `src/components/Marca.jsx` quando o título vem em texto). As fontes estão em
  `public/fonts`, não no Google. O kit completo está no CRM, Inbound › Brand Kit.
- **Imagem, vídeo ou página animada que muda = ficheiro com nome novo** (`-v2`,
  `-v3`…): o site manda guardar as imagens 7 dias.
- `npm run dev` para trabalhar; `npm run build` antes de fazer push — se a
  pré-renderização falhar, o Vercel não publica.
