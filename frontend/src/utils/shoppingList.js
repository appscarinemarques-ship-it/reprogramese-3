const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[.]+$/,'').replace(/\s+/g,' ');
const fractions = {'½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8'};
const number = s => s.includes('/') ? Number(s.split('/')[0])/Number(s.split('/')[1]) : Number(s.replace(',','.'));
const singular = s => ({ovos:'ovo',tomates:'tomate',bananas:'banana',macas:'maca',limoes:'limao',cebolas:'cebola',cenouras:'cenoura',abobrinhas:'abobrinha',batatas:'batata',morangos:'morango',pepinos:'pepino'}[s] || s);
export function category(name){const n=norm(name).replace(/\b(?:colher(?:es)?|col)\.?\s*(?:\(\s*)?(?:de\s+)?(?:cha|sopa)\)?/g,' ').replace(/\bxicaras?\s+(?:de\s+)?cha\b/g,' ');if(/cha\b|desincha|agua de coco/.test(n))return 'Bebidas e chás';if(/frango|carne|sardinha|salmao|atum|peixe|camarao|ovo\b/.test(n))return 'Proteínas e ovos';if(/iogurte|queijo|ricota|cottage|kefir|leite|manteiga/.test(n))return 'Laticínios e refrigerados';if(/aveia|farinha|arroz|feijao|lentilha|grao.de.bico|chia|castanha|whey|cacau|polvilho|tapioca|pistache/.test(n))return 'Mercearia';if(/azeite|sal\b|pimenta|tempero|mel\b|canela|curry|vinagre|cardamomo|tahine/.test(n))return 'Temperos e óleos';if(/abacaxi|ameixa|abacate|abobora|banana|maca|pera|goiaba|manga|tomate|alface|espinafre|couve|limao|alho|cebola|pepino|cenoura|brocolis|fruta|endivia|hortela|morango/.test(n))return 'Hortifruti';return 'Outros';}
export function parseIngredient(raw){let s=String(raw).trim();let t=s.replace(/(\d)?([½¼¾⅓⅔⅛])/g,(_,d,x)=>(d?d+' ':'')+fractions[x]);const m=t.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/);let qty=null,unit='',name=s;if(m && !/^\s*(?:a|até|-)\s*\d/.test(m[2])){qty=m[1].split(/\s+/).reduce((a,b)=>a+number(b),0);let rest=m[2].replace(/^de\s+(?=x[ií]cara)/i,'');const u=rest.match(/^(kg|g|ml|litros?|l|x[ií]caras?|col(?:her(?:es)?)?\.?\s*\(?\s*(?:de\s+)?(?:sopa|ch[aá])\)?|dentes?|folhas?|fatias?|potes?|ma[cç]os?|scoops?|saches?|sachês?|pires|latas?|pacotes?|copos?|unidades?)\b\s*\)?\s*/i);if(u){unit=norm(u[1]).replace(/[().]/g,'').replace(/\s+/g,' ');rest=rest.slice(u[0].length);if(unit==='kg'){qty*=1000;unit='g';}if(['l','litro','litros'].includes(unit)){qty*=1000;unit='ml';}if(/col/.test(unit))unit=unit.includes('sopa')?'colher sopa':'colher chá';if(unit.startsWith('xicara'))unit='xícara';unit=({dentes:'dente',folhas:'folha',fatias:'fatia',potes:'pote',macos:'maço',maco:'maço',scoops:'scoop',saches:'sachê',sache:'sachê',unidades:'unidade',latas:'lata',pacotes:'pacote',copos:'copo'}[unit]||unit);}else unit='unidade';name=rest.replace(/^de\s+/i,'').trim();if(!name||!Number.isFinite(qty)){qty=null;unit='';name=s;}}
// Preserve alternatives, composite lines and qualitative quantities verbatim; never guess conversions.
if(/\bou\b|\be\s+\d|;|\ba gosto\b|opcional|\bpara\b/i.test(name)){qty=null;unit='';name=s;}
const key=singular(norm(name))+'|'+unit;return {key,name,qty,unit,category:category(name),checked:false};}
// Keep independent contributions: rebuilding a plan never removes manual purchases.
export function addRecipe(items,recipe,source='manual',portions=null){
 const out=items.map(x=>({...x}));
 const yieldCount=Number(recipe.servings); const factor=portions!==null && yieldCount>0 ? portions/yieldCount : 1;
 for(const raw of recipe.ingredients||[]){const item=parseIngredient(raw); if(item.qty!==null)item.qty*=factor;
 const old=out.find(x=>x.key===item.key && (x.source||'manual')===source);
 if(old){if(old.qty!==null&&item.qty!==null)old.qty+=item.qty;old.checked=false;}else out.push({...item,source});}
 return out;
}
export function mergeSourceRecipes(items,recipes,source,portions=null){
 const previous=new Map(items.filter(x=>x.source===source).map(x=>[x.key,x]));
 const planned=recipes.reduce((out,recipe)=>addRecipe(out,recipe,source,portions),[]);
 return [...items.filter(x=>x.source!==source),...planned.map(x=>({...x,checked:previous.get(x.key)?.qty===x.qty && !!previous.get(x.key)?.checked}))];
}
export const mergePlanningRecipes=(items,recipes,portions=1)=>mergeSourceRecipes(items,recipes,'planejamento',portions);
export const formatQty = qty => Number(qty.toFixed(3)).toLocaleString('pt-BR');
export const itemText = x => `${x.qty===null?'':`${formatQty(x.qty)} ${x.unit==='unidade'?'':x.unit+' '}`}${x.name}`;
export const shareText = (items, week = null) => [week ? `Lista de compras - Semana ${week}` : 'Lista de compras',...Array.from(new Set(items.map(x=>x.category))).sort().flatMap(c=>['',c,...items.filter(x=>x.category===c).map(x=>`${x.checked?'✓':'☐'} ${itemText(x)}`)])].join('\n');
