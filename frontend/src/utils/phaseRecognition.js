// Read-only milestones: all three original weeks must be complete.
export const PHASES = [
  { name: 'Desinflamar', description: 'Preparar o corpo: sono, intestino e estresse.', recognition: 'Você concluiu a etapa dedicada aos sinais do seu corpo.' },
  { name: 'Reequilibrar', description: 'Entender fome, energia e escolhas.', recognition: 'Você concluiu a etapa de reflexão sobre suas escolhas alimentares.' },
  { name: 'Fortalecer', description: 'Construir força e uma relação melhor consigo.', recognition: 'Você concluiu a etapa dedicada ao movimento, aos hábitos e às relações de apoio.' },
  { name: 'Sustentar', description: 'Fazer caber na vida real.', recognition: 'Você concluiu a etapa dedicada à autonomia, à adaptação e à continuidade.' },
];
export function phaseRecognition(completedWeeks = []) {
  const done = new Set(Array.isArray(completedWeeks) ? completedWeeks.filter(w => Number.isInteger(w) && w >= 1 && w <= 12) : []);
  const phases = PHASES.map((phase, index) => {
    const firstWeek = index * 3 + 1;
    const completed = [firstWeek, firstWeek + 1, firstWeek + 2].filter(week => done.has(week)).length;
    return { ...phase, firstWeek, lastWeek: firstWeek + 2, completed, complete: completed === 3 };
  });
  return { phases, completedCount: phases.filter(phase => phase.complete).length, journeyComplete: phases.every(phase => phase.complete) };
}
