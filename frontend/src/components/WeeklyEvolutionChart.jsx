import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * Componente de Gráfico de Evolução Semanal
 * Mostra a evolução dos sintomas da última semana com dados reais
 */
const WeeklyEvolutionChart = ({ symptomHistory = [] }) => {
  // Labels para os sintomas - ordem correta
  const symptomConfig = {
    inchaco: { name: 'Inchaço', color: '#7C3FB0', goodDirection: 'down', icon: '💧' },
    sono: { name: 'Sono', color: '#8E6BBF', goodDirection: 'up', icon: '😴' },
    energia: { name: 'Energia', color: '#6F3AA0', goodDirection: 'up', icon: '⚡' },
    clareza: { name: 'Clareza', color: '#6F3AA0', goodDirection: 'up', icon: '🧠' },
    humor: { name: 'Humor', color: '#5A9E8C', goodDirection: 'up', icon: '🎭' },
  };

  // Ordem dos sintomas conforme solicitado
  const symptomOrder = ['inchaco', 'sono', 'energia', 'clareza', 'humor'];

  // Processar dados para o gráfico (últimos 7 dias)
  const chartData = useMemo(() => {
    const today = new Date();
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      days.push({
        date: dateStr,
        hasData: false,
        inchaco: null,
        sono: null,
        energia: null,
        clareza: null,
        humor: null,
        score: null,
      });
    }

    symptomHistory.forEach((entry) => {
      const entryDate = entry.date;
      const dayIndex = days.findIndex((d) => d.date === entryDate);

      if (dayIndex !== -1) {
        days[dayIndex].hasData = true;
        days[dayIndex].inchaco = entry.inchaco || 0;
        days[dayIndex].sono = entry.sono || 0;
        days[dayIndex].energia = entry.energia || 0;
        days[dayIndex].clareza = entry.clareza || 0;
        days[dayIndex].humor = entry.humor || 0;

        const adjustedInchaco = 6 - (entry.inchaco || 0);
        days[dayIndex].score = Math.round(
          ((entry.sono || 0) + (entry.energia || 0) + (entry.clareza || 0) + (entry.humor || 0) + adjustedInchaco) / 5 * 20
        );
      }
    });

    return days;
  }, [symptomHistory]);

  // Calcular estatísticas da semana
  const weekStats = useMemo(() => {
    const daysWithData = chartData.filter((d) => d.hasData);
    const totalDays = daysWithData.length;

    if (totalDays === 0) {
      return { avgScore: 0, trend: 'stable', daysRecorded: 0, completionRate: 0 };
    }

    const avgScore = Math.round(
      daysWithData.reduce((sum, d) => sum + (d.score || 0), 0) / totalDays
    );

    const firstHalf = daysWithData.slice(0, Math.ceil(totalDays / 2));
    const secondHalf = daysWithData.slice(Math.floor(totalDays / 2));

    const firstAvg = firstHalf.length > 0
      ? firstHalf.reduce((sum, d) => sum + (d.score || 0), 0) / firstHalf.length
      : 0;
    const secondAvg = secondHalf.length > 0
      ? secondHalf.reduce((sum, d) => sum + (d.score || 0), 0) / secondHalf.length
      : 0;

    const trend = secondAvg > firstAvg + 5 ? 'up' : secondAvg < firstAvg - 5 ? 'down' : 'stable';

    return {
      avgScore,
      trend,
      daysRecorded: totalDays,
      completionRate: Math.round((totalDays / 7) * 100),
    };
  }, [chartData]);

  // Calcular tendência por sintoma
  const symptomTrends = useMemo(() => {
    const daysWithData = chartData.filter((d) => d.hasData);
    const totalDays = daysWithData.length;
    const trends = {};

    symptomOrder.forEach((key) => {
      if (totalDays < 2) {
        trends[key] = { trend: 'stable', arrow: '-' };
        return;
      }

      const firstHalf = daysWithData.slice(0, Math.ceil(totalDays / 2));
      const secondHalf = daysWithData.slice(Math.floor(totalDays / 2));

      const firstAvg = firstHalf.reduce((sum, d) => sum + (d[key] || 0), 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((sum, d) => sum + (d[key] || 0), 0) / secondHalf.length;

      const config = symptomConfig[key];
      const isImproving = config.goodDirection === 'up'
        ? secondAvg > firstAvg + 0.3
        : secondAvg < firstAvg - 0.3;
      const isWorsening = config.goodDirection === 'up'
        ? secondAvg < firstAvg - 0.3
        : secondAvg > firstAvg + 0.3;

      if (isImproving) {
        trends[key] = {
          trend: 'up',
          arrow: config.goodDirection === 'up' ? '↑' : '↓',
          color: '#5A9E8C'
        };
      } else if (isWorsening) {
        trends[key] = {
          trend: 'down',
          arrow: config.goodDirection === 'up' ? '↓' : '↑',
          color: '#6A3A9F'
        };
      } else {
        trends[key] = { trend: 'stable', arrow: '→', color: '#6F3AA0' };
      }
    });

    return trends;
  }, [chartData]);

  // Trend icon e cor
  const TrendIcon = weekStats.trend === 'up' ? TrendingUp : weekStats.trend === 'down' ? TrendingDown : Minus;
  const trendColor = weekStats.trend === 'up' ? '#5A9E8C' : weekStats.trend === 'down' ? '#6A3A9F' : '#6F3AA0';

  return (
    <div
      style={{
        background: 'white',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        border: '1px solid #DED4ED',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h3
          style={{
            fontSize: '1.25rem',
            fontWeight: 600,
            color: '#5C3B87',
            fontFamily: "'Playfair Display', serif",
            margin: 0,
          }}
        >
          Evolução Semanal
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <TrendIcon size={18} color={trendColor} />
          <span style={{ fontSize: '0.8rem', color: trendColor, fontWeight: 600 }}>
            {weekStats.trend === 'up' ? 'Melhorando' : weekStats.trend === 'down' ? 'Atenção' : 'Estável'}
          </span>
        </div>
      </div>

      {/* DESTAQUE PRINCIPAL - Sintomas com setas */}
      <div
        style={{
          background: '#FAF9F6',
          borderRadius: '12px',
          padding: '1.25rem',
          marginBottom: '1rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          {symptomOrder.map((key) => {
            const config = symptomConfig[key];
            const trend = symptomTrends[key];

            return (
              <div key={key} style={{ textAlign: 'center', minWidth: '70px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '1rem' }}>{config.icon}</span>
                  <span style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: trend.color
                  }}>
                    {trend.arrow}
                  </span>
                </div>
                <span style={{ fontSize: '0.8rem', color: '#374151', fontWeight: 500 }}>
                  {config.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* MENOS DESTAQUE - Stats compactos (50% menos) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '2rem',
          opacity: 0.5,
          padding: '0.5rem 0',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#5D5870' }}>{weekStats.avgScore}%</span>
          <p style={{ fontSize: '0.6rem', color: '#81788F', margin: 0 }}>Score Médio</p>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#5D5870' }}>{weekStats.daysRecorded}/7</span>
          <p style={{ fontSize: '0.6rem', color: '#81788F', margin: 0 }}>Dias Registrados</p>
        </div>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#5D5870' }}>{weekStats.completionRate}%</span>
          <p style={{ fontSize: '0.6rem', color: '#81788F', margin: 0 }}>Consistência</p>
        </div>
      </div>

      {/* Mensagem quando não há dados */}
      {weekStats.daysRecorded === 0 && (
        <div style={{ textAlign: 'center', padding: '1rem', color: '#81788F' }}>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>Registre seus sintomas para ver a evolução</p>
        </div>
      )}
    </div>
  );
};

export default WeeklyEvolutionChart;
