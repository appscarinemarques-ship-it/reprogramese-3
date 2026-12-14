import React, { useState, useEffect } from 'react';
import { User, Target, Activity, Scale, Flame, Droplet, TrendingUp, Check, ChevronRight, Zap, Award, RefreshCw, Lightbulb, Calculator, ChevronDown, Heart, Shield, Sparkles } from 'lucide-react';
import { toast } from '@/components/ui/sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const Calculadoras = ({ onProfileUpdate, onShowPlan, onIniciarFase }) => {
  const getUserId = () => {
    const storedUser = localStorage.getItem('menopausa_user');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.user_id) return parsed.user_id;
      } catch (e) {}
    }
    return localStorage.getItem('menopausa_user_id');
  };

  const userId = getUserId();
  const [perfilExistente, setPerfilExistente] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [mostrarCalculadora, setMostrarCalculadora] = useState(false);

  const [formData, setFormData] = useState({
    pesoAtual: '',
    altura: '',
    idade: '',
    sexo: 'feminino',
    nivelAtividade: 'leve',
    objetivo: 'perder_gordura'
  });

  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    const carregarPerfil = async () => {
      if (!userId) {
        setCarregando(false);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/api/perfil/${userId}`);
        const data = await res.json();

        if (data.exists) {
          setPerfilExistente(data);
          setFormData({
            pesoAtual: data.peso_atual?.toString() || '',
            altura: data.altura?.toString() || '',
            idade: data.idade?.toString() || '',
            sexo: data.sexo || 'feminino',
            nivelAtividade: data.nivel_atividade || 'leve',
            objetivo: data.objetivo_metabolico || 'perder_gordura'
          });
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      }
      setCarregando(false);
    };

    carregarPerfil();
  }, [userId]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const salvarPerfil = async () => {
    const { pesoAtual, altura, idade, sexo, nivelAtividade, objetivo } = formData;

    if (!pesoAtual || !altura || !idade) {
      toast.error('Preencha Peso, Altura e Idade');
      return;
    }

    if (!userId) {
      toast.error('Faça login para salvar seu perfil');
      return;
    }

    setSalvando(true);

    try {
      const peso = parseFloat(pesoAtual);
      const alt = parseFloat(altura);
      const age = parseInt(idade);

      const objetivoMap = {
        'perder_gordura': 'lose',
        'ganhar_massa': 'gain',
        'manutencao': 'maintain'
      };

      const payload = {
        peso_atual: peso,
        peso_desejado: peso - 5,
        altura: alt,
        idade: age,
        sexo: sexo,
        nivel_atividade: nivelAtividade,
        objetivo_metabolico: objetivoMap[objetivo] || 'lose',
        prazo_dias: 90
      };

      const res = await fetch(`${API_URL}/api/perfil/criar/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        const perfil = data.perfil || data;
        setPerfilExistente(perfil);
        setEditando(false);
        setMostrarCalculadora(false);
        toast.success('Perfil salvo com sucesso!', {
          description: 'Dados salvos no Perfil Nutricional'
        });
        if (onProfileUpdate) onProfileUpdate(perfil);
      } else {
        toast.error('Erro ao salvar perfil');
      }
    } catch (error) {
      console.error('Erro:', error);
      toast.error('Erro ao conectar com o servidor');
    }

    setSalvando(false);
  };

  if (carregando) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <div style={{
          width: '32px',
          height: '32px',
          border: '3px solid #DED4ED',
          borderTopColor: '#5C3B87',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto'
        }} />
      </div>
    );
  }

  // ============================================
  // PÁGINA DE RESULTADOS - PRESERVADA
  // ============================================
  if (perfilExistente && !editando) {
    const getIMCCategoria = (imc) => {
      const valor = typeof imc === 'object' ? imc.valor : imc;
      if (valor < 18.5) return { texto: 'Abaixo do peso', cor: '#6F3AA0' };
      if (valor < 25) return { texto: 'Peso normal', cor: '#5A9E8C' };
      if (valor < 30) return { texto: 'Sobrepeso', cor: '#6F3AA0' };
      return { texto: 'Obesidade', cor: '#6A3A9F' };
    };

    const imcValor = typeof perfilExistente.imc === 'object' ? perfilExistente.imc.valor : perfilExistente.imc;
    const imcCategoria = getIMCCategoria(perfilExistente.imc);

    const getObjetivoTexto = (obj) => {
      const map = {
        'lose': 'Perder gordura',
        'gain': 'Ganhar massa',
        'maintain': 'Manutenção',
        'perder_gordura': 'Perder gordura',
        'ganhar_massa': 'Ganhar massa',
        'manutencao': 'Manutenção'
      };
      return map[obj] || 'Perder gordura';
    };

    return (
      <div data-testid="perfil-resultado">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#5C3B87', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Check size={18} color="#5A9E8C" />
            Meu Perfil Metabólico
          </h2>
          <button onClick={() => setEditando(true)} style={{ background: '#F5F2FA', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '16px', fontSize: '0.75rem', color: '#5D5870', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <RefreshCw size={12} /> Editar
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem', marginBottom: '0.8rem' }}>
          <div style={{ background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)', borderRadius: '12px', padding: '0.8rem', color: 'white' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.3rem' }}>
              <Flame size={14} />
              <span style={{ fontSize: '0.7rem', opacity: 0.9 }}>Calorias</span>
            </div>
            <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>
              {perfilExistente.calorias_diarias_meta || 0}<span style={{ fontSize: '0.7rem', fontWeight: 400 }}> kcal</span>
            </p>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #7C3FB0 0%, #7C3FB0 100%)', borderRadius: '12px', padding: '0.8rem', color: 'white' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.3rem' }}>
              <Zap size={14} />
              <span style={{ fontSize: '0.7rem', opacity: 0.9 }}>Proteína</span>
            </div>
            <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>
              {perfilExistente.proteina_diaria_meta || 0}<span style={{ fontSize: '0.7rem', fontWeight: 400 }}> g</span>
            </p>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)', borderRadius: '12px', padding: '0.8rem', color: 'white' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.3rem' }}>
              <TrendingUp size={14} />
              <span style={{ fontSize: '0.7rem', opacity: 0.9 }}>Carboidratos</span>
            </div>
            <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>
              {perfilExistente.macros?.carboidratos || 0}<span style={{ fontSize: '0.7rem', fontWeight: 400 }}> g</span>
            </p>
          </div>

          <div style={{ background: 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)', borderRadius: '12px', padding: '0.8rem', color: 'white' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.3rem' }}>
              <Droplet size={14} />
              <span style={{ fontSize: '0.7rem', opacity: 0.9 }}>Gorduras</span>
            </div>
            <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>
              {perfilExistente.macros?.gordura || 0}<span style={{ fontSize: '0.7rem', fontWeight: 400 }}> g</span>
            </p>
          </div>
        </div>

        <div style={{ background: '#FBFAFD', borderRadius: '10px', padding: '0.8rem', marginBottom: '0.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <div>
              <p style={{ fontSize: '0.65rem', color: '#5D5870', margin: '0 0 0.15rem 0' }}>IMC</p>
              <p style={{ fontSize: '1.1rem', fontWeight: 700, color: imcCategoria.cor, margin: 0 }}>
                {imcValor || 0} <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>({perfilExistente.imc?.classificacao || imcCategoria.texto})</span>
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '0.65rem', color: '#5D5870', margin: '0 0 0.15rem 0' }}>Objetivo</p>
              <p style={{ fontSize: '0.9rem', fontWeight: 600, color: '#5C3B87', margin: 0 }}>
                {getObjetivoTexto(perfilExistente.objetivo_metabolico)}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px solid #DED4ED', fontSize: '0.7rem' }}>
            <div><span style={{ color: '#5D5870' }}>TMB:</span> <strong>{perfilExistente.tmb || 0}</strong></div>
            <div><span style={{ color: '#5D5870' }}>Peso:</span> <strong>{perfilExistente.peso_atual || 0}kg</strong></div>
            <div><span style={{ color: '#5D5870' }}>Altura:</span> <strong>{perfilExistente.altura || 0}cm</strong></div>
          </div>
        </div>

        <div style={{ background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)', borderRadius: '10px', padding: '0.8rem', border: '1px solid #6F3AA0' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem' }}>
            <Lightbulb size={16} color="#5C3B87" style={{ flexShrink: 0, marginTop: '1px' }} />
            <p style={{ fontSize: '0.75rem', color: '#78350F', margin: 0, lineHeight: 1.4 }}>
              <strong style={{ color: '#5C3B87' }}>Priorize a meta proteica.</strong> Após os 40, preservar massa magra é prioridade metabólica.
            </p>
          </div>
        </div>

        {onIniciarFase && (
          <button onClick={onIniciarFase} style={{ width: '100%', marginTop: '0.8rem', padding: '0.8rem', background: 'linear-gradient(135deg, #4F8CC9 0%, #357ABD 100%)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }} data-testid="iniciar-fase1-calculadoras-btn">
            Iniciar Fase 1 — Desinflamar <ChevronRight size={16} />
          </button>
        )}
      </div>
    );
  }

  // ============================================
  // PÁGINA INFORMATIVA + CALCULADORA
  // ============================================
  return (
    <div data-testid="perfil-form">

      {/* HEADER COM CAIXA AMARELA - Texto Centralizado */}
      {/* Caixa unificada */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '1.25rem',
        marginBottom: '1rem',
        borderLeft: '4px solid #9B8FD4',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}>
        <p style={{ fontSize: '0.9rem', margin: '0 0 0.75rem 0', lineHeight: 1.7, color: '#555' }}>
          Utiliza seus dados pessoais para estimar suas necessidades energéticas e nutricionais considerando a realidade hormonal após os 40 anos.
        </p>
        <p style={{ fontSize: '0.9rem', margin: '0 0 0.75rem 0', lineHeight: 1.7, color: '#555' }}>
          Aqui não se trata apenas de calcular calorias. Trata-se de <strong>compreender como seu metabolismo está respondendo às mudanças hormonais</strong> e definir uma estratégia coerente com esse momento.
        </p>
        <p style={{ fontSize: '0.9rem', margin: '0 0 0.5rem 0', fontWeight: 600, color: '#5C3B87' }}>
          Com base nas suas informações, o sistema estima:
        </p>
        <ul style={{ margin: 0, padding: '0 0 0 1.25rem', fontSize: '0.9rem', color: '#555', lineHeight: 1.8 }}>
          <li>Necessidade calórica diária</li>
          <li>Meta proteica ideal</li>
          <li>Distribuição de macronutrientes</li>
          <li>Direcionamento estratégico alinhado ao seu objetivo</li>
        </ul>
      </div>

      {/* CARDS INFORMATIVOS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.6rem', marginBottom: '1rem' }}>
        <div style={{ background: 'white', borderRadius: '12px', padding: '0.8rem', border: '1px solid #DED4ED' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
            <Heart size={16} color="#6F3AA0" />
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#5C3B87' }}>No processo de emagrecimento, seus objetivos podem variar:</span>
          </div>
          <ul style={{ margin: 0, padding: '0 0 0 1rem', fontSize: '0.85rem', color: '#555', lineHeight: 1.6 }}>
            <li>Reduzir sintomas como inchaço, fadiga e compulsão</li>
            <li>Perder gordura, especialmente abdominal</li>
            <li>Manter peso com preservação de massa muscular</li>
            <li>Estabilizar energia e humor</li>
          </ul>
        </div>
      </div>

      {/* SEÇÃO: POR QUE É IMPORTANTE */}
      <div style={{ background: '#FBFAFD', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
          <Shield size={16} color="#5A9E8C" />
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#5C3B87' }}>Por que é importante conhecer suas necessidades diárias?</span>
        </div>
        <p style={{ fontSize: '0.9rem', color: '#555', margin: '0 0 0.5rem 0', lineHeight: 1.5 }}>
          Após os 40 anos, o metabolismo tende a ficar mais sensível a picos glicêmicos, restrições extremas e sedentarismo. Estratégias que funcionavam antes podem não gerar o mesmo efeito agora.
        </p>
        <p style={{ fontSize: '0.9rem', color: '#555', margin: '0 0 0.5rem 0', lineHeight: 1.5, fontWeight: 600 }}>
          Ter uma referência clara ajuda você a:
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
          {['Evitar dietas excessivamente restritivas', 'Proteger massa muscular', 'Controlar oscilações de glicemia', 'Reduzir inflamação metabólica'].map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Check size={12} color="#5A9E8C" />
              <span style={{ fontSize: '0.85rem', color: '#444' }}>{item}</span>
            </div>
          ))}
        </div>
        <p style={{ fontSize: '0.9rem', color: '#555', margin: '0.8rem 0 0 0', lineHeight: 1.5, fontStyle: 'italic' }}>
          O que não é monitorado dificilmente é ajustado com precisão.
        </p>
      </div>

      {/* RECOMENDAÇÕES ESTRATÉGICAS */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
          <Sparkles size={16} color="#6F3AA0" />
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#5C3B87' }}>Recomendações estratégicas no processo de emagrecimento</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {[
            { icon: '🎯', title: 'Siga o direcionamento proposto', desc: 'Ele considera fatores que impactam diretamente o metabolismo nesta fase, como redução de estrogênio, maior resistência à insulina e tendência à perda de massa muscular.' },
            { icon: '🚶', title: 'Mantenha movimento diário', desc: 'Mesmo em rotina sedentária, pequenas pausas ativas ajudam a melhorar sensibilidade metabólica. Uma meta prática pode ser buscar entre 8 e 10 mil passos por dia, quando possível.' },
            { icon: '🥩', title: 'Priorize proteína', desc: 'Após os 40 anos, preservar massa magra deixa de ser opcional e passa a ser prioridade metabólica.' },
            { icon: '⚖️', title: 'Evite restrições extremas', desc: 'Cortes calóricos agressivos podem piorar fadiga, irritabilidade e dificultar resultados sustentáveis.' },
            { icon: '💊', title: 'Suplementação é complementar', desc: 'Nunca substitui uma alimentação estruturada. Nutrientes como ômega-3, magnésio ou cromo podem auxiliar conforme necessidade individual.' }
          ].map((rec, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.6rem', background: 'white', borderRadius: '8px', border: '1px solid #DED4ED' }}>
              <span style={{ fontSize: '1rem', marginTop: '2px' }}>{rec.icon}</span>
              <div>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#5C3B87', margin: '0 0 0.2rem 0' }}>{rec.title}</p>
                <p style={{ fontSize: '0.8rem', color: '#666', margin: 0, lineHeight: 1.4 }}>{rec.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DESTAQUE FINAL - Paleta Amarela */}
      <div style={{
        background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
        borderRadius: '12px',
        padding: '1rem',
        marginBottom: '1rem',
        border: '1px solid #6F3AA0'
      }}>
        <p style={{ fontSize: '0.9rem', fontWeight: 500, color: '#5C3B87', margin: '0 0 0.5rem 0', lineHeight: 1.5 }}>
          <strong>A partir disso, o sistema gera uma estimativa personalizada alinhada ao seu objetivo.</strong>
        </p>
        <p style={{ fontSize: '0.85rem', color: '#78350F', margin: 0, lineHeight: 1.5 }}>
          O foco não é contar calorias obsessivamente, mas estruturar melhor sua ingestão ao longo do dia.
        </p>
      </div>

      {/* OBJETIVO FINAL */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '1rem',
        marginBottom: '1rem',
        border: '2px solid #5C3B87',
        textAlign: 'center'
      }}>
        <p style={{ fontSize: '0.95rem', fontWeight: 600, color: '#5C3B87', margin: 0, lineHeight: 1.5 }}>
          Aqui o objetivo não é apenas emagrecer, mas sim <strong style={{ color: '#7C3FB0' }}>recuperar previsibilidade metabólica e estabilidade energética.</strong>
        </p>
      </div>

      {/* CTA - CALCULAR MEU PERFIL */}
      {!mostrarCalculadora ? (
        <button
          onClick={() => setMostrarCalculadora(true)}
          style={{
            width: '100%',
            padding: '1rem',
            background: 'linear-gradient(135deg, #5C3B87 0%, #6F3AA0 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 14px rgba(63, 53, 99, 0.3)'
          }}
          data-testid="abrir-calculadora-btn"
        >
          <Calculator size={20} />
          Calcular Meu Perfil
        </button>
      ) : (
        /* FORMULÁRIO */
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '1.25rem',
          border: '2px solid #5C3B87',
          animation: 'fadeIn 0.3s ease'
        }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#5C3B87', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <User size={18} color="#7C3FB0" />
            Preencha seus dados
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.25rem' }}>Altura (cm)</label>
              <input type="number" value={formData.altura} onChange={(e) => handleChange('altura', e.target.value)} placeholder="165"
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #DED4ED', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.25rem' }}>Peso (kg)</label>
              <input type="number" value={formData.pesoAtual} onChange={(e) => handleChange('pesoAtual', e.target.value)} placeholder="72"
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #DED4ED', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.25rem' }}>Idade</label>
              <input type="number" value={formData.idade} onChange={(e) => handleChange('idade', e.target.value)} placeholder="48"
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #DED4ED', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.25rem' }}>Sexo</label>
              <select value={formData.sexo} onChange={(e) => handleChange('sexo', e.target.value)}
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #DED4ED', borderRadius: '8px', fontSize: '0.85rem', outline: 'none', background: 'white' }}
              >
                <option value="feminino">Feminino</option>
                <option value="masculino">Masculino</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.25rem' }}>Objetivo</label>
              <select value={formData.objetivo} onChange={(e) => handleChange('objetivo', e.target.value)}
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #DED4ED', borderRadius: '8px', fontSize: '0.85rem', outline: 'none', background: 'white' }}
              >
                <option value="perder_gordura">Perder gordura</option>
                <option value="ganhar_massa">Ganhar massa</option>
                <option value="manutencao">Manutenção</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.25rem' }}>Nível de atividade</label>
            <select value={formData.nivelAtividade} onChange={(e) => handleChange('nivelAtividade', e.target.value)}
              style={{ width: '100%', padding: '0.6rem', border: '1px solid #DED4ED', borderRadius: '8px', fontSize: '0.85rem', outline: 'none', background: 'white' }}
            >
              <option value="sedentario">Sedentário (pouco exercício)</option>
              <option value="leve">Leve (1-3 dias/semana)</option>
              <option value="moderado">Moderado (4-5 dias/semana)</option>
              <option value="ativo">Ativo (exercício intenso)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => setMostrarCalculadora(false)}
              style={{ flex: 1, padding: '0.75rem', background: '#F5F2FA', color: '#5D5870', border: 'none', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer' }}
            >
              Cancelar
            </button>
            <button onClick={salvarPerfil} disabled={salvando}
              style={{ flex: 2, padding: '0.75rem', background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600, cursor: salvando ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}
              data-testid="salvar-perfil-btn"
            >
              {salvando ? 'Salvando...' : <><Check size={16} /> Salvar Perfil</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calculadoras;
