import PontoDePartida from './PontoDePartida';
import React, { useState, useEffect, useCallback } from 'react';
import { toast } from '@/components/ui/sonner';
import { ChevronLeft, Shield, Lock, CreditCard, Trash2, Key, Smartphone, Calendar, DollarSign, AlertTriangle, Edit2, Save, X, Check, Eye, EyeOff } from 'lucide-react';

import { commercial } from '@/utils/commercial';
import { useAuth } from '@/context/AuthContext';
import { CommunityAccountSection } from './Comunidade';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const MinhaContaPage = ({ onBack, userId }) => {
  const {user} = useAuth();
  const [subscription, setSubscription] = useState(null);
  useEffect(() => { if (user?.token) commercial('status', user.token).then(setSubscription).catch(() => setSubscription(null)); }, [user?.token]);
  const [secaoAtiva, setSecaoAtiva] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Estados para dados do perfil
  const [dadosPerfil, setDadosPerfil] = useState(null);
  const [editando, setEditando] = useState(null);
  const [dadosEditados, setDadosEditados] = useState({});
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Estados para alteração de senha
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState('');
  const [sucessoSenha, setSucessoSenha] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  // Estados para 2FA
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);

  const SINTOMAS_OPTIONS = [
    'Desconfortos e Inchaço', 'Insônia', 'Alterações de humor', 'Ganho de peso',
    'Fadiga', 'Ansiedade', 'Perda de libido', 'Dores articulares', 'Outros'
  ];

  const METAS_OPTIONS = [
    { id: 'perder_peso', titulo: 'Perder Peso', emoji: '⚖️' },
    { id: 'mais_energia', titulo: 'Mais Energia', emoji: '⚡' },
    { id: 'equilibrio_hormonal', titulo: 'Equilíbrio Hormonal', emoji: '🌸' },
    { id: 'melhorar_sono', titulo: 'Melhorar o Sono', emoji: '🌙' },
    { id: 'reduzir_ansiedade', titulo: 'Reduzir Ansiedade', emoji: '🧘‍♀️' },
    { id: 'saude_integral', titulo: 'Saúde Integral', emoji: '💚' }
  ];

  const carregarDados = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/configuracao/dados-completos/${userId}`, {headers:{Authorization: `Bearer ${user?.token}`}});
      if (!response.ok) throw new Error("Não foi possível carregar seu perfil.");
      const data = await response.json();
      setDadosPerfil(data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  }, [userId, user?.token]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const iniciarEdicao = (secao) => {
    setEditando(secao);
    if (secao === 'perfil') {
      setDadosEditados({
        nome: dadosPerfil.perfil.nome,
        data_nascimento: dadosPerfil.perfil.data_nascimento,
        whatsapp: dadosPerfil.perfil.whatsapp,
        objetivo_principal: dadosPerfil.perfil.objetivo_principal
      });
    } else if (secao === 'saude') {
      setDadosEditados({
        peso: dadosPerfil.saude.peso,
        altura: dadosPerfil.saude.altura,
        terapia_hormonal: dadosPerfil.saude.terapia_hormonal,
        uso_glp1: dadosPerfil.saude.uso_glp1 ?? null,
        medicacao: dadosPerfil.saude.medicacao || '',
        sintomas: dadosPerfil.saude.sintomas || [],
        meta_selecionada: dadosPerfil.metas.meta_principal
      });
    }
  };

  const salvarEdicao = async () => {
    setSalvando(true);
    try {
      const endpoint = editando === 'perfil'
        ? `/api/configuracao/etapa1/${userId}`
        : `/api/configuracao/etapa2/${userId}`;

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` },
        body: JSON.stringify(dadosEditados)
      });

      if (response.ok) {
        await carregarDados();
        setEditando(null);
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar alterações');
    } finally {
      setSalvando(false);
    }
  };

  const toggleSintoma = (sintoma) => {
    const sintomas = dadosEditados.sintomas || [];
    if (sintomas.includes(sintoma)) {
      setDadosEditados({
        ...dadosEditados,
        sintomas: sintomas.filter(s => s !== sintoma)
      });
    } else {
      setDadosEditados({
        ...dadosEditados,
        sintomas: [...sintomas, sintoma]
      });
    }
  };

  const getMetaInfo = (metaId) => {
    return METAS_OPTIONS.find(m => m.id === metaId) || { titulo: metaId, emoji: '🎯' };
  };

  const alterarSenha = async () => {
    setErroSenha('');
    setSucessoSenha(false);

    // Validações
    if (!senhaAtual) {
      setErroSenha('Digite sua senha atual');
      return;
    }
    if (!novaSenha) {
      setErroSenha('Digite a nova senha');
      return;
    }
    if (novaSenha.length < 6) {
      setErroSenha('A nova senha deve ter pelo menos 6 caracteres');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErroSenha('As senhas não coincidem');
      return;
    }

    setSalvandoSenha(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/alterar-senha/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` },
        body: JSON.stringify({
          senha_atual: senhaAtual,
          nova_senha: novaSenha
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setErroSenha(data.detail || 'Erro ao alterar senha');
        return;
      }

      setSucessoSenha(true);
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');

      // Fechar após 2 segundos
      setTimeout(() => {
        setSecaoAtiva(null);
        setSucessoSenha(false);
      }, 2000);
    } catch (error) {
      setErroSenha('Erro ao conectar com servidor');
    } finally {
      setSalvandoSenha(false);
    }
  };

  const toggle2FA = () => {
    setTwoFAEnabled(!twoFAEnabled);
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--rp-bg)'
      }}>
        <p>Carregando...</p>
      </div>
    );
  }

  return (
    <div className="rp-account-layout" style={{
      minHeight: '100vh',
      background: 'var(--rp-bg)',
      padding: '1rem',
      paddingBottom: '3rem'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        marginBottom: '1.5rem',
        padding: '1rem'
      }}>
        <button
          onClick={onBack}
          style={{
            background: 'var(--rp-surface)',
            border: '2px solid #E9E2F2',
            borderRadius: '12px',
            padding: '0.75rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <ChevronLeft size={24} color="var(--rp-plum)" />
        </button>
        <div>
          <h1 style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: 'var(--rp-plum)',
            margin: 0
          }}>
            Configurações
          </h1>
        </div>
      </div>

      {/* ============== SEÇÃO: MEU PERFIL ============== */}
      <div style={{
        padding: '0 1rem',
        marginBottom: '2rem'
      }}>
        <h2 style={{
          fontSize: '1.125rem',
          fontWeight: 700,
          color: 'var(--rp-plum)',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          👤 Meu Perfil
        </h2>

        <PontoDePartida />
        {/* Card Perfil Pessoal */}
        <div style={{
          background: 'var(--rp-surface)',
          borderRadius: '16px',
          padding: '1.5rem',
          marginBottom: '1rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h3 style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: 'var(--rp-plum)',
              margin: 0
            }}>
              Dados Pessoais
            </h3>
            {editando !== 'perfil' && (
              <button
                onClick={() => iniciarEdicao('perfil')}
                style={{
                  background: 'var(--rp-t1)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.5rem 1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: 'var(--rp-soft)',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                <Edit2 size={16} />
                Editar
              </button>
            )}
          </div>

          {editando === 'perfil' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  Nome
                </label>
                <input
                  type="text"
                  value={dadosEditados.nome}
                  onChange={(e) => setDadosEditados({ ...dadosEditados, nome: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #E9E2F2',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  Data de Nascimento
                </label>
                <input
                  type="date"
                  value={dadosEditados.data_nascimento}
                  onChange={(e) => setDadosEditados({ ...dadosEditados, data_nascimento: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #E9E2F2',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  WhatsApp
                </label>
                <input
                  type="tel"
                  value={dadosEditados.whatsapp}
                  onChange={(e) => setDadosEditados({ ...dadosEditados, whatsapp: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #E9E2F2',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  Objetivo Principal
                </label>
                <textarea
                  value={dadosEditados.objetivo_principal}
                  onChange={(e) => setDadosEditados({ ...dadosEditados, objetivo_principal: e.target.value })}
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #E9E2F2',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    resize: 'vertical'
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => setEditando(null)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--rp-surface)',
                    border: '2px solid #E9E2F2',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 600,
                    color: '#6B7280'
                  }}
                >
                  <X size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                  Cancelar
                </button>
                <button
                  onClick={salvarEdicao}
                  disabled={salvando}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: salvando ? 'var(--rp-muted)' : 'var(--rp-soft)',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: salvando ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    color: 'white'
                  }}
                >
                  <Save size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                  {salvando ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Nome</p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                  {dadosPerfil?.perfil?.nome || '-'}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Data de Nascimento</p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                  {dadosPerfil?.perfil?.data_nascimento || '-'}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>WhatsApp</p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                  {dadosPerfil?.perfil?.whatsapp || '-'}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Objetivo Principal</p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0, lineHeight: '1.5' }}>
                  {dadosPerfil?.perfil?.objetivo_principal || '-'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Card Saúde & Meta */}
        <div style={{
          background: 'var(--rp-surface)',
          borderRadius: '16px',
          padding: '1.5rem',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h3 style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: 'var(--rp-plum)',
              margin: 0
            }}>
              Saúde & Meta
            </h3>
            {editando !== 'saude' && (
              <button
                onClick={() => iniciarEdicao('saude')}
                style={{
                  background: 'var(--rp-t1)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.5rem 1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: 'var(--rp-soft)',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                <Edit2 size={16} />
                Editar
              </button>
            )}
          </div>

          {editando === 'saude' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                    Peso (kg)
                  </label>
                  <input
                    type="number"
                    value={dadosEditados.peso}
                    onChange={(e) => setDadosEditados({ ...dadosEditados, peso: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '2px solid #E9E2F2',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                    Altura (cm)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={dadosEditados.altura}
                    onChange={(e) => setDadosEditados({ ...dadosEditados, altura: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '2px solid #E9E2F2',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  Terapia Hormonal
                </label>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    onClick={() => setDadosEditados({ ...dadosEditados, terapia_hormonal: true })}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      border: dadosEditados.terapia_hormonal ? '2px solid var(--rp-soft)' : '2px solid #E9E2F2',
                      background: dadosEditados.terapia_hormonal ? 'var(--rp-t1)' : 'white',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      color: dadosEditados.terapia_hormonal ? 'var(--rp-soft)' : '#6B7280'
                    }}
                  >
                    Sim
                  </button>
                  <button
                    onClick={() => setDadosEditados({ ...dadosEditados, terapia_hormonal: false })}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      border: !dadosEditados.terapia_hormonal ? '2px solid var(--rp-soft)' : '2px solid #E9E2F2',
                      background: !dadosEditados.terapia_hormonal ? 'var(--rp-t1)' : 'white',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      color: !dadosEditados.terapia_hormonal ? 'var(--rp-soft)' : '#6B7280'
                    }}
                  >
                    Não
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  Sintomas
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                  {SINTOMAS_OPTIONS.map(sintoma => (
                    <button
                      key={sintoma}
                      onClick={() => toggleSintoma(sintoma)}
                      style={{
                        padding: '0.5rem',
                        border: (dadosEditados.sintomas || []).includes(sintoma) ? '2px solid var(--rp-soft)' : '2px solid #E9E2F2',
                        background: (dadosEditados.sintomas || []).includes(sintoma) ? 'var(--rp-t1)' : 'white',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: (dadosEditados.sintomas || []).includes(sintoma) ? 'var(--rp-soft)' : '#6B7280'
                      }}
                    >
                      {(dadosEditados.sintomas || []).includes(sintoma) && <Check size={12} style={{ display: 'inline', marginRight: '0.25rem' }} />}
                      {sintoma}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#6B7280', marginBottom: '0.5rem' }}>
                  Meta Principal
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                  {METAS_OPTIONS.map(meta => (
                    <button
                      key={meta.id}
                      onClick={() => setDadosEditados({ ...dadosEditados, meta_selecionada: meta.id })}
                      style={{
                        padding: '0.75rem',
                        border: dadosEditados.meta_selecionada === meta.id ? '2px solid var(--rp-soft)' : '2px solid #E9E2F2',
                        background: dadosEditados.meta_selecionada === meta.id ? 'var(--rp-t1)' : 'white',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        color: dadosEditados.meta_selecionada === meta.id ? 'var(--rp-soft)' : '#6B7280'
                      }}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.titulo}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  onClick={() => setEditando(null)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--rp-surface)',
                    border: '2px solid #E9E2F2',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 600,
                    color: '#6B7280'
                  }}
                >
                  <X size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                  Cancelar
                </button>
                <button
                  onClick={salvarEdicao}
                  disabled={salvando}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: salvando ? 'var(--rp-muted)' : 'var(--rp-soft)',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: salvando ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                    color: 'white'
                  }}
                >
                  <Save size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                  {salvando ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Peso</p>
                  <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                    {dadosPerfil?.saude?.peso || '-'} kg
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Altura</p>
                  <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                    {dadosPerfil?.saude?.altura || '-'} cm
                  </p>
                </div>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Terapia Hormonal</p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                  {dadosPerfil?.saude?.terapia_hormonal ? 'Sim' : 'Não'}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0, marginBottom: '0.5rem' }}>Sintomas</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {(dadosPerfil?.saude?.sintomas || []).map(sintoma => (
                    <span key={sintoma} style={{
                      padding: '0.25rem 0.75rem',
                      background: 'var(--rp-t1)',
                      color: 'var(--rp-soft)',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: 600
                    }}>
                      {sintoma}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--rp-muted)', margin: 0 }}>Meta Principal</p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                  {getMetaInfo(dadosPerfil?.metas?.meta_principal).emoji} {getMetaInfo(dadosPerfil?.metas?.meta_principal).titulo}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============== SEÇÃO: MINHA CONTA ============== */}
      <div style={{
        padding: '0 1rem'
      }}>
        <h2 style={{
          fontSize: '1.125rem',
          fontWeight: 700,
          color: 'var(--rp-plum)',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          🛡️ Minha Conta
        </h2>

      {/* Menu Principal */}
      {!secaoAtiva && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          padding: '0 1rem'
        }}>
          {/* Segurança */}
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '16px',
            padding: '1.25rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1rem'
            }}>
              <Shield size={24} color="var(--rp-soft)" />
              <h2 style={{
                fontSize: '1.125rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                margin: 0
              }}>
                Segurança
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button
                onClick={() => setSecaoAtiva('senha')}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: '#FBFAFD',
                  border: '2px solid #E9E2F2',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--rp-soft)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--rp-line)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Lock size={20} color="#6B7280" />
                  <span style={{ fontWeight: 600, color: 'var(--rp-plum)' }}>
                    Alterar Senha
                  </span>
                </div>
                <span style={{ color: 'var(--rp-muted)' }}>→</span>
              </button>

              <button
                onClick={() => setSecaoAtiva('2fa')}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: '#FBFAFD',
                  border: '2px solid #E9E2F2',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--rp-soft)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--rp-line)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Smartphone size={20} color="#6B7280" />
                  <span style={{ fontWeight: 600, color: 'var(--rp-plum)' }}>
                    Autenticação 2 Fatores
                  </span>
                </div>
                <span style={{ color: 'var(--rp-muted)' }}>→</span>
              </button>
            </div>
          </div>

          {/* Plano */}
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '16px',
            padding: '1.25rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1rem'
            }}>
              <CreditCard size={24} color="var(--rp-soft)" />
              <h2 style={{
                fontSize: '1.125rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                margin: 0
              }}>
                Plano e Pagamento
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button
                onClick={() => setSecaoAtiva('status')}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: '#FBFAFD',
                  border: '2px solid #E9E2F2',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--rp-soft)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--rp-line)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Shield size={20} color="#6B7280" />
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>
                      Status do Plano
                    </p>
                    <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: 0 }}>
                      {subscription?.active ? "Assinatura ativa" : "Consultar assinatura"}
                    </p>
                  </div>
                </div>
                <span style={{ color: 'var(--rp-muted)' }}>→</span>
              </button>

              <button
                onClick={() => setSecaoAtiva('cobranca')}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: '#FBFAFD',
                  border: '2px solid #E9E2F2',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--rp-soft)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--rp-line)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Calendar size={20} color="#6B7280" />
                  <span style={{ fontWeight: 600, color: 'var(--rp-plum)' }}>
                    Próxima Cobrança
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '0.25rem 0.5rem',
                    background: '#DCFCE7',
                    color: '#2F5E54',
                    borderRadius: '6px',
                    fontWeight: 600
                  }}>
                    Consultar vencimento
                  </span>
                  <span style={{ color: 'var(--rp-muted)' }}>→</span>
                </div>
              </button>

              <button
                onClick={() => setSecaoAtiva('pagamento')}
                style={{
                  width: '100%',
                  padding: '1rem',
                  background: '#FBFAFD',
                  border: '2px solid #E9E2F2',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--rp-soft)'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--rp-line)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <DollarSign size={20} color="#6B7280" />
                  <span style={{ fontWeight: 600, color: 'var(--rp-plum)' }}>
                    Atualizar Pagamento
                  </span>
                </div>
                <span style={{ color: 'var(--rp-muted)' }}>→</span>
              </button>
            </div>
          </div>

          <CommunityAccountSection />

          {/* Excluir Conta */}
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '16px',
            padding: '1.25rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            border: '2px solid #F0E9F8'
          }}>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              style={{
                width: '100%',
                padding: '1rem',
                background: '#F0E9F8',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#F0E9F8'}
            >
              <Trash2 size={20} color="var(--rp-plum)" />
              <span style={{ fontWeight: 700, color: 'var(--rp-plum)' }}>
                Excluir Minha Conta
              </span>
            </button>
          </div>
        </div>
      )}
      </div>
      {/* Fim da seção: Minha Conta */}

      {/* Modal de Confirmação de Exclusão */}
      {showDeleteConfirm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '20px',
            padding: '2rem',
            maxWidth: '400px',
            width: '100%'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem'
            }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: '#F0E9F8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <AlertTriangle size={32} color="var(--rp-plum)" />
              </div>
            </div>

            <h3 style={{
              fontSize: '1.25rem',
              fontWeight: 700,
              color: 'var(--rp-plum)',
              textAlign: 'center',
              marginBottom: '0.5rem'
            }}>
              Excluir Conta?
            </h3>

            <p style={{
              color: '#6B7280',
              textAlign: 'center',
              lineHeight: '1.6',
              marginBottom: '1.5rem'
            }}>
              Esta ação é permanente e não pode ser desfeita.
              Todos os seus dados, progresso e configurações serão perdidos.
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  flex: 1,
                  padding: '0.875rem',
                  background: 'var(--rp-surface)',
                  border: '2px solid #E9E2F2',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  color: 'var(--rp-plum)'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  // Implementar exclusão
                  toast.info('A exclusão pelo aplicativo ainda não está disponível. Consulte o canal de privacidade.');
                  setShowDeleteConfirm(false);
                }}
                style={{
                  flex: 1,
                  padding: '0.875rem',
                  background: 'var(--rp-plum)',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  color: 'white'
                }}
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Seções individuais (placeholder) */}
      {secaoAtiva && (
        <div style={{
          background: 'var(--rp-surface)',
          borderRadius: '16px',
          padding: '1.5rem',
          margin: '0 1rem'
        }}>
          <button
            onClick={() => {
              setSecaoAtiva(null);
              setErroSenha('');
              setSucessoSenha(false);
              setSenhaAtual('');
              setNovaSenha('');
              setConfirmarSenha('');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              marginBottom: '1rem',
              color: 'var(--rp-soft)',
              fontWeight: 600
            }}
          >
            <ChevronLeft size={20} />
            Voltar
          </button>

          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--rp-plum)',
            marginBottom: '1rem'
          }}>
            {secaoAtiva === 'senha' && 'Alterar Senha'}
            {secaoAtiva === '2fa' && 'Autenticação 2 Fatores'}
            {secaoAtiva === 'status' && 'Status do Plano'}
            {secaoAtiva === 'cobranca' && 'Próxima Cobrança'}
            {secaoAtiva === 'pagamento' && 'Atualizar Pagamento'}
          </h3>

          {/* Alterar Senha */}
          {secaoAtiva === 'senha' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {sucessoSenha ? (
                <div style={{
                  background: '#DCFCE7',
                  padding: '1rem',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  <Check size={24} color="#2F5E54" />
                  <span style={{ color: '#2F5E54', fontWeight: 600 }}>Senha alterada com sucesso!</span>
                </div>
              ) : (
                <>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: 'var(--rp-plum)', fontSize: '0.9rem' }}>
                      Senha Atual
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={mostrarSenhaAtual ? 'text' : 'password'}
                        value={senhaAtual}
                        onChange={(e) => setSenhaAtual(e.target.value)}
                        placeholder="Digite sua senha atual"
                        style={{
                          width: '100%',
                          padding: '0.875rem',
                          paddingRight: '3rem',
                          border: '2px solid #E9E2F2',
                          borderRadius: '10px',
                          fontSize: '1rem',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarSenhaAtual(!mostrarSenhaAtual)}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#6B7280'
                        }}
                      >
                        {mostrarSenhaAtual ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: 'var(--rp-plum)', fontSize: '0.9rem' }}>
                      Nova Senha
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={mostrarNovaSenha ? 'text' : 'password'}
                        value={novaSenha}
                        onChange={(e) => setNovaSenha(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        style={{
                          width: '100%',
                          padding: '0.875rem',
                          paddingRight: '3rem',
                          border: '2px solid #E9E2F2',
                          borderRadius: '10px',
                          fontSize: '1rem',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarNovaSenha(!mostrarNovaSenha)}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#6B7280'
                        }}
                      >
                        {mostrarNovaSenha ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: 'var(--rp-plum)', fontSize: '0.9rem' }}>
                      Confirmar Nova Senha
                    </label>
                    <input
                      type="password"
                      value={confirmarSenha}
                      onChange={(e) => setConfirmarSenha(e.target.value)}
                      placeholder="Digite novamente"
                      style={{
                        width: '100%',
                        padding: '0.875rem',
                        border: '2px solid #E9E2F2',
                        borderRadius: '10px',
                        fontSize: '1rem',
                        outline: 'none',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  {erroSenha && (
                    <div style={{
                      background: '#F0E9F8',
                      padding: '0.75rem',
                      borderRadius: '8px',
                      color: 'var(--rp-plum)',
                      fontSize: '0.9rem'
                    }}>
                      {erroSenha}
                    </div>
                  )}

                  <button
                    onClick={alterarSenha}
                    disabled={salvandoSenha}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      background: salvandoSenha ? 'var(--rp-line)' : 'linear-gradient(135deg, var(--rp-soft) 0%, #5B21B6 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      fontWeight: 700,
                      fontSize: '1rem',
                      cursor: salvandoSenha ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {salvandoSenha ? 'Alterando...' : 'Alterar Senha'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Autenticação 2 Fatores */}
          {secaoAtiva === '2fa' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{
                background: 'var(--rp-bg)',
                padding: '1rem',
                borderRadius: '12px'
              }}>
                <p style={{ color: '#6B7280', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  A autenticação de dois fatores adiciona uma camada extra de segurança à sua conta.
                </p>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  background: 'var(--rp-surface)',
                  borderRadius: '10px',
                  border: '2px solid #E9E2F2'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Smartphone size={24} color={twoFAEnabled ? 'var(--rp-soft)' : '#6B7280'} />
                    <div>
                      <p style={{ fontWeight: 600, color: 'var(--rp-plum)', margin: 0 }}>SMS/WhatsApp</p>
                      <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: 0 }}>Ainda indisponível</p>
                    </div>
                  </div>
                  <button
                    disabled aria-label="Autenticação em duas etapas indisponível"
                    style={{
                      width: '50px',
                      height: '28px',
                      borderRadius: '14px',
                      background: twoFAEnabled ? 'var(--rp-soft)' : 'var(--rp-line)',
                      border: 'none',
                      cursor: 'pointer',
                      position: 'relative',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: 'var(--rp-surface)',
                      position: 'absolute',
                      top: '2px',
                      left: twoFAEnabled ? '24px' : '2px',
                      transition: 'all 0.2s',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }} />
                  </button>
                </div>
              </div>

              {twoFAEnabled && (
                <div style={{
                  background: '#DCFCE7',
                  padding: '1rem',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  <Shield size={24} color="#2F5E54" />
                  <span style={{ color: '#2F5E54', fontWeight: 600 }}>Autenticação 2FA ativada!</span>
                </div>
              )}
            </div>
          )}

          {['status','cobranca','pagamento'].includes(secaoAtiva) && <section style={{padding:'1.5rem',background:'var(--rp-bg)',borderRadius:16}}>
            <h3>{subscription ? (subscription.active ? 'Assinatura ativa' : 'Sem assinatura ativa') : 'Status indisponível'}</h3>
            {subscription?.expires_at && <p>Vencimento: {new Date(subscription.expires_at).toLocaleDateString('pt-BR')}</p>}
            <p>Os pagamentos são processados pelo Mercado Pago. A renovação é manual.</p>
            <a href="/pagamento">Consultar planos e renovar</a>
          </section>}

        </div>
      )}
    </div>
  );
};

export default MinhaContaPage;
