/**
 * PALETA OFICIAL ELEVARE | MÉTODO 4R
 * Design System Premium - Cores Institucionais e do Método
 */

// ============ BASE INSTITUCIONAL ============
export const ELEVARE_COLORS = {
  // Verde Sálvia (Autoridade, Premium)
  verde: {
    primary: '#6B8F4E',
    salvia: '#7C9A6D',
    light: '#E8F1E0',
    subtle: '#F0F5EC'
  },

  // Roxo Institucional (Transformação Feminina)
  roxo: {
    primary: '#3F3563',
    light: '#4B4175',
    accent: '#8E6BBF',
    soft: '#BCA7D8',
    subtle: '#F1ECF8'
  },

  // Fundos e Neutros
  fundo: {
    primary: '#F4F1EC',     // Off White Estruturado
    card: '#E8E2D9',        // Bege Metodológico
    white: '#FFFFFF',
    subtle: '#FAF8F5'
  },

  // Textos
  texto: {
    primary: '#2F2F2F',     // Cinza Profundo
    secondary: '#6E6E6E',   // Cinza Estruturado
    muted: '#8B8B8B',
    light: '#A5A5A5'
  },

  // Bordas e Sombras
  border: {
    light: '#E8E2D9',
    medium: '#D4CEC5',
    focus: '#BCA7D8'
  }
};

// ============ CORES DO MÉTODO 4R ============
export const METODO_4R_COLORS = {
  // Semana 1 - Desinflamar (Azul - Segurança Fisiológica)
  desinflamar: {
    primary: '#4F8CC9',
    hover: '#3E78B2',
    light: '#E8F1FA',
    gradient: 'linear-gradient(135deg, #4F8CC9 0%, #3E78B2 100%)'
  },

  // Semanas 7–9 - Fortalecer (Coral/Rosa - Energia Controlada)
  fortalecer: {
    primary: '#E87A7A',
    hover: '#D86565',
    light: '#FDEAEA',
    gradient: 'linear-gradient(135deg, #E87A7A 0%, #D86565 100%)'
  },

  // Alias legado: não usar como nomenclatura pública.
  acelerar: {
    primary: '#E87A7A',
    hover: '#D86565',
    light: '#FDEAEA',
    gradient: 'linear-gradient(135deg, #E87A7A 0%, #D86565 100%)'
  },

  // Semanas 4–6 - Reequilibrar (Roxo - Consciência, Mente)
  reequilibrar: {
    primary: '#8E6BBF',
    hover: '#7A58A8',
    light: '#F1ECF8',
    gradient: 'linear-gradient(135deg, #8E6BBF 0%, #7A58A8 100%)'
  },

  // Semanas 10–12 - Sustentar (Dourado - Maturidade, Estabilidade)
  sustentar: {
    primary: '#E4B64C',
    hover: '#D5A73E',
    light: '#FBF4DE',
    gradient: 'linear-gradient(135deg, #E4B64C 0%, #D5A73E 100%)'
  }
};

// ============ ESTILOS BASE PREMIUM ============
export const ELEVARE_STYLES = {
  // Tipografia
  fonts: {
    heading: "'Playfair Display', Georgia, serif",
    body: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  },

  // Sombras
  shadows: {
    soft: '0 2px 8px rgba(63, 53, 99, 0.06)',
    card: '0 4px 16px rgba(63, 53, 99, 0.08)',
    hover: '0 8px 24px rgba(63, 53, 99, 0.12)',
    button: '0 2px 6px rgba(63, 53, 99, 0.15)',
    jornada: '0 8px 24px rgba(79, 94, 120, 0.2)'
  },

  // Bordas
  radius: {
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    pill: '50px'
  },

  // Transições
  transitions: {
    fast: '0.15s ease',
    normal: '0.25s ease',
    smooth: '0.3s cubic-bezier(0.4, 0, 0.2, 1)'
  },

  // Cor Sua Jornada
  jornada: {
    primary: '#4F5E78',
    dark: '#3D4A5E',
    gradient: 'linear-gradient(135deg, #4F5E78 0%, #3D4A5E 100%)'
  }
};

// ============ COMPONENTES PRESET ============
export const getPhaseColors = (phase) => {
  const colors = {
    1: METODO_4R_COLORS.desinflamar,
    2: METODO_4R_COLORS.reequilibrar,
    3: METODO_4R_COLORS.fortalecer,
    4: METODO_4R_COLORS.sustentar
  };
  return colors[phase] || colors[1];
};

export const getPhaseName = (phase) => {
  const names = {
    1: 'Desinflamar',
    2: 'Reequilibrar',
    3: 'Fortalecer',
    4: 'Sustentar'
  };
  return names[phase] || names[1];
};
