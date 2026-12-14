import { accountStorage } from '@/utils/accountStorage';
const SEMANA1_MIGRATION_KEY = 'metodo4r_semana1_storage_migrated_v1';

const STORAGE_MIGRATIONS = [
  ['metodo4r_cardapio_escolha', 'preview_metodo4r_cardapio_escolha'],
  ['fase1_dica_acesso', 'preview_fase1_dica_acesso'],
  ['lista_compras_fase1', 'preview_lista_compras_fase1'],
  ['receitas_favoritas_fase1', 'preview_receitas_favoritas_fase1'],
  ['itens_lista_inteligente_fase1', 'preview_itens_lista_inteligente_fase1'],
  ['rituais_sono_fase1', 'preview_rituais_sono_fase1'],
  ['itens_ja_tenho_fase1', 'preview_itens_ja_tenho_fase1'],
  ['itens_nao_comprar_fase1', 'preview_itens_nao_comprar_fase1'],
  ['itens_extras_fase1', 'preview_itens_extras_fase1'],
  ['fluxo4d_progresso_fase1', 'preview_fluxo4d_progresso_fase1'],
];

/**
 * Promove dados da implementação legada da Semana 1 para a versão canónica.
 * A cópia é feita somente quando a chave canónica ainda não existe, para
 * preservar qualquer progresso já feito na versão ativa.
 */
export function migrateSemana1Storage() {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    if (accountStorage.getItem(SEMANA1_MIGRATION_KEY) === 'done') return;

    STORAGE_MIGRATIONS.forEach(([legacyKey, canonicalKey]) => {
      const legacyValue = accountStorage.getItem(legacyKey);
      const canonicalValue = accountStorage.getItem(canonicalKey);

      if (legacyValue !== null && canonicalValue === null) {
        accountStorage.setItem(canonicalKey, legacyValue);
      }
    });

    accountStorage.setItem(SEMANA1_MIGRATION_KEY, 'done');
  } catch (error) {
    // Storage pode estar bloqueado ou cheio; a tela continua utilizável.
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Não foi possível migrar os dados da Semana 1:', error);
    }
  }
}

export const semana1StorageMigrationKey = SEMANA1_MIGRATION_KEY;
