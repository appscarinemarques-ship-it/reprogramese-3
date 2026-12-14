// ============== CONSTANTES PARA FILTROS DE RECEITAS ==============
import { Target, Zap, Moon, Leaf, Flame, TrendingUp, Droplets, Thermometer } from 'lucide-react';

// FILTRO 1 - Objetivo Metabólico (conecta com o Método 4R e Sinais metabólicos)
export const OBJETIVOS_METABOLICOS = [
  { id: 'all', name: 'Todos', icon: Target, description: 'Todas as receitas disponíveis' },
  { id: 'desinchar', name: 'Leveza', icon: Droplets, description: 'Receitas com vegetais, frutas ou hidratação.' },
  { id: 'inchaço', name: 'Inchaço', icon: Thermometer, description: 'Receitas associadas a ingredientes leves e variados.' },
  { id: 'inflamação', name: 'Inflamação', icon: Leaf, description: 'Receitas com vegetais, ervas, azeite ou ômega-3.' },
  { id: 'abdômen', name: 'Composição', icon: Flame, description: 'Receitas com menor densidade energética ou mais proteína.' },
  { id: 'energia', name: 'Energia', icon: Zap, description: 'Receitas com proteína, carboidrato ou gorduras para a rotina.' },
  { id: 'sono', name: 'Sono', icon: Moon, description: 'Receitas e bebidas tradicionalmente usadas no período noturno.' },
  { id: 'equilibrio', name: 'Equilíbrio', icon: TrendingUp, description: 'Receitas variadas para uma alimentação consistente.' }
];

// FILTRO 2 - Tipo de Preparação (incluindo Protocolos)
export const TIPOS_PREPARO = [
  { id: 'all', name: 'Todos' },
  { id: 'refeicoes', name: 'Refeições Principais' },
  { id: 'lanches', name: 'Lanches' },
  { id: 'bebidas', name: 'Bebidas' },
  { id: 'chá', name: 'Chás e Infusões' },
  { id: 'doces', name: 'Doces Inteligentes' },
  { id: 'low-carb', name: 'Low Carb' },
  { id: 'sem-glúten', name: 'Sem Glúten' },
  { id: 'sem-açúcar', name: 'Sem Açúcar' }
];

// Protocolos Especiais (mantido para compatibilidade)
export const PROTOCOLOS = [
  { id: 'low-carb', name: 'Low Carb' },
  { id: 'sem-glúten', name: 'Sem Glúten' },
  { id: 'sem-açúcar', name: 'Sem Açúcar' }
];

// Manter CATEGORIAS antigas para compatibilidade com receitas existentes
export const CATEGORIAS = [
  { id: 'all', name: 'Todas' },
  { id: 'bebidas', name: 'Bebidas e Sucos' },
  { id: 'lanches', name: 'Lanches Rápidos' },
  { id: 'lanche', name: 'Lanches' },
  { id: 'saladas', name: 'Saladas' },
  { id: 'sopas', name: 'Sopas e Caldos' },
  { id: 'sopa', name: 'Sopas' },
  { id: 'sobremesas', name: 'Sobremesas' },
  { id: 'doce', name: 'Doces' },
  { id: 'chá', name: 'Chás' },
  { id: 'refeições', name: 'Refeições' },
  { id: 'low-carb', name: 'Low Carb' },
  { id: 'sem-glúten', name: 'Sem Glúten' },
  { id: 'sem-açúcar', name: 'Sem Açúcar' },
  { id: 'detox', name: 'Detox' }
];

// Manter OBJETIVOS antigos para compatibilidade
export const OBJETIVOS = [
  { id: 'all', name: 'Todos', icon: Target, description: 'Todas as receitas disponíveis' },
  { id: 'energia', name: 'Mais Energia', icon: Zap, description: 'Receitas que combatem a fadiga e aumentam sua disposição durante o dia.' },
  { id: 'sono', name: 'Sono Tranquilo', icon: Moon, description: 'Alimentos que promovem noites de sono reparador e relaxamento.' },
  { id: 'inflamação', name: 'Equilíbrio Natural', icon: Leaf, description: 'Ingredientes ricos em fitoestrógenos e anti-inflamatórios naturais.' },
  { id: 'abdômen', name: 'Bem-estar Completo', icon: Flame, description: 'Cuide do corpo e da mente com uma alimentação consciente e saborosa.' }
];

export const SINTOMAS = [
  { id: 'desinchar', name: 'Desinchar / Retenção' },
  { id: 'inchaço', name: 'Inchaço / Desconfortos e Inchaço' },
  { id: 'ondas-de-calor', name: 'Desconfortos e Inchaço' },
  { id: 'insônia', name: 'Insônia' },
  { id: 'fadiga', name: 'Fadiga' },
  { id: 'ganho-de-peso', name: 'Ganho de Peso' },
  { id: 'dores-articulares', name: 'Dores Articulares' },
  { id: 'ansiedade', name: 'Ansiedade' },
  { id: 'inchaço', name: 'Inchaço' },
  { id: 'constipação', name: 'Constipação' },
  { id: 'compulsão-por-doces', name: 'Compulsão por Doces' }
];

export const DIAS_SEMANA = [
  { id: 'dom', nome: 'Domingo', abrev: 'Dom' },
  { id: 'seg', nome: 'Segunda', abrev: 'Seg' },
  { id: 'ter', nome: 'Terça', abrev: 'Ter' },
  { id: 'qua', nome: 'Quarta', abrev: 'Qua' },
  { id: 'qui', nome: 'Quinta', abrev: 'Qui' },
  { id: 'sex', nome: 'Sexta', abrev: 'Sex' },
  { id: 'sab', nome: 'Sábado', abrev: 'Sáb' }
];

export const REFEICOES = [
  { id: 'cafe', nome: 'Café da Manhã', icone: '☀️' },
  { id: 'almoco', nome: 'Almoço', icone: '🍽️' },
  { id: 'lanche', nome: 'Lanche', icone: '🥤' },
  { id: 'jantar', nome: 'Jantar', icone: '🌙' }
];
