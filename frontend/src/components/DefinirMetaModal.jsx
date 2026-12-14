import { accountStorage } from '@/utils/accountStorage';
import React, { useState, useEffect } from 'react';
import { Target, Scale, Calendar, Activity, Zap, AlertCircle, Check, X, TrendingDown, Calculator, Flame, Droplet, RefreshCw } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

/**
 * Modal para definir meta completa - integrado com backend
 */
const DefinirMetaModal = ({ isOpen, onClose, onSave, currentProfile, userId }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    peso_atual: currentProfile?.peso_atual || currentProfile?.weight || '',
    peso_desejado: currentProfile?.peso_desejado || '',
    altura: currentProfile?.altura || currentProfile?.height || '',
    idade: currentProfile?.idade || currentProfile?.age || '',
    nivel_atividade: currentProfile?.nivel_atividade || currentProfile?.activityLevel || 'leve',
    objetivo_metabolico: currentProfile?.objetivo_metabolico || currentProfile?.goal || 'lose',
    prazo_dias: currentProfile?.prazo_dias || 90,
    sexo: currentProfile?.sexo || 'feminino'
  });
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');

  // Atualizar form quando profile mudar
  useEffect(() => {
    if (currentProfile) {
      setFormData(prev => ({
        ...prev,
        peso_atual: currentProfile.peso_atual || currentProfile.weight || prev.peso_atual,
        peso_desejado: currentProfile.peso_desejado || prev.peso_desejado,
        altura: currentProfile.altura || currentProfile.height || prev.altura,
        idade: currentProfile.idade || currentProfile.age || prev.idade,
        nivel_atividade: currentProfile.nivel_atividade || currentProfile.activityLevel || prev.nivel_atividade,
        objetivo_metabolico: currentProfile.objetivo_metabolico || currentProfile.goal || prev.objetivo_metabolico,
        prazo_dias: currentProfile.prazo_dias || prev.prazo_dias,
        sexo: currentProfile.sexo || prev.sexo
      }));
    }
  }, [currentProfile]);

  const nivelAtividadeOptions = [
    { value: 'sedentario', label: 'Sedentária', desc: 'Pouco ou nenhum exercício' },
    { value: 'leve', label: 'Levemente ativa', desc: 'Exercício 1-3x/semana' },
    { value: 'moderado', label: 'Moderadamente ativa', desc: 'Exercício 3-5x/semana' },
    { value: 'ativo', label: 'Muito ativa', desc: 'Exercício 6-7x/semana' },
    { value: 'muito_ativo', label: 'Extremamente ativa', desc: 'Exercício intenso diário' }
  ];

  const objetivoOptions = [
    { value: 'lose', label: 'Perder peso', desc: 'Déficit moderado com proteína alta', icon: TrendingDown, color: '#5A9E8C' },
    { value: 'lose_slow', label: 'Perder devagar', desc: 'Déficit leve, mais sustentável', icon: TrendingDown, color: '#6F3AA0' },
    { value: 'maintain', label: 'Manter peso', desc: 'Reequilíbrio hormonal', icon: Target, color: '#7C3FB0' },
    { value: 'gain', label: 'Ganhar massa', desc: 'Superávit com treino de força', icon: Zap, color: '#6A3A9F' }
  ];

  const prazoOptions = [
    { value: 30, label: '1 mês' },
    { value: 60, label: '2 meses' },
    { value: 90, label: '3 meses' },
    { value: 120, label: '4 meses' },
    { value: 180, label: '6 meses' }
  ];

  // Calcular preview local
  const calcularPreview = () => {
    const peso = parseFloat(formData.peso_atual);
    const altura = parseFloat(formData.altura);
    const idade = parseInt(formData.idade);

    if (!peso || !altura || !idade) return null;

    // IMC
    const alturaM = altura / 100;
    const imc = peso / (alturaM * alturaM);

    // TMB (Mifflin-St Jeor para mulheres)
    const tmb = 10 * peso + 6.25 * altura - 5 * idade - 161;

    // TDEE
    const multiplicadores = {
      sedentario: 1.2, leve: 1.375, moderado: 1.55, ativo: 1.725, muito_ativo: 1.9
    };
    const tdee = tmb * (multiplicadores[formData.nivel_atividade] || 1.375);

    // Calorias meta
    let caloriasMeta = tdee;
    if (formData.objetivo_metabolico === 'lose') caloriasMeta = Math.max(tdee * 0.82, 1200);
    else if (formData.objetivo_metabolico === 'lose_slow') caloriasMeta = Math.max(tdee * 0.88, 1200);
    else if (formData.objetivo_metabolico === 'gain') caloriasMeta = tdee * 1.12;

    // Proteína
    let proteinaPorKg = 1.6;
    if (formData.objetivo_metabolico.includes('lose')) proteinaPorKg = 2.0;
    else if (formData.objetivo_metabolico === 'gain') proteinaPorKg = 2.2;
    const proteina = Math.round(peso * proteinaPorKg);

    // Água
    const agua = (peso * 0.035).toFixed(1);

    // Previsão de meta
    let previsao = null;
    if (formData.peso_desejado) {
      const diferenca = peso - parseFloat(formData.peso_desejado);
      const perdaSemanal = 0.5;
      const semanasNecessarias = Math.abs(diferenca) / perdaSemanal;
      const diasNecessarios = Math.ceil(semanasNecessarias * 7);
      previsao = {
        diferenca_kg: diferenca.toFixed(1),
        dias_necessarios: diasNecessarios,
        viavel: diasNecessarios <= formData.prazo_dias
      };
    }

    return {
      imc: imc.toFixed(1),
      tmb: Math.round(tmb),
      tdee: Math.round(tdee),
      calorias_meta: Math.round(caloriasMeta),
      proteina_meta: proteina,
      agua_meta: agua,
      previsao
    };
  };

  const preview = calcularPreview();

  // Salvar no backend
  const handleSalvar = async () => {
    if (!userId) {
      setError('ID do usuário não encontrado');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/perfil/criar/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          peso_atual: parseFloat(formData.peso_atual),
          peso_desejado: formData.peso_desejado ? parseFloat(formData.peso_desejado) : null,
          altura: parseFloat(formData.altura),
          idade: parseInt(formData.idade),
          nivel_atividade: formData.nivel_atividade,
          objetivo_metabolico: formData.objetivo_metabolico,
          prazo_dias: formData.prazo_dias,
          sexo: formData.sexo
        })
      });

      if (!response.ok) {
        throw new Error('Erro ao salvar perfil');
      }

      const data = await response.json();
      setResultado(data.perfil);

      // Salvar localmente também
      accountStorage.setItem('nutrition_profile', JSON.stringify(data.perfil));

      // Avançar para resultado
      setStep(4);

      // Callback para componente pai
      if (onSave) {
        onSave(data.perfil);
      }
    } catch (err) {
      setError(err.message || 'Erro ao salvar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const isStep1Valid = formData.peso_atual && formData.altura && formData.idade;
  const isStep2Valid = formData.nivel_atividade;
  const isStep3Valid = formData.objetivo_metabolico;

  return (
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
        background: 'white',
        borderRadius: '20px',
        maxWidth: '500px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
          padding: '1.5rem',
          borderRadius: '20px 20px 0 0',
          color: 'white',
          position: 'relative'
        }}>
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} color="white" />
          </button>

          <div style={{ textAlign: 'center' }}>
            <Target size={36} style={{ marginBottom: '0.5rem' }} />
            <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700 }}>
              {step === 4 ? 'Suas Metas Calculadas!' : 'Definir Minha Meta'}
            </h2>
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem', opacity: 0.9 }}>
              {step === 1 ? 'Dados básicos' :
               step === 2 ? 'Nível de atividade' :
               step === 3 ? 'Objetivo e prazo' :
               'Metas personalizadas'}
            </p>
          </div>
        </div>

        {/* Progress */}
        <div style={{ display: 'flex', padding: '1rem 1.5rem 0', gap: '0.25rem' }}>
          {[1, 2, 3, 4].map(s => (
            <div key={s} style={{
              flex: 1,
              height: '4px',
              background: s <= step ? '#5A9E8C' : '#DED4ED',
              borderRadius: '2px',
              transition: 'background 0.3s'
            }} />
          ))}
        </div>

        <div style={{ padding: '1.5rem' }}>
          {/* STEP 1: Dados Básicos */}
          {step === 1 && (
            <div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                  <Scale size={16} color="#5A9E8C" />
                  Peso atual (kg)
                </label>
                <input
                  type="number"
                  value={formData.peso_atual}
                  onChange={(e) => setFormData(prev => ({ ...prev, peso_atual: e.target.value }))}
                  placeholder="Ex: 70"
                  data-testid="input-peso-atual"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #DED4ED',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                  <Target size={16} color="#5A9E8C" />
                  Peso desejado (kg)
                </label>
                <input
                  type="number"
                  value={formData.peso_desejado}
                  onChange={(e) => setFormData(prev => ({ ...prev, peso_desejado: e.target.value }))}
                  placeholder="Ex: 62"
                  data-testid="input-peso-desejado"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #DED4ED',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                    Altura (cm)
                  </label>
                  <input
                    type="number"
                    value={formData.altura}
                    onChange={(e) => setFormData(prev => ({ ...prev, altura: e.target.value }))}
                    placeholder="165"
                    data-testid="input-altura"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: '2px solid #DED4ED',
                      borderRadius: '12px',
                      fontSize: '1rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                    Idade
                  </label>
                  <input
                    type="number"
                    value={formData.idade}
                    onChange={(e) => setFormData(prev => ({ ...prev, idade: e.target.value }))}
                    placeholder="50"
                    data-testid="input-idade"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: '2px solid #DED4ED',
                      borderRadius: '12px',
                      fontSize: '1rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Preview IMC */}
              {preview && (
                <div style={{
                  background: '#E7F5F1',
                  border: '1px solid #BBF7D0',
                  borderRadius: '12px',
                  padding: '1rem',
                  marginTop: '1rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: '#3D806E' }}>Seu IMC</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 700, color: '#3D806E' }}>{preview.imc}</span>
                  </div>
                  {preview.previsao && (
                    <p style={{ fontSize: '0.8rem', color: '#3D806E', marginTop: '0.5rem', marginBottom: 0 }}>
                      Meta: perder {preview.previsao.diferenca_kg}kg
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Nível de Atividade */}
          {step === 2 && (
            <div>
              <p style={{ fontSize: '0.9rem', color: '#5D5870', marginBottom: '1rem' }}>
                Qual seu nível de atividade física?
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {nivelAtividadeOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setFormData(prev => ({ ...prev, nivel_atividade: opt.value }))}
                    data-testid={`atividade-${opt.value}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '1rem',
                      background: formData.nivel_atividade === opt.value ? '#E7F5F1' : 'white',
                      border: `2px solid ${formData.nivel_atividade === opt.value ? '#5A9E8C' : '#DED4ED'}`,
                      borderRadius: '12px',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: `2px solid ${formData.nivel_atividade === opt.value ? '#5A9E8C' : '#E9E2F2'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {formData.nivel_atividade === opt.value && (
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#5A9E8C' }} />
                      )}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600, color: '#5C3B87' }}>{opt.label}</p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870' }}>{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: Objetivo e Prazo */}
          {step === 3 && (
            <div>
              <p style={{ fontSize: '0.9rem', color: '#5D5870', marginBottom: '1rem' }}>
                Qual seu objetivo principal?
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                {objetivoOptions.map(opt => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setFormData(prev => ({ ...prev, objetivo_metabolico: opt.value }))}
                      data-testid={`objetivo-${opt.value}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '1rem',
                        background: formData.objetivo_metabolico === opt.value ? `${opt.color}15` : 'white',
                        border: `2px solid ${formData.objetivo_metabolico === opt.value ? opt.color : '#DED4ED'}`,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        background: formData.objetivo_metabolico === opt.value ? opt.color : '#F5F2FA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Icon size={20} color={formData.objetivo_metabolico === opt.value ? 'white' : '#5D5870'} />
                      </div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 600, color: '#5C3B87' }}>{opt.label}</p>
                        <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870' }}>{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem', display: 'block' }}>
                  <Calendar size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
                  Prazo para a meta
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {prazoOptions.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setFormData(prev => ({ ...prev, prazo_dias: opt.value }))}
                      data-testid={`prazo-${opt.value}`}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        border: formData.prazo_dias === opt.value ? '2px solid #5A9E8C' : '1px solid #DED4ED',
                        background: formData.prazo_dias === opt.value ? '#E7F5F1' : 'white',
                        color: formData.prazo_dias === opt.value ? '#3D806E' : '#5D5870',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview da viabilidade */}
              {preview?.previsao && (
                <div style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  borderRadius: '12px',
                  background: preview.previsao.viavel ? '#E7F5F1' : '#F0E9F8',
                  border: `1px solid ${preview.previsao.viavel ? '#5A9E8C' : '#6F3AA0'}`
                }}>
                  {preview.previsao.viavel ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Check size={18} color="#3D806E" />
                      <span style={{ fontSize: '0.85rem', color: '#3D806E' }}>
                        Meta viável no prazo escolhido ({preview.previsao.dias_necessarios} dias necessários)
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <AlertCircle size={18} color="#5C3B87" />
                      <span style={{ fontSize: '0.85rem', color: '#5C3B87' }}>
                        Considere um prazo maior ({preview.previsao.dias_necessarios} dias ideais)
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Resultado Final */}
          {step === 4 && (resultado || preview) && (
            <div>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  background: '#5A9E8C',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem'
                }}>
                  <Check size={30} color="white" />
                </div>
                <h3 style={{ margin: 0, color: '#5C3B87' }}>Suas Metas Personalizadas</h3>
                <p style={{ fontSize: '0.85rem', color: '#5D5870', marginTop: '0.5rem' }}>
                  Salvas no seu perfil e sincronizadas
                </p>
              </div>

              {/* Calorias Meta */}
              <div style={{
                background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
                borderRadius: '16px',
                padding: '1.25rem',
                marginBottom: '1rem',
                textAlign: 'center'
              }}>
                <Flame size={24} color="#6F3AA0" style={{ marginBottom: '0.5rem' }} />
                <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: '#5C3B87' }}>
                  {resultado?.calorias_diarias_meta || preview?.calorias_meta}
                </p>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#B45309' }}>kcal por dia</p>
              </div>

              {/* Macros */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ background: '#F0E9F8', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <Zap size={18} color="#6A3A9F" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#5C3B87' }}>
                    {resultado?.proteina_diaria_meta || preview?.proteina_meta}g
                  </p>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#B91C1C' }}>Proteína/dia</p>
                </div>
                <div style={{ background: '#F0E9F8', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <Droplet size={18} color="#7C3FB0" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#6F3AA0' }}>
                    {resultado?.agua_diaria_meta || preview?.agua_meta}L
                  </p>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#6A3A9F' }}>Água/dia</p>
                </div>
              </div>

              {/* Info adicional */}
              <div style={{ background: '#FBFAFD', borderRadius: '12px', padding: '1rem' }}>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#5D5870', lineHeight: 1.6 }}>
                  <strong>TMB:</strong> {resultado?.tmb || preview?.tmb} kcal<br />
                  <strong>TDEE:</strong> {resultado?.tdee || preview?.tdee} kcal<br />
                  <strong>IMC:</strong> {resultado?.imc?.valor || preview?.imc}
                </p>
              </div>
            </div>
          )}

          {error && (
            <div style={{
              background: '#F0E9F8',
              border: '1px solid #6A3A9F',
              borderRadius: '8px',
              padding: '0.75rem',
              marginTop: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <AlertCircle size={16} color="#5C3B87" />
              <span style={{ fontSize: '0.85rem', color: '#5C3B87' }}>{error}</span>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div style={{ padding: '0 1.5rem 1.5rem', display: 'flex', gap: '0.75rem' }}>
          {step > 1 && step < 4 && (
            <button
              onClick={() => setStep(step - 1)}
              style={{
                flex: 1,
                padding: '0.875rem',
                background: 'white',
                color: '#5D5870',
                border: '2px solid #DED4ED',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Voltar
            </button>
          )}

          {step < 3 && (
            <button
              onClick={() => setStep(step + 1)}
              disabled={(step === 1 && !isStep1Valid) || (step === 2 && !isStep2Valid)}
              data-testid="btn-continuar"
              style={{
                flex: 1,
                padding: '0.875rem',
                background: '#5A9E8C',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                opacity: ((step === 1 && !isStep1Valid) || (step === 2 && !isStep2Valid)) ? 0.5 : 1
              }}
            >
              Continuar
            </button>
          )}

          {step === 3 && (
            <button
              onClick={handleSalvar}
              disabled={loading || !isStep3Valid}
              data-testid="btn-salvar-meta"
              style={{
                flex: 1,
                padding: '0.875rem',
                background: loading ? '#81788F' : 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: loading ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              {loading ? <RefreshCw size={18} className="animate-spin" /> : <Check size={18} />}
              {loading ? 'Salvando...' : 'Salvar e Calcular Metas'}
            </button>
          )}

          {step === 4 && (
            <button
              onClick={onClose}
              data-testid="btn-fechar-resultado"
              style={{
                flex: 1,
                padding: '0.875rem',
                background: 'linear-gradient(135deg, #5A9E8C 0%, #3D806E 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Começar Minha Jornada
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DefinirMetaModal;
