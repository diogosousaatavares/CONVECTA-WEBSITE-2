import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Seo from "@/components/Seo";
import ScrollReveal from "@/components/ScrollReveal";
import CtaSection from "@/components/CtaSection";
import PricingSection from "@/components/PricingSection";
import FundoLinhas from "@/components/FundoLinhas";
import HeroVideo from "@/components/HeroVideo";
import AcessoTotal, { VideoApps } from "@/components/AcessoTotal";
import PersonalizacaoDemo from "@/components/PersonalizacaoDemo";
import FuncionalidadesARolar from "@/components/FuncionalidadesARolar";
import BotaoComecar from "@/components/BotaoComecar";
import BarraComecarFixa from "@/components/BarraComecarFixa";
import { SITE, PRECO_DESDE_TEXTO, PLANOS, organizacaoLd, websiteLd, softwareLd } from "@/lib/seo";

/*
 * A pagina inicial.
 *
 * Tinha onze blocos e cinco fundos pretos, e dizia a mesma coisa seis vezes:
 * "sem comissoes" aparecia nos pilares, nas perguntas, no paragrafo de SEO,
 * em duas filas de numeros e no rodape. Passa a dizer cada coisa uma vez, no
 * sitio onde pesa, sobre branco.
 *
 * Regra deste ficheiro: se uma frase ja foi dita noutro bloco, sai.
 */

const PERGUNTAS = [
  {
    q: "Já uso outra agenda. Vale a pena mudar?",
    a: "Se pagas comissão por marcação ou os teus clientes te encontram ao lado da concorrência, sim. Aqui o site é só teu e o preço é fixo. Os teus clientes e o histórico vêm connosco: entregas a lista como a tiveres — folha de cálculo, exportação da outra app, agenda em papel fotografada — e nós carregamos.",
  },
  {
    q: "O cliente pode pagar ao marcar?",
    a: "Sim. Escolhes se paga metade ou o serviço todo, e em que serviços. Paga com cartão, Apple Pay, Google Pay ou MB WAY, e o dinheiro cai na tua conta: a Convecta não fica com nada. Entra na tua proposta, se precisares dele.",
  },
  {
    q: "E se o cliente quiser desmarcar?",
    a: "Desmarca sozinho pelo site, dentro do prazo que tu definires. Recebes o aviso no telemóvel e a hora volta a ficar livre para outro cliente marcar.",
  },
  {
    q: "Os dados dos meus clientes estão seguros?",
    a: "São teus e só teus: ficam numa base de dados protegida, com cópias automáticas, e exportas tudo para Excel quando quiseres. Não os vendemos nem os usamos para mais nada.",
  },
  {
    q: "Serve para quem trabalha sozinho?",
    a: "Serve — é para isso que existe o Essencial. A plataforma é a mesma dos planos maiores; só cabe um profissional.",
  },
  {
    q: "Quanto custa?",
    a: `O preço é à medida da tua barbearia — depende de quantos profissionais são e do que precisas. Sem comissões por marcação, e começas com 14 dias grátis, sem cartão. Pede a tua proposta em Preços.`,
  },
];

function Pergunta({ q, a }) {
  const [aberta, setAberta] = useState(false);
  return (
    <div
      onClick={() => setAberta(!aberta)}
      style={{ borderTop: "1px solid var(--cv-linha)", padding: "20px 0", cursor: "pointer", userSelect: "none" }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <p style={{ fontWeight: 500, color: "var(--cv-ink)", fontSize: "0.98rem", margin: 0, lineHeight: 1.45 }}>{q}</p>
        <motion.div animate={{ rotate: aberta ? 180 : 0 }} transition={{ duration: 0.25 }} style={{ flexShrink: 0 }}>
          <ChevronDown size={17} color="var(--cv-ink-3)" />
        </motion.div>
      </div>
      <AnimatePresence initial={false}>
        {aberta && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28, ease: "easeInOut" }} style={{ overflow: "hidden" }}>
            <p className="cv-texto" style={{ marginTop: 12, marginBottom: 0, fontSize: "0.92rem" }}>{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Home() {
  const ld = [organizacaoLd(), websiteLd(), softwareLd()];

  return (
    <div className="cv">
      <Seo
        titulo="Convecta — Marcações online e gestão para barbearias, salões e estética"
        descricao={SITE.descricao}
        caminho="/"
        ld={ld}
      />

      {/* ── 1. Hero: o vídeo a ecrã inteiro (12/10/2026) ─────────── */}
      <HeroVideo />
      <div id="depois-do-topo" />

      {/* ── 2. O vídeo: logo a seguir ao topo ─────────────────────── */}
      <VideoApps />

      {/* ── 2b. Todas as funcionalidades, em ícones a rolar: logo a seguir
          ao vídeo do YouTube (27/12/2026, pedido do Diogo) ────────── */}
      <FuncionalidadesARolar />

      {/* ── 3. Personalização — o ponto forte, para experimentar ──── */}
      <PersonalizacaoDemo />

      {/* A secção «Recebe antes. Aparece primeiro.» (pagamentos online e
          avaliações no Google) saiu a 27/12/2026, a pedido do Diogo. O
          desenho continua em components/PagamentosEGoogle.jsx, e os
          pagamentos têm a página própria, em /pagamentos-online. */}

      {/* ── 6. Planos ───────────────────────────────────────────── */}
      <PricingSection semApelo />

      {/* ── 6b. Montar o meu negócio: logo a seguir aos planos, no lugar do
          «Vê-a com o teu nome, hoje» (18/10/2026, pedido do Diogo) ──── */}
      <AcessoTotal />

      {/* ── 7. Perguntas ────────────────────────────────────────── */}
      <section className="cv-wrap cv-sec">
        <ScrollReveal>
          <p className="cv-olho">Perguntas</p>
          <h2 className="cv-h2">O que nos perguntam <span className="cv-marca">antes de começar.</span></h2>
        </ScrollReveal>
        <div style={{ marginTop: 40, maxWidth: 720 }}>
          {PERGUNTAS.map(p => <Pergunta key={p.q} {...p} />)}
          <div style={{ borderTop: "1px solid var(--cv-linha)", paddingTop: 22 }}>
            <Link className="cv-btn-linha" to="/faq">Ver todas as perguntas</Link>
          </div>
        </div>
      </section>

      {/* ── 8. Último apelo ─────────────────────────────────────── */}
      <CtaSection
        title="Pronto para deixar os teus clientes marcarem sozinhos?"
        italico="marcarem sozinhos?"
        buttonText="Começar grátis"
        to="/comecar"
        secondaryText="ou manda-nos uma mensagem no WhatsApp"
        secondaryWhatsApp
      />

      <BarraComecarFixa alvo="solucoes" />
    </div>
  );
}
