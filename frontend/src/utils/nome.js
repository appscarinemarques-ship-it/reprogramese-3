// Normaliza nomes digitados com maiúsculas trocadas: "cARINE" -> "Carine".
const MINUSCULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);
export function formatarNome(nome) {
  return String(nome || '').trim().split(/\s+/).filter(Boolean).map((parte, i) => {
    const lower = parte.toLocaleLowerCase('pt-BR');
    if (i > 0 && MINUSCULAS.has(lower)) return lower;
    return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1);
  }).join(' ');
}
