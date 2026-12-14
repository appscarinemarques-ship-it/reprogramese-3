import { accountStorage } from '@/utils/accountStorage';
import React, { useState } from 'react';
import { User, Target, TrendingUp, Zap, Calendar, Activity, Check, ChevronRight, Scale, Flame, Award } from 'lucide-react';
import { toast } from '@/components/ui/sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

const PerfilMetabolicoObjetivo = ({ onProfileUpdate, onActivatePlan }) => {
  const [formData, setFormData] = useState({
    pesoAtual: '',
    altura: '',
    idade: '',
    sexo: 'feminino',
    nivelAtividade: '1.375',
    pesoDesejado: '',
    prazoSemanas: '12'
  });

  const [resultado, setResultado] = useState(null);
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Calcular todos os valores
  const gerarPerfilEstrategico = () => {
    const { pesoAtual, altura, idade, sexo, nivelAtividade, pesoDesejado, prazoSemanas } = formData;

    if (!pesoAtual || !altura || !idade || !pesoDesejado) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);

    // Simular processamento
    setTimeout(() => {
      const peso = parseFloat(pesoAtual);
      const alturaM = parseFloat(altura) / 100;
      const idadeNum = parseFloat(idade);
      const pesoMeta = parseFloat(pesoDesejado);
      const semanas = parseInt(prazoSemanas);
      const fatorAtividade = parseFloat(nivelAtividade);

      // TMB (Harris-Benedict)
      let tmb;
      if (sexo === 'feminino') {
        tmb = 655 + (9.6 * peso) + (1.8 * parseFloat(altura)) - (4.7 * idadeNum);
      } else {
        tmb = 66 + (13.7 * peso) + (5 * parseFloat(altura)) - (6.8 * idadeNum);
      }
      tmb = Math.round(tmb);

      // Gasto calórico total
      const gastoTotal = Math.round(tmb * fatorAtividade);

      // IMC
      const imc = peso / (alturaM * alturaM);
      let classificacaoIMC;
      if (imc < 18.5) classificacaoIMC = 'Abaixo do peso';
      else if (imc < 25) classificacaoIMC = 'Peso adequado';
      else if (imc < 30) classificacaoIMC = 'Sobrepeso';
      else if (imc < 35) classificacaoIMC = 'Obesidade I';
      else if (imc < 40) classificacaoIMC = 'Obesidade II';
      else classificacaoIMC = 'Obesidade III';

      // Proteína ideal (1.2-1.6g/kg para mulheres 40+)
      const proteinaIdeal = Math.round(peso * 1.4);

      // Déficit e estratégia
      const pesoPerder = peso - pesoMeta;
      const caloriasPerder = pesoPerder * 7700; // ~7700 kcal = 1kg
      const deficitDiario = Math.round(caloriasPerder / (semanas * 7));

      // Limitar déficit para segurança (máx 500-700 kcal)
      const deficitSeguro = Math.min(deficitDiario, 600);
      const caloriasObjetivo = gastoTotal - deficitSeguro;

      // Fase recomendada do Método R4
      let faseR4, descricaoFase;
      if (imc >= 30 || pesoPerder > 15) {
        faseR4 = 'Desinflamar';
        descricaoFase = 'Foco em reduzir inflamação e preparar o metabolismo';
      } else if (imc >= 25 || pesoPerder > 8) {
        faseR4 = 'Fortalecer';
        descricaoFase = 'Fortalecer o corpo, os hábitos e a confiança';
      } else if (pesoPerder > 3) {
        faseR4 = 'Reequilibrar';
        descricaoFase = 'Ajustar hormônios e estabilizar resultados';
      } else {
        faseR4 = 'Sustentar';
        descricaoFase = 'Manter conquistas e criar hábitos duradouros';
      }

      // Nível metabólico
      let nivelMetabolico;
      if (fatorAtividade <= 1.3) nivelMetabolico = 'Baixo';
      else if (fatorAtividade <= 1.55) nivelMetabolico = 'Moderado';
      else nivelMetabolico = 'Ativo';

      // Previsão realista
      const perdaSemanalSegura = 0.5; // 0.5kg por semana é seguro
      const semanasRealistas = Math.ceil(pesoPerder / perdaSemanalSegura);

      setResultado({
        // Bloco A - Diagnóstico
        imc: imc.toFixed(1),
        classificacaoIMC,
        tmb,
        gastoTotal,
        nivelMetabolico,

        // Bloco B - Estratégia
        pesoPerder: pesoPerder.toFixed(1),
        deficitSeguro,
        caloriasObjetivo,
        proteinaIdeal,
        faseR4,
        descricaoFase,
        semanasRealistas,

        // Dados originais para salvar
        pesoAtual: peso,
        pesoDesejado: pesoMeta,
        altura: parseFloat(altura),
        idade: idadeNum,
        sexo,
        nivelAtividade: fatorAtividade
      });

      setLoading(false);
    }, 800);
  };

  // Salvar perfil no banco (perfil_nutricional)
  const salvarPerfil = async () => {
    const userId = localStorage.getItem('menopausa_user_id');
    if (!userId) {
      toast.error('Faça login para salvar seu perfil');
      return;
    }

    setSalvando(true);
    try {
      // Mapear nível de atividade para o formato do backend
      const nivelAtividadeMap = {
        '1.2': 'sedentario',
        '1.375': 'leve',
        '1.55': 'moderado',
        '1.725': 'ativo',
        '1.9': 'muito_ativo'
      };

      // Salvar no endpoint /api/perfil/criar que salva em perfil_nutricional
      const response = await fetch(`${API_URL}/api/perfil/criar/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          peso_atual: resultado.pesoAtual,
          peso_desejado: resultado.pesoDesejado,
          altura: resultado.altura,
          idade: resultado.idade,
          sexo: resultado.sexo,
          nivel_atividade: nivelAtividadeMap[resultado.nivelAtividade.toString()] || 'leve',
          objetivo_metabolico: resultado.pesoPerder > 0 ? 'lose' : 'maintain',
          prazo_dias: resultado.semanasRealistas * 7
        })
      });

      if (response.ok) {
        const data = await response.json();

        // Atualizar localStorage
        const profile = JSON.parse(accountStorage.getItem('nutrition_profile') || '{}');
        profile.tmb = resultado.tmb;
        profile.calorias_diarias_meta = resultado.caloriasObjetivo;
        profile.targetCalories = resultado.caloriasObjetivo;
        profile.imc = resultado.imc;
        profile.proteina_diaria_meta = resultado.proteinaIdeal;
        profile.macros = { ...profile.macros, protein: resultado.proteinaIdeal };
        profile.peso_atual = resultado.pesoAtual;
        profile.peso_meta = resultado.pesoDesejado;
        profile.altura = resultado.altura;
        profile.idade = resultado.idade;
        accountStorage.setItem('nutrition_profile', JSON.stringify(profile));

        toast.success('Perfil Salvo!', {
          description: 'Seus dados foram salvos no perfil nutricional.'
        });

        if (onProfileUpdate) onProfileUpdate(profile);
      } else {
        throw new Error('Erro ao salvar');
      }

    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      toast.error('Erro ao salvar perfil. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  // Salvar e ativar plano
  const ativarPlano = async () => {
    const userId = localStorage.getItem('menopausa_user_id');
    if (!userId) {
      toast.error('Faça login para ativar seu plano');
      return;
    }

    setSalvando(true);
    try {
      // Mapear nível de atividade
      const nivelAtividadeMap = {
        '1.2': 'sedentario',
        '1.375': 'leve',
        '1.55': 'moderado',
        '1.725': 'ativo',
        '1.9': 'muito_ativo'
      };

      // Salvar perfil completo no perfil_nutricional
      const response = await fetch(`${API_URL}/api/perfil/criar/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          peso_atual: resultado.pesoAtual,
          peso_desejado: resultado.pesoDesejado,
          altura: resultado.altura,
          idade: resultado.idade,
          sexo: resultado.sexo,
          nivel_atividade: nivelAtividadeMap[resultado.nivelAtividade.toString()] || 'leve',
          objetivo_metabolico: resultado.pesoPerder > 0 ? 'lose' : 'maintain',
          prazo_dias: resultado.semanasRealistas * 7
        })
      });

      // Salvar no localStorage também
      const profile = JSON.parse(accountStorage.getItem('nutrition_profile') || '{}');
      profile.tmb = resultado.tmb;
      profile.calorias_diarias_meta = resultado.caloriasObjetivo;
      profile.targetCalories = resultado.caloriasObjetivo;
      profile.imc = resultado.imc;
      profile.proteina_diaria_meta = resultado.proteinaIdeal;
      profile.macros = { ...profile.macros, protein: resultado.proteinaIdeal };
      profile.peso_atual = resultado.pesoAtual;
      profile.peso_meta = resultado.pesoDesejado;
      profile.fase_r4 = resultado.faseR4;
      profile.altura = resultado.altura;
      profile.idade = resultado.idade;
      accountStorage.setItem('nutrition_profile', JSON.stringify(profile));

      toast.success('Plano Ativado!', {
        description: `Fase ${resultado.faseR4} iniciada. Suas metas foram configuradas.`
      });

      if (onProfileUpdate) onProfileUpdate(profile);
      if (onActivatePlan) onActivatePlan(resultado.faseR4);

    } catch (error) {
      console.error('Erro ao salvar:', error);
      // Salvar apenas local se falhar
      const profile = JSON.parse(accountStorage.getItem('nutrition_profile') || '{}');
      profile.tmb = resultado.tmb;
      profile.calorias_diarias_meta = resultado.caloriasObjetivo;
      profile.targetCalories = resultado.caloriasObjetivo;
      profile.proteina_diaria_meta = resultado.proteinaIdeal;
      profile.peso_atual = resultado.pesoAtual;
      profile.peso_meta = resultado.pesoDesejado;
      profile.fase_r4 = resultado.faseR4;
      accountStorage.setItem('nutrition_profile', JSON.stringify(profile));

      toast.success('Plano Ativado!', {
        description: 'Dados salvos localmente.'
      });

      if (onProfileUpdate) onProfileUpdate(profile);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="rp-metabolic-layout" data-testid="perfil-metabolico-objetivo">
      {!resultado ? (
        // FORMULÁRIO ÚNICO
        <div style={{ maxWidth: '100%' }}>
          {/* Header */}
          <div style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
            <h2 style={{
              fontSize: '1.35rem',
              fontWeight: 700,
              color: 'var(--rp-plum)',
              marginBottom: '0.4rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <User size={22} color="var(--rp-soft)" />
              Perfil Metabólico e Objetivo
            </h2>
            <p style={{
              fontSize: '0.88rem',
              color: 'var(--rp-muted)',
              lineHeight: 1.5,
              margin: 0
            }}>
              Preencha seus dados uma única vez. Vamos criar sua estratégia personalizada.
            </p>
          </div>

          {/* Formulário Contínuo */}
          <div style={{
            background: 'var(--rp-surface)',
            borderRadius: '16px',
            padding: '1.5rem',
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
            border: '1px solid var(--rp-line)'
          }}>
            {/* Seção: Dados Físicos */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--rp-soft)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Scale size={14} />
                Seus Dados Atuais
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#4A4A4A', marginBottom: '0.35rem', display: 'block' }}>
                    Peso atual (kg) *
                  </label>
                  <input
                    type="number"
                    value={formData.pesoAtual}
                    onChange={(e) => handleChange('pesoAtual', e.target.value)}
                    placeholder="Ex: 72"
                    data-testid="input-peso-atual"
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid var(--rp-line)',
                      fontSize: '1rem',
                      fontWeight: 600,
                      transition: 'border-color 0.2s',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = 'var(--rp-soft)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--rp-line)'}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#4A4A4A', marginBottom: '0.35rem', display: 'block' }}>
                    Altura (cm) *
                  </label>
                  <input
                    type="number"
                    value={formData.altura}
                    onChange={(e) => handleChange('altura', e.target.value)}
                    placeholder="Ex: 165"
                    data-testid="input-altura"
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid var(--rp-line)',
                      fontSize: '1rem',
                      fontWeight: 600
                    }}
                    onFocus={(e) => e.target.style.borderColor = 'var(--rp-soft)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--rp-line)'}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#4A4A4A', marginBottom: '0.35rem', display: 'block' }}>
                    Idade *
                  </label>
                  <input
                    type="number"
                    value={formData.idade}
                    onChange={(e) => handleChange('idade', e.target.value)}
                    placeholder="Ex: 48"
                    data-testid="input-idade"
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid var(--rp-line)',
                      fontSize: '1rem',
                      fontWeight: 600
                    }}
                    onFocus={(e) => e.target.style.borderColor = 'var(--rp-soft)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--rp-line)'}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#4A4A4A', marginBottom: '0.35rem', display: 'block' }}>
                    Sexo
                  </label>
                  <select
                    value={formData.sexo}
                    onChange={(e) => handleChange('sexo', e.target.value)}
                    data-testid="select-sexo"
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid var(--rp-line)',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                      background: 'var(--rp-surface)',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="feminino">Feminino</option>
                    <option value="masculino">Masculino</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Seção: Nível de Atividade */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#5A9E8C',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Activity size={14} />
                Nível de Atividade
              </div>

              <select
                value={formData.nivelAtividade}
                onChange={(e) => handleChange('nivelAtividade', e.target.value)}
                data-testid="select-atividade"
                style={{
                  width: '100%',
                  padding: '0.85rem',
                  borderRadius: '10px',
                  border: '1.5px solid var(--rp-line)',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  background: 'var(--rp-surface)',
                  cursor: 'pointer'
                }}
              >
                <option value="1.2">Sedentária (pouco ou nenhum exercício)</option>
                <option value="1.375">Levemente ativa (1-3 dias/semana)</option>
                <option value="1.55">Moderadamente ativa (3-5 dias/semana)</option>
                <option value="1.725">Muito ativa (6-7 dias/semana)</option>
              </select>
            </div>

            {/* Seção: Objetivo */}
            <div style={{
              background: 'linear-gradient(135deg, var(--rp-bg) 0%, #EDE9FE 100%)',
              borderRadius: '12px',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--rp-soft)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Target size={14} />
                Seu Objetivo
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#5B21B6', marginBottom: '0.35rem', display: 'block' }}>
                    Peso desejado (kg) *
                  </label>
                  <input
                    type="number"
                    value={formData.pesoDesejado}
                    onChange={(e) => handleChange('pesoDesejado', e.target.value)}
                    placeholder="Ex: 65"
                    data-testid="input-peso-desejado"
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid #C4B5FD',
                      fontSize: '1rem',
                      fontWeight: 600,
                      background: 'var(--rp-surface)'
                    }}
                    onFocus={(e) => e.target.style.borderColor = 'var(--rp-soft)'}
                    onBlur={(e) => e.target.style.borderColor = '#C4B5FD'}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#5B21B6', marginBottom: '0.35rem', display: 'block' }}>
                    Prazo desejado
                  </label>
                  <select
                    value={formData.prazoSemanas}
                    onChange={(e) => handleChange('prazoSemanas', e.target.value)}
                    data-testid="select-prazo"
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid #C4B5FD',
                      fontSize: '0.95rem',
                      fontWeight: 600,
                      background: 'var(--rp-surface)',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="4">4 semanas (1 mês)</option>
                    <option value="8">8 semanas (2 meses)</option>
                    <option value="12">12 semanas (3 meses)</option>
                    <option value="16">16 semanas (4 meses)</option>
                    <option value="24">24 semanas (6 meses)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Botão Principal */}
            <button
              onClick={gerarPerfilEstrategico}
              disabled={loading}
              data-testid="btn-gerar-perfil"
              style={{
                width: '100%',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, var(--rp-soft) 0%, var(--rp-soft) 100%)',
                color: 'white',
                fontSize: '1rem',
                fontWeight: 700,
                cursor: loading ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
                transition: 'transform 0.2s, box-shadow 0.2s'
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(139, 92, 246, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 14px rgba(139, 92, 246, 0.35)';
              }}
            >
              {loading ? (
                <>
                  <div style={{
                    width: '18px',
                    height: '18px',
                    border: '2px solid white',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  Analisando...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Gerar Meu Perfil Estratégico
                </>
              )}
            </button>
          </div>

          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      ) : (
        // RESULTADOS EM 3 BLOCOS
        <div style={{ maxWidth: '100%' }}>
          {/* Header dos Resultados */}
          <div style={{
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <h2 style={{
                fontSize: '1.35rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                marginBottom: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Check size={22} color="#5A9E8C" />
                Seu Perfil Estratégico
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--rp-muted)', margin: 0 }}>
                Análise completa baseada nos seus dados
              </p>
            </div>
            <button
              onClick={() => setResultado(null)}
              style={{
                background: 'var(--rp-bg)',
                border: 'none',
                borderRadius: '8px',
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--rp-muted)',
                cursor: 'pointer'
              }}
            >
              ← Editar dados
            </button>
          </div>

          {/* Grid de 3 Blocos */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>

            {/* BLOCO A - Diagnóstico Atual */}
            <div
              data-testid="bloco-diagnostico"
              style={{
                background: 'linear-gradient(135deg, #EFF6FF 0%, #F0E9F8 100%)',
                borderRadius: '16px',
                padding: '1.25rem',
                border: '2px solid var(--rp-soft)'
              }}
            >
              <div style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: 'var(--rp-plum)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}>
                <Scale size={13} />
                Diagnóstico Atual
              </div>

              {/* IMC */}
              <div style={{
                background: 'var(--rp-surface)',
                borderRadius: '12px',
                padding: '1rem',
                marginBottom: '0.75rem',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--rp-soft)' }}>
                  {resultado.imc}
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--rp-plum)' }}>
                  {resultado.classificacaoIMC}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6B7280', marginTop: '0.25rem' }}>
                  Índice de Massa Corporal
                </div>
              </div>

              {/* Metabolismo */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--rp-plum)' }}>Metabolismo estimado</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--rp-soft)' }}>{resultado.gastoTotal} kcal</span>
              </div>

              {/* Nível Metabólico */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--rp-plum)' }}>Nível metabólico</span>
                <span style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: resultado.nivelMetabolico === 'Ativo' ? '#5A9E8C' : resultado.nivelMetabolico === 'Moderado' ? '#6F3AA0' : '#6A3A9F',
                  background: resultado.nivelMetabolico === 'Ativo' ? '#E7F5F1' : resultado.nivelMetabolico === 'Moderado' ? '#F0E9F8' : '#F0E9F8',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '20px'
                }}>
                  {resultado.nivelMetabolico}
                </span>
              </div>
            </div>

            {/* BLOCO B - Estratégia para Objetivo */}
            <div
              data-testid="bloco-estrategia"
              style={{
                background: 'linear-gradient(135deg, var(--rp-bg) 0%, #EDE9FE 100%)',
                borderRadius: '16px',
                padding: '1.25rem',
                border: '2px solid var(--rp-soft)'
              }}
            >
              <div style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: '#5B21B6',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}>
                <Target size={13} />
                Estratégia para Objetivo
              </div>

              {/* Meta */}
              <div style={{
                background: 'var(--rp-surface)',
                borderRadius: '12px',
                padding: '0.85rem',
                marginBottom: '0.75rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>Meta a perder</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--rp-soft)' }}>
                    {resultado.pesoPerder} kg
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>Previsão realista</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--rp-soft)' }}>
                    ~{resultado.semanasRealistas} semanas
                  </div>
                </div>
              </div>

              {/* Detalhes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', color: '#5B21B6' }}>Déficit recomendado</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--rp-soft)' }}>-{resultado.deficitSeguro} kcal</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', color: '#5B21B6' }}>Proteína diária</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--rp-soft)' }}>{resultado.proteinaIdeal}g</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', color: '#5B21B6' }}>Calorias/dia</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--rp-soft)' }}>{resultado.caloriasObjetivo} kcal</span>
                </div>
              </div>

              {/* Fase R4 */}
              <div style={{
                background: 'linear-gradient(135deg, var(--rp-soft) 0%, #6D28D9 100%)',
                borderRadius: '10px',
                padding: '0.85rem',
                marginTop: '0.85rem',
                color: 'white'
              }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 600, opacity: 0.9, marginBottom: '0.25rem' }}>
                  FASE INICIAL RECOMENDADA
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {resultado.faseR4}
                </div>
                <div style={{ fontSize: '0.78rem', opacity: 0.9, marginTop: '0.2rem' }}>
                  {resultado.descricaoFase}
                </div>
              </div>
            </div>

            {/* BLOCO C - Plano Ativo */}
            <div
              data-testid="bloco-plano"
              style={{
                background: 'linear-gradient(135deg, #E7F5F1 0%, #E7F5F1 100%)',
                borderRadius: '16px',
                padding: '1.25rem',
                border: '2px solid #5A9E8C',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#3D806E',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}>
                  <Award size={13} />
                  Salvar e Ativar
                </div>

                <div style={{
                  background: 'var(--rp-surface)',
                  borderRadius: '12px',
                  padding: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div style={{ fontSize: '0.85rem', color: '#3D806E', marginBottom: '0.75rem', fontWeight: 600 }}>
                    Ao salvar seu perfil:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {[
                      'Dados salvos em Perfil Nutricional',
                      'Metas calóricas configuradas',
                      'Receitas filtradas para você',
                      'Progresso acompanhado'
                    ].map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Check size={14} color="#5A9E8C" />
                        <span style={{ fontSize: '0.82rem', color: '#2F5E54' }}>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Botões de Ação */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {/* Botão Salvar Perfil */}
                <button
                  onClick={salvarPerfil}
                  disabled={salvando}
                  data-testid="btn-salvar-perfil"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1.5rem',
                    borderRadius: '12px',
                    border: '2px solid #5A9E8C',
                    background: 'var(--rp-surface)',
                    color: '#3D806E',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    cursor: salvando ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!salvando) {
                      e.currentTarget.style.background = '#E7F5F1';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'white';
                  }}
                >
                  {salvando ? 'Salvando...' : (
                    <>
                      <Check size={18} />
                      Salvar Perfil
                    </>
                  )}
                </button>

                {/* Botão Ativar Plano */}
                <button
                  onClick={ativarPlano}
                  disabled={salvando}
                  data-testid="btn-ativar-plano"
                  style={{
                    width: '100%',
                    padding: '1rem 1.5rem',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
                    color: 'white',
                    fontSize: '1rem',
                    fontWeight: 700,
                    cursor: salvando ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!salvando) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(16, 185, 129, 0.35)';
                  }}
                >
                  {salvando ? (
                    'Ativando...'
                  ) : (
                    <>
                      Salvar e Ativar Plano
                      <ChevronRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PerfilMetabolicoObjetivo;
