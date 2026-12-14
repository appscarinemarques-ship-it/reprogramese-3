import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, Target, Calendar, Award, Scale, Zap, Moon, Heart, Droplet, Brain, Smile, ChevronRight, Plus, Check, AlertTriangle, Download, RefreshCw, Activity } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const JornadaEstrategica = ({ nutritionProfile, userId = 'default_user' }) => {
  // Estados principais
  const [perfilJornada, setPerfilJornada] = useState(null);
  const [perfilNutricional, setPerfilNutricional] = useState(null);
  const [progressoMeta, setProgressoMeta] = useState(null);
  const [estatisticas, setEstatisticas] = useState(null);
  const [recomendacoes, setRecomendacoes] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Estado do formulário de registro
  const [registroAtual, setRegistroAtual] = useState({
    inchaco: 3,
    sono: 3,
    energia: 3,
    clareza_mental: 3,
    humor: 3,
    peso: '',
    notas: ''
  });

  const [editandoMeta, setEditandoMeta] = useState(false);
  const [novaMeta, setNovaMeta] = useState({ peso: '', prazo: 90 });
  const [novasBadges, setNovasBadges] = useState([]);

  // Carregar dados da API (incluindo Perfil Nutricional)
  const carregarDados = useCallback(async () => {
    setLoading(true);
    try {
      const [perfilRes, statsRes, recsRes, histRes, perfilNutRes, progressoRes] = await Promise.all([
        fetch(`${API_URL}/api/jornada/perfil/${userId}`),
        fetch(`${API_URL}/api/jornada/estatisticas/${userId}`),
        fetch(`${API_URL}/api/jornada/recomendacoes/${userId}`),
        fetch(`${API_URL}/api/jornada/historico/${userId}?dias=30`),
        fetch(`${API_URL}/api/perfil/${userId}`),
        fetch(`${API_URL}/api/perfil/progresso/${userId}`)
      ]);

      if (perfilRes.ok) setPerfilJornada(await perfilRes.json());
      if (statsRes.ok) setEstatisticas(await statsRes.json());
      if (recsRes.ok) setRecomendacoes(await recsRes.json());
      if (histRes.ok) {
        const data = await histRes.json();
        setHistorico(data.registros || []);
      }
      if (perfilNutRes.ok) {
        const data = await perfilNutRes.json();
        if (data.exists) setPerfilNutricional(data);
      }
      if (progressoRes.ok) {
        const data = await progressoRes.json();
        if (data.exists) setProgressoMeta(data);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  // Registrar na API
  const salvarRegistro = async () => {
    setSalvando(true);
    try {
      const response = await fetch(`${API_URL}/api/jornada/registrar/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...registroAtual,
          peso: registroAtual.peso ? parseFloat(registroAtual.peso) : null
        })
      });

      if (response.ok) {
        const result = await response.json();

        // Atualizar peso no Perfil Nutricional (integração real)
        if (registroAtual.peso) {
          await fetch(`${API_URL}/api/perfil/peso/${userId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ peso: parseFloat(registroAtual.peso) })
          });
        }

        // Mostrar novas badges
        if (result.novas_badges && result.novas_badges.length > 0) {
          setNovasBadges(result.novas_badges);
          setTimeout(() => setNovasBadges([]), 5000);
        }

        // Recarregar dados
        await carregarDados();

        // Limpar formulário
        setRegistroAtual({
          inchaco: 3,
          sono: 3,
          energia: 3,
          clareza_mental: 3,
          humor: 3,
          peso: '',
          notas: ''
        });
      }
    } catch (error) {
      console.error('Erro ao salvar registro:', error);
    } finally {
      setSalvando(false);
    }
  };

  // Indicadores para o formulário
  const indicadores = [
    { id: 'inchaco', nome: 'Inchaço', icon: Droplet, cor: '#7C3FB0', descBaixo: 'Muito inchada', descAlto: 'Sem inchaço' },
    { id: 'sono', nome: 'Sono', icon: Moon, cor: '#7C3FB0', descBaixo: 'Sono ruim', descAlto: 'Sono ótimo' },
    { id: 'energia', nome: 'Energia', icon: Zap, cor: '#6F3AA0', descBaixo: 'Sem energia', descAlto: 'Muita energia' },
    { id: 'clareza_mental', nome: 'Clareza Mental', icon: Brain, cor: '#5A9E8C', descBaixo: 'Confusa', descAlto: 'Mente clara' },
    { id: 'humor', nome: 'Humor', icon: Smile, cor: '#6F3AA0', descBaixo: 'Humor baixo', descAlto: 'Humor ótimo' }
  ];

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <RefreshCw size={32} className="animate-spin" style={{ margin: '0 auto', color: '#7C3FB0' }} />
        <p style={{ marginTop: '1rem', color: '#5D5870' }}>Carregando sua jornada...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '1rem', maxWidth: '600px', margin: '0 auto' }}>
      {/* Notificação de novas badges */}
      {novasBadges.length > 0 && (
        <div style={{
          position: 'fixed',
          top: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '12px',
          zIndex: 1000,
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          animation: 'slideDown 0.3s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={24} />
            <span style={{ fontWeight: 600 }}>Nova conquista desbloqueada!</span>
          </div>
        </div>
      )}

      {/* Header com Streak e Pontos */}
      <div style={{
        background: 'linear-gradient(135deg, #E7F5F1 0%, #DCFCE7 100%)',
        borderRadius: '16px',
        padding: '1.25rem',
        marginBottom: '1rem',
        border: '1px solid #BBF7D0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <TrendingUp size={24} color="#3D806E" />
            <h1 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#2F5E54', margin: 0 }}>
              Minha Jornada
            </h1>
          </div>
          <button
            onClick={carregarDados}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem' }}
          >
            <RefreshCw size={18} color="#3D806E" />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3D806E', margin: 0 }}>
              {perfilJornada?.streak_atual || 0}
            </p>
            <p style={{ fontSize: '0.7rem', color: '#3D806E', margin: 0 }}>dias seguidos</p>
          </div>
          <div style={{ width: '1px', background: '#BBF7D0' }} />
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3D806E', margin: 0 }}>
              {perfilJornada?.pontos || 0}
            </p>
            <p style={{ fontSize: '0.7rem', color: '#3D806E', margin: 0 }}>pontos</p>
          </div>
          <div style={{ width: '1px', background: '#BBF7D0' }} />
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#3D806E', margin: 0 }}>
              {perfilJornada?.total_registros || 0}
            </p>
            <p style={{ fontSize: '0.7rem', color: '#3D806E', margin: 0 }}>registros</p>
          </div>
        </div>

        {/* Evolução semanal */}
        {estatisticas?.evolucao_percentual !== null && estatisticas?.evolucao_percentual !== undefined && (
          <div style={{
            marginTop: '0.75rem',
            padding: '0.5rem',
            background: 'white',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <p style={{ fontSize: '0.8rem', color: '#3D806E', margin: 0 }}>
              {estatisticas.mensagem_evolucao}
            </p>
          </div>
        )}
      </div>

      {/* Índice Estratégico Elevare */}
      {progressoMeta?.indice_estrategico && (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '1.25rem',
          marginBottom: '1rem',
          border: '1px solid #DED4ED'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Activity size={20} color="#7C3FB0" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
              Índice Estratégico Elevare
            </h3>
          </div>

          {/* Score principal */}
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <p style={{
              fontSize: '2.5rem',
              fontWeight: 700,
              color: progressoMeta.indice_estrategico.cor,
              margin: 0
            }}>
              {progressoMeta.indice_estrategico.valor}
            </p>
            <p style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              color: progressoMeta.indice_estrategico.cor,
              margin: 0
            }}>
              {progressoMeta.indice_estrategico.classificacao}
            </p>
          </div>

          {/* Componentes do índice */}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'space-between' }}>
            <div style={{ flex: 1, textAlign: 'center', padding: '0.5rem', background: '#FBFAFD', borderRadius: '8px' }}>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                {progressoMeta.indice_estrategico.componentes.peso}
              </p>
              <p style={{ fontSize: '0.65rem', color: '#5D5870', margin: 0 }}>Peso</p>
            </div>
            <div style={{ flex: 1, textAlign: 'center', padding: '0.5rem', background: '#FBFAFD', borderRadius: '8px' }}>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                {progressoMeta.indice_estrategico.componentes.sintomas}
              </p>
              <p style={{ fontSize: '0.65rem', color: '#5D5870', margin: 0 }}>Sintomas</p>
            </div>
            <div style={{ flex: 1, textAlign: 'center', padding: '0.5rem', background: '#FBFAFD', borderRadius: '8px' }}>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                {progressoMeta.indice_estrategico.componentes.consistencia}
              </p>
              <p style={{ fontSize: '0.65rem', color: '#5D5870', margin: 0 }}>Consistência</p>
            </div>
          </div>
        </div>
      )}

      {/* Progresso da Meta (do Perfil Nutricional) */}
      {progressoMeta?.exists && progressoMeta?.peso_desejado && (
        <div style={{
          background: 'linear-gradient(135deg, #F5F2FA 0%, #EDE9FE 100%)',
          borderRadius: '16px',
          padding: '1.25rem',
          marginBottom: '1rem',
          border: '1px solid #DDD6FE'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Target size={20} color="#7C3FB0" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#5B21B6', margin: 0 }}>
                Sua Meta
              </h3>
            </div>
            {progressoMeta.dias_restantes !== undefined && (
              <span style={{ fontSize: '0.75rem', color: '#7C3FB0', fontWeight: 500 }}>
                {progressoMeta.dias_restantes} dias restantes
              </span>
            )}
          </div>

          {/* Barra de progresso */}
          <div style={{
            background: 'white',
            borderRadius: '10px',
            height: '14px',
            overflow: 'hidden',
            marginBottom: '1rem'
          }}>
            <div style={{
              background: progressoMeta.progresso_percentual >= 100
                ? 'linear-gradient(90deg, #5A9E8C 0%, #3D806E 100%)'
                : 'linear-gradient(90deg, #7C3FB0 0%, #7C3FB0 100%)',
              height: '100%',
              width: `${Math.min(progressoMeta.progresso_percentual || 0, 100)}%`,
              borderRadius: '10px',
              transition: 'width 0.5s ease'
            }} />
          </div>

          {/* Números */}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.65rem', color: '#81788F', margin: 0 }}>Inicial</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
                {progressoMeta.peso_inicial?.toFixed(1) || '--'} kg
              </p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.65rem', color: '#81788F', margin: 0 }}>Atual</p>
              <p style={{ fontSize: '1.3rem', fontWeight: 700, color: '#7C3FB0', margin: 0 }}>
                {progressoMeta.peso_atual?.toFixed(1) || '--'} kg
              </p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.65rem', color: '#81788F', margin: 0 }}>Meta</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#5A9E8C', margin: 0 }}>
                {progressoMeta.peso_desejado?.toFixed(1) || '--'} kg
              </p>
            </div>
          </div>

          {/* Mensagem de progresso */}
          {progressoMeta.mensagem && (
            <div style={{
              marginTop: '0.75rem',
              padding: '0.5rem',
              background: 'white',
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <p style={{ fontSize: '0.8rem', color: '#5B21B6', margin: 0 }}>
                {progressoMeta.mensagem}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Alerta de Estagnação */}
      {progressoMeta?.estagnacao?.estagnado && (
        <div style={{
          background: '#F0E9F8',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1rem',
          border: '1px solid #FECACA'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <AlertTriangle size={16} color="#5C3B87" />
            <span style={{ fontWeight: 600, color: '#5C3B87', fontSize: '0.85rem' }}>
              {progressoMeta.estagnacao.alerta}
            </span>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#991B1B', fontSize: '0.8rem' }}>
            {progressoMeta.estagnacao.sugestoes?.map((sug, idx) => (
              <li key={idx}>{sug}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Recomendações Personalizadas */}
      {recomendacoes?.recomendacoes?.length > 0 && (
        <div style={{
          background: '#F0E9F8',
          borderRadius: '12px',
          padding: '1rem',
          marginBottom: '1rem',
          border: '1px solid #6F3AA0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <AlertTriangle size={16} color="#5C3B87" />
            <span style={{ fontWeight: 600, color: '#5C3B87', fontSize: '0.85rem' }}>
              Atenção ao seu corpo
            </span>
          </div>
          {recomendacoes.recomendacoes.map((rec, idx) => (
            <p key={idx} style={{ fontSize: '0.8rem', color: '#78350F', margin: idx > 0 ? '0.5rem 0 0' : 0 }}>
              • {rec.mensagem}
            </p>
          ))}
        </div>
      )}

      {/* Formulário de Registro */}
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '1.25rem',
        marginBottom: '1rem',
        border: '1px solid #DED4ED'
      }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', marginBottom: '1rem' }}>
          Como você está hoje?
        </h3>

        {indicadores.map(ind => (
          <div key={ind.id} style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ind.icon size={16} color={ind.cor} />
                <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#5C3B87' }}>{ind.nome}</span>
              </div>
              <span style={{ fontSize: '0.7rem', color: '#81788F' }}>
                {registroAtual[ind.id] <= 2 ? ind.descBaixo : registroAtual[ind.id] >= 4 ? ind.descAlto : 'Normal'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              {[1, 2, 3, 4, 5].map(nivel => (
                <button
                  key={nivel}
                  onClick={() => setRegistroAtual(prev => ({ ...prev, [ind.id]: nivel }))}
                  style={{
                    flex: 1,
                    height: '36px',
                    borderRadius: '8px',
                    border: 'none',
                    background: registroAtual[ind.id] >= nivel
                      ? `${ind.cor}${registroAtual[ind.id] === nivel ? '' : '40'}`
                      : '#F5F2FA',
                    color: registroAtual[ind.id] >= nivel ? 'white' : '#81788F',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {nivel}
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* Peso opcional */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 500, color: '#5C3B87', display: 'block', marginBottom: '0.5rem' }}>
            Peso de hoje (opcional)
          </label>
          <input
            type="number"
            step="0.1"
            value={registroAtual.peso}
            onChange={(e) => setRegistroAtual(prev => ({ ...prev, peso: e.target.value }))}
            placeholder="Ex: 68.5"
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '10px',
              border: '1px solid #DED4ED',
              fontSize: '0.9rem'
            }}
          />
        </div>

        {/* Botões */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={salvarRegistro}
            disabled={salvando}
            style={{
              flex: 2,
              padding: '0.9rem',
              borderRadius: '12px',
              border: 'none',
              background: salvando ? '#81788F' : 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
              color: 'white',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: salvando ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem'
            }}
          >
            {salvando ? <RefreshCw size={18} className="animate-spin" /> : <Check size={18} />}
            {salvando ? 'Salvando...' : 'Registrar'}
          </button>
        </div>
      </div>

      {/* Badges */}
      {perfilJornada?.badges_info?.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
          borderRadius: '16px',
          padding: '1.25rem',
          marginBottom: '1rem',
          border: '1px solid #6F3AA0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Award size={20} color="#5C3B87" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', margin: 0 }}>
              Suas Conquistas ({perfilJornada.badges_info.length})
            </h3>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {perfilJornada.badges_info.map(badge => (
              <div key={badge.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.5rem 0.75rem',
                background: 'white',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#5C3B87'
              }}>
                <span>{badge.icone}</span>
                {badge.nome}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Histórico Recente */}
      {historico.length > 0 && (
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '1.25rem',
          border: '1px solid #DED4ED'
        }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#5C3B87', marginBottom: '1rem' }}>
            Últimos Registros
          </h3>

          {historico.slice(0, 5).map((reg, idx) => (
            <div key={idx} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem',
              background: idx % 2 === 0 ? '#FBFAFD' : 'white',
              borderRadius: '8px',
              marginBottom: '0.5rem'
            }}>
              <div>
                <p style={{ fontSize: '0.8rem', fontWeight: 600, color: '#5C3B87', margin: 0 }}>
                  {new Date(reg.data).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}
                </p>
                <p style={{ fontSize: '0.7rem', color: '#81788F', margin: 0 }}>
                  Score: {reg.score_geral}/5
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', color: '#7C3FB0' }}>💧{reg.inchaco}</span>
                <span style={{ fontSize: '0.7rem', color: '#7C3FB0' }}>🌙{reg.sono}</span>
                <span style={{ fontSize: '0.7rem', color: '#6F3AA0' }}>⚡{reg.energia}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default JornadaEstrategica;
