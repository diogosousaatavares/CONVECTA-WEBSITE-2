import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowLeft, Check, Mail, Menu, X, Instagram, MessageCircle, Play, Phone } from 'lucide-react';
import Seo from '@/components/Seo';
import { PLANOS, VERSAO_ACORDO } from '@/lib/seo';
import { supabase, temSupabase } from '@/lib/supabase';
import { enviarContacto } from '@/lib/contactos';
import { lerOrigem, guardarOrigem } from '@/lib/origem';
import { PAINEL, urlDoPainel } from '@/lib/painel';
import AbrirNoNavegador, { emBrowserDeApp } from '@/components/AbrirNoNavegador';

/*
 * /experimenta — A LANDING DE CONVERSÃO (10/11/2026, Diogo).
 *
 * v2: fundo escuro, motion, a app a mexer (phone-demo.mp4), um dia com a
 * Convecta em cenas, o vídeo da Rasta Village e o formulário passo a passo.
 * As cenas do «dia» são um EXEMPLO e dizem-no — não são depoimentos.
 *
 * O registo é o de sempre (signUp com os dados no user_metadata): a app nasce
 * quando ele confirma o email (registar-barbearia), e aí entra no CRM com a
 * qualificação (q_profissionais, qual_gestao, necessidade) e o push «lead
 * quente». O contacto vai logo para pedir_contacto, para não se perder.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RESERVADOS = ['www', 'admin', 'administrador', 'api', 'app', 'super', 'superadmin', 'portal', 'painel', 'mail', 'email', 'static', 'cdn', 'assets', 'blog', 'suporte', 'ajuda', 'conta', 'login', 'convecta', 'gestao'];
const slugDe = nome => (nome || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const telLimpo = t => String(t || '').replace(/[\s.\-()]/g, '');
const telValido = t => /^(\+351|00351)?[92]\d{8}$/.test(telLimpo(t)) || /^\+\d{8,15}$/.test(telLimpo(t));
const planoPara = n => (n <= 1 ? 'essencial' : n <= 5 ? 'profissional' : 'business');
const desde = PLANOS[0]?.precoTexto || '';

const PROFISSIONAIS = [{ v: 1, l: 'Só eu' }, { v: 3, l: '2 a 3' }, { v: 5, l: '4 a 5' }, { v: 6, l: '6 ou mais' }];
const GESTAO = [
  { v: 'h2', l: 'WhatsApp, telefone ou caderno' },
  { v: 'h1', l: 'Por ordem de chegada' },
  { v: 'h3', l: 'Já uso uma app' },
  { v: 'h4', l: 'Usei uma app e deixei' },
];
const MELHORAR = ['Menos faltas', 'Mais clientes', 'Menos tempo ao telemóvel', 'Agenda organizada', 'Imagem mais profissional'];

/* Um dia com a Convecta — EXEMPLO ilustrativo (não é um cliente real). */
const DIA = [
  { h: '23:40', t: 'Um cliente marca.', d: 'Tu estás a dormir.' },
  { h: '09:00', t: 'Recebe o lembrete.', d: 'Não se esquece.' },
  { h: '10:00', t: 'Chega à hora.', d: 'Zero mensagens.' },
];

/* O que muda — os ganhos, ditos pela Convecta (não são citações de clientes). */
// Como funciona — 3 passos (10/11/2026).
const COMO = [
  ['Respondes a 5 perguntas', 'Demora 2 minutos. Sem cartão.'],
  ['A tua app fica criada', 'Com o nome da tua barbearia. Ajudamos-te a pôr tudo a funcionar.'],
  ['Os clientes marcam sozinhos', 'Partilhas o link e as marcações entram na agenda.'],
];

// Perguntas frequentes — as dúvidas de quem ainda não experimentou (10/11/2026; rever as respostas, Diogo).
const FAQ = [
  ['Preciso de cartão para experimentar?', 'Não. São 14 dias grátis e não pedimos cartão.'],
  ['Os meus clientes têm de instalar alguma coisa?', 'Não. Marcam pelo link da tua barbearia, no telemóvel, em poucos segundos.'],
  ['E se os clientes faltarem?', 'Recebem lembretes automáticos antes da marcação. Menos faltas, menos cadeiras vazias.'],
  ['Posso receber pagamentos online?', 'Sim. Podes ativar os pagamentos online e o cliente paga ao marcar.'],
  ['Funciona se tiver uma equipa?', 'Sim. Cada profissional tem os seus horários e a sua agenda, tudo à vista.'],
  ['Não percebo nada de tecnologia. Consigo?', 'Consegues. Criamos a app contigo e ajudamos-te a configurar tudo numa chamada.'],
  ['Ainda tenho dúvidas. Falo com quem?', 'Fala connosco no WhatsApp: 914 874 725. Respondemos nós, não é um robô.'],
];

// O que muda — só o título, sem texto pequeno (10/11/2026, Diogo).
const MUDA = [
  ['Mais organização', '/brand/muda/agenda.png'],
  ['Menos tempo ao telemóvel', '/brand/muda/telefone.png'],
  ['Imagem mais profissional', '/brand/muda/app.png'],
  ['Equipa mais fácil de gerir', '/brand/muda/equipa.png'],
];

/*
 * DEPOIMENTOS — SÓ VERDADEIROS (10/11/2026). Cada um tem de ser de um cliente
 * real, com as palavras dele e a autorização para publicar (nome e foto).
 * Enquanto a lista estiver vazia, a secção não aparece.
 * Formato: { nome: 'Rui', barbearia: 'Rasta Village', frase: '…', foto: '/provas/rui.jpg', estrelas: 5 }
 */
const DEPOIMENTOS = [];

/*
 * GOOGLE (10/11/2026): a nota e o número de avaliações VERDADEIROS da Convecta
 * no Google. Enquanto estiver a null, o selo não aparece.
 * Formato: { nota: 4.9, total: 23, link: 'https://g.page/r/…' }
 */
const GOOGLE = null;

/* 10/11/2026: os 10 ganhos que o Diogo escreveu, a rolar — como frases da
   Convecta, sem nome de barbearia, sem estrelas e sem aspas. */
const GANHOS = [
  ['Mais organização', 'Uma visão clara de tudo o que acontece na barbearia.'],
  ['Mais profissionalismo', 'Uma plataforma própria, com a tua identidade.'],
  ['Clientes marcam a qualquer hora', 'Sem mensagens nem esperar por resposta.'],
  ['Menos tempo ao telemóvel', 'Mais tempo para quem está na cadeira.'],
  ['Equipa mais fácil de gerir', 'Horários e marcações de cada profissional, à vista.'],
  ['Menos falhas nas marcações', 'Adeus apontamentos e mensagens perdidas.'],
  ['Melhor experiência do cliente', 'Escolhe o serviço e o profissional em segundos.'],
  ['Mais controlo do negócio', 'Toda a informação num só sítio.'],
  ['Simples de usar', 'Começas sem complicações.'],
  ['Pronto para crescer', 'As ferramentas para gerir melhor e crescer.'],
];

const PASSOS = ['barbearia', 'profissionais', 'gestao', 'melhorar', 'contacto', 'conta'];

const sobe = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } };

function Revela({ children, atraso = 0, className, de }) {
  const reduz = useReducedMotion();
  if (reduz) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={de ? { hidden: { opacity: 0, x: de === 'esquerda' ? -70 : 70 }, show: { opacity: 1, x: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } } : sobe} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} transition={{ delay: atraso }}>
      {children}
    </motion.div>
  );
}

/* Os títulos aparecem palavra a palavra quando entram no ecrã. As últimas
   `italico` palavras vão na segunda letra da marca (ver Marca.jsx). */
function Palavras({ texto, italico = 0, como: Tag = 'h2', className }) {
  const reduz = useReducedMotion();
  const palavras = texto.split(' ');
  const viragem = palavras.length - italico;
  if (reduz) return <Tag className={className}>{palavras.slice(0, viragem).join(' ')} {italico > 0 && <span className="cv-marca">{palavras.slice(viragem).join(' ')}</span>}</Tag>;
  return (
    <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} transition={{ staggerChildren: 0.07 }}>
      <Tag className={className} aria-label={texto}>
        {palavras.map((w, i) => (
          <motion.span key={i} aria-hidden="true" className={`xp-palavra${i >= viragem ? ' cv-marca' : ''}`} variants={{ hidden: { opacity: 0, y: 24, filter: 'blur(6px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } }}>{w}&nbsp;</motion.span>
        ))}
      </Tag>
    </motion.div>
  );
}

function Opcao({ on, children, onClick }) {
  return (
    <motion.button type="button" onClick={onClick} aria-pressed={on} whileTap={{ scale: 0.97 }} className={`xp-opcao${on ? ' on' : ''}`}>
      <span className="xp-opcao-marca">{on && <Check size={14} strokeWidth={3} />}</span>{children}
    </motion.button>
  );
}

/*
 * A ENTRADA (10/11/2026, Diogo): o vídeo interativo em ecrã inteiro — o caos
 * (mensagens, chamadas, faltas…) junta-se, vira Convecta, «A solução» em
 * checklist e entra o telemóvel com a app a passar. Enquanto a animação corre,
 * a página não rola e o cabeçalho está escondido; no fim fica o último quadro
 * com a app sempre a rolar (motion-loop), o botão «Quero a minha app grátis»
 * (botão a sério, por cima do vídeo) e o cabeçalho aparece.
 * O vídeo tem o fundo da marca (#202124), por isso fica «contido» num ecrã
 * da mesma cor: enche o ecrã sem cortar nada, em qualquer telemóvel.
 */
/*
 * 10/11/2026: a entrada deixou de ser um vídeo .mp4 — no Instagram e com a
 * poupança de bateria do iPhone os vídeos não arrancam sozinhos, e saltava
 * logo para o fim. Agora a animação é uma página animada a sério
 * (public/motion/entrada.html), dentro de um iframe: corre sempre. Avisa
 * quando o botão deve aparecer ('botao') e quando acaba ('fim').
 */
const MOTION = { src: '/motion/entrada-v4.html', maxSeg: 18 };

function MotionApp({ onCta, onFim }) {
  const [botao, setBotao] = useState(false);
  const acabou = useRef(false);
  const fechar = useCallback(() => {
    setBotao(true);
    if (!acabou.current) { acabou.current = true; onFim && onFim(); }
  }, [onFim]);
  useEffect(() => {
    try { window.scrollTo(0, 0); } catch { /* */ }
    const ouvir = ev => {
      if (ev.origin !== window.location.origin) return;
      const m = ev.data && ev.data.convectaEntrada;
      if (m === 'botao') setBotao(true);
      if (m === 'fim') fechar();
    };
    window.addEventListener('message', ouvir);
    const seguranca = setTimeout(fechar, MOTION.maxSeg * 1000); // se algo encravar, a página não fica presa
    return () => { window.removeEventListener('message', ouvir); clearTimeout(seguranca); };
  }, [fechar]);
  return (
    <section className="xp-motion" aria-label="Do caos das mensagens à tua app Convecta">
      <div className="xp-motion-ecra">
        <iframe src={MOTION.src} title="Do caos das mensagens à tua app Convecta" tabIndex={-1} aria-hidden="true" />
        <button type="button" className={`xp-btn xp-motion-btn${botao ? ' on' : ''}`} onClick={onCta} tabIndex={botao ? 0 : -1}>
          Quero a minha app grátis <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}

/*
 * O VÍDEO DO YOUTUBE (o mesmo da página inicial — «Duas apps. Um só sistema.»).
 * Só uma imagem com play; o YouTube só entra quando alguém carrega (sem
 * cookies de rastreio até lá).
 */
const YT_ID = '96XY7C_AlTQ';
function VideoDuasApps() {
  const [aPassar, setAPassar] = useState(false);
  return (
    <section className="xp-yt" id="video">
      <Palavras texto="Duas apps. Um só sistema." italico={3} />
      <Revela><p className="xp-yt-sub">Tu geres. O teu cliente marca.</p></Revela>
      <Revela>
        <div className="xp-yt-caixa">
          {aPassar ? (
            <iframe src={`https://www.youtube-nocookie.com/embed/${YT_ID}?autoplay=1&rel=0&modestbranding=1&playsinline=1&hl=pt`}
              title="Convecta — duas apps, um só sistema" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
          ) : (
            <button type="button" onClick={() => { setAPassar(true); try { window.trackEvent?.('landing_video_youtube'); } catch { /* */ } }} aria-label="Ver o vídeo: duas apps, um só sistema">
              <img src="/duas-apps-poster.jpg" alt="" loading="lazy" />
              <span className="xp-yt-veu" />
              <span className="xp-yt-play"><Play size={30} fill="#202124" stroke="#202124" /></span>
              <span className="xp-yt-dura">2 min · com som</span>
            </button>
          )}
        </div>
      </Revela>
    </section>
  );
}

const JA_TEM_CONTA = 'Este email já tem uma conta na Convecta. Entra em administrador.marcacoes.app — ou usa outro email.';

export default function Experimenta() {
  useEffect(() => { try { guardarOrigem(); } catch { /* sem armazenamento */ } }, []);
  const reduz = useReducedMotion();
  const formRef = useRef(null);
  const [entrou, setEntrou] = useState(false);
  useEffect(() => {
    // enquanto a animação de entrada corre, a página não rola
    const h = document.documentElement, b = document.body;
    if (entrou) { h.style.overflow = ''; b.style.overflow = ''; return; }
    h.style.overflow = 'hidden'; b.style.overflow = 'hidden';
    return () => { h.style.overflow = ''; b.style.overflow = ''; };
  }, [entrou]);
  const fimEntrada = useCallback(() => setEntrou(true), []);
  // A barra fixa: aparece depois da entrada, ao rolar, e sai quando o formulário está à vista.
  const [barra, setBarra] = useState(false);
  const [noForm, setNoForm] = useState(false);
  useEffect(() => {
    if (!entrou) return;
    let formVisto = false;
    const ver = () => setBarra(window.scrollY > window.innerHeight * 0.6 && !formVisto);
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { formVisto = e.isIntersecting; setNoForm(formVisto); ver(); }, { threshold: 0.15 }) : null;
    if (io && formRef.current) io.observe(formRef.current);
    window.addEventListener('scroll', ver, { passive: true }); ver();
    return () => { window.removeEventListener('scroll', ver); io && io.disconnect(); };
  }, [entrou]);
  // O LOGOTIPO: só no cabeçalho; aparece quando a animação acaba (10/11/2026).
  const logo = entrou ? 'esquerda' : 'escondido';
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const k = e => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [menu]);
  const [passo, setPasso] = useState(0);
  const [dir, setDir] = useState(1);
  const [f, setF] = useState({ nome: '', barbearia: '', telefone: '', email: '', password: '' });
  const [prof, setProf] = useState(null);
  const [gestao, setGestao] = useState('');
  const [melhorar, setMelhorar] = useState([]);
  const [aceita, setAceita] = useState(false);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const [feito, setFeito] = useState(false);
  const [fimNaApp, setFimNaApp] = useState(''); // dentro do Instagram: o endereço para abrir no navegador
  const s = (k, v) => setF(x => ({ ...x, [k]: v }));
  const slug = slugDe(f.barbearia);

  const irAoFormulario = (onde) => { formRef.current?.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'center' }); try { window.trackEvent?.('landing_cta', { onde: typeof onde === 'string' ? onde : 'topo' }); } catch { /* */ } };

  const validar = p => {
    const k = PASSOS[p];
    if (k === 'barbearia') { if (!slug) return 'Escreve o nome da tua barbearia.'; if (RESERVADOS.includes(slug)) return 'Esse nome dá um endereço que é nosso. Escreve-o de outra forma.'; }
    if (k === 'profissionais' && !prof) return 'Escolhe uma opção.';
    if (k === 'gestao' && !gestao) return 'Escolhe uma opção.';
    if (k === 'contacto') { if (!f.nome.trim()) return 'Escreve o teu nome.'; if (!telValido(f.telefone)) return 'Escreve o teu telemóvel (9 dígitos) — é por aí que te ligamos.'; if (!EMAIL_RE.test(f.email.trim())) return 'Escreve um email válido.'; }
    if (k === 'conta') {
      if (!EMAIL_RE.test(f.email.trim())) return 'Escreve um email válido.';
      if (f.password.length < 8) return 'A palavra-passe tem de ter pelo menos 8 caracteres.';
      if (!aceita) return 'Para criar a conta tens de aceitar os Termos e a Política de Privacidade.';
    }
    return '';
  };
  // 10/11/2026: mal deixa o contacto (passo 5), o lead fica guardado e aparece
  // «O que acontece a seguir» — com a opção de criar já a app (passo 6).
  const [seguir, setSeguir] = useState(false);
  const contactoEnviado = useRef(false);
  const textoLead = () => [
    'Landing /experimenta — lead quente.',
    `Profissionais: ${PROFISSIONAIS.find(p => p.v === prof)?.l}`,
    `Como marca hoje: ${GESTAO.find(g => g.v === gestao)?.l}`,
    melhorar.length ? `Quer melhorar: ${melhorar.join(', ')}` : '',
  ].filter(Boolean).join('\n');
  const guardarContacto = () => {
    if (contactoEnviado.current) return;
    contactoEnviado.current = true;
    enviarContacto({ nome: f.nome.trim(), negocio: f.barbearia.trim(), telefone: telLimpo(f.telefone), email: f.email.trim().toLowerCase(), mensagem: textoLead() + '\nDeixou o contacto (ainda sem conta criada).' }).catch(() => {});
    try { window.trackEvent?.('landing_contacto', { profissionais: prof, gestao }); } catch { /* */ }
  };
  const avancar = () => {
    const e = validar(passo); setErro(e); if (e) return;
    try { window.trackEvent?.('landing_passo', { passo: passo + 2 }); } catch { /* */ }
    if (PASSOS[passo] === 'contacto') { guardarContacto(); setSeguir(true); setTimeout(() => formRef.current?.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' }), 50); return; }
    if (passo < PASSOS.length - 1) { setDir(1); setPasso(passo + 1); } else enviar();
  };
  const recuar = () => { setErro(''); setDir(-1); setPasso(Math.max(0, passo - 1)); };
  // escolher numa pergunta de um toque avança sozinho
  const escolherEAvancar = fn => { fn(); setErro(''); setTimeout(() => { setDir(1); setPasso(p => p + 1); }, reduz ? 0 : 260); };

  async function enviar() {
    if (!temSupabase()) return setErro('O registo não está disponível neste momento. Fala connosco pelo WhatsApp: 914 874 725.');
    const qualificacao = { profissionais: prof, gestao, melhorar };
    const texto = [
      'Landing /experimenta — lead quente.',
      `Profissionais: ${PROFISSIONAIS.find(p => p.v === prof)?.l}`,
      `Como marca hoje: ${GESTAO.find(g => g.v === gestao)?.l}`,
      melhorar.length ? `Quer melhorar: ${melhorar.join(', ')}` : '',
    ].filter(Boolean).join('\n');
    setAEnviar(true);
    let aSair = false;
    if (!contactoEnviado.current) { contactoEnviado.current = true; enviarContacto({ nome: f.nome.trim(), negocio: f.barbearia.trim(), telefone: telLimpo(f.telefone), email: f.email.trim().toLowerCase(), mensagem: texto }).catch(() => {}); }
    try {
      const { data, error } = await supabase().auth.signUp({
        email: f.email.trim().toLowerCase(),
        password: f.password,
        options: {
          data: {
            nome_barbearia: f.barbearia.trim(), slug, tipoNegocio: 'barbearia', barbeiros: prof, plano: planoPara(prof), periodo: 'quinzenal',
            telefone: '', nome_responsavel: f.nome.trim(), telefone_responsavel: telLimpo(f.telefone), registo_versao: 2,
            origem_marketing: lerOrigem() || { utm_source: 'landing', utm_content: 'experimenta' },
            acordo_rgpd_versao: VERSAO_ACORDO, acordo_rgpd_aceite_em: new Date().toISOString(),
            qualificacao, respostas_texto: texto, landing: 'experimenta',
          },
          emailRedirectTo: `${PAINEL}/entrar`,
        },
      });
      if (error) {
        const m = (error.message || '').toLowerCase();
        if (/already registered|already been registered|user already/.test(m)) return setErro(JA_TEM_CONTA);
        if (/rate|too many/.test(m)) return setErro('Já foram feitas várias tentativas. Espera um minuto e tenta outra vez.');
        if (/password/.test(m)) return setErro('Essa palavra-passe é demasiado fraca. Escolhe outra com pelo menos 8 caracteres.');
        return setErro(error.message || 'Não foi possível criar a conta.');
      }
      // Email que já tem conta: o Supabase não dá erro (por segurança) mas também não manda email nenhum —
      // a conta volta sem «identities». Dizer-lhe, em vez de o pôr à espera de um email que não chega.
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return setErro(JA_TEM_CONTA);
      try { window.trackEvent?.('landing_conta_criada', { profissionais: prof, gestao }); } catch { /* sem analytics */ }
      /* 27/12/2026 (Diogo): daqui vai direto montar a app, como no /comecar.
         Com a confirmação de email desligada no Supabase vem logo a sessão;
         antes mostrava-se «Confirma o teu email» na mesma e a pessoa ficava à
         espera de uma mensagem que nunca era enviada. O ecrã de baixo só serve
         se a confirmação voltar a ser ligada. */
      if (data?.session) {
        aSair = true;
        const url = await urlDoPainel(data.session);
        if (emBrowserDeApp()) { setFimNaApp(url); window.scrollTo(0, 0); } else window.location.href = url;
        return;
      }
      setFeito(true);
      window.scrollTo(0, 0);
    } catch (err) {
      aSair = false;
      setErro(err.message || 'Não foi possível criar a conta.');
    } finally {
      if (!aSair) setAEnviar(false);
    }
  }

  if (fimNaApp) return <AbrirNoNavegador url={fimNaApp} />;

  /* ── OBRIGADO ─────────────────────────────────────────────────────────── */
  if (feito) {
    return (
      <main className="xp">
        <Seo titulo="A tua app está quase pronta" caminho="/experimenta" noindex />
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div className="xp-brilho" aria-hidden="true" />
        <motion.div className="xp-obrigado" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <motion.div className="xp-icone" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.15 }}><Mail size={26} /></motion.div>
          <h1>Está quase. <span className="cv-marca">Confirma o teu email.</span></h1>
          <p>Enviámos uma mensagem para <strong>{f.email.trim().toLowerCase()}</strong>. Carrega no link e entras na app da <strong>{f.barbearia.trim()}</strong>, já criada para ti.</p>
          <ol className="xp-lista">
            <li><Check size={18} /><span><b>Confirma o email</b> — se não o vires, procura no spam ou nas promoções.</span></li>
            <li><Check size={18} /><span><b>Ligamos-te hoje</b> para o <b>{telLimpo(f.telefone)}</b> e marcamos uma sessão para deixarmos tudo configurado contigo.</span></li>
            <li><Check size={18} /><span><b>14 dias grátis</b>, sem cartão. Só pagas se quiseres continuar.</span></li>
          </ol>
          <a className="xp-btn" href={`${PAINEL}/entrar`}>Já confirmei — abrir a minha app <ArrowRight size={18} /></a>
          <p className="xp-nota">Alguma dúvida? WhatsApp 914 874 725.</p>
        </motion.div>
      </main>
    );
  }

  const k = PASSOS[passo];
  const slide = {
    enter: d => ({ opacity: 0, x: reduz ? 0 : d * 40 }),
    center: { opacity: 1, x: 0 },
    exit: d => ({ opacity: 0, x: reduz ? 0 : d * -40 }),
  };

  /* ── A LANDING ────────────────────────────────────────────────────────── */
  return (
    <main className="xp">
      <Seo titulo="Experimenta a Convecta 14 dias grátis" descricao="A tua barbearia com app de marcações própria, lembretes automáticos e menos faltas. 14 dias grátis, sem cartão." caminho="/experimenta"
        ld={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) }} />
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="xp-brilho" aria-hidden="true" />

      <header className="xp-topo xp-topo-sobre">
        <Link to="/" className={`xp-marca xp-marca-${logo}`} aria-label="Convecta"><img src="/brand/convecta-marca-claro.png" alt="Convecta" width="1214" height="200" /></Link>
        <div className={`xp-topo-acoes${entrou ? '' : ' xp-topo-escondido'}`}>
          <button type="button" className="xp-btn xp-btn-pequeno" onClick={irAoFormulario}>Experimentar grátis</button>
          <button type="button" className="xp-menu-btn" onClick={() => setMenu(true)} aria-label="Abrir o menu" aria-expanded={menu}><Menu size={22} /></button>
        </div>
      </header>

      {/* O MENU: o essencial do site, sem preços */}
      <AnimatePresence>
        {menu && (
          <motion.nav className="xp-menu" aria-label="Menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="xp-menu-topo">
              <img src="/brand/convecta-marca-claro.png" alt="Convecta" width="1214" height="200" />
              <button type="button" className="xp-menu-btn" onClick={() => setMenu(false)} aria-label="Fechar o menu"><X size={22} /></button>
            </div>
            <motion.ul initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>
              {[
                ['Saber mais sobre a Convecta', '/'],
                ['Funcionalidades', '/funcionalidades'],
                ['Como funciona', '/como-funciona'],
                ['Pagamentos online', '/pagamentos-online'],
                ['Perguntas frequentes', '/faq'],
                ['Contacto', '/contacto'],
              ].map(([t, to]) => (
                <motion.li key={to} variants={sobe}><Link to={to} onClick={() => setMenu(false)}>{t} <ArrowRight size={20} /></Link></motion.li>
              ))}
            </motion.ul>
            <div className="xp-menu-fim">
              <button type="button" className="xp-btn" onClick={() => { setMenu(false); setTimeout(irAoFormulario, 260); }}>Quero a minha app grátis <ArrowRight size={18} /></button>
              <a href="tel:+351914874725">914 874 725</a> · <a href="mailto:geral@convecta.pt">geral@convecta.pt</a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* ENTRADA: o vídeo interativo (caos → Convecta → app), com o botão a sério no fim */}
      <MotionApp onCta={irAoFormulario} onFim={fimEntrada} />

      {/* DEPOIS DA ENTRADA: a grelha leve por trás de tudo, a deslizar devagar */}
      <div className="xp-vivo">
      <div className="xp-grelha" aria-hidden="true" />

      {/* O VÍDEO — logo a seguir à entrada */}
      <VideoDuasApps />


      {/* O QUE MUDA */}
      <section className="xp-muda">
        <Palavras texto="O que muda." italico={1} />
        <div className="xp-muda-grelha">
          {MUDA.map(([t, img], i) => (
            <Revela key={t} atraso={0.05} de={i % 2 ? 'direita' : 'esquerda'} className="xp-muda-item">
              <span className="xp-muda-icone"><img src={img} alt="" width="160" height="160" loading="lazy" /></span>
              <b>{t}</b>
              <span className="xp-muda-ok" aria-hidden="true"><Check size={13} /></span>
            </Revela>
          ))}
        </div>
      </section>

      {/* COMO FUNCIONA — 3 passos */}
      <section className="xp-como">
        <Palavras texto="Como funciona." italico={1} />
        <ol className="xp-como-passos">
          {COMO.map(([t, d], i) => (
            <Revela key={t} atraso={i * 0.08} className="xp-como-passo">
              <span className="xp-como-n">{i + 1}</span>
              <b>{t}</b>
              <span>{d}</span>
            </Revela>
          ))}
        </ol>
        <Revela><button type="button" className="xp-btn" onClick={() => irAoFormulario('como')}>Quero a minha app grátis <ArrowRight size={18} /></button></Revela>
      </section>

      {/* UM DIA COM A CONVECTA — exemplo */}
      <section className="xp-dia">
        <Palavras texto="Um dia com a Convecta." italico={3} /><Revela><p className="xp-mini">Exemplo.</p></Revela>
        <ol>
          {DIA.map((c, i) => (
            <Revela key={c.h} atraso={i * 0.06}>
              <li><span className="xp-hora">{c.h}</span><span><strong>{c.t}</strong> <small>{c.d}</small></span></li>
            </Revela>
          ))}
        </ol>
      </section>

      {/* SELO DO GOOGLE — só com a nota real */}
      {GOOGLE && (
        <section className="xp-google">
          <Revela>
            <a href={GOOGLE.link} target="_blank" rel="noopener noreferrer" className="xp-google-selo">
              <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              <span><b>{String(GOOGLE.nota).replace('.', ',')}</b> <span className="xp-google-estrelas" aria-hidden="true">★★★★★</span><small>{GOOGLE.total} avaliações no Google</small></span>
            </a>
          </Revela>
        </section>
      )}

      {/* DEPOIMENTOS VERDADEIROS — só aparecem quando houver */}
      {DEPOIMENTOS.length > 0 && (
        <section className="xp-depo">
          <div className="xp-depo-grelha">
            {DEPOIMENTOS.map((d, i) => (
              <Revela key={d.nome + d.barbearia} atraso={i * 0.06} className="xp-depo-cartao">
                {d.estrelas ? <div className="xp-estrelas" aria-label={`${d.estrelas} de 5 estrelas`}>{'★'.repeat(Math.round(d.estrelas))}</div> : null}
                <p>«{d.frase}»</p>
                <div className="xp-depo-quem">
                  {d.foto && <img src={d.foto} alt="" width="44" height="44" />}
                  <span><b>{d.nome}</b><br /><small>{d.barbearia}</small></span>
                </div>
              </Revela>
            ))}
          </div>
        </section>
      )}

      {/* A FAIXA A ROLAR — os ganhos (ditos pela Convecta, sem nomes nem estrelas) */}
      <section className="xp-faixa" aria-label="O que os barbeiros ganham com a Convecta">
        <div className="xp-faixa-trilho">
          {[...GANHOS, ...GANHOS].map((g, i) => (
            <div key={i} className="xp-faixa-item" aria-hidden={i >= GANHOS.length}>
              <b>{g[0]}</b><span>{g[1]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* O FORMULÁRIO, PASSO A PASSO */}
      <section className="xp-form" ref={formRef} id="formulario">
        <Palavras texto="Quero a minha app grátis." italico={2} /><Revela><p className="xp-mini">1 minuto · 14 dias grátis · sem cartão</p></Revela>
        {seguir ? (
          <motion.div className="xp-seguir" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <div className="xp-seguir-ok"><Check size={26} /></div>
            <h3>Obrigado{f.nome.trim() ? `, ${f.nome.trim().split(' ')[0]}` : ''}. <span className="cv-marca">Agora, a tua app.</span></h3>
            {/* 27/12/2026 (Diogo): montar a app vem primeiro. Estava no fim, por
                baixo dos três passos — no telemóvel nem se via. */}
            <div className="xp-seguir-ja">
              <b>{slug || 'a-tua-barbearia'}.marcacoes.app</b>
              <span>Fica pronta em 1 minuto.</span>
              <button type="button" className="xp-btn" onClick={() => { setSeguir(false); setDir(1); setPasso(PASSOS.indexOf('conta')); try { window.trackEvent?.('landing_criar_ja'); } catch { /* */ } }}>Montar a minha app <ArrowRight size={18} /></button>
            </div>
            <div className="xp-seguir-rotulo">Preferes esperar?</div>
            <ol className="xp-seguir-passos">
              {[
                ['Ligamos-te hoje', 'Para conhecer a tua barbearia. 5 minutos.'],
                ['Montamos a tua app contigo', 'Com o teu nome, os teus serviços e os teus horários.'],
                ['Começas a receber marcações', '14 dias grátis, sem cartão.'],
              ].map(([t, d], i) => (
                <motion.li key={t} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.4 }}>
                  <span className="xp-seguir-n">{i + 1}</span><span><b>{t}</b><small>{d}</small></span>
                </motion.li>
              ))}
            </ol>
            <div className="xp-seguir-contactos">
              <a href="tel:+351914874725"><span><Phone size={20} /></span><small>Telefone</small><b>914 874 725</b></a>
              <a href={`https://wa.me/351914874725?text=${encodeURIComponent('Olá! Acabei de deixar o meu contacto na página da Convecta.')}`} target="_blank" rel="noopener noreferrer"><span className="wpp"><MessageCircle size={20} /></span><small>WhatsApp</small><b>Fala connosco</b></a>
              <a href="mailto:geral@convecta.pt"><span><Mail size={20} /></span><small>Email</small><b>geral@convecta.pt</b></a>
            </div>
          </motion.div>
        ) : (
        <div className="xp-cartao-form">
          <div className="xp-progresso" aria-label={`Passo ${passo + 1} de ${PASSOS.length}`}>
            <motion.span animate={{ width: `${((passo + 1) / PASSOS.length) * 100}%` }} transition={{ duration: 0.4 }} />
          </div>
          <div className="xp-passo-num">Passo {passo + 1} de {PASSOS.length}</div>
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={k} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.28, ease: 'easeOut' }} className="xp-passo">
              {k === 'barbearia' && (<>
                <label className="xp-pergunta" htmlFor="xp-barbearia">Como se chama a tua barbearia?</label>
                <input id="xp-barbearia" className="xp-campo" value={f.barbearia} onChange={e => s('barbearia', e.target.value)} onKeyDown={e => e.key === 'Enter' && avancar()} placeholder="RC Cuts" autoComplete="organization" />
                <div className="xp-endereco">{slug ? <>A tua app: <b>{slug}.marcacoes.app</b></> : 'O nome vira o endereço da tua app.'}</div>
              </>)}
              {k === 'profissionais' && (<>
                <div className="xp-pergunta">Quantos profissionais têm?</div>
                <div className="xp-opcoes">{PROFISSIONAIS.map(p => <Opcao key={p.v} on={prof === p.v} onClick={() => escolherEAvancar(() => setProf(p.v))}>{p.l}</Opcao>)}</div>
              </>)}
              {k === 'gestao' && (<>
                <div className="xp-pergunta">Como marcam hoje?</div>
                <div className="xp-opcoes">{GESTAO.map(g => <Opcao key={g.v} on={gestao === g.v} onClick={() => escolherEAvancar(() => setGestao(g.v))}>{g.l}</Opcao>)}</div>
              </>)}
              {k === 'melhorar' && (<>
                <div className="xp-pergunta">O que queres melhorar? <small>Podes escolher vários.</small></div>
                <div className="xp-opcoes">{MELHORAR.map(m => <Opcao key={m} on={melhorar.includes(m)} onClick={() => setMelhorar(l => (l.includes(m) ? l.filter(x => x !== m) : [...l, m]))}>{m}</Opcao>)}</div>
              </>)}
              {k === 'contacto' && (<>
                <div className="xp-pergunta">Quem fala connosco?</div>
                <input className="xp-campo" value={f.nome} onChange={e => s('nome', e.target.value)} placeholder="O teu nome" autoComplete="name" aria-label="O teu nome" />
                <input className="xp-campo" type="tel" inputMode="tel" value={f.telefone} onChange={e => s('telefone', e.target.value)} placeholder="Telemóvel" autoComplete="tel" aria-label="Telemóvel" />
                <input className="xp-campo" type="email" inputMode="email" value={f.email} onChange={e => s('email', e.target.value)} onKeyDown={e => e.key === 'Enter' && avancar()} placeholder="Email" autoComplete="email" aria-label="Email" />
                <div className="xp-endereco">Ligamos-te hoje para configurarmos tudo contigo.</div>
              </>)}
              {k === 'conta' && (<>
                <div className="xp-pergunta">Por fim, a tua palavra-passe.</div>
                <div className="xp-endereco">Entras na app com <b>{f.email.trim().toLowerCase()}</b>.</div>
                <input className="xp-campo" type="password" value={f.password} onChange={e => s('password', e.target.value)} onKeyDown={e => e.key === 'Enter' && avancar()} placeholder="Palavra-passe (mínimo 8)" autoComplete="new-password" aria-label="Palavra-passe" />
                <label className="xp-aceito">
                  <input type="checkbox" checked={aceita} onChange={e => setAceita(e.target.checked)} />
                  <span>Aceito os <Link to="/termos" target="_blank">Termos</Link>, a <Link to="/privacidade" target="_blank">Privacidade</Link> e o <Link to="/acordo-rgpd" target="_blank">Acordo de subcontratação</Link>.</span>
                </label>
              </>)}
            </motion.div>
          </AnimatePresence>
          {erro && <p className="xp-erro" role="alert">{erro}</p>}
          <div className="xp-acoes">
            {passo > 0 ? <button type="button" className="xp-voltar" onClick={recuar}><ArrowLeft size={16} /> Voltar</button> : <span />}
            {!['profissionais', 'gestao'].includes(k) && (
              <button type="button" className="xp-btn" onClick={avancar} disabled={aEnviar}>
                {k === 'conta' ? (aEnviar ? 'A criar a tua app…' : <>Criar a minha app <ArrowRight size={18} /></>) : <>Continuar <ArrowRight size={18} /></>}
              </button>
            )}
          </div>
        </div>
        )}
      </section>

      {/* PERGUNTAS — respondem às dúvidas antes de experimentar (abre e fecha) */}
      <section className="xp-faq" id="perguntas">
        <Palavras texto="Perguntas frequentes." italico={1} />
        <div className="xp-faq-lista">
          {FAQ.map(([q, r]) => (
            <details key={q} className="xp-faq-item">
              <summary>{q}<span className="xp-faq-mais" aria-hidden="true" /></summary>
              <p>{r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CHAMADA FINAL */}
      <section className="xp-final">
        <Palavras texto="A tua barbearia, com a tua app." italico={4} />
        <Revela><p>Os clientes marcam sozinhos. Tu cortas.</p></Revela>
        <Revela><button type="button" className="xp-btn" onClick={() => irAoFormulario('final')}>Quero a minha app grátis <ArrowRight size={18} /></button>
          <p className="xp-mini">14 dias grátis · sem cartão</p></Revela>
      </section>

      {/* SEGUE A CONVECTA */}
      <section className="xp-redes">
        <Palavras texto="Segue a Convecta." italico={2} />
        <Revela><p className="xp-mini">Barbearias reais, novidades da app e dicas para encher a agenda.</p></Revela>
        <div className="xp-redes-grelha">
          <Revela className="xp-rede xp-rede-insta">
            <a href="https://www.instagram.com/convecta.pt" target="_blank" rel="noopener noreferrer" onClick={() => { try { window.trackEvent?.('landing_instagram'); } catch { /* */ } }}>
              <span className="xp-rede-icone"><Instagram size={26} /></span>
              <span><b>Instagram</b><small>@convecta.pt</small></span>
              <ArrowRight size={20} />
            </a>
          </Revela>
          <Revela atraso={0.06} className="xp-rede xp-rede-wpp">
            <a href="https://wa.me/351914874725" target="_blank" rel="noopener noreferrer" onClick={() => { try { window.trackEvent?.('landing_whatsapp'); } catch { /* */ } }}>
              <span className="xp-rede-icone"><MessageCircle size={26} /></span>
              <span><b>WhatsApp</b><small>Fala connosco · 914 874 725</small></span>
              <ArrowRight size={20} />
            </a>
          </Revela>
        </div>
      </section>
      </div>

      <footer className="xp-rodape">Convecta · <a href="https://convecta.pt">convecta.pt</a> · <a href="tel:+351914874725">914 874 725</a> · <a href="mailto:geral@convecta.pt">geral@convecta.pt</a> · © {new Date().getFullYear()}</footer>

      {/* NO TELEMÓVEL: barra fixa com o botão, depois de rolar (some quando o formulário está à vista) */}
      <div className={`xp-barra${barra ? ' on' : ''}`} aria-hidden={!barra}>
        <button type="button" className="xp-btn" tabIndex={barra ? 0 : -1} onClick={() => irAoFormulario('barra')}>Quero a minha app grátis <ArrowRight size={18} /></button>
      </div>
      {/* WHATSAPP: sempre à mão, com a mensagem já escrita */}
      {entrou && !noForm && (
        <a className="xp-wpp" href={`https://wa.me/351914874725?text=${encodeURIComponent('Olá! Vi a página da Convecta e tenho uma dúvida sobre a app para a minha barbearia.')}`} target="_blank" rel="noopener noreferrer" aria-label="Falar connosco no WhatsApp" onClick={() => { try { window.trackEvent?.('landing_whatsapp_flutuante'); } catch { /* */ } }}>
          <MessageCircle size={26} />
        </a>
      )}
    </main>
  );
}

const CSS = `
/* A marca (dezembro de 2026): grafite, branco e cinzento. O que se carrega é branco; o amarelo fica no símbolo. */
.xp{--xp-fundo:#202124;--xp-cartao:#2A2B2F;--xp-campo:#18191B;--xp-linha:rgba(255,255,255,.12);--xp-texto:#FFFFFF;--xp-suave:rgba(255,255,255,.7);--xp-acento:#FFFFFF;
  position:relative;min-height:100vh;background:var(--xp-fundo);color:var(--xp-texto);padding:0 16px 40px;overflow-x:hidden;font-family:var(--font-body)}
.xp h1,.xp h2,.xp-pergunta,.xp-obrigado h1{font-family:var(--font-heading);font-weight:400;letter-spacing:-.05em;word-spacing:.08em}
.xp-brilho{position:absolute;inset:-20% -10% auto;height:720px;pointer-events:none;background:radial-gradient(600px 360px at 70% 20%,rgba(255,255,255,.08),transparent 70%),radial-gradient(500px 300px at 15% 0%,rgba(255,255,255,.04),transparent 70%)}
.xp section,.xp-topo,.xp-rodape,.xp-obrigado{position:relative;max-width:1080px;margin:0 auto}
.xp-topo{display:flex;align-items:center;justify-content:space-between;padding:20px 0}
.xp-marca{display:inline-flex}.xp-marca img{height:26px;width:auto;display:block}
.xp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:16px 26px;border-radius:999px;border:none;background:var(--xp-acento);color:var(--xp-fundo);font-weight:700;font-size:16px;font-family:inherit;cursor:pointer;text-decoration:none;box-shadow:0 14px 40px -16px rgba(0,0,0,.6);transition:transform .15s,background .15s}
.xp-btn:hover{transform:translateY(-1px);background:var(--cv-cinza)}
.xp-btn:disabled{opacity:.6;cursor:default;transform:none}
.xp button:focus-visible,.xp a:focus-visible,.xp input:focus-visible{outline:2px solid var(--xp-acento);outline-offset:3px}
.xp-btn-pequeno{padding:10px 16px;font-size:14px;box-shadow:none;white-space:nowrap}
.xp-topo-sobre{position:absolute!important;top:0;left:16px;right:16px;z-index:5;max-width:1080px;margin:0 auto}
.xp-heroi{position:relative;max-width:none!important;margin:0 -16px 70px!important;min-height:100vh;min-height:100svh;display:flex;align-items:flex-end;overflow:hidden;isolation:isolate}
.xp-heroi-fundo,.xp-heroi-video,.xp-heroi-veu{position:absolute;inset:0;width:100%;height:100%}
.xp-heroi-fundo{background:#151618 center/cover no-repeat;z-index:-3}
.xp-heroi-video{object-fit:cover;z-index:-2}
.xp-heroi-veu{z-index:-1;background:linear-gradient(180deg,rgba(32,33,36,.55) 0%,rgba(32,33,36,0) 25%,rgba(32,33,36,.15) 50%,rgba(32,33,36,.85) 82%,#202124 100%)}
.xp-heroi-texto{width:100%;max-width:1080px;margin:0 auto;padding:0 16px 120px}
.xp-heroi h1{font-size:clamp(46px,7.8vw,96px);line-height:1;letter-spacing:-.055em;margin:0 0 26px;max-width:12ch}
.xp-palavra{display:inline-block}
.xp-mini{font-size:14px;color:var(--xp-suave);margin:14px 0 0}
.xp-mais{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;border:0;background:none;color:rgba(255,255,255,.75);font:inherit;font-size:12.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;cursor:pointer}
.xp-mais svg{animation:xpDesce 2s ease-in-out infinite}
@keyframes xpDesce{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}
@media (prefers-reduced-motion:reduce){.xp-mais svg{animation:none}}
.xp-motion{max-width:none!important;margin:0 -16px 0!important;height:100vh;height:100svh;display:flex;align-items:center;justify-content:center;background:#202124;overflow:hidden}
.xp-motion-ecra{position:relative;container-type:inline-size;height:min(100svh,calc(100vw * 16 / 9));aspect-ratio:9/16;background:#202124}
.xp-topo-escondido{opacity:0;pointer-events:none;transform:translateY(-10px)}
.xp-topo-sobre{transition:opacity .5s ease,transform .5s ease}
.xp-topo-acoes{display:flex;align-items:center;gap:10px;transition:opacity .5s ease,transform .5s ease}
.xp-topo-sobre{transition:none}
.xp-marca{transition:opacity .6s ease}
.xp-marca-escondido{opacity:0;pointer-events:none}
.xp-marca-esquerda{opacity:1}
@media (prefers-reduced-motion:reduce){.xp-marca{transition:none!important}}
.xp-menu-btn{width:44px;height:44px;border-radius:999px;border:1px solid var(--xp-linha);background:rgba(32,33,36,.6);color:var(--xp-texto);display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(8px)}
.xp-menu{position:fixed;inset:0;z-index:50;background:#202124;display:flex;flex-direction:column;padding:20px 16px calc(24px + env(safe-area-inset-bottom,0px));overflow-y:auto}
.xp-menu-topo{display:flex;align-items:center;justify-content:space-between;max-width:1080px;width:100%;margin:0 auto}
.xp-menu-topo img{height:26px;width:auto}
.xp-menu ul{list-style:none;margin:40px auto 0;padding:0;max-width:1080px;width:100%;display:grid}
.xp-menu li a{display:flex;align-items:center;justify-content:space-between;padding:20px 2px;border-bottom:1px solid var(--xp-linha);color:var(--xp-texto);text-decoration:none;font-family:var(--font-heading);letter-spacing:-.05em;font-size:clamp(28px,6vw,40px);line-height:1.1}
.xp-menu li a svg{color:var(--xp-acento);flex-shrink:0}
.xp-menu li a:hover{opacity:.7}
.xp-menu-fim{margin:auto auto 0;padding-top:32px;max-width:1080px;width:100%;display:grid;gap:14px;color:var(--xp-suave);font-size:14.5px}
.xp-menu-fim a{color:var(--xp-suave)}
@media (max-width:420px){.xp-topo-acoes .xp-btn-pequeno{padding:9px 13px;font-size:13px}.xp-marca img{height:21px}}
.xp-motion-ecra iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#202124;pointer-events:none}
.xp-motion-btn{position:absolute;left:50%;top:91.4%;transform:translate(-50%,-50%) scale(.85);opacity:0;pointer-events:none;white-space:nowrap;font-size:3.7cqw;padding:3.1cqw 5.2cqw;gap:1.2cqw;transition:opacity .35s ease,transform .5s cubic-bezier(.34,1.56,.64,1)}
.xp-motion-btn svg{width:3.8cqw;height:3.8cqw}
.xp-motion-btn.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
.xp-beneficios{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:0 0 80px}
.xp-cartao{display:grid;gap:8px;align-content:start;padding:22px;border-radius:18px;background:var(--xp-cartao);border:1px solid var(--xp-linha)}
.xp-cartao-icone{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.1);color:var(--xp-acento);margin-bottom:6px}
.xp-cartao b{font-size:17px;font-weight:700}.xp-cartao>span:last-child{font-size:14.5px;line-height:1.5;color:var(--xp-suave)}
.xp h2{font-size:clamp(34px,5vw,54px);margin:0;line-height:1.05}
.xp-dia{padding:0 0 90px;max-width:760px!important}
.xp-dia ol{list-style:none;margin:26px 0 0;padding:0 0 0 22px;border-left:1px solid var(--xp-linha);display:grid;gap:12px}
.xp-dia li{position:relative;display:flex;gap:16px;align-items:baseline;padding:16px 18px;border-radius:16px;background:var(--xp-cartao);border:1px solid var(--xp-linha);font-size:18px;line-height:1.45}
.xp-dia li::before{content:"";position:absolute;left:-29px;top:24px;width:12px;height:12px;border-radius:50%;background:var(--xp-acento);box-shadow:0 0 0 5px rgba(255,255,255,.12)}
.xp-dia small{color:var(--xp-suave);font-size:14.5px}
.xp-hora{font-weight:700;color:var(--xp-acento);font-variant-numeric:tabular-nums;min-width:52px}
.xp-muda{padding:0 0 90px;max-width:900px!important;overflow-x:clip}
.xp-muda-grelha{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:26px}
.xp-muda-item{display:flex;gap:12px;align-items:center;padding:20px 18px;border-radius:16px;background:var(--xp-cartao);border:1px solid var(--xp-linha);font-size:16.5px;line-height:1.45}
.xp-muda-item svg{color:var(--xp-acento);flex-shrink:0}
.xp-muda-item b{font-weight:700;font-size:18px}.xp-muda-item small{color:var(--xp-suave);font-size:14.5px}
.xp-depo{padding:0 0 60px}
.xp-depo-grelha{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.xp-depo-cartao{padding:22px;border-radius:18px;background:var(--xp-cartao);border:1px solid var(--xp-linha);display:grid;gap:14px;align-content:start}
.xp-depo-cartao p{margin:0;font-size:16px;line-height:1.55}
.xp-estrelas{color:var(--xp-acento);letter-spacing:2px}
.xp-depo-quem{display:flex;gap:12px;align-items:center}.xp-depo-quem img{width:44px;height:44px;border-radius:50%;object-fit:cover}
.xp-depo-quem small{color:var(--xp-suave)}
.xp-faixa{max-width:none!important;margin:0 -16px 90px!important;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.xp-faixa-trilho{display:flex;gap:12px;width:max-content;animation:xpRola 60s linear infinite}
.xp-faixa:hover .xp-faixa-trilho{animation-play-state:paused}
.xp-faixa-item{display:grid;gap:6px;width:280px;padding:20px 22px;border-radius:18px;background:var(--xp-cartao);border:1px solid var(--xp-linha)}
.xp-faixa-item b{font-family:var(--font-heading);font-weight:400;letter-spacing:-.045em;font-size:22px;line-height:1.15;color:var(--xp-acento)}
.xp-faixa-item span{font-size:14.5px;line-height:1.5;color:var(--xp-suave)}
@keyframes xpRola{to{transform:translateX(calc(-50% - 6px))}}
@media (prefers-reduced-motion:reduce){.xp-faixa-trilho{animation:none;flex-wrap:wrap;width:auto;padding:0 16px}}
.xp-form{padding:0 0 40px;max-width:640px!important;text-align:center}
.xp-cartao-form{margin-top:26px;text-align:left;padding:26px 22px 22px;border-radius:24px;background:var(--xp-cartao);border:1px solid rgba(255,255,255,.18);box-shadow:0 30px 100px -40px rgba(0,0,0,.7);overflow:hidden}
.xp-progresso{height:4px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}
.xp-progresso span{display:block;height:100%;background:var(--xp-acento);border-radius:99px}
.xp-passo-num{font-size:12.5px;color:var(--xp-suave);margin:12px 0 18px;letter-spacing:.04em}
/* 10/11/2026: o cartão do formulário tem SEMPRE a mesma altura — o do passo com mais opções (5) — para a página não saltar entre passos. */
.xp-passo{display:grid;gap:10px;height:404px;align-content:start}
.xp-pergunta{font-size:27px;line-height:1.2;margin-bottom:4px}
.xp-pergunta small{display:block;font-family:var(--font-body);font-size:14px;font-weight:400;letter-spacing:-.012em;color:var(--xp-suave);margin-top:4px}
.xp-campo{width:100%;padding:15px 16px;border-radius:14px;font-size:17px;border:1px solid var(--xp-linha);background:var(--xp-campo);color:var(--xp-texto);font-family:inherit}
.xp-campo::placeholder{color:rgba(255,255,255,.4)}
.xp-endereco{font-size:13.5px;color:var(--xp-suave)}.xp-endereco b{color:var(--xp-acento)}
.xp-opcoes{display:grid;gap:10px}
.xp-opcao{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;border-radius:14px;border:1px solid var(--xp-linha);background:var(--xp-campo);color:var(--xp-texto);font-size:16px;font-weight:700;font-family:inherit;cursor:pointer;text-align:left;transition:border-color .15s,background .15s}
.xp-opcao:hover{border-color:rgba(255,255,255,.45)}
.xp-opcao.on{border-color:var(--xp-acento);background:rgba(255,255,255,.08)}
.xp-opcao-marca{width:22px;height:22px;border-radius:7px;border:1.5px solid rgba(255,255,255,.25);display:grid;place-items:center;flex-shrink:0;color:var(--xp-fundo)}
.xp-opcao.on .xp-opcao-marca{background:var(--xp-acento);border-color:var(--xp-acento)}
.xp-aceito{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;color:var(--xp-suave);cursor:pointer;margin-top:4px}
.xp-aceito input{width:20px;height:20px;margin-top:1px;flex-shrink:0;accent-color:#FFFFFF}
.xp-aceito a{color:var(--xp-texto)}
.xp-erro{margin:14px 0 0;color:#FF8A7A;font-weight:700;font-size:14.5px}
.xp-acoes{display:flex;justify-content:space-between;align-items:center;margin-top:20px;gap:12px}
.xp-voltar{display:inline-flex;align-items:center;gap:6px;border:none;background:none;color:var(--xp-suave);font-family:inherit;font-size:15px;cursor:pointer;padding:8px 0}
.xp-nota{text-align:center;font-size:13.5px;color:var(--xp-suave);margin:14px 0 0}
.xp-vivo{position:relative;margin:0 -16px;padding:0 16px 20px;overflow:hidden;isolation:isolate}
.xp-grelha{position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:56px 56px;animation:xpGrelha 18s linear infinite;-webkit-mask-image:linear-gradient(180deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(180deg,transparent,#000 12%,#000 88%,transparent)}
@keyframes xpGrelha{to{background-position:56px 56px}}
@media (prefers-reduced-motion:reduce){.xp-grelha{animation:none}}
.xp-redes{padding:20px 0 70px;max-width:760px!important;text-align:center}
.xp-redes-grelha{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:24px;text-align:left}
.xp-rede a{display:flex;align-items:center;gap:14px;padding:18px;border-radius:18px;background:var(--xp-cartao);border:1px solid var(--xp-linha);color:var(--xp-texto);text-decoration:none;transition:transform .2s ease,border-color .2s ease}
.xp-rede a:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.4)}
.xp-rede a>span:nth-child(2){flex:1;display:grid;gap:2px}.xp-rede b{font-size:17px;font-weight:700}.xp-rede small{font-size:13.5px;color:var(--xp-suave)}
.xp-rede a>svg{color:var(--xp-acento)}
.xp-rede-icone{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;background:rgba(255,255,255,.1);color:var(--xp-acento)}
@media (max-width:560px){.xp-redes-grelha{grid-template-columns:1fr}}
.xp-como{padding:0 0 90px;max-width:900px!important}
.xp-como-passos{list-style:none;margin:26px 0 28px;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.xp-como-passo{display:grid;gap:8px;align-content:start;padding:22px;border-radius:18px;background:var(--xp-cartao);border:1px solid var(--xp-linha)}
.xp-como-n{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--xp-acento);color:var(--xp-fundo);font-family:var(--font-heading);font-weight:400;font-size:20px;margin-bottom:6px}
.xp-como-passo b{font-size:18px;font-weight:700}.xp-como-passo>span:last-child{font-size:15px;line-height:1.5;color:var(--xp-suave)}
.xp-faq{padding:60px 0 70px;max-width:760px!important}
.xp-faq-lista{display:grid;gap:10px;margin-top:24px}
.xp-faq-item{border-radius:16px;background:var(--xp-cartao);border:1px solid var(--xp-linha);overflow:hidden}
.xp-faq-item[open]{border-color:rgba(255,255,255,.3)}
.xp-faq-item summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 20px;font-size:17px;font-weight:700}
.xp-faq-item summary::-webkit-details-marker{display:none}
.xp-faq-item summary:focus-visible{outline:2px solid var(--xp-acento);outline-offset:-2px;border-radius:16px}
.xp-faq-mais{position:relative;width:18px;height:18px;flex-shrink:0}
.xp-faq-mais::before,.xp-faq-mais::after{content:"";position:absolute;left:0;top:8px;width:18px;height:2px;border-radius:2px;background:var(--xp-acento);transition:transform .25s ease}
.xp-faq-mais::after{transform:rotate(90deg)}
.xp-faq-item[open] .xp-faq-mais::after{transform:rotate(0)}
.xp-faq-item p{margin:0;padding:0 20px 18px;font-size:15.5px;line-height:1.55;color:var(--xp-suave)}
.xp-final{padding:40px 0 80px;max-width:760px!important;text-align:center}
.xp-final h2{font-size:clamp(36px,7vw,60px)!important}
.xp-final>div>p:not(.xp-mini){font-size:18px;color:var(--xp-suave);margin:12px 0 26px}
.xp-barra{position:fixed;left:0;right:0;bottom:0;z-index:40;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(32,33,36,0),rgba(32,33,36,.92) 35%);transform:translateY(110%);transition:transform .35s ease;display:none}
.xp-barra .xp-btn{width:100%}
.xp-barra.on{transform:none}
.xp-wpp{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:41;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#25D366;color:#fff;box-shadow:0 12px 30px -8px rgba(0,0,0,.6);transition:transform .2s ease,bottom .35s ease}
.xp-wpp:hover{transform:scale(1.06)}
@media (max-width:767px){.xp-barra{display:block}.xp-barra.on~.xp-wpp{bottom:calc(88px + env(safe-area-inset-bottom,0px))}.xp-rodape{padding-bottom:90px}}
@media (max-width:760px){.xp-como-passos{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.xp-barra,.xp-faq-mais::before,.xp-faq-mais::after{transition:none}}
/* ---- MAIS VIDA (10/11/2026): faixas claras a quebrar o escuro ---- */
.xp{--xp-claro:#EBECEE;--xp-tinta:#202124;--xp-tinta-suave:#55565C}
.xp-como{color:var(--xp-tinta);padding:70px 0 80px!important;margin-bottom:90px!important}
.xp-como::before{content:"";position:absolute;inset:0 -100vw;background:var(--xp-claro);z-index:-1}
.xp-como h2{color:var(--xp-tinta)}
.xp-como .xp-btn{background:var(--xp-tinta);color:#fff}
.xp-como .xp-btn:hover{background:var(--cv-acento-2)}
.xp-como-passo{background:#fff!important;border:none!important;box-shadow:0 18px 40px -28px rgba(32,33,36,.4)}
.xp-como-passo>span:last-child{color:var(--xp-tinta-suave)!important}
.xp-como-n{background:var(--xp-tinta)!important;color:#fff!important}
.xp-faixa-item{background:var(--xp-claro)!important;border:none!important;color:var(--xp-tinta)}
.xp-faixa-item b{color:var(--xp-tinta)!important}
.xp-faixa-item span{color:var(--xp-tinta-suave)!important}
.xp-faixa-item::before{content:"";display:block;width:34px;height:4px;border-radius:4px;background:var(--xp-tinta);margin-bottom:6px}
.xp-depo-cartao{background:var(--xp-claro)!important;color:var(--xp-tinta);border:none!important}
.xp-depo-cartao p{color:var(--xp-tinta)}.xp-depo-quem small{color:var(--xp-tinta-suave)!important}
.xp-estrelas{color:#F5B301!important}
.xp-google{padding:0 0 30px;display:flex;justify-content:center}
.xp-google-selo{display:inline-flex;align-items:center;gap:14px;padding:14px 22px;border-radius:999px;background:var(--xp-claro);color:var(--xp-tinta);text-decoration:none;box-shadow:0 18px 40px -24px rgba(0,0,0,.6)}
.xp-google-selo b{font-size:22px}.xp-google-selo small{display:block;font-size:13px;color:var(--xp-tinta-suave)}
.xp-google-estrelas{color:#F5B301;letter-spacing:2px;font-size:15px}
/* O QUE MUDA, caprichado (10/11/2026) */
.xp-muda-item{position:relative;display:grid!important;grid-template-columns:auto 1fr auto;align-items:center;gap:14px!important;padding:12px 16px 12px 12px!important;border-radius:18px!important;background:linear-gradient(160deg,#323338,#27282B)!important;border:1px solid var(--xp-linha)!important;transition:transform .25s ease,border-color .25s ease,box-shadow .25s ease;overflow:hidden}
.xp-muda-item::after{content:"";position:absolute;right:-50px;top:-50px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.1),transparent 70%);pointer-events:none}
.xp-muda-item:hover{transform:translateY(-3px);border-color:rgba(255,255,255,.35)!important;box-shadow:0 24px 50px -30px rgba(0,0,0,.8)}
.xp-muda-icone{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.06);border:1px solid var(--xp-linha)}
.xp-muda-icone img{width:34px;height:34px;object-fit:contain}
.xp-muda-item b{font-family:var(--font-heading);letter-spacing:-.04em;font-weight:400!important;font-size:clamp(18px,2vw,21px)!important;line-height:1.15}
.xp-muda-ok{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--xp-acento);color:var(--xp-fundo)}
.xp-muda-ok svg{color:var(--xp-fundo)!important;margin:0!important}
@media (prefers-reduced-motion:reduce){.xp-muda-item{transition:none}}
/* COMO FUNCIONA: a grelha continua, escura sobre o claro */
.xp-como::before{background-color:var(--xp-claro);background-image:linear-gradient(rgba(32,33,36,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(32,33,36,.07) 1px,transparent 1px);background-size:56px 56px;animation:xpGrelha 18s linear infinite}
@media (prefers-reduced-motion:reduce){.xp-como::before{animation:none}}
/* REDES: os ícones com as cores de cada uma */
.xp-rede-insta .xp-rede-icone{background:radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285AEB 90%);color:#fff;border:none}
.xp-rede-wpp .xp-rede-icone{background:#25D366;color:#fff;border:none}
.xp-yt{padding:8px 0 90px;max-width:900px!important;text-align:center}
.xp-yt-sub{font-size:17px;color:var(--xp-suave);margin:10px 0 24px}
.xp-yt-caixa{position:relative;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#000;border:1px solid var(--xp-linha);box-shadow:0 30px 80px -40px rgba(0,0,0,.8)}
.xp-yt-caixa iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.xp-yt-caixa button{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer}
.xp-yt-caixa img{width:100%;height:100%;object-fit:cover;display:block}
.xp-yt-veu{position:absolute;inset:0;background:rgba(0,0,0,.28)}
.xp-yt-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:78px;height:78px;border-radius:50%;background:var(--xp-acento);display:grid;place-items:center;box-shadow:0 10px 34px rgba(0,0,0,.45);transition:transform .2s ease}
.xp-yt-play svg{margin-left:4px}
.xp-yt-caixa button:hover .xp-yt-play{transform:translate(-50%,-50%) scale(1.07)}
.xp-yt-dura{position:absolute;left:14px;bottom:14px;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:12.5px;font-weight:700}
/* DEPOIS DO CONTACTO — o que acontece a seguir (10/11/2026) */
.xp-seguir{margin-top:26px;text-align:left;padding:28px 22px 22px;border-radius:24px;background:var(--xp-cartao);border:1px solid rgba(255,255,255,.18);display:grid;gap:18px}
.xp-seguir-ok{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--xp-acento);color:var(--xp-fundo)}
.xp-seguir h3{font-family:var(--font-heading);letter-spacing:-.05em;font-weight:400;font-size:clamp(26px,5vw,32px);line-height:1.15;margin:0}
.xp-seguir-rotulo{font-size:12.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--xp-suave)}
.xp-seguir-passos{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.xp-seguir-passos li{display:flex;gap:14px;align-items:flex-start}
.xp-seguir-n{font-family:var(--font-heading);font-weight:400;letter-spacing:-.05em;font-size:40px;line-height:1;color:var(--xp-acento);min-width:30px}
.xp-seguir-passos b{display:block;font-size:17px;font-weight:700}.xp-seguir-passos small{display:block;font-size:14.5px;color:var(--xp-suave);margin-top:2px}
.xp-seguir-ja{display:grid;gap:8px;padding:18px;border-radius:18px;background:var(--xp-claro);color:var(--xp-tinta)}
.xp-seguir-ja>b{font-size:18px;overflow-wrap:anywhere}.xp-seguir-ja>span{font-size:14.5px;color:var(--xp-tinta-suave)}.xp-seguir-ja>span b{color:var(--xp-tinta)}
.xp-seguir-ja .xp-btn{margin-top:6px;width:100%;background:var(--xp-tinta);color:#fff;box-shadow:none}
.xp-seguir-contactos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.xp-seguir-contactos a{display:grid;gap:4px;padding:14px;border-radius:16px;border:1px solid var(--xp-linha);background:rgba(255,255,255,.03);color:var(--xp-texto);text-decoration:none}
.xp-seguir-contactos a:hover{border-color:rgba(255,255,255,.35)}
.xp-seguir-contactos a>span{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:rgba(255,255,255,.1);color:var(--xp-acento);margin-bottom:4px}
.xp-seguir-contactos a>span.wpp{background:#25D366;color:#fff}
.xp-seguir-contactos small{font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--xp-suave)}
.xp-seguir-contactos b{font-size:14.5px;font-weight:700;word-break:break-word}
@media (max-width:560px){.xp-seguir-contactos{grid-template-columns:1fr}.xp-seguir-contactos a{grid-template-columns:auto 1fr;align-items:center;column-gap:12px}.xp-seguir-contactos a>span{grid-row:span 2;margin:0}}
.xp-rodape{text-align:center;font-size:13px;color:var(--xp-suave);padding:30px 0 0}
.xp-rodape a{color:inherit}
.xp-obrigado{max-width:620px!important;padding:90px 0 40px}
.xp-icone{width:58px;height:58px;border-radius:50%;background:var(--xp-acento);color:var(--xp-fundo);display:grid;place-items:center;margin-bottom:24px}
.xp-obrigado h1{font-size:clamp(34px,5.4vw,46px);line-height:1.1;margin:0 0 14px}
.xp-obrigado p{font-size:17px;line-height:1.6;color:var(--xp-suave)}
.xp-obrigado strong{color:var(--xp-texto)}
.xp-lista{list-style:none;padding:0;margin:24px 0 28px;display:grid;gap:10px}
.xp-lista li{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:14px;background:var(--xp-cartao);border:1px solid var(--xp-linha);font-size:15.5px;line-height:1.5}
.xp-lista li svg{color:var(--xp-acento);flex-shrink:0;margin-top:3px}
@media (max-width:900px){.xp-beneficios{grid-template-columns:1fr 1fr}}
@media (max-width:767px){.xp-heroi-texto{padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))}.xp-heroi h1{font-size:clamp(44px,12vw,58px)}}
.xp-muda-grelha{}@media (max-width:560px){.xp-muda-grelha{grid-template-columns:1fr}.xp-beneficios{grid-template-columns:1fr}.xp-cartao-form{padding:22px 16px 18px}.xp-pergunta{font-size:21px}}
`;
