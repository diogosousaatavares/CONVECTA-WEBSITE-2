import React, { lazy, Suspense, useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import PageNotFound from './components/PaginaNaoEncontrada';
import ScrollToTop from './components/ScrollToTop';
import { ContactModalProvider } from '@/lib/ContactModalContext';
import ContactModal from '@/components/ContactModal';
import SiteLayout from '@/components/SiteLayout';
import { GA_ID } from '@/lib/seo';
import { guardarOrigem } from '@/lib/origem';

function PageTracker() {
  const location = useLocation();
  useEffect(() => {
    guardarOrigem();   // UTM / ref da visita, para o registo (origem_marketing)
    if (GA_ID && typeof window.gtag === 'function') {
      window.gtag('config', GA_ID, {
        page_path: location.pathname + location.search,
      });
    }
  }, [location]);
  return null;
}

const Home = lazy(() => import('@/pages/Home'));
const Faq = lazy(() => import('@/pages/Faq'));
const Contacto = lazy(() => import('@/pages/Contacto'));
const Instagram = lazy(() => import('@/pages/Instagram'));
const Privacidade = lazy(() => import('@/pages/Privacidade'));
const Termos = lazy(() => import('@/pages/Termos'));
const AcordoRgpd = lazy(() => import('@/pages/AcordoRgpd'));
const Precos = lazy(() => import('@/pages/Precos'));
const Comecar = lazy(() => import('@/pages/Comecar'));
const Experimenta = lazy(() => import('@/pages/Experimenta'));
const Funcionalidades = lazy(() => import('@/pages/Booking'));
const ComoFunciona = lazy(() => import('@/pages/BookingSection'));
const Conteudo = lazy(() => import('@/pages/Conteudo'));
const PagamentosOnlinePagina = lazy(() => import('@/pages/PagamentosOnlinePagina'));
import { CAMINHOS_CONTEUDO } from '@/conteudo/caminhos';

// E um site publico: nao ha login, nao ha utilizadores, nao ha nada a
// esperar antes de mostrar a pagina. O AuthProvider do Base44 que aqui estava
// fazia o site inteiro esperar por um servico que ja nao usamos.
const Paginas = () => {
  return (
    <Suspense fallback={
      <div style={{
        position: 'fixed', inset: 0,
        display: 'flex', alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--cv-ground, #fff)'
      }}>
        <div style={{
          width: 32, height: 32,
          border: '3px solid var(--cv-cinza, #ebecee)',
          borderTopColor: 'var(--cv-ink, #202124)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
      </div>
    }>
      <Routes>
        {/* O registo fica FORA do SiteLayout desde 15/10/2026: no telemóvel é
            um ecrã de app (como o da Fresha), com seta para voltar ao site. */}
        <Route path="/comecar" element={<Comecar />} />
        {/* 10/11/2026: a landing de conversão (link da bio do Instagram), sem menu. */}
        <Route path="/experimenta" element={<Experimenta />} />
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/funcionalidades" element={<Funcionalidades />} />
          <Route path="/como-funciona" element={<ComoFunciona />} />
          <Route path="/precos" element={<Precos />} />
          <Route path="/pagamentos-online" element={<PagamentosOnlinePagina />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/instagram" element={<Instagram />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/termos" element={<Termos />} />
          <Route path="/acordo-rgpd" element={<AcordoRgpd />} />
          {/* Paginas de conteudo: pilar, funcionalidades, comparacoes, blog,
              sobre. O texto vive em src/conteudo; uma rota por caminho para
              a pre-renderizacao saber que existem. */}
          {CAMINHOS_CONTEUDO.map((c) => <Route key={c} path={c} element={<Conteudo />} />)}
          {/* Redirects para URLs antigas. /demo e /demonstracao saem para a
              app de demonstracao antes de chegar aqui (vercel.json). */}
          <Route path="/servicos" element={<Navigate to="/funcionalidades" replace />} />
          <Route path="/processo" element={<Navigate to="/como-funciona" replace />} />
          <Route path="/booking" element={<Navigate to="/funcionalidades" replace />} />
          <Route path="/booking/:section" element={<Navigate to="/funcionalidades" replace />} />
        </Route>
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};

/*
 * Tudo o que esta dentro do router. O site no browser embrulha isto num
 * BrowserRouter (abaixo); a pre-renderizacao, na altura do build, embrulha-o
 * num StaticRouter (src/entry-server.jsx). E a mesma arvore nos dois lados —
 * tem de ser, para o HTML gerado no build bater certo com o que o React
 * desenha no browser.
 */
export function AppShell() {
  return (
    <ContactModalProvider>
      <QueryClientProvider client={queryClientInstance}>
        <PageTracker />
        <ScrollToTop />
        <Paginas />
        <Toaster />
        <ContactModal />
      </QueryClientProvider>
    </ContactModalProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App
