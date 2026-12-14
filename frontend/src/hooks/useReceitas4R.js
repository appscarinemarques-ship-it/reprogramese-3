/**
 * Hook para buscar receitas do Método 4R via API
 * Centraliza chamadas à API e gerencia cache
 */
import { useState, useEffect, useCallback } from 'react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Cache simples em memória
const receitasCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

/**
 * Hook para buscar receitas por fase do Método 4R
 * @param {string} fase - Fase da API (reorganizar, reduzir, restaurar, reequilibrar)
 * @param {Object} options - Opções de filtro
 */
export function useReceitas4R(fase, options = {}) {
  const [receitas, setReceitas] = useState([]);
  const [cardapio, setCardapio] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { tipoRefeicao, autoLoad = true } = options;

  // Buscar receitas por fase
  const fetchReceitas = useCallback(async () => {
    if (!fase) return;
    
    const cacheKey = `receitas_${fase}_${tipoRefeicao || 'all'}`;
    const cached = receitasCache.get(cacheKey);
    
    // Verificar cache
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      setReceitas(cached.data);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let url = `${API_URL}/api/receitas/por-fase/${fase}`;
      if (tipoRefeicao) {
        url += `?tipo_refeicao=${tipoRefeicao}`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Erro ao carregar receitas');
      }

      const data = await response.json();
      
      // Atualizar cache
      receitasCache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      setReceitas(data);
    } catch (err) {
      console.error('Erro ao buscar receitas:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fase, tipoRefeicao]);

  // Buscar cardápio organizado por tipo de refeição
  const fetchCardapio = useCallback(async () => {
    if (!fase) return;

    const cacheKey = `cardapio_${fase}`;
    const cached = receitasCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      setCardapio(cached.data);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/receitas/cardapio-fase/${fase}`);
      if (!response.ok) {
        throw new Error('Erro ao carregar cardápio');
      }

      const data = await response.json();
      
      receitasCache.set(cacheKey, {
        data: data.cardapio,
        timestamp: Date.now()
      });

      setCardapio(data.cardapio);
    } catch (err) {
      console.error('Erro ao buscar cardápio:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fase]);

  // Auto-load
  useEffect(() => {
    if (autoLoad && fase) {
      fetchCardapio();
    }
  }, [autoLoad, fase, fetchCardapio]);

  // Limpar cache
  const clearCache = useCallback(() => {
    receitasCache.clear();
  }, []);

  // Buscar receita por ID
  const getReceitaById = useCallback(async (receitaId) => {
    try {
      const response = await fetch(`${API_URL}/api/receitas/${receitaId}`);
      if (!response.ok) {
        throw new Error('Receita não encontrada');
      }
      return await response.json();
    } catch (err) {
      console.error('Erro ao buscar receita:', err);
      return null;
    }
  }, []);

  // Filtrar receitas por tipo de refeição
  const getReceitasPorTipo = useCallback((tipo) => {
    return cardapio[tipo] || [];
  }, [cardapio]);

  return {
    // Estados
    receitas,
    cardapio,
    loading,
    error,
    
    // Ações
    fetchReceitas,
    fetchCardapio,
    clearCache,
    getReceitaById,
    
    // Helpers
    getReceitasPorTipo,
    
    // Receitas por tipo (atalhos)
    receitasCafe: cardapio.cafe || [],
    receitasAlmoco: cardapio.almoco || [],
    receitasLanche: cardapio.lanche || [],
    receitasJantar: cardapio.jantar || []
  };
}

/**
 * Hook para buscar todas as receitas (sem filtro de fase)
 */
export function useTodasReceitas(options = {}) {
  const [receitas, setReceitas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { categoria, objetivo, busca, limit = 100 } = options;

  const fetchReceitas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (categoria) params.append('categoria', categoria);
      if (objetivo) params.append('objetivo', objetivo);
      if (busca) params.append('busca', busca);
      params.append('limit', limit.toString());

      const url = `${API_URL}/api/receitas?${params.toString()}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Erro ao carregar receitas');
      }

      const data = await response.json();
      setReceitas(data);
    } catch (err) {
      console.error('Erro ao buscar receitas:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [categoria, objetivo, busca, limit]);

  useEffect(() => {
    fetchReceitas();
  }, [fetchReceitas]);

  return {
    receitas,
    loading,
    error,
    refetch: fetchReceitas
  };
}

export default useReceitas4R;
