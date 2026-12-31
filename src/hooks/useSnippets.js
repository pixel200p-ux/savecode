import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';

export function useCategories() {
  return useLiveQuery(() => db.categories.toArray(), [], []);
}

export function useAllSnippets() {
  return useLiveQuery(() => db.snippets.toArray(), [], []);
}

export function getCategoryCounts(snippets, categories) {
  const activeSnippets = snippets.filter((s) => s.status !== 'trashed');

  const counts = {};
  for (const snippet of activeSnippets) {
    if (snippet.categoryId) {
      counts[snippet.categoryId] = (counts[snippet.categoryId] ?? 0) + 1;
    }
  }
  return { counts, categories };
}

export function getAllTags(snippets) {
  const activeSnippets = snippets.filter((s) => s.status !== 'trashed');

  const tagSet = new Set();
  for (const snippet of activeSnippets) {
    (snippet.tags || []).forEach((tag) => tagSet.add(tag));
  }
  return [...tagSet].sort();
}