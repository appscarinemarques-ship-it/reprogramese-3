// Read-only projection of the existing dated progress rows. No new storage,
// scores, clinical conclusions or free-text extraction.
const groups = [
  {id:'rest',title:'Sono e humor',fields:['sleep','mood']},
  {id:'digestion',title:'Conforto digestivo',fields:['digestion','bloating']},
  {id:'energy',title:'Energia e disposição',fields:['energy','lunchEnergy']},
  {id:'food',title:'Percepções na alimentação',fields:['hunger','satisfaction','sweetUrge']},
  {id:'stress',title:'Estresse e emoções',fields:['stress','emotionalUrge']},
  {id:'movement',title:'Movimento e autonomia',fields:['movementChoice','movementEffort']},
  {id:'restart',title:'Retomada e adaptação',fields:['restartDifficulty','restartFit']},
];
const categories = {
  movementChoice: ['Caminhar','Dançar','Pedalar','Nadar','Treino de força','Mobilidade','Esporte','Brincar ou me movimentar com outras pessoas','Outro movimento'],
  movementEffort: ['Confortável','Desafiador, mas possível','Excessivo para hoje'],
};
const validValue = (key,value) => categories[key] ? categories[key].includes(value) :
  Number.isFinite(value) && (key==='sleep' ? value>=0 && value<=24 : Number.isInteger(value) && value>=1 && value<=5);
export function progressHighlights(rows) {
  const ordered = [...rows].filter(row => typeof row?.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date)).sort((a,b)=>a.date.localeCompare(b.date));
  return groups.flatMap(({id,title,fields}) => {
    const observations = fields.flatMap(key => {
      const dated = new Map();
      for (const row of ordered) if (validValue(key,row[key])) dated.set(row.date,row[key]);
      const points = [...dated].map(([date,value])=>({date,value}));
      if (!points.length) return [];
      return [{key,kind:categories[key]?'category':'number',latest:points.at(-1),first:points[0],count:points.length}];
    });
    return observations.length ? [{id,title,observations}] : [];
  });
}
