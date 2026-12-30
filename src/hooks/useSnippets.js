import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';

export function useCategories() {
  return useLiveQuery(() => db.categories.toArray(), [], undefined) ?? [];
}

export function useCategoryCounts() {
  const activeSnippets = useLiveQuery(
    () => db.snippets.where('status').notEqual('trashed').toArray(),
    [],
    undefined
  );
  const categories = useCategories();
  const counts = {};
  for (const snippet of activeSnippets ?? []) {
    if (snippet.categoryId) {
      counts[snippet.categoryId] = (counts[snippet.categoryId] ?? 0) + 1;
    }
  }
  return { counts, categories };
}

export function useAllTags() {
  const activeSnippets = useLiveQuery(
    () => db.snippets.where('status').notEqual('trashed').toArray(),
    [],
    undefined
  );
  const tagSet = new Set();
  for (const snippet of activeSnippets ?? []) {
    (snippet.tags || []).forEach((tag) => tagSet.add(tag));
  }
  return [...tagSet].sort();
}

export function useAllSnippets() {
  return useLiveQuery(() => db.snippets.toArray(), [], undefined) ?? [];
}
