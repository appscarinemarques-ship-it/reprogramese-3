import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Calendar, Flame, Zap, Apple, Droplet } from 'lucide-react';

/**
 * Componente de Gráfico de Evolução Nutricional
 * Mostra tendência semanal de macros e calorias
 */
const NutritionChart = ({ scanHistory = [] }) => {
  // Processar dados para o gráfico (últimos 7 dias)
  const chartData = useMemo(() => {
    const today = new Date();
    const days = [];

    // Criar array dos últimos 7 dias
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      days.push({
        date: dateStr,
        dayName: date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
        dayNum: date.getDate(),
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        meals: 0
      });
    }

    // Agregar dados do histórico por dia
    scanHistory.forEach(scan => {
      const scanDate = new Date(scan.date).toISOString().split('T')[0];
      const dayIndex = days.findIndex(d => d.date === scanDate);

      if (dayIndex !== -1 && scan.result) {
        days[dayIndex].calories += scan.result.calories || 0;
        days[dayIndex].protein += scan.result.protein || 0;
        days[dayIndex].carbs += scan.result.carbs || 0;
        days[dayIndex].fat += scan.result.fat || 0;
        days[dayIndex].meals += 1;
      }
    });

    return days;
  }, [scanHistory]);

  // Calcular estatísticas da semana
  const weekStats = useMemo(() => {
    const totals = chartData.reduce((acc, day) => ({
      calories: acc.calories + day.calories,
      protein: acc.protein + day.protein,
      carbs: acc.carbs + day.carbs,
      fat: acc.fat + day.fat,
      meals: acc.meals + day.meals
    }), { calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 });

    const daysWithData = chartData.filter(d => d.meals > 0).length;
    const avgCalories = daysWithData > 0 ? Math.round(totals.calories / daysWithData) : 0;

    // Calcular tendência (comparar primeira metade com segunda metade)
    const firstHalf = chartData.slice(0, 3).reduce((sum, d) => sum + d.calories, 0);
    const secondHalf = chartData.slice(4).reduce((sum, d) => sum + d.calories, 0);
    const trend = secondHalf > firstHalf ? 'up' : secondHalf < firstHalf ? 'down' : 'stable';

    return { ...totals, avgCalories, daysWithData, trend };
  }, [chartData]);

  // Tooltip customizado
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0]?.payload;
    if (!data) return null;

    return (
      <div style={{
        background: 'white',
        padding: '0.75rem',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        border: '1px solid #DED4ED',
        minWidth: '140px'
      }}>
        <p style={{ fontWeight: 600, color: '#5C3B87', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
          {data.dayName}, {data.dayNum}
        </p>
        {data.meals > 0 ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
              <Flame size={12} color="#6F3AA0" />
              <span style={{ fontSize: '0.75rem', color: '#5D5870' }}>{data.calories} kcal</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
              <Zap size={12} color="#6A3A9F" />
              <span style={{ fontSize: '0.75rem', color: '#5D5870' }}>{data.protein}g proteína</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
              <Apple size={12} color="#7C3FB0" />
              <span style={{ fontSize: '0.75rem', color: '#5D5870' }}>{data.carbs}g carbs</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Droplet size={12} color="#5A9E8C" />
              <span style={{ fontSize: '0.75rem', color: '#5D5870' }}>{data.fat}g gordura</span>
            </div>
            <p style={{ fontSize: '0.7rem', color: '#81788F', marginTop: '0.4rem' }}>
              {data.meals} refeição(ões)
            </p>
          </>
        ) : (
          <p style={{ fontSize: '0.75rem', color: '#81788F' }}>Sem registros</p>
        )}
      </div>
    );
  };

  const TrendIcon = weekStats.trend === 'up' ? TrendingUp : weekStats.trend === 'down' ? TrendingDown : Minus;
  const trendColor = weekStats.trend === 'up' ? '#5A9E8C' : weekStats.trend === 'down' ? '#6A3A9F' : '#5D5870';

  return (
    <div style={{ background: 'white', borderRadius: '16px', padding: '1rem', marginBottom: '1rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Calendar size={18} color="#6F3AA0" />
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: '#5C3B87' }}>
            Evolução Semanal
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <TrendIcon size={16} color={trendColor} />
          <span style={{ fontSize: '0.75rem', color: trendColor, fontWeight: 500 }}>
            {weekStats.trend === 'up' ? 'Aumentando' : weekStats.trend === 'down' ? 'Diminuindo' : 'Estável'}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '0.5rem',
        marginBottom: '1rem'
      }}>
        <div style={{
          background: '#F0E9F8',
          padding: '0.6rem',
          borderRadius: '10px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '1.1rem', fontWeight: 700, color: '#6F3AA0', margin: 0 }}>
            {weekStats.avgCalories}
          </p>
          <p style={{ fontSize: '0.65rem', color: '#5C3B87', margin: 0 }}>kcal/dia (média)</p>
        </div>
        <div style={{
          background: '#F0E9F8',
          padding: '0.6rem',
          borderRadius: '10px',
          textAlign: 'center'
        }}>
          <p style={{ fontSize: '1.1rem', fontWeight: 700, color: '#7C3FB0', margin: 0 }}>
            {weekStats.meals}
          </p>
          <p style={{ fontSize: '0.65rem', color: '#5C3B87', margin: 0 }}>refeições na semana</p>
        </div>
      </div>

      {/* Gráfico de Área - Calorias */}
      {weekStats.meals > 0 ? (
        <>
          <p style={{ fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Calorias por dia
          </p>
          <div style={{ height: '120px', marginBottom: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6F3AA0" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6F3AA0" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="dayName"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#5D5870' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#5D5870' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="calories"
                  stroke="#6F3AA0"
                  strokeWidth={2}
                  fill="url(#colorCalories)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfico de Barras - Macros */}
          <p style={{ fontSize: '0.7rem', color: '#5D5870', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Macronutrientes por dia
          </p>
          <div style={{ height: '100px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="dayName"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#5D5870' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#5D5870' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="protein" fill="#6A3A9F" radius={[2, 2, 0, 0]} name="Proteína" />
                <Bar dataKey="carbs" fill="#7C3FB0" radius={[2, 2, 0, 0]} name="Carbs" />
                <Bar dataKey="fat" fill="#5A9E8C" radius={[2, 2, 0, 0]} name="Gordura" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legenda */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '0.5rem' }}>
            {[
              { color: '#6A3A9F', label: 'Proteína' },
              { color: '#7C3FB0', label: 'Carbs' },
              { color: '#5A9E8C', label: 'Gordura' }
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: item.color }} />
                <span style={{ fontSize: '0.65rem', color: '#5D5870' }}>{item.label}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div style={{
          textAlign: 'center',
          padding: '2rem 1rem',
          background: '#FBFAFD',
          borderRadius: '12px'
        }}>
          <Calendar size={32} color="#E9E2F2" style={{ marginBottom: '0.5rem' }} />
          <p style={{ color: '#5D5870', fontSize: '0.85rem', margin: 0, marginBottom: '0.25rem' }}>
            Sem dados esta semana
          </p>
          <p style={{ color: '#81788F', fontSize: '0.75rem', margin: 0 }}>
            Escaneie suas refeições para ver a evolução
          </p>
        </div>
      )}
    </div>
  );
};

export default NutritionChart;
