import { afterAuth } from '@/utils/checkoutNavigation';
import { legacyNutritionShortcutRoute } from '@/utils/nutricaoMode';
import MinhaContaPage from '@/components/MinhaContaPage';
import ShoppingList from '@/components/ShoppingList';
import GlobalNavigation from '@/components/GlobalNavigation';
import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import SemanaConteudo, { SEMANAS_CONTEUDO } from '@/pages/SemanaConteudo';
import NutricaoGuiadaSemanal from '@/pages/NutricaoGuiadaSemanal';
import NutricaoLivreSemanal from '@/pages/NutricaoLivreSemanal';
import Fluxo4DHome from '@/pages/Home';
import AuthCallback from '@/pages/AuthCallback';
import NotFound from '@/pages/NotFound';
import LandingPage from '@/pages/LandingPage';
import PagamentoPage from '@/pages/PagamentoPage';
import PagamentoStatusPage from '@/pages/PagamentoStatusPage';
import AuthScreens from '@/pages/AuthScreens';
import GLP1ScanSeguro from '@/pages/GLP1ScanSeguro';
import Biblioteca from '@/pages/Biblioteca';
import JejumInteligente from '@/pages/JejumInteligente';
import MeuMomento from '@/pages/MeuMomento';
import MeuProgresso from '@/pages/MeuProgresso';
import FluxoConfiguracaoObrigatorio from '@/components/FluxoConfiguracaoObrigatorio';
import InstallPWAPrompt from '@/components/InstallPWAPrompt';
import JourneyEntry from '@/pages/JourneyEntry';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PaymentProvider } from '@/context/PaymentContext';
import { ReturnVisitProvider } from '@/context/ReturnVisitContext';

import { Toaster } from '@/components/ui/sonner';
import '@/App.css';
import '@/styles/visualUnificado.css';

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const {user, isLoading, error, refreshSession, logout} = useAuth();
  const [completed, setCompleted] = useState(null);
  const handleLoginSuccess = async () => { await refreshSession(); navigate('/', {replace:true}); };
  const handleConfiguracaoComplete = () => { setCompleted(user.user_id); navigate('/', {replace:true}); };
  // A página comercial é pública e independente do dashboard/jornada autenticada.
  // Mantemos a entrada `/` aprovada para o fluxo do produto e expomos a venda em `/vendas`.
  if (location.pathname === '/vendas') {
    return <LandingPage />;
  }

  if (location.pathname === '/pagamento') {
    return <PagamentoPage />;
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
  if (isLoading) return <p role="status">Verificando sua sessão…</p>;
  if (location.pathname === '/auth/callback' && !user) return <AuthCallback onLoginSuccess={handleLoginSuccess}/>;
  if (authRoutes[location.pathname]) {
    return user && authRoutes[location.pathname] !== 'nova' ? <Navigate to={afterAuth(location.search)} replace /> : <AuthScreens key={location.pathname} mode={authRoutes[location.pathname]} />;
  }
  if (!user && error) return <main className="rp-page"><p role="alert">{error}</p>
    <button onClick={refreshSession}>Tentar novamente</button> <button onClick={logout}>Voltar ao login</button></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.subscription?.required && !user.subscription.active) return <main className="rp-page"><h1>Escolha seu plano para continuar</h1><a href="/pagamento">Consultar planos</a><button onClick={refreshSession}>Verificar pagamento</button><button onClick={logout}>Sair</button></main>;
  const configStatus = user.config;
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
        <Routes>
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
          <Route path="/progresso" element={<MeuProgresso />} />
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
        </Routes>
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
            <AppContent />
            <InstallPWAPrompt />
            <Toaster position="top-center" richColors />
          </PaymentProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
