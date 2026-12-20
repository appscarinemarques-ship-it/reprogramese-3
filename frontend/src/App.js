import {useFreemiumAnalytics} from '@/components/FreemiumAnalytics';
import FreemiumPlans,{PremiumNotice} from '@/components/FreemiumOffer';
import {isEssential} from '@/utils/freemium.mjs';
import { afterAuth } from '@/utils/checkoutNavigation';
import { legacyNutritionShortcutRoute } from '@/utils/nutricaoMode';
import MinhaContaPage from '@/components/MinhaContaPage';
import ShoppingList from '@/components/ShoppingList';
import CoraChat from '@/components/CoraChat';
import GlobalNavigation from '@/components/GlobalNavigation';
import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import SemanaConteudo, { SEMANAS_CONTEUDO } from '@/pages/SemanaConteudo';
import NutricaoGuiadaSemanal from '@/pages/NutricaoGuiadaSemanal';
import NutricaoLivreSemanal from '@/pages/NutricaoLivreSemanal';
import Fluxo4DHome from '@/pages/Home';
import AuthCallback from '@/pages/AuthCallback';
import NotFound from '@/pages/NotFound';
import LandingPage from '@/pages/LandingPage';
import AccessCodeScreen from '@/pages/AccessCodeScreen';
import PagamentoStatusPage from '@/pages/PagamentoStatusPage';
import AuthScreens from '@/pages/AuthScreens';
import Biblioteca from '@/pages/Biblioteca';
import JejumInteligente from '@/pages/JejumInteligente';
import MeuMomento from '@/pages/MeuMomento';
import MeuProgresso from '@/pages/MeuProgresso';
import MeuRitmo from '@/pages/MeuRitmo';
import FluxoConfiguracaoObrigatorio from '@/components/FluxoConfiguracaoObrigatorio';
import JourneyEntry from '@/pages/JourneyEntry';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PaymentProvider } from '@/context/PaymentContext';
import { ReturnVisitProvider } from '@/context/ReturnVisitContext';

import { Toaster } from '@/components/ui/sonner';
import '@/App.css';
import '@/styles/visualUnificado.css';

// Recursos de consulta online: carregar apenas quando solicitados.
const PagamentoPage = lazy(() => import('@/pages/PagamentoPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const LegalDocumentsPage = lazy(() => import('@/pages/LegalDocumentsPage'));
const PrivacyDeletionPage = lazy(() => import('@/pages/PrivacyDeletionPage'));
const CoraAdminPage = lazy(() => import('@/pages/CoraAdminPage'));
const GLP1ScanSeguro = lazy(() => import('@/pages/GLP1ScanSeguro'));
const PageLoading = () => <main className="rp-page"><p role="status" aria-live="polite">Carregando esta área…</p></main>;

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const {user, isLoading, error, refreshSession, logout} = useAuth();
  const [completed, setCompleted] = useState(null);
  useFreemiumAnalytics(user,location);
  const handleLoginSuccess = async () => { await refreshSession(); navigate('/', {replace:true}); };
  const handleConfiguracaoComplete = () => { setCompleted(user.user_id); navigate('/', {replace:true}); };
  // A página comercial é pública e independente do dashboard/jornada autenticada.
  // Mantemos a entrada `/` aprovada para o fluxo do produto e expomos a venda em `/vendas`.
  if (location.pathname === '/vendas') {
    return <LandingPage />;
  }

  const paymentStatusRoutes = {
    '/pagamento/sucesso': 'sucesso',
    '/pagamento/pendente': 'pendente',
    '/pagamento/recusado': 'recusado',
    '/pagamento/cancelado': 'cancelado',
  };
  if (paymentStatusRoutes[location.pathname]) {
    return <PagamentoStatusPage status={paymentStatusRoutes[location.pathname]} />;
  }

  const authRoutes = {
    '/login': 'login',
    '/registo': 'registo',
    '/recuperar-palavra-passe': 'recuperar',
    '/recuperar-senha': 'recuperar',
    '/nova-senha': 'nova',
  };
  if (location.pathname === '/documentos-legais') return <LegalDocumentsPage key={user?.user_id || 'public'}/>;
  if (isLoading) return <p role="status">Verificando sua sessão…</p>;
  if (location.pathname === '/excluir-conta') return <PrivacyDeletionPage key={user?.user_id || 'public'} />;
  // Checkout explícito, protegido pelo flag do servidor; o acesso por código continua disponível.
  if (location.pathname === '/pagamento') return <PagamentoPage />;
  if (location.pathname === '/planos') return <FreemiumPlans authenticated={!!user}/>;
  if (location.pathname === '/auth/callback' && !user) return <AuthCallback onLoginSuccess={handleLoginSuccess}/>;
  if (authRoutes[location.pathname]) {
    return user && authRoutes[location.pathname] !== 'nova' ? <Navigate to={afterAuth(location.search)} replace /> : <AuthScreens key={location.pathname} mode={authRoutes[location.pathname]} />;
  }
  if (!user && error) return <main className="rp-page"><p role="alert">{error}</p>
    <button onClick={refreshSession}>Tentar novamente</button> <button onClick={logout}>Voltar ao login</button></main>;
  if (!user) return location.pathname === '/' ? <LandingPage /> : <Navigate to="/login" replace />;
  if (location.pathname === '/admin') return <AdminPage key={user.user_id} user={user} logout={logout} />;
  if (user.subscription?.required && !user.subscription.active) return <AccessCodeScreen />;
  if (location.pathname === '/admin/cora') return <CoraAdminPage key={user.user_id}/>;
  const configStatus = user.config;
  const essential=Boolean(isEssential(user));
  const paidWeek=location.pathname.match(/^\/(?:semana-|nutricao-(?:guiada|livre)\/)(\d+)$/);
  const locked=essential && paidWeek && Number(paidWeek[1])>1;
  return (
    <React.Fragment key={user.user_id}>
      {!configStatus.config_complete && completed !== user.user_id ? (
        <FluxoConfiguracaoObrigatorio 
          userId={user.user_id}
          etapaAtual={configStatus.etapa_atual}
          etapasCompletas={configStatus.etapas_completas}
          onComplete={handleConfiguracaoComplete} 
        />
      ) : (
        <>
        <ReturnVisitProvider key={user.user_id} owner={user.user_id}>
        <GlobalNavigation onLogout={logout}>
        <ShoppingList />
        {locked?<main className="rp-page"><PremiumNotice back title="Sua próxima etapa">Sua primeira semana está disponível no Essencial. As demais fazem parte do Premium. Seus registros pessoais continuam na conta.</PremiumNotice></main>:<Routes>
          {/* A entrada do produto é o conteúdo da jornada, não uma landing page. */}
          <Route path="/" element={<JourneyEntry key={user.user_id} userScope={user.user_id} token={user.token} />} />
          {/* A página comercial pública é tratada acima, antes dos guards do dashboard. */}
          <Route path="/login" element={<AuthScreens mode="login" />} />
          <Route path="/fluxo-4d" element={<Fluxo4DHome user={user} onLogout={logout} />} />
          {/* Scanner antifraude separado do acompanhamento pessoal GLP-1. */}
          <Route path="/glp1-seguranca" element={<GLP1ScanSeguro />} />
          <Route path="/biblioteca" element={<Biblioteca />} />
          <Route path="/jejum-inteligente" element={<JejumInteligente />} />
          <Route path="/meu-momento" element={<MeuMomento />} />
          <Route path="/minha-conta" element={<MinhaContaPage userId={user.user_id} onBack={() => navigate("/")} />} />
          <Route path="/progresso" element={new URLSearchParams(location.search).get("movimento")==="1"?<Navigate to={"/meu-ritmo"+location.search} replace/>:<MeuProgresso />} />
          <Route path="/meu-ritmo" element={<MeuRitmo key={user.user_id}/>} />
          {/* Jornada ReprogrAme-se: 12 semanas em quatro fases; as páginas integradas têm rotas próprias. */}
          {SEMANAS_CONTEUDO.map((file, index) => (
            <Route key={file} path={`/semana-${index + 1}`} element={<SemanaConteudo key={file} week={index + 1} file={file} />} />
          ))}
          <Route path="/semana-1-visualizacao" element={<Navigate to="/semana-1?conteudos=1&visao=diaria" replace />} />
          <Route path="/semana-8-legado" element={<Navigate to="/semana-8" replace />} />
          <Route path="/nutricao" element={<Navigate to={legacyNutritionShortcutRoute(location.search)} replace />} />
          <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
          <Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} />
          <Route path="/auth/callback" element={
            <AuthCallback onLoginSuccess={handleLoginSuccess} />
          } />
          <Route path="*" element={<NotFound />} />
        </Routes>}
        <CoraChat key={user.user_id} contextPage={location.pathname.startsWith('/nutricao')?'receitas':location.pathname==='/biblioteca'?'biblioteca':location.pathname==='/progresso'?'progresso':location.pathname==='/meu-ritmo'?'meu-ritmo':location.pathname==='/meu-momento'?'meu-momento':location.pathname==='/jejum-inteligente'?'jejum':location.pathname==='/glp1-seguranca'?'glp1':location.pathname.startsWith('/semana-')?'jornada':new URLSearchParams(location.search).get('section')||'home'} userData={{user_id:user.user_id}} />
        </GlobalNavigation>
        </ReturnVisitProvider>
        </>
      )}
    </React.Fragment>
  );
}

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('❌ React Error Boundary capturou erro:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ 
          padding: '2rem', 
          fontFamily: 'sans-serif', 
          background: '#fee', 
          minHeight: '100vh' 
        }}>
          <h1 style={{ color: '#c00' }}>❌ Erro ao carregar a aplicação</h1>
          <p>A aplicação encontrou um erro e não pôde ser renderizada.</p>
          <button 
            onClick={() => window.location.reload()} 
            style={{ 
              marginTop: '1rem', 
              padding: '0.75rem 1.5rem', 
              background: '#4CAF50', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px', 
              cursor: 'pointer',
              fontSize: '1rem'
            }}
          >
            🔄 Recarregar Página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <PaymentProvider>
            <Suspense fallback={<PageLoading />}><AppContent /></Suspense>
            <Toaster position="top-center" richColors />
          </PaymentProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
