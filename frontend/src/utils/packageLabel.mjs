import {assessRecipe} from './foodRestrictions.mjs';
const number=v=>v===null||v===undefined||String(v).trim()===''?null:Number(String(v).replace(',','.'));
export function labelReview(label,profile){
 const ingredients=String(label.ingredients||'').trim();
 const warnings=assessRecipe({name:label.name,ingredients:ingredients?[ingredients]:[]},profile?.food_consent===true?profile:null);
 const grams=number(label.serving),protein=number(label.protein),sugar=number(label.sugar),fiber=number(label.fiber),sodium=number(label.sodium);
 const valid=grams!==null&&grams>0&&grams<=10000&&[protein,sugar,fiber].every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=grams)&&(sodium===null||Number.isFinite(sodium)&&sodium>=0&&sodium<=grams*1000);
 const objective=profile?.objective||profile?.goal||'';
 let context='Compare porções e ingredientes com suas necessidades, sem classificar alimentos como bons ou ruins.';
 if(/emagrec|perda|peso/i.test(objective)) context='Observe porção, saciedade e composição dentro do conjunto das refeições; um produto isolado não determina a evolução do peso.';
 if(/energia/i.test(objective))context='Considere a regularidade das refeições e a composição do produto em conjunto com o restante da alimentação.';
 if(/rela[çc][ãa]o.*comida/i.test(objective))context='Use o rótulo como informação, não como julgamento ou regra de compensação.';
 if(/m[uú]scul|prote[ií]na|ganho/i.test(objective))context='Compare a quantidade de proteína por porção com sua meta nutricional individual, sem substituir refeições automaticamente.';
 return {valid,objective,context,warnings,ingredientsPresent:!!ingredients,per100:valid?{protein:protein===null?null:protein*100/grams,sugar:sugar===null?null:sugar*100/grams,fiber:fiber===null?null:fiber*100/grams,sodium:sodium===null?null:sodium*100/grams}:null};
}
