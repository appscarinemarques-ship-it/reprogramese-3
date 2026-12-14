import { containsEmbargoedRecipeAdvice } from '@/utils/recipeAdviceEmbargo';

const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

const GENERIC = [
  /a expressao.+foi removida|a fonte original indicava|a quantidade da fonte pode variar|foi fixada|porcao de referencia/,
  /melhor absorcao|^nao precisa hidratar a gelatina|a calda com eritritol cristaliza|^use peixe bem fresco$|^use cacau 70% para menos acucar/,
  /^(?:no micro, a gema fica mole|gema em 6 minutos|dura 5 dias na geladeira|nao passe de 2 minutos|congela muito bem|pode servir cru como salada)/,
  /^(?:faca porcoes individuais para facilitar|monte em porcoes para facilitar|divida em porcoes antes de armazenar|use porcoes individuais como lanche|sirva com (?:vegetais ou uma salada|salada ou vegetais)|higienize os vegetais antes do preparo)/,
  /^(?:use cafe de qualidade|use cacau de qualidade|fica ainda melhor no dia seguinte|bata ate obter a textura que preferir|cada 2 croquetes|4 croquetes equivalem|trate como|o rendimento usa)/,
  /(?:outra bebida vegetal sem acucar$|ou (?:uma )?opcao vegetal firme|use outro queijo adequado|ervas disponiveis no lugar|troque tamaras e acucar de coco por eritritol|lentilha nao e low carb estrita)/,
  /funcao culinaria semelhante|troca conservadora|quantidade equivalente, ajustando a textura/,
  /^(adapte conforme|ajuste (?:os temperos|a textura sem|a porcao conforme)|varie os recheios conforme)/,
  /(?:estimativas? editoria|a fonte nao informa|nao informado na fonte|nao foi contabilizado|cenario.base|relatorio|\bocr\b|ficha final)/,
  /^(?:tempo (?:e dificuldade|informado|total aproximado)|estimativas nutricionais|rende\b|a informacao nutricional|confirme o rendimento)/,
  /^(?:refrigere sobras|refrigerar (?:preparacoes|em recipiente)|dividir em recipientes|resfrie e armazene|mantenha refrigerada e consuma dentro)/,
  /^(?:sirva como acompanhamento ou lanche|combine com salada ou vegetais\.?$|otim[ao] (?:opcao|para levar)|adoc[eê] apenas se (?:necessario|desejar)|beba agua ao longo)/,
  /^(?:use versoes sem acucar adicionado quando aplicavel|use frutas da estacao\.?$|use pouco azeite\.?$)/,
  /^(?:ganho de massa muscular(?: e saciedade)?|emagrecimento(?: e saciedade)?|intestino(?: e saciedade)?|inflamacao|resposta glicemica|sono|glicemia|saciedade(?: e emagrecimento)?):/,
  /(?:\b2000%|para efeito detox|para potencializar\.?$|propriedades anti-inflamatorias|para melhorar o sono|para mais beneficios\.?$|maxima nutricao|sem alterar o sabor)/,
  /(?:pode usar os mesmos ingredientes 2-3 vezes|ate 2 semanas na geladeira|ate 3 meses|ate 2 meses|forno frio ajuda|preferencia e a tolerancia individual)/,
];

const asList = value => Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
const useful = value => typeof value === 'string' && value.trim() && !GENERIC.some(pattern => pattern.test(normalize(value)));

const STOP_WORDS = new Set('a o ao os as de da do das dos em na no um uma uns umas e ou para por com outro outra apenas parte pouco pequena quantidade colher colheres fatia fatias xicara xicaras folhas folha natural fresco fresca light cozida cozido picada picado cortada ralado ralada moido moida extra frio morno firme inteira inteiro seca seco sem peneirado'.split(' '));

const keyWords = value => normalize(value).match(/[a-z]+/g)?.filter(word => word.length > 2 && !STOP_WORDS.has(word))
  .map(word => word.replace(/(?:oes|aes)$/, 'ao').replace(/s$/, '')) || [];

function hasIngredient(recipe, source) {
  const words = keyWords(source);
  const ingredients = new Set(asList(recipe.ingredients).flatMap(keyWords));
  return words.length > 0 && words.every(word => ingredients.has(word));
}

// A troca precisa indicar o que sai da ficha e qual ingrediente entra.
export function verifiedRecipeSwaps(recipe = {}, candidates = recipe.substitutions) {
  return asList(candidates).filter(value => {
    if (!useful(value) || containsEmbargoedRecipeAdvice(recipe.id, value)) return false;
    const normalized = normalize(value);
    const explicit = [...normalized.matchAll(/(?:troqu(?:e|ar)|substitu(?:a|ir)|pode (?:trocar|substituir))\s+([^.;,:]+?)\s+por\s+([^.;,:]+)/g)];
    const reversed = [...normalized.matchAll(/(?:\buse|\busar|\bescolha|\bprefira|^|[;.]\s*)([^.;,:]+?)\s+(?:no lugar d[aeo]|em vez d[aeo])\s+([^.;,:]+)/g)];
    const passive = [...normalized.matchAll(/(?:^|[;.]\s*)([^.;,:]+?)\s+pode ser (?:substituid[oa]|trocad[oa]) por\s+([^.;,:]+)/g)];
    const shorthand = normalized.match(/^([a-z][^;:,.]{1,45}?) por ([^:;,.]+):/);
    const pairs = [
      ...passive.map(([, source, target]) => [source, target]),
      ...explicit.map(([, source, target]) => [source, target]),
      ...reversed.map(([, target, source]) => [source, target]),
      ...(shorthand ? [[shorthand[1], shorthand[2]]] : []),
    ];
    if (pairs.length === 0) return false;
    return pairs.every(([source, target]) => {
      const destination = target.split(/\b(?:se preferir|se necessario|ajustando|mantendo|conforme|quando)\b/)[0];
      const words = keyWords(destination);
      const original = source.split(/\b(?:se preferir|se necessario|ajustando|mantendo|conforme|quando)\b/)[0];
      return hasIngredient(recipe, original)
        && words.length > 0
        && !/^(?:outr[oa] |ingredientes? |ervas disponiveis|versao |opcao |frutas compativeis)/.test(destination.trim())
        && normalize(source) !== destination.trim();
    });
  });
}

export function cleanRecipeTips(recipe = {}, candidates = recipe.tips) {
  const tips = asList(candidates).filter(useful).filter(value => {
    if (containsEmbargoedRecipeAdvice(recipe.id, value)) return false;
    const normalized = normalize(value);
    if (/^low-carb-0/.test(String(recipe.id)) && !/\b(?:sirva|monte|escorra|asse|tempere|misture)\b/.test(normalized)) return false;
    if ([
      'troque o frango por atum mantendo porcao semelhante.',
      'troque o frango por atum ou tofu firme.',
      'pode substituir frango por atum',
      'a erva-doce pode ser substituida por canela',
    ].includes(normalized) && asList(recipe.substitutions).some(swap => normalize(swap).startsWith('troque') && verifiedRecipeSwaps(recipe, [swap]).length)) return false;
    if (/\b(?:troqu(?:e|ar)|substitu(?:a|ir|id[oa])|no lugar d[aeo])\b/.test(normalized)) {
      return verifiedRecipeSwaps(recipe, [value]).length > 0;
    }
    if (/^(?:proteina (?:do|da)|[a-z -]{2,35} (?:fornece|oferece|contribui|acrescenta)\b|opcao (?:leve|proteica)|pode ser uma forma)/.test(normalized)
      && !/\b(?:sirva|monte|escorra|asse|tempere|misture)\b/.test(normalized)) return false;
    return true;
  });
  return [...new Set(tips)];
}

export function isRecipeFAQUseful(item, recipeId) {
  const question = typeof item?.question === 'string' ? normalize(item.question) : '';
  const answer = typeof item?.answer === 'string' ? normalize(item.answer) : '';
  return Boolean(question && useful(answer)
    && !containsEmbargoedRecipeAdvice(recipeId, question)
    && !containsEmbargoedRecipeAdvice(recipeId, answer)
    && !/^(?:como saber que esta receita esta pronta|como adaptar a receita com seguranca)\?$/i.test(question)
    && !/faca uma mudanca por vez, preserve as proporcoes/.test(answer));
}
