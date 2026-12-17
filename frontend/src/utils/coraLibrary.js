const picks = {
  "stress": {
    "book": "cerebro-fome",
    "track": "integral",
    "start": 756.4,
    "title": "6. Quando comer oferece alívio",
    "endOnly": false
  },
  "emotionalUrge": {
    "book": "cerebro-fome",
    "track": "a-fome-que-nao-vem-do-estomago",
    "start": 1002.7,
    "title": "5. Quando comer é a maneira mais rápida de se sentir melhor",
    "endOnly": false
  },
  "restartDifficulty": {
    "book": "cerebro-fome",
    "track": "integral",
    "start": 1356.8,
    "title": "13. Autonomia não é ausência de estrutura",
    "endOnly": false
  },
  "movement_consistency": {
    "book": "musculos",
    "track": "integral",
    "start": 1135,
    "title": "8. O estímulo que faz permanecer",
    "endOnly": false
  },
  "maintenance": {
    "book": "peso-invisivel",
    "track": "integral",
    "start": 1390.3,
    "title": "9. Meu plano de continuidade",
    "endOnly": true
  },
  "sono": {
    "book": "cerebro-fome",
    "track": "a-fome-que-nao-vem-do-estomago",
    "start": 1206.0,
    "title": "6. Uma noite mal dormida pode mudar o que você deseja comer",
    "endOnly": false
  },
  "fome": {
    "book": "cerebro-fome",
    "track": "integral",
    "start": 1456.7,
    "title": "14. O mapa das suas fomes",
    "endOnly": false
  },
  "movimento": {
    "book": "musculos",
    "track": "integral",
    "start": 1135,
    "title": "8. O estímulo que faz permanecer",
    "endOnly": false
  },
  "refeicoes": {
    "book": "cerebro-fome",
    "track": "a-fome-que-nao-vem-do-estomago",
    "start": 1413.2,
    "title": "7. Seu ambiente também escolhe o que você come",
    "endOnly": false
  },
  "constancia": {
    "book": "cerebro-fome",
    "track": "integral",
    "start": 1356.8,
    "title": "13. Autonomia não é ausência de estrutura",
    "endOnly": false
  }
};
// No network or health data persistence. One optional editorial recommendation.
export function withLibrarySuggestion(mentor, {model,startingPoint}={}) {
  const key=mentor?.kind==='focus' ? (startingPoint?.prioridade || startingPoint?.dificuldade) : mentor?.kind;
  const p=Object.prototype.hasOwnProperty.call(picks,key)?picks[key]:null;
  if(!p || !model || (p.endOnly&&!model.complete)) return mentor;
  const destination='/biblioteca?'+new URLSearchParams({livro:p.book,faixa:p.track,inicio:String(p.start)}).toString();
  return {...mentor,actions:[...mentor.actions.filter(a=>a.id!=='later'),{id:'chapter',label:'Ouvir: '+p.title,destination},...mentor.actions.filter(a=>a.id==='later')]};
}
// Resolve only against the account-authorized catalog returned by the server.
export function resolveChapter(search,books,access) {
  if(!access?.enabled)return null;
  const q=new URLSearchParams(search);const book=books.find(b=>b.id===q.get('livro'));
  if(!book || (book.release_policy==='end_of_program'&&!access.journey_complete))return null;
  const track=access.audiobooks?.[book.id]?.tracks?.find(t=>t.id===q.get('faixa'));
  const raw=q.get('inicio');if(raw===null||raw.trim()==='')return null;
  const chapter=track?.chapters?.find(c=>c.start===Number(raw));
  return chapter?{book,track:track.id,start:chapter.start,title:chapter.title}:null;
}
