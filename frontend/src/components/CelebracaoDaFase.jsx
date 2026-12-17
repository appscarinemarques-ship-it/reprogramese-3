import React, { useEffect, useState } from 'react';
import { accountStorage } from '@/utils/accountStorage';
import { phaseRecognition } from '@/utils/phaseRecognition';
import './PersonalizacaoJornada.css';

const messages = {
  3: 'Você concluiu a primeira fase e experimentou novas formas de cuidar da sua rotina.',
  6: 'Você chegou à metade da jornada! Leve adiante as escolhas que funcionaram para você.',
  9: 'Você abriu espaço para força e movimento na sua rotina.',
  12: 'Você concluiu as 12 semanas! Agora é hora de levar suas conquistas para a vida real.',
};

export default function CelebracaoDaFase({ completedWeeks, nome, onContinue, onContinuity }) {
  const [phase, setPhase] = useState(null);
  const phases = phaseRecognition(completedWeeks).phases;
  const pendingPhase = phases.findIndex(item => !item.complete);
  const last = (pendingPhase < 0 ? phases.at(-1) : phases[pendingPhase - 1])?.lastWeek;
  useEffect(() => {
    if (!last) return;
    try {
      const key = 'ultima_fase_celebrada_v1';
      if (Number(accountStorage.getItem(key) || 0) >= last) return;
      accountStorage.setItem(key, String(last));
      setPhase(last);
    } catch {
      // Avoid replaying an animation repeatedly when persistence is unavailable.
    }
  }, [last]);

  if (!phase) return null;
  const name = phaseRecognition(completedWeeks).phases.find(item => item.lastWeek === phase)?.name;
  const open = phase === 12 ? onContinuity : onContinue;

  return <aside className="rp-phase-celebration" data-testid="celebracao-fase">
    <div className="rp-phase-confetti" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
        '--left': `${(i * 17) % 100}%`, '--delay': `${i * 31}ms`, '--spin': `${140 + i * 31}deg`,
      }} />)}
    </div>
    <div role="status">
      <h2>Parabéns{nome ? `, ${nome.split(' ')[0]}` : ''}!</h2>
      <strong>{name} · Fase concluída</strong>
      <p>{messages[phase]}</p>
    </div>
    <button type="button" className="j12-outline-action" onClick={() => {
      setPhase(null);
      open?.();
    }}>{phase === 12 && onContinuity ? 'Ver meu plano de continuidade' : 'Continuar'}</button>
  </aside>;
}
