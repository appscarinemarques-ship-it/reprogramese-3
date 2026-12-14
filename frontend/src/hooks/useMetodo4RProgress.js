import { accountStorage } from '@/utils/accountStorage';
/**
 * Hook centralizado para gerenciamento de progresso do Método 4R
 * Único ponto de verdade para estados de progresso de todas as fases
 */
import { useState, useEffect, useCallback } from 'react';

const STORAGE_PREFIX = 'metodo4r_progresso_';

/**
 * Hook para gerenciar progresso de uma fase do Método 4R
 * @param {string} faseId - ID da fase (desinflamar, acelerar, reequilibrar, sustentar)
 * @param {string} storageKey - Chave para localStorage (opcional, usa faseId se não fornecido)
 */
export function useMetodo4RProgress(faseId, storageKey = null) {
  const key = storageKey || `${STORAGE_PREFIX}${faseId}`;
  
  // Estado inicial carregado do localStorage
  const [progresso, setProgresso] = useState(() => {
    try {
      const saved = accountStorage.getItem(key);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn(`Erro ao carregar progresso de ${faseId}:`, e);
    }
    return {
      diasCompletos: [],
      sentimentos: {},
      ciclosCompletados: 0,
      dataInicio: null,
      notas: {},
      ultimaAtualizacao: null
    };
  });

  // Salvar progresso automaticamente quando mudar
  useEffect(() => {
    try {
      const dataToSave = {
        ...progresso,
        ultimaAtualizacao: new Date().toISOString()
      };
      accountStorage.setItem(key, JSON.stringify(dataToSave));
    } catch (e) {
      console.warn(`Erro ao salvar progresso de ${faseId}:`, e);
    }
  }, [progresso, key, faseId]);

  // Toggle dia completo
  const toggleDiaCompleto = useCallback((dia) => {
    setProgresso(prev => ({
      ...prev,
      diasCompletos: prev.diasCompletos.includes(dia)
        ? prev.diasCompletos.filter(d => d !== dia)
        : [...prev.diasCompletos, dia]
    }));
  }, []);

  // Registrar sentimento
  const registrarSentimento = useCallback((dia, sentimento) => {
    setProgresso(prev => ({
      ...prev,
      sentimentos: { ...prev.sentimentos, [dia]: sentimento }
    }));
  }, []);

  // Iniciar ciclo
  const iniciarCiclo = useCallback(() => {
    setProgresso(prev => ({
      ...prev,
      dataInicio: new Date().toISOString(),
      diasCompletos: [],
      sentimentos: {}
    }));
  }, []);

  // Finalizar ciclo
  const finalizarCiclo = useCallback(() => {
    setProgresso(prev => ({
      ...prev,
      ciclosCompletados: prev.ciclosCompletados + 1,
      diasCompletos: [],
      sentimentos: {},
      dataInicio: null
    }));
  }, []);

  // Adicionar nota
  const adicionarNota = useCallback((dia, nota) => {
    setProgresso(prev => ({
      ...prev,
      notas: { ...prev.notas, [dia]: nota }
    }));
  }, []);

  // Resetar progresso
  const resetarProgresso = useCallback(() => {
    setProgresso({
      diasCompletos: [],
      sentimentos: {},
      ciclosCompletados: 0,
      dataInicio: null,
      notas: {},
      ultimaAtualizacao: null
    });
  }, []);

  // Calcular porcentagem de progresso
  const progressoPercent = (progresso.diasCompletos.length / 7) * 100;

  // Verificar se dia está completo
  const isDiaCompleto = useCallback((dia) => {
    return progresso.diasCompletos.includes(dia);
  }, [progresso.diasCompletos]);

  // Obter sentimento de um dia
  const getSentimento = useCallback((dia) => {
    return progresso.sentimentos[dia] || null;
  }, [progresso.sentimentos]);

  return {
    // Estados
    progresso,
    diasCompletos: progresso.diasCompletos,
    sentimentos: progresso.sentimentos,
    ciclosCompletados: progresso.ciclosCompletados,
    dataInicio: progresso.dataInicio,
    notas: progresso.notas,
    progressoPercent,
    
    // Ações
    toggleDiaCompleto,
    registrarSentimento,
    iniciarCiclo,
    finalizarCiclo,
    adicionarNota,
    resetarProgresso,
    
    // Helpers
    isDiaCompleto,
    getSentimento
  };
}

/**
 * Hook para gerenciar progresso global de todas as fases
 */
export function useMetodo4RGlobalProgress() {
  const desinflamar = useMetodo4RProgress('desinflamar', 'fluxo4d_progresso_fase1');
  const acelerar = useMetodo4RProgress('acelerar', 'fluxo4d_progresso_acelerar');
  const reequilibrar = useMetodo4RProgress('reequilibrar', 'fluxo4d_progresso_reequilibrar');
  const sustentar = useMetodo4RProgress('sustentar', 'fluxo4d_progresso_sustentar');

  // Progresso total
  const totalDiasCompletos = 
    desinflamar.diasCompletos.length +
    acelerar.diasCompletos.length +
    reequilibrar.diasCompletos.length +
    sustentar.diasCompletos.length;

  const progressoTotalPercent = (totalDiasCompletos / 28) * 100;

  return {
    fases: {
      desinflamar,
      acelerar,
      reequilibrar,
      sustentar
    },
    totalDiasCompletos,
    progressoTotalPercent,
    
    // Helper para obter progresso de fase específica
    getFaseProgress: (faseId) => {
      const map = { desinflamar, acelerar, reequilibrar, sustentar };
      return map[faseId] || null;
    }
  };
}

export default useMetodo4RProgress;
