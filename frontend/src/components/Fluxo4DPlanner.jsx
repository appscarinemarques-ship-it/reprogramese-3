import { accountStorage } from '@/utils/accountStorage';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Droplets,
  Heart,
  Sparkles,
  Trophy,
  Flame,
} from 'lucide-react';

const JOURNEY_WEEKS = {
  1: [
    {
      id: 1,
      titulo: 'Sono e ritmo',
      descricao: 'Observar horários, descanso e regularidade para construir uma base mais favorável.',
      foco: 'Rotina, descanso e regularidade.',
    },
    {
      id: 2,
      titulo: 'Intestino e variedade',
      descricao: 'Ampliar a diversidade dos alimentos e prestar atenção às fibras, à hidratação e ao funcionamento intestinal.',
      foco: 'Diversidade alimentar, fibras e intestino.',
    },
    {
      id: 3,
      titulo: 'Estresse e regulação',
      descricao: 'Reconhecer situações de tensão e experimentar pausas para responder com mais consciência.',
      foco: 'Estresse, emoções e autorregulação.',
    },
  ],
  2: [
    {
      id: 4,
      titulo: 'Glicemia e energia',
      descricao: 'Entender como alimentação e organização das refeições participam da experiência de energia e fome.',
      foco: 'Alimentação, energia e padrões de fome.',
    },
    {
      id: 5,
      titulo: 'Saciedade e fome emocional',
      descricao: 'Investigar diferenças entre fome física, emoções, cansaço e vontades que influenciam as escolhas.',
      foco: 'Fome, saciedade, emoções e comportamento alimentar.',
    },
    {
      id: 6,
      titulo: 'Água, bebidas e doces',
      descricao: 'Observar escolhas que se repetem todos os dias sem transformar alimentos em inimigos.',
      foco: 'Hidratação, bebidas, doces e consciência alimentar.',
    },
  ],
  3: [
    {
      id: 7,
      titulo: 'Músculo e movimento',
      descricao: 'Compreender força, movimento e recuperação, respeitando seu corpo e seu ponto de partida.',
      foco: 'Força, movimento, funcionalidade e recuperação.',
    },
    {
      id: 8,
      titulo: 'Gatilhos, hábitos e autoperdão',
      descricao: 'Identificar padrões automáticos e aprender a retomar o caminho sem transformar um deslize em desistência.',
      foco: 'Comportamento, hábitos, gatilhos e retomada sem culpa.',
    },
    {
      id: 9,
      titulo: 'Imagem corporal, redes e apoio',
      descricao: 'Reconhecer influências externas e valorizar o apoio que fortalece sua relação com o próprio corpo.',
      foco: 'Imagem corporal, comparação, pertencimento e apoio.',
    },
  ],
  4: [
    {
      id: 10,
      titulo: 'Comer fora e imprevistos',
      descricao: 'Praticar escolhas conscientes em restaurantes, encontros, viagens e dias fora do planejado.',
      foco: 'Escolhas reais, flexibilidade e planejamento.',
    },
    {
      id: 11,
      titulo: 'Persistência e retomada',
      descricao: 'Construir estratégias para continuar e recomeçar sem culpa, punição ou compensações extremas.',
      foco: 'Constância, resiliência e recomeços.',
    },
    {
      id: 12,
      titulo: 'Autonomia e identidade',
      descricao: 'Reunir aprendizados e levar o cuidado para a vida, mesmo quando não existe um roteiro pronto.',
      foco: 'Independência, identidade e continuidade.',
    },
  ],
};

const PHASES = [
  {
    id: 1,
    nome: 'Desinflamar',
    resumo: 'Comece cuidando da base.',
    descricao: 'Sono, intestino, alimentação e estresse: observe hábitos que fazem parte da maneira como você se sente e se cuida.',
    desenvolvimento: 'Mais consciência sobre sua rotina e uma base de hábitos para apoiar as próximas etapas.',
    icon: Droplets,
    eyebrow: 'Construir a base',
  },
  {
    id: 2,
    nome: 'Reequilibrar',
    resumo: 'Aprenda a reconhecer os sinais do seu corpo.',
    descricao: 'Fome, saciedade, energia, emoções e escolhas alimentares: investigue o que influencia sua relação com a comida.',
    desenvolvimento: 'Mais percepção sobre os sinais do corpo e sobre os fatores que influenciam suas escolhas.',
    icon: Heart,
    eyebrow: 'Reconhecer os sinais',
  },
  {
    id: 3,
    nome: 'Fortalecer',
    resumo: 'Fortaleça o corpo e a confiança nas suas escolhas.',
    descricao: 'Movimento, massa muscular, hábitos, gatilhos e imagem corporal: desenvolva recursos para enfrentar dificuldades sem abandonar o caminho.',
    desenvolvimento: 'Mais ferramentas para fortalecer a relação com o corpo e manter seus compromissos consigo mesma.',
    icon: Flame,
    eyebrow: 'Desenvolver recursos',
  },
  {
    id: 4,
    nome: 'Sustentar',
    resumo: 'Leve o que aprendeu para a vida real.',
    descricao: 'Imprevistos, refeições fora de casa, retomadas e autonomia: pratique suas escolhas sem depender de um cardápio guiado obrigatório.',
    desenvolvimento: 'Um repertório para conduzir suas escolhas com mais independência depois das 12 semanas.',
    icon: Sparkles,
    eyebrow: 'Conquistar autonomia',
  },
];

const PALETTE = {
  background: '#F5F2FA',
  surface: '#ffffff',
  surfaceSoft: '#F0E9F8',
  ink: '#2F2345',
  heading: '#5C3B87',
  muted: '#5D5870',
  purple: '#6F3AA0',
  purpleDark: '#5C3B87',
  line: '#DED4ED',
  green: '#5A9E8C',
  greenSoft: '#E7F5F1',
  amber: '#6F3AA0',
  amberSoft: '#F3EDF9',
};

const firstWeekByPhase = { 1: 1, 2: 4, 3: 7, 4: 10 };

const phaseRange = (phaseId) => {
  const first = firstWeekByPhase[phaseId];
  return `${first}–${first + 2}`;
};

const Fluxo4DPlanner = ({ onOpenWeek, onOpenPerfil }) => {
  const [currentPhase, setCurrentPhase] = useState(() => {
    const saved = Number(accountStorage.getItem('fluxo4d_current_phase'));
    return saved >= 1 && saved <= 4 ? saved : 1;
  });
  const [isIntroExpanded, setIsIntroExpanded] = useState(false);

  useEffect(() => {
    accountStorage.setItem('fluxo4d_current_phase', String(currentPhase));
  }, [currentPhase]);

  const currentPhaseData = useMemo(
    () => PHASES.find((phase) => phase.id === currentPhase) || PHASES[0],
    [currentPhase]
  );
  const PhaseIcon = currentPhaseData.icon;
  const currentWeeks = JOURNEY_WEEKS[currentPhase];

  const abrirSemana = (weekId) => {
    if (typeof onOpenWeek === 'function') onOpenWeek(weekId);
  };

  return (
    <main
      data-testid="fluxo4d-planner"
      style={{
        width: 'min(100% - 24px, 760px)',
        margin: '0 auto',
        padding: '20px 0 48px',
        color: PALETTE.ink,
        fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
      }}
    >
      <header style={{ marginBottom: '1.25rem' }}>
        <p style={{ color: PALETTE.purple, fontWeight: 700, fontSize: '0.78rem', letterSpacing: '0.09em', textTransform: 'uppercase', margin: '0 0 0.45rem' }}>
          ReprogrAme-se · Método 4R
        </p>
        <h1 style={{ color: PALETTE.heading, fontFamily: '"Playfair Display", Georgia, serif', fontSize: 'clamp(2rem, 8vw, 2.65rem)', lineHeight: 1.15, margin: '0 0 0.65rem' }}>
          Sua jornada de transformação
        </h1>
        <p style={{ color: PALETTE.muted, fontSize: '1.04rem', lineHeight: 1.6, margin: 0 }}>
          12 semanas para construir uma nova relação com a comida, o corpo e você mesma.
        </p>
      </header>

      <section style={{ background: PALETTE.surface, border: `1px solid ${PALETTE.line}`, borderRadius: '18px', padding: '20px', boxShadow: '0 10px 28px rgba(54,35,73,.07)', marginBottom: '14px' }} aria-labelledby="journey-intro-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, background: PALETTE.surfaceSoft, color: PALETTE.purple, display: 'grid', placeItems: 'center' }}>
            <Trophy size={20} />
          </div>
          <div>
            <p style={{ color: PALETTE.purple, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', margin: 0 }}>O MÉTODO 4R</p>
            <h2 id="journey-intro-title" style={{ color: PALETTE.heading, fontFamily: '"Playfair Display", Georgia, serif', fontSize: '1.45rem', margin: 0 }}>Quatro fases. Doze semanas.</h2>
          </div>
        </div>
        <p style={{ color: PALETTE.muted, lineHeight: 1.6, margin: 0 }}>
          Mudar a alimentação é apenas uma parte da mudança. A jornada também olha para o sono, os sinais do corpo, as emoções, os hábitos, o movimento e as escolhas do dia a dia.
        </p>
        {isIntroExpanded && (
          <p style={{ color: PALETTE.muted, lineHeight: 1.6, margin: '10px 0 0' }}>
            Cada fase tem um propósito e cada semana acrescenta uma peça. Aos poucos, você desenvolve mais consciência, segurança e autonomia para cuidar de si.
          </p>
        )}
        <button type="button" onClick={() => setIsIntroExpanded((expanded) => !expanded)} style={{ border: 0, background: 'transparent', color: PALETTE.purple, fontWeight: 700, padding: '10px 0 0', cursor: 'pointer' }}>
          {isIntroExpanded ? 'Mostrar menos' : 'Entender como a jornada se conecta'}
        </button>
      </section>

      <section aria-labelledby="phases-title" style={{ marginBottom: '14px' }}>
        <p id="phases-title" style={{ color: PALETTE.muted, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.09em', margin: '0 0 9px', textTransform: 'uppercase' }}>
          Navegue pelo Método 4R
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          {PHASES.map((phase) => {
            const Icon = phase.icon;
            const selected = currentPhase === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                data-testid={`phase-card-${phase.id}`}
                aria-pressed={selected}
                onClick={() => setCurrentPhase(phase.id)}
                style={{
                  textAlign: 'left',
                  background: selected ? PALETTE.purple : PALETTE.surface,
                  color: selected ? '#ffffff' : PALETTE.heading,
                  border: `1px solid ${selected ? PALETTE.purple : PALETTE.line}`,
                  borderRadius: '14px',
                  padding: '14px',
                  minHeight: '132px',
                  cursor: 'pointer',
                  boxShadow: selected ? '0 8px 22px rgba(104,64,138,.2)' : '0 5px 18px rgba(54,35,73,.05)',
                  transition: 'transform .16s ease, box-shadow .16s ease, background .16s ease',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: '0.72rem', letterSpacing: '0.08em', fontWeight: 700, opacity: selected ? 0.85 : 0.7 }}>0{phase.id} · SEMANAS {phaseRange(phase.id)}</span>
                  <Icon size={18} />
                </span>
                <strong style={{ display: 'block', fontFamily: '"Playfair Display", Georgia, serif', fontSize: '1.25rem', lineHeight: 1.15 }}>{phase.nome}</strong>
                <span style={{ display: 'block', fontSize: '0.8rem', lineHeight: 1.4, marginTop: 6, opacity: selected ? 0.88 : 0.72 }}>{phase.eyebrow}.</span>
              </button>
            );
          })}
        </div>
      </section>

      <section style={{ background: `linear-gradient(135deg, ${PALETTE.purple}, ${PALETTE.purpleDark})`, color: '#ffffff', borderRadius: '18px', padding: '21px', boxShadow: '0 10px 28px rgba(54,35,73,.12)', marginBottom: '14px' }} aria-labelledby="selected-phase-title">
        <p style={{ color: '#DCC9F0', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.09em', margin: '0 0 5px', textTransform: 'uppercase' }}>Fase 0{currentPhase} · Semanas {phaseRange(currentPhase)}</p>
        <h2 id="selected-phase-title" style={{ color: '#ffffff', fontFamily: '"Playfair Display", Georgia, serif', fontSize: '1.8rem', margin: '0 0 7px' }}>{currentPhaseData.nome}</h2>
        <p style={{ color: '#F3EDF9', fontSize: '1.02rem', lineHeight: 1.55, margin: '0 0 8px' }}>{currentPhaseData.resumo}</p>
        <p style={{ color: '#F3EDF9', lineHeight: 1.58, margin: 0 }}>{currentPhaseData.descricao}</p>
      </section>

      <section style={{ background: PALETTE.surface, border: `1px solid ${PALETTE.line}`, borderRadius: '18px', padding: '20px', boxShadow: '0 10px 28px rgba(54,35,73,.07)' }} aria-labelledby="phase-weeks-title">
        <div style={{ marginBottom: '14px' }}>
          <h2 id="phase-weeks-title" style={{ color: PALETTE.heading, fontFamily: '"Playfair Display", Georgia, serif', fontSize: '1.45rem', margin: '0 0 7px' }}>Sua trajetória nesta fase</h2>
          <p style={{ color: PALETTE.muted, margin: 0 }}>Três semanas, três peças para desenvolver no seu ritmo.</p>
        </div>

        <div style={{ display: 'grid', gap: '9px' }}>
          {currentWeeks.map((week) => (
            <button
              key={week.id}
              type="button"
              data-testid={`abrir-semana-${week.id}`}
              onClick={() => abrirSemana(week.id)}
              style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%', textAlign: 'left', border: `1px solid ${PALETTE.line}`, background: '#FBFAFD', borderRadius: '14px', padding: '13px 14px', color: PALETTE.heading, cursor: 'pointer' }}
            >
              <span style={{ width: 34, height: 34, borderRadius: '50%', background: PALETTE.surfaceSoft, color: PALETTE.purple, display: 'grid', placeItems: 'center', fontWeight: 700, flex: '0 0 auto' }}>{String(week.id).padStart(2, '0')}</span>
              <span style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ display: 'block', fontSize: '0.98rem', lineHeight: 1.3 }}>{week.titulo}</strong>
                <span style={{ display: 'block', color: PALETTE.muted, fontSize: '0.84rem', lineHeight: 1.45, marginTop: 3 }}>{week.descricao}</span>
                <span style={{ display: 'block', color: PALETTE.purple, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.04em', marginTop: 6, textTransform: 'uppercase' }}>Foco: {week.foco}</span>
              </span>
              <ChevronRight size={20} color={PALETTE.purple} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div style={{ borderLeft: `4px solid ${currentPhase === 4 ? PALETTE.green : PALETTE.purple}`, background: currentPhase === 4 ? PALETTE.greenSoft : PALETTE.surfaceSoft, color: PALETTE.ink, borderRadius: '12px', padding: '12px 14px', marginTop: '16px' }}>
          <strong style={{ display: 'block', color: currentPhase === 4 ? PALETTE.green : PALETTE.heading, marginBottom: 4 }}>{currentPhase === 4 ? 'Autonomia em prática' : 'Ao concluir esta fase'}</strong>
          <span style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>{currentPhase === 4 ? 'Nas Semanas 10–12, a alimentação guiada deixa de ser obrigatória. O foco é aplicar o que você aprendeu em situações reais.' : currentPhaseData.desenvolvimento}</span>
        </div>

        <button type="button" data-testid="explore-phase-btn" onClick={() => abrirSemana(firstWeekByPhase[currentPhase])} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, border: 0, borderRadius: '12px', minHeight: 48, padding: '12px 14px', marginTop: 16, background: `linear-gradient(135deg, ${PALETTE.purple}, ${PALETTE.purpleDark})`, color: '#ffffff', cursor: 'pointer', textAlign: 'left' }}>
          <span>
            <strong style={{ display: 'block' }}>Começar Fase {currentPhase}</strong>
            <span style={{ display: 'block', fontSize: '0.8rem', opacity: 0.9, marginTop: 2 }}>Abrir a Semana {firstWeekByPhase[currentPhase]}</span>
          </span>
          <ChevronRight size={22} />
        </button>
      </section>
    </main>
  );
};

export default Fluxo4DPlanner;
