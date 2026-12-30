import Dexie from 'dexie';
import { DEFAULT_CATEGORIES, SEED_SNIPPETS } from './seedData';

export class CodeVaultDB extends Dexie {
  constructor() {
    super('codevault');
    this.version(1).stores({
      snippets: 'id, status, categoryId, updatedAt, isPinned, *tags',
      categories: 'id, name',
      settings: 'key',
    });
  }
}

export const db = new CodeVaultDB();

export async function initializeDatabase() {
  const existingSettings = await db.settings.get('settings');
  if (!existingSettings) {
    await db.settings.put({ key: 'settings', theme: 'dark' });
  }

  if ((await db.categories.count()) === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
  }

  if ((await db.snippets.count()) === 0) {
    await db.snippets.bulkPut(SEED_SNIPPETS);
  } else {
    const uiCardSeed = SEED_SNIPPETS.find((s) => s.id === 'seed-ui-card');
    if (uiCardSeed) {
      const existing = await db.snippets.get(uiCardSeed.id);
      if (!existing) {
        await db.snippets.put(uiCardSeed);
      } else if (!existing.previewImageUrl) {
        await db.snippets.update(existing.id, {
          previewMode: 'image',
          previewImageUrl: uiCardSeed.previewImageUrl,
        });
      }
    }
  }
}

export async function getThemeSetting() {
  const row = await db.settings.get('settings');
  return row?.theme ?? 'dark';
}

export async function setThemeSetting(theme) {
  await db.settings.put({ key: 'settings', theme });
}
