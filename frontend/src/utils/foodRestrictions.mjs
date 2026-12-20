// Preliminary ingredient screening, not an allergen certification. No AI and no remote calls.
export const RESTRICTIONS={lactose:'Intolerância à lactose',milk:'Alergia à proteína do leite',gluten:'Restrição ao glúten / doença celíaca',egg:'Alergia a ovo',peanut:'Alergia a amendoim',nuts:'Alergia a castanhas e nozes',soy:'Alergia a soja',fish:'Alergia a peixe',shellfish:'Alergia a crustáceos e moluscos',sesame:'Alergia a gergelim',other:'Outra restrição (revisão manual)'};
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dairy=/\b(leite|iogurte|yogurt|queij[oa]s?|mucarela|mussarela|mozzarella|ricota|requeijao|manteiga|nata|creme de leite|chantilly|kefir|whey|caseina|caseinato|lactose|lactalbumina|lactoglobulina|soro de leite|parmesao|cottage|cream cheese|mascarpone|ghee|coalhada|doce de leite|chocolate ao leite)\b/;
const plant=/\b(?:leite|iogurte|creme) (?:vegetal|de (?:coco|amendoas?|aveia|soja|arroz|castanhas?|inhame))\b/;
const compound=/\b(chocolate|tempero pronto|caldo pronto|molho pronto|granola|biscoito|barra|proteina em po|suplemento|embutido|maionese|pao|torrada|wrap|tortilha|massa|mix|farinha pronta|creme vegetal|margarina|molho|caldo|pesto|curry|farofa|fermento|gelatina)\b/;
const patterns={gluten:/\b(trigo|centeio|cevada|malte|espelta|triticale|seitan|farinha de rosca|pao|macarrao|cuscuz marroquino|aveia|cerveja|semolina|shoyu)\b/,egg:/\b(ovos?|claras?|gemas?|albumina|maionese|merengue)\b/,peanut:/\b(amendoim|amendoins|pacoca)\b/,nuts:/\b(castanhas?|nozes?|amendoas?|avelas?|pistaches?|macadamias?|pecas?|pecan|pinoli)\b/,soy:/\b(soja|tofu|shoyu|miss[oô]|tempeh|edamame|proteina vegetal)\b/,fish:/\b(peixes?|salmao|atum|sardinha|tilapia|bacalhau|merluza|pescada|anchova|anchovas|truta|atum|bonito|dourado|robalo|linguado)\b/,sesame:/\b(gergelim|tahine|tahini|sesamo)\b/,shellfish:/\b(camarao|camaroes|lagosta|lagostim|caranguejo|siri|ostra|ostras|mexilhao|mexilhoes|lula|polvo|marisco|mariscos|vieira)\b/};
export function assessRecipe(recipe,profile){
 const restrictions=profile?.food_consent===true&&Array.isArray(profile.restrictions)?profile.restrictions:(profile?.legacy_restrictions||[]);
 if(!restrictions.length)return {level:'none',reasons:[]};
 const list=Array.isArray(recipe?.ingredients)?recipe.ingredients.filter(x=>typeof x==='string'&&x.trim()):[];
 if(!list.length)return {level:'review',reasons:['Ingredientes completos não disponíveis.']};
 const reasons=[];let level='clear';
 const add=(reason,kind)=>{if(!reasons.includes(reason))reasons.push(reason);if(kind==='conflict'||level==='clear')level=kind;};
 if(restrictions.includes('other'))add('Outra restrição informada: revisão individual necessária.','review');
 for(const ingredient of list){
  const text=norm(ingredient);
  const dairyText=text.replace(plant,'');
  if(restrictions.includes('milk')&&dairy.test(dairyText))add('Possível proteína do leite: '+ingredient,'conflict');
  if(restrictions.includes('lactose')&&dairy.test(dairyText)){
   // Even a zero-lactose label needs confirmation. Never infer milk allergy safety.
   if(/\b(sem lactose|zero lactose|0 lactose)\b/.test(text))add('Confirme o rótulo sem lactose: '+ingredient,'review');
   else add('Possível lactose: '+ingredient,'conflict');
  }
  for(const [key,pattern] of Object.entries(patterns))if(restrictions.includes(key)&&pattern.test(text))add(RESTRICTIONS[key]+': '+ingredient,'conflict');
  if(compound.test(text)||plant.test(text)||/\b(sem lactose|sem gluten|sem leite|pode conter|tracos)\b/.test(text))add('Confira composição e traços: '+ingredient,'review');
 }
 // Name is a second warning signal only, never sufficient to declare a match safe.
 const title=norm(recipe.name||recipe.nome);
 if(restrictions.includes('milk')&&dairy.test(title.replace(plant,'')))add('O nome menciona um derivado de leite.','review');
 if(restrictions.includes('lactose')&&dairy.test(title.replace(plant,'')))add('O nome menciona um possível derivado de leite.','review');
 for(const [key,pattern] of Object.entries(patterns))if(restrictions.includes(key)&&pattern.test(title))add('Confira o ingrediente mencionado no nome: '+RESTRICTIONS[key]+'.','review');
 return {level,reasons};
}
export const hasRestrictions=p=>Boolean(p?.food_consent===true&&p?.restrictions?.length||p?.legacy_restrictions?.length);
export const suggestible=(recipe,p)=>['none','clear'].includes(assessRecipe(recipe,p).level);
export const restrictionMessage=(recipe,p)=>{const a=assessRecipe(recipe,p);return a.level==='conflict'?'Possível conflito com seu perfil alimentar. '+a.reasons.join(' '):a.level==='review'?'Revisão necessária. '+a.reasons.join(' '):a.level==='clear'?'Nenhum conflito identificado nesta lista de ingredientes; confira rótulos e contaminação cruzada.':'';};
