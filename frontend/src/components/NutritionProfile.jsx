import React, { useState, useEffect } from 'react';
import { User, Scale, Ruler, Calendar, Activity, Target, Check, ChevronRight, Info, Flame, Zap, Apple, Droplet, AlertCircle, TrendingDown, TrendingUp, Minus } from 'lucide-react';

/**
 * Utilitários de Cálculo Nutricional
 */
const NutritionCalculator = {
  // Calcular IMC
  calculateBMI: (weightKg, heightCm) => {
    const heightM = heightCm / 100;
    return weightKg / (heightM * heightM);
  },

  // Classificação do IMC
  getBMICategory: (bmi) => {
    if (bmi < 18.5) return { label: 'Abaixo do peso', color: '#7C3FB0', advice: 'Foque em ganhar massa magra com alimentação nutritiva' };
    if (bmi < 25) return { label: 'Peso saudável', color: '#5A9E8C', advice: 'Continue mantendo hábitos saudáveis' };
    if (bmi < 30) return { label: 'Sobrepeso', color: '#6F3AA0', advice: 'Pequenas mudanças podem trazer grandes resultados' };
    return { label: 'Obesidade', color: '#6A3A9F', advice: 'Consulte um profissional para um plano personalizado' };
  },

  // Taxa Metabólica Basal (Mifflin-St Jeor para mulheres)
  calculateBMR: (weightKg, heightCm, age) => {
    return (10 * weightKg) + (6.25 * heightCm) - (5 * age) - 161;
  },

  // TDEE (Total Daily Energy Expenditure)
  calculateTDEE: (bmr, activityLevel) => {
    const multipliers = {
      sedentary: 1.2,      // Pouco ou nenhum exercício
      light: 1.375,        // Exercício leve 1-3 dias/semana
      moderate: 1.55,      // Exercício moderado 3-5 dias/semana
      active: 1.725,       // Exercício intenso 6-7 dias/semana
      veryActive: 1.9      // Exercício muito intenso ou trabalho físico
    };
    return bmr * (multipliers[activityLevel] || 1.2);
  },

  // Calcular calorias alvo baseado no objetivo
  calculateTargetCalories: (tdee, goal) => {
    switch (goal) {
      case 'lose_slow':
        return Math.round(tdee - 250); // Déficit suave de 250 kcal
      case 'lose_moderate':
        return Math.round(tdee - 500); // Déficit moderado de 500 kcal
      case 'gain':
        return Math.round(tdee + 250); // Superávit de 250 kcal
      case 'maintain':
      default:
        return Math.round(tdee);
    }
  },

  // Calcular macros baseado nas calorias e objetivo
  calculateMacros: (targetCalories, goal, weightKg) => {
    let proteinPerKg, carbPercent, fatPercent;

    switch (goal) {
      case 'lose_slow':
      case 'lose_moderate':
        proteinPerKg = 1.6; // Mais proteína para preservar massa magra
        fatPercent = 0.30;
        break;
      case 'gain':
        proteinPerKg = 1.8;
        fatPercent = 0.25;
        break;
      case 'maintain':
      default:
        proteinPerKg = 1.4;
        fatPercent = 0.28;
    }

    const proteinGrams = Math.round(weightKg * proteinPerKg);
    const proteinCalories = proteinGrams * 4;

    const fatCalories = targetCalories * fatPercent;
    const fatGrams = Math.round(fatCalories / 9);

    const carbCalories = targetCalories - proteinCalories - fatCalories;
    const carbGrams = Math.round(carbCalories / 4);

    return {
      protein: proteinGrams,
      carbs: carbGrams,
      fat: fatGrams,
      fiber: Math.round(targetCalories / 100) // ~25-30g para 2000-3000 kcal
    };
  }
};

/**
 * Componente de Configuração do Perfil Nutricional
 */
const NutritionProfile = ({ profile, onSave, onClose, onImportMeasurements }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    weight: profile?.weight || '',
    height: profile?.height || '',
    age: profile?.age || '',
    activityLevel: profile?.activityLevel || 'light',
    goal: profile?.goal || 'maintain'
  });
  const [calculated, setCalculated] = useState(null);
  const [importing,setImporting]=useState(false),[importStatus,setImportStatus]=useState('');
  async function importMeasurements(){
    if(importing)return;setImporting(true);setImportStatus('');
    try{const data=await onImportMeasurements();setFormData(prev=>({...prev,...Object.fromEntries(['weight','height','age'].filter(k=>Number.isFinite(data[k])).map(k=>[k,data[k]]))}));setImportStatus('Medidas disponíveis preenchidas. Confira os campos antes de continuar. As metas anteriores não foram alteradas.');}catch{setImportStatus('Não foi possível importar. Você pode preencher os dados manualmente.');}finally{setImporting(false);}
  }

  const activityOptions = [
    { value: 'sedentary', label: 'Sedentária', desc: 'Pouco ou nenhum exercício' },
    { value: 'light', label: 'Levemente ativa', desc: 'Exercício leve 1-3x/semana' },
    { value: 'moderate', label: 'Moderadamente ativa', desc: 'Exercício 3-5x/semana' },
    { value: 'active', label: 'Muito ativa', desc: 'Exercício intenso 6-7x/semana' }
  ];

  const goalOptions = [
    { value: 'maintain', label: 'Manter peso', desc: 'Equilibrar energia consumida e gasta', icon: Minus },
    { value: 'lose_slow', label: 'Emagrecer suavemente', desc: '~0.25kg/semana - sustentável', icon: TrendingDown },
    { value: 'lose_moderate', label: 'Emagrecer moderado', desc: '~0.5kg/semana', icon: TrendingDown },
    { value: 'gain', label: 'Ganhar massa', desc: 'Aumentar massa muscular', icon: TrendingUp }
  ];

  // Calcular quando todos os dados estiverem preenchidos
  useEffect(() => {
    if (formData.weight && formData.height && formData.age) {
      const weight = parseFloat(formData.weight);
      const height = parseFloat(formData.height);
      const age = parseInt(formData.age);

      const bmi = NutritionCalculator.calculateBMI(weight, height);
      const bmr = NutritionCalculator.calculateBMR(weight, height, age);
      const tdee = NutritionCalculator.calculateTDEE(bmr, formData.activityLevel);
      const targetCalories = NutritionCalculator.calculateTargetCalories(tdee, formData.goal);
      const macros = NutritionCalculator.calculateMacros(targetCalories, formData.goal, weight);

      setCalculated({
        bmi: bmi.toFixed(1),
        bmiCategory: NutritionCalculator.getBMICategory(bmi),
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        targetCalories,
        macros
      });
    }
  }, [formData]);

  const handleSave = () => {
    if (calculated) {
      onSave({
        ...formData,
        ...calculated,
        updatedAt: new Date().toISOString()
      });
    }
  };

  const isStep1Valid = formData.weight && formData.height && formData.age;
  const isStep2Valid = formData.activityLevel;
  const isStep3Valid = formData.goal;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1rem'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '20px',
        maxWidth: '420px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #6F3AA0 0%, #5C3B87 100%)',
          padding: '1.5rem',
          borderRadius: '20px 20px 0 0',
          color: 'white',
          textAlign: 'center'
        }}>
          <Target size={32} style={{ marginBottom: '0.5rem' }} />
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Meu Perfil Nutricional</h2>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', opacity: 0.9 }}>
            {step === 1 ? 'Suas medidas' : step === 2 ? 'Seu nível de atividade' : step === 3 ? 'Seu objetivo' : 'Suas metas'}
          </p>
        </div>

        {/* Progress Bar */}
        <div style={{ display: 'flex', padding: '1rem 1.5rem 0' }}>
          {[1, 2, 3, 4].map(s => (
            <div key={s} style={{
              flex: 1,
              height: '4px',
              background: s <= step ? '#6F3AA0' : '#DED4ED',
              borderRadius: '2px',
              marginRight: s < 4 ? '0.25rem' : 0,
              transition: 'background 0.3s'
            }} />
          ))}
        </div>

        <div style={{ padding: '1.5rem' }}>
          {/* Step 1: Medidas */}
          {step === 1 && (
            <div>
              {onImportMeasurements&&<div style={{marginBottom:16}}><button type="button" disabled={importing} onClick={importMeasurements} style={{padding:12,border:'1px solid var(--rp-line)',borderRadius:12,color:'var(--rp-plum)',width:'100%',fontWeight:700}}>{importing?'Consultando…':'Usar medidas do meu perfil'}</button>{importStatus&&<p role="status" style={{fontSize:14}}>{importStatus}</p>}<small>Importação opcional. Confirme as medidas e as metas com seu profissional.</small></div>}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                  <Scale size={16} color="#6F3AA0" />
                  Peso atual (kg)
                </label>
                <input
                  type="number"
                  value={formData.weight}
                  onChange={(e) => setFormData(prev => ({ ...prev, weight: e.target.value }))}
                  placeholder="Ex: 65"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #DED4ED',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#6F3AA0'}
                  onBlur={(e) => e.target.style.borderColor = '#DED4ED'}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                  <Ruler size={16} color="#6F3AA0" />
                  Altura (cm)
                </label>
                <input
                  type="number"
                  value={formData.height}
                  onChange={(e) => setFormData(prev => ({ ...prev, height: e.target.value }))}
                  placeholder="Ex: 165"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #DED4ED',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#6F3AA0'}
                  onBlur={(e) => e.target.style.borderColor = '#DED4ED'}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem', color: '#5C3B87', fontWeight: 600 }}>
                  <Calendar size={16} color="#6F3AA0" />
                  Idade
                </label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
                  placeholder="Ex: 52"
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: '2px solid #DED4ED',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#6F3AA0'}
                  onBlur={(e) => e.target.style.borderColor = '#DED4ED'}
                />
              </div>

              {/* IMC Preview */}
              {calculated && (
                <div style={{
                  background: `${calculated.bmiCategory.color}15`,
                  border: `1px solid ${calculated.bmiCategory.color}30`,
                  borderRadius: '12px',
                  padding: '1rem',
                  marginTop: '1rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: '#5D5870' }}>Seu IMC</span>
                    <span style={{
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      color: calculated.bmiCategory.color
                    }}>
                      {calculated.bmi}
                    </span>
                  </div>
                  <p style={{
                    margin: 0,
                    fontSize: '0.85rem',
                    color: calculated.bmiCategory.color,
                    fontWeight: 600
                  }}>
                    {calculated.bmiCategory.label}
                  </p>
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: '#5D5870' }}>
                    {calculated.bmiCategory.advice}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Atividade */}
          {step === 2 && (
            <div>
              <p style={{ fontSize: '0.85rem', color: '#5D5870', marginBottom: '1rem' }}>
                Qual seu nível de atividade física semanal?
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {activityOptions.map(option => (
                  <button
                    key={option.value}
                    onClick={() => setFormData(prev => ({ ...prev, activityLevel: option.value }))}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '1rem',
                      background: formData.activityLevel === option.value ? '#F0E9F8' : 'white',
                      border: `2px solid ${formData.activityLevel === option.value ? '#6F3AA0' : '#DED4ED'}`,
                      borderRadius: '12px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: `2px solid ${formData.activityLevel === option.value ? '#6F3AA0' : '#E9E2F2'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {formData.activityLevel === option.value && (
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#6F3AA0' }} />
                      )}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600, color: '#5C3B87', fontSize: '0.95rem' }}>{option.label}</p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870' }}>{option.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Objetivo */}
          {step === 3 && (
            <div>
              <p style={{ fontSize: '0.85rem', color: '#5D5870', marginBottom: '1rem' }}>
                Qual seu objetivo principal?
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {goalOptions.map(option => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      onClick={() => setFormData(prev => ({ ...prev, goal: option.value }))}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '1rem',
                        background: formData.goal === option.value ? '#F0E9F8' : 'white',
                        border: `2px solid ${formData.goal === option.value ? '#6F3AA0' : '#DED4ED'}`,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: formData.goal === option.value ? '#6F3AA0' : '#F5F2FA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        <Icon size={18} color={formData.goal === option.value ? 'white' : '#5D5870'} />
                      </div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 600, color: '#5C3B87', fontSize: '0.95rem' }}>{option.label}</p>
                        <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870' }}>{option.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Nota sobre metabolismo */}
              <div style={{
                background: '#EEF2FF',
                borderRadius: '12px',
                padding: '1rem',
                marginTop: '1rem',
                display: 'flex',
                gap: '0.75rem'
              }}>
                <Info size={18} color="#6366F1" style={{ flexShrink: 0, marginTop: '2px' }} />
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#4338CA', lineHeight: 1.5 }}>
                  Durante o processo de emagrecimento, o metabolismo naturalmente desacelera. Recomendamos começar com objetivos suaves e sustentáveis. Consulte sempre um profissional de saúde.
                </p>
              </div>
            </div>
          )}

          {/* Step 4: Resultado */}
          {step === 4 && calculated && (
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
                <h3 style={{ margin: 0, color: '#5C3B87', fontSize: '1.1rem' }}>Suas Metas Personalizadas</h3>
                <p style={{ margin: '0.5rem 0 0', color: '#5D5870', fontSize: '0.85rem' }}>
                  Baseadas no seu perfil e objetivo
                </p>
              </div>

              {/* Meta de Calorias */}
              <div style={{
                background: 'linear-gradient(135deg, #F0E9F8 0%, #DCC9F0 100%)',
                borderRadius: '16px',
                padding: '1.25rem',
                marginBottom: '1rem',
                textAlign: 'center'
              }}>
                <Flame size={24} color="#6F3AA0" style={{ marginBottom: '0.5rem' }} />
                <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: '#5C3B87' }}>
                  {calculated.targetCalories}
                </p>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#B45309' }}>kcal por dia</p>
              </div>

              {/* Macros */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ background: '#F0E9F8', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <Zap size={18} color="#6A3A9F" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#5C3B87' }}>{calculated.macros.protein}g</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#B91C1C' }}>Proteína</p>
                </div>
                <div style={{ background: '#F0E9F8', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <Apple size={18} color="#7C3FB0" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#6F3AA0' }}>{calculated.macros.carbs}g</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#6A3A9F' }}>Carboidratos</p>
                </div>
                <div style={{ background: '#E7F5F1', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <Droplet size={18} color="#5A9E8C" style={{ marginBottom: '0.25rem' }} />
                  <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#3D806E' }}>{calculated.macros.fat}g</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#3D806E' }}>Gordura</p>
                </div>
              </div>

              {/* Info adicional */}
              <div style={{ background: '#FBFAFD', borderRadius: '12px', padding: '1rem' }}>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#5D5870', lineHeight: 1.6 }}>
                  <strong>TMB:</strong> {calculated.bmr} kcal (energia em repouso)<br />
                  <strong>TDEE:</strong> {calculated.tdee} kcal (gasto total diário)<br />
                  <strong>Fibras:</strong> ~{calculated.macros.fiber}g/dia recomendado
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div style={{ padding: '0 1.5rem 1.5rem', display: 'flex', gap: '0.75rem' }}>
          {step > 1 && (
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

          {step === 1 && (
            <button
              onClick={onClose}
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
              Cancelar
            </button>
          )}

          {step < 4 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={
                (step === 1 && !isStep1Valid) ||
                (step === 2 && !isStep2Valid) ||
                (step === 3 && !isStep3Valid)
              }
              style={{
                flex: 1,
                padding: '0.875rem',
                background: '#6F3AA0',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                opacity: (
                  (step === 1 && !isStep1Valid) ||
                  (step === 2 && !isStep2Valid) ||
                  (step === 3 && !isStep3Valid)
                ) ? 0.5 : 1
              }}
            >
              Continuar
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              onClick={handleSave}
              style={{
                flex: 1,
                padding: '0.875rem',
                background: '#5A9E8C',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <Check size={18} />
              Salvar Metas
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export { NutritionProfile, NutritionCalculator };
export default NutritionProfile;
