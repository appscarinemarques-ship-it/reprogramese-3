import {combine,day,shift,localSources} from './progress';
import {bindAccount,accountStorage} from './accountStorage';
const today='2026-12-13';
const base={entries:[],today};
const local={meals:[],actions:{},symptoms:{}};
test('limite de 90 dias e virada de data no Brasil',()=>{
  expect(day('2026-12-13T01:30:00Z')).toBe('2026-12-12');
  expect(combine({...base,entries:[89,90,-1].map(i=>({date:shift(today,-i),mood:4}))},local)).toHaveLength(1);
});
test('não duplica refeições com o mesmo id nem conta dados ausentes como zero',()=>{
  const meal={id:1,date:today,protein:0,calories:null};
  const [row]=combine({...base,meals:[meal]},{...local,meals:[meal,{id:2,date:today,protein:10}]});
  expect(row).toMatchObject({protein:10,meals:2,partial:true});
  expect(row.calories).toBeUndefined();
});
test('leitura manual prevalece sem apagar o cadastro e os dados diários',()=>{
 const initial={weight:72,date:today};
 const [row]=combine({...base,initial,daily:[{weight:71,date:today}],entries:[{weight:70,date:today,sleep:0}]},local);
 expect(row.weight).toBe(70);
 expect(row.sleep).toBe(0);
 expect(initial.weight).toBe(72);
});
test('integra 12 semanas, metas e histórico real apenas da conta ativa',()=>{
 localStorage.clear();
 localStorage.setItem('menopausa_user_id','A');
 bindAccount('A');
 accountStorage.setItem('rpa_s1',JSON.stringify({dn:[1,1],completedOn:[today,'']}));
 accountStorage.setItem('rpa_s6',JSON.stringify({done:[today]}));
 accountStorage.setItem('nutrition_profile',JSON.stringify({targetCalories:1880,macros:{protein:95}}));
 accountStorage.setItem('nutriscan_history',JSON.stringify(Array.from({length:60},(_,id)=>({id,date:today,protein:1}))));
 const data=localSources('A');
 expect(data.total).toBe(3);
 expect(data.actions[today]).toBe(2);
 expect(data.goals).toEqual({calories:1880,protein:95});
 expect(combine(base,data)[0].protein).toBe(60);
 expect(()=>localSources('B')).toThrow();
 bindAccount(null);localStorage.clear();
});

test('Semana 1 usa os check-ins originais uma única vez, sem inventar datas',()=>{
 localStorage.clear();localStorage.setItem('menopausa_user_id','A');bindAccount('A');
 accountStorage.setItem('rpa_s1',JSON.stringify({dn:[1,0],completedOn:[today,''],checkDates:[today,''],e:[4,5],i:[2,3]}));
 const data=localSources('A');
 expect(data.weeklyCheckins).toEqual({[today]:{energy:4,bloating:2}});
 expect(combine(base,data)).toEqual([{date:today,energy:4,bloating:2,actions:1}]);
 bindAccount(null);localStorage.clear();
});

 test('Semana 2 integra conforto digestivo original e não fabrica datas',()=>{
 localStorage.clear();localStorage.setItem('menopausa_user_id','A');bindAccount('A');
 accountStorage.setItem('rpa_s2',JSON.stringify({dn:[0,0],checkDates:[today,''],g:[4,3]}));
 const data=localSources('A');expect(data.weeklyCheckins).toEqual({[today]:{digestion:4}});
 expect(combine(base,data)).toEqual([{date:today,digestion:4}]);
 bindAccount(null);localStorage.clear();
});
