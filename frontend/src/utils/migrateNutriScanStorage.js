import { accountStorage } from '@/utils/accountStorage';
const NUTRISCAN_MIGRATION_KEY = 'nutriscan_storage_migrated_v1';

const STORAGE_MIGRATIONS = [
  ['preview_nutriscan_today', 'nutriscan_today'],
  ['preview_nutriscan_history', 'nutriscan_history'],
];

/**
 * Promove dados do embed antigo para o armazenamento partilhado pelo NutriScan
 * principal. A operação é idempotente e nunca substitui dados canónicos.
 */
export function migrateNutriScanStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return;

  try {
    if (accountStorage.getItem(NUTRISCAN_MIGRATION_KEY) === 'done') return;

    STORAGE_MIGRATIONS.forEach(([legacyKey, canonicalKey]) => {
      const legacyValue = accountStorage.getItem(legacyKey);
      const canonicalValue = accountStorage.getItem(canonicalKey);

      if (legacyValue !== null && canonicalValue === null) {
        accountStorage.setItem(canonicalKey, legacyValue);
      }
    });

    accountStorage.setItem(NUTRISCAN_MIGRATION_KEY, 'done');
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Não foi possível migrar os dados do NutriScan:', error);
    }
  }
}
