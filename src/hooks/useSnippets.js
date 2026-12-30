import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// Chuyển row từ Supabase (snake_case) sang format app đang dùng (camelCase)
function mapSnippetFromDb(row) {
  return {
    ...row,
    categoryId: row.category_id ?? null,
    isPinned: row.is_pinned ?? false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Chuyển row category từ Supabase
function mapCategoryFromDb(row) {
  return {
    ...row,
  };
}

// Hook dùng chung để lấy dữ liệu + tự động cập nhật realtime khi có thay đổi trên DB
function useSupabaseTable(table, mapRow) {
  const [data, setData] = useState([]);

  useEffect(() => {
    let mounted = true;

    const fetchAll = async () => {
      const { data: rows, error } = await supabase.from(table).select('*');
      if (!error && mounted && rows) {
        setData(rows.map(mapRow));
      }
    };

    fetchAll();

    // Lắng nghe thay đổi realtime (thêm / sửa / xóa) từ mọi thiết bị
    const channel = supabase
      .channel(`realtime-${table}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => fetchAll()
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [table]);

  return data;
}

export function useCategories() {
  return useSupabaseTable('categories', mapCategoryFromDb);
}

export function useAllSnippets() {
  return useSupabaseTable('snippets', mapSnippetFromDb);
}

export function useCategoryCounts() {
  const snippets = useAllSnippets();
  const categories = useCategories();
  const activeSnippets = snippets.filter((s) => s.status !== 'trashed');

  const counts = {};
  for (const snippet of activeSnippets) {
    if (snippet.categoryId) {
      counts[snippet.categoryId] = (counts[snippet.categoryId] ?? 0) + 1;
    }
  }
  return { counts, categories };
}

export function useAllTags() {
  const snippets = useAllSnippets();
  const activeSnippets = snippets.filter((s) => s.status !== 'trashed');

  const tagSet = new Set();
  for (const snippet of activeSnippets) {
    (snippet.tags || []).forEach((tag) => tagSet.add(tag));
  }
  return [...tagSet].sort();
}