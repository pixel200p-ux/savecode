import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  db,
  getThemeSetting,
  initializeDatabase,
  setThemeSetting,
} from './db/database';
import { UNCATEGORIZED_ID } from './db/seedData';
import {
  useAllSnippets,
  useCategories,
  getAllTags,
  getCategoryCounts,
} from './hooks/useSnippets';
import { useToast } from './hooks/useToast';
import { buildCombinedHtml, detectSnippetType } from './utils/preview';
import Sidebar from './components/Sidebar';
import ThemeToggle from './components/ThemeToggle';
import SnippetCard from './components/SnippetCard';
import SnippetEditor from './components/SnippetEditor';
import HeroShowcase from './components/HeroShowcase';
import CategoryModal from './components/CategoryModal';
import NewSnippetModal from './components/NewSnippetModal';
import BackupModal from './components/BackupModal';
import ConfirmModal from './components/ConfirmModal';
import {
  Dropdown,
  DropdownDivider,
  DropdownItem,
  DropdownLabel,
} from './components/Dropdown';
import ToastContainer from './components/Toast';

const SORT_OPTIONS = [
  { key: 'recently-updated', label: 'Cập nhật gần đây' },
  { key: 'newest', label: 'Mới nhất' },
  { key: 'oldest', label: 'Cũ nhất' },
  { key: 'name-asc', label: 'Tên A → Z' },
  { key: 'name-desc', label: 'Tên Z → A' },
  { key: 'pinned-first', label: 'Ưu tiên ghim' },
];

const FILE_TYPE_FILTERS = ['HTML', 'HTML+CSS', 'HTML+CSS+JS'];

const SECTION_STATUS_MAP = {
  'in-progress': 'editing',
  archive: 'archived',
  trash: 'trashed',
};

function FilterChip({ label, onClear }) {
  return (
    <span className="flex items-center gap-1.5 text-xs bg-brand-500/15 text-brand-300 px-2.5 py-1 rounded-full">
      {label}
      <button
        type="button"
        onClick={onClear}
        className="hover:text-white"
        aria-label={`Xóa bộ lọc ${label}`}
      >
        ×
      </button>
    </span>
  );
}

export default function App() {
  const { toasts, push: toast, dismiss } = useToast();

  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [section, setSection] = useState('in-progress');
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInCode, setSearchInCode] = useState(false);
  const [sortBy, setSortBy] = useState('recently-updated');
  const [filterType, setFilterType] = useState(null);
  const [filterTag, setFilterTag] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [showcaseState, setShowcaseState] = useState({ open: false, index: 0 });
  const [returnToShowcase, setReturnToShowcase] = useState(false);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [categoryModal, setCategoryModal] = useState({ open: false, editing: null });
  const [confirmDeleteSnippet, setConfirmDeleteSnippet] = useState(null);
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState(null);

  useEffect(() => {
    initializeDatabase().then(async () => {
      const savedTheme = await getThemeSetting();
      setTheme(savedTheme);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('light-theme', theme === 'light');
    document.body.className = theme === 'light' ? 'light-theme' : '';
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setThemeSetting(next);
  };

  const snippets = useAllSnippets();
  const categories = useCategories();
  const { counts: categoryCounts } = getCategoryCounts(snippets, categories);
  const allTags = getAllTags(snippets);

  const sectionCounts = useMemo(
    () => ({
      inProgress: snippets.filter((s) => s.status === 'editing').length,
      archive: snippets.filter((s) => s.status === 'archived').length,
      trash: snippets.filter((s) => s.status === 'trashed').length,
    }),
    [snippets]
  );

  const filteredSnippets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = snippets.filter((s) => s.status === SECTION_STATUS_MAP[section]);

    if (section !== 'trash' && activeCategory !== 'all') {
      list = list.filter((s) => s.categoryId === activeCategory);
    }
    if (filterType) {
      list = list.filter((s) => detectSnippetType(s) === filterType);
    }
    if (filterTag) {
      list = list.filter((s) => (s.tags || []).includes(filterTag));
    }
    if (q) {
      list = list.filter((s) => {
        const metaMatch =
          s.title.toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q) ||
          (s.tags || []).some((t) => t.toLowerCase().includes(q));
        const codeMatch =
          searchInCode &&
          ((s.html || '').toLowerCase().includes(q) ||
            (s.css || '').toLowerCase().includes(q) ||
            (s.js || '').toLowerCase().includes(q));
        return metaMatch || codeMatch;
      });
    }

    const sorted = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.createdAt - a.createdAt;
        case 'oldest':
          return a.createdAt - b.createdAt;
        case 'recently-updated':
          return b.updatedAt - a.updatedAt;
        case 'name-asc':
          return a.title.localeCompare(b.title, 'vi');
        case 'name-desc':
          return b.title.localeCompare(a.title, 'vi');
        case 'pinned-first':
          return Number(b.isPinned) - Number(a.isPinned) || b.updatedAt - a.updatedAt;
        default:
          return 0;
      }
    });

    if (section !== 'trash') {
      sorted.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
    }
    return sorted;
  }, [snippets, section, activeCategory, searchQuery, searchInCode, sortBy, filterType, filterTag]);

  const activeSnippet = editingId ? snippets.find((s) => s.id === editingId) ?? null : null;

  const updateSnippet = async (id, patch) => {
    await db.snippets.update(id, { ...patch, updatedAt: Date.now() });
  };

  const createSnippet = async (data) => {
    const id = crypto.randomUUID();
    const now = Date.now();
    await db.snippets.put({ ...data, id, createdAt: now, updatedAt: now });
    setSection(data.status === 'editing' ? 'in-progress' : 'archive');
    setActiveCategory('all');
    setReturnToShowcase(false);
    setEditingId(id);
    toast(`Đã tạo "${data.title}"`);
  };

  const duplicateSnippet = async (snippet) => {
    const id = crypto.randomUUID();
    const now = Date.now();
    await db.snippets.put({
      ...snippet,
      title: `${snippet.title} (bản sao)`,
      id,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    });
    toast(`Đã nhân bản "${snippet.title}"`);
  };

  const moveSnippetStatus = async (snippet, nextStatus) => {
    await db.snippets.update(snippet.id, {
      status: nextStatus,
      trashedAt: nextStatus === 'trashed' ? Date.now() : null,
      updatedAt: Date.now(),
    });
    toast(
      nextStatus === 'archived'
        ? `Đã chuyển "${snippet.title}" vào Lưu trữ`
        : nextStatus === 'editing'
        ? `Đã chuyển "${snippet.title}" về Đang làm`
        : `Đã chuyển "${snippet.title}" vào Thùng rác`,
      nextStatus === 'trashed' ? 'info' : 'success'
    );
  };

  const deleteSnippetForever = async (snippet) => {
    await db.snippets.delete(snippet.id);
    toast(`Đã xóa vĩnh viễn "${snippet.title}"`, 'info');
  };

  const togglePin = async (snippet) => {
    await db.snippets.update(snippet.id, { isPinned: !snippet.isPinned });
    toast(snippet.isPinned ? 'Đã bỏ ghim' : 'Đã ghim lên đầu', 'info');
  };

  const copySnippetPart = async (snippet, part) => {
    const content =
      part === 'combined'
        ? buildCombinedHtml(snippet)
        : part === 'html'
        ? snippet.html
        : part === 'css'
        ? snippet.css
        : snippet.js;
    await navigator.clipboard.writeText(content);
    toast(
      part === 'combined' ? 'Đã sao chép HTML gộp' : `Đã sao chép ${part.toUpperCase()}`
    );
  };

  const saveCategory = async (name, icon, color) => {
    const { editing } = categoryModal;
    if (editing) {
      await db.categories.update(editing.id, { name, icon, color });
      toast('Đã cập nhật danh mục');
    } else {
      await db.categories.put({
        id: crypto.randomUUID(),
        name,
        icon,
        color,
        createdAt: Date.now(),
      });
      toast(`Đã tạo danh mục "${name}"`);
    }
    setCategoryModal({ open: false, editing: null });
  };

  const deleteCategory = async (category) => {
    const items = await db.snippets.where('categoryId').equals(category.id).toArray();
    await db.transaction('rw', db.snippets, db.categories, async () => {
      await Promise.all(
        items.map((item) => db.snippets.update(item.id, { categoryId: UNCATEGORIZED_ID }))
      );
      await db.categories.delete(category.id);
    });
    if (activeCategory === category.id) setActiveCategory('all');
    toast(
      `Đã xóa "${category.name}" — ${items.length} đoạn mã được chuyển về Chưa phân loại`,
      'info'
    );
    setConfirmDeleteCategory(null);
  };

  const handleOpenShowcase = (snippet) => {
    const idx = filteredSnippets.findIndex((s) => s.id === snippet.id);
    setShowcaseState({ open: true, index: idx >= 0 ? idx : 0 });
  };

  const handleEditFromShowcase = (snippet) => {
    setReturnToShowcase(true);
    setShowcaseState((prev) => ({ ...prev, open: false }));
    setEditingId(snippet.id);
  };

  const handleEditorBack = () => {
    setEditingId(null);
    if (returnToShowcase && filteredSnippets.length > 0) {
      setReturnToShowcase(false);
      setShowcaseState((prev) => ({
        open: true,
        index: Math.min(prev.index, filteredSnippets.length - 1),
      }));
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 animate-pulse" />
          <span className="text-sm text-slate-500">Đang mở kho đoạn mã…</span>
        </div>
      </div>
    );
  }

  if (activeSnippet) {
    return (
      <div className="h-screen overflow-hidden">
        <SnippetEditor
          snippet={activeSnippet}
          theme={theme}
          onToggleTheme={toggleTheme}
          onChange={(patch) => updateSnippet(activeSnippet.id, patch)}
          onBack={handleEditorBack}
          toast={toast}
        />
        <ToastContainer toasts={toasts} dismiss={dismiss} />
      </div>
    );
  }

  const emptyMessage =
    section === 'trash'
      ? 'Thùng rác đang trống. Các đoạn mã đã xóa sẽ nằm ở đây.'
      : searchQuery || filterType || filterTag
      ? 'Không tìm thấy đoạn mã phù hợp với từ khóa hoặc bộ lọc.'
      : section === 'in-progress'
      ? 'Chưa có đoạn mã nào đang làm. Hãy tạo mới hoặc chuyển từ Lưu trữ về.'
      : 'Kho lưu trữ đang trống. Hoàn thiện bản nháp rồi chuyển vào đây.';

  return (
    <div className="h-screen flex overflow-hidden">
      <Sidebar
        section={section}
        onSection={setSection}
        activeCategory={activeCategory}
        onCategory={setActiveCategory}
        categories={categories}
        counts={categoryCounts}
        sectionCounts={sectionCounts}
        onManageCategory={(target) =>
          setCategoryModal({ open: true, editing: target === 'new' ? null : target })
        }
        onDeleteCategory={(cat) => setConfirmDeleteCategory(cat)}
        onOpenBackup={() => setBackupOpen(true)}
      />

      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-14 shrink-0 flex items-center gap-3 px-4 border-b border-ink-700 light-theme:border-slate-200 bg-ink-900 light-theme:bg-white">
          <h1 className="text-sm font-semibold text-slate-100 light-theme:text-slate-900 whitespace-nowrap">
            {section === 'trash'
              ? 'Thùng rác'
              : section === 'in-progress'
              ? 'Đang làm'
              : 'Lưu trữ'}
          </h1>

          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tiêu đề, mô tả, #thẻ…"
              className="input-base !pl-9 !py-1.5"
            />
          </div>

          <label className="hidden md:flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={searchInCode}
              onChange={(e) => setSearchInCode(e.target.checked)}
              className="accent-brand-500"
            />
            Tìm trong mã nguồn
          </label>

          <div className="flex items-center gap-1.5 ml-auto">
            <Dropdown
              trigger={
                <button type="button" className="btn-secondary !py-1.5 !px-2.5 text-xs">
                  <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">
                    {SORT_OPTIONS.find((opt) => opt.key === sortBy)?.label}
                  </span>
                </button>
              }
            >
              {(close) => (
                <>
                  <DropdownLabel>Sắp xếp theo</DropdownLabel>
                  {SORT_OPTIONS.map((opt) => (
                    <DropdownItem
                      key={opt.key}
                      label={opt.label}
                      onClick={() => {
                        setSortBy(opt.key);
                        close();
                      }}
                    />
                  ))}
                </>
              )}
            </Dropdown>

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="btn-secondary !py-1.5 !px-2.5 text-xs relative"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Bộ lọc</span>
                  {(filterType || filterTag) && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-brand-500" />
                  )}
                </button>
              }
            >
              {(close) => (
                <>
                  <DropdownLabel>Loại tệp</DropdownLabel>
                  {FILE_TYPE_FILTERS.map((type) => (
                    <DropdownItem
                      key={type}
                      label={type}
                      onClick={() => {
                        setFilterType((prev) => (prev === type ? null : type));
                        close();
                      }}
                    />
                  ))}
                  <DropdownDivider />
                  <DropdownLabel>Thẻ</DropdownLabel>
                  <div className="max-h-40 overflow-y-auto">
                    {allTags.length === 0 && (
                      <span className="px-2.5 py-1 text-xs text-slate-500 block">
                        Chưa có thẻ nào
                      </span>
                    )}
                    {allTags.map((tag) => (
                      <DropdownItem
                        key={tag}
                        label={`#${tag}`}
                        onClick={() => {
                          setFilterTag((prev) => (prev === tag ? null : tag));
                          close();
                        }}
                      />
                    ))}
                  </div>
                  {(filterType || filterTag) && (
                    <>
                      <DropdownDivider />
                      <DropdownItem
                        label="Xóa tất cả bộ lọc"
                        danger
                        onClick={() => {
                          setFilterType(null);
                          setFilterTag(null);
                          close();
                        }}
                      />
                    </>
                  )}
                </>
              )}
            </Dropdown>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="btn-primary !py-1.5 !px-3 text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Tạo mới
            </button>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </header>

        {(filterType || filterTag) && (
          <div className="flex items-center gap-2 px-4 py-2 border-b border-ink-700 light-theme:border-slate-200 bg-ink-900/50 light-theme:bg-slate-50 shrink-0">
            {filterType && (
              <FilterChip label={filterType} onClear={() => setFilterType(null)} />
            )}
            {filterTag && (
              <FilterChip label={`#${filterTag}`} onClear={() => setFilterTag(null)} />
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {filteredSnippets.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 text-slate-500">
              <div className="w-14 h-14 rounded-2xl bg-ink-800 light-theme:bg-slate-200 flex items-center justify-center text-2xl">
                {section === 'trash' ? '🗑️' : '📦'}
              </div>
              <p className="text-sm max-w-xs">{emptyMessage}</p>
              {section !== 'trash' && (
                <button
                  type="button"
                  onClick={() => setNewModalOpen(true)}
                  className="btn-secondary !py-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Tạo mới
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 justify-items-center [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
              {filteredSnippets.map((snippet) => (
                <SnippetCard
                  key={snippet.id}
                  snippet={snippet}
                  onOpenShowcase={() => handleOpenShowcase(snippet)}
                  onEdit={() => {
                    setReturnToShowcase(false);
                    setEditingId(snippet.id);
                  }}
                  onDuplicate={() => duplicateSnippet(snippet)}
                  onTogglePin={() => togglePin(snippet)}
                  onArchive={() => moveSnippetStatus(snippet, 'archived')}
                  onBackToEditing={() => moveSnippetStatus(snippet, 'editing')}
                  onTrash={() => moveSnippetStatus(snippet, 'trashed')}
                  onRestore={() => moveSnippetStatus(snippet, 'archived')}
                  onDeleteForever={() => setConfirmDeleteSnippet(snippet)}
                  onCopy={(part) => copySnippetPart(snippet, part)}
                  toast={toast}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {showcaseState.open && filteredSnippets.length > 0 && (
        <HeroShowcase
          snippets={filteredSnippets}
          activeIndex={Math.min(showcaseState.index, filteredSnippets.length - 1)}
          onIndexChange={(idx) => setShowcaseState({ open: true, index: idx })}
          onClose={() => setShowcaseState((prev) => ({ ...prev, open: false }))}
          onEdit={handleEditFromShowcase}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}

      <NewSnippetModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        onCreate={createSnippet}
      />

      <CategoryModal
        open={categoryModal.open}
        editing={categoryModal.editing}
        onClose={() => setCategoryModal({ open: false, editing: null })}
        onSave={saveCategory}
      />

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        snippets={snippets}
        categories={categories}
        toast={toast}
      />

      <ConfirmModal
        open={Boolean(confirmDeleteSnippet)}
        title="Xóa vĩnh viễn?"
        message={
          confirmDeleteSnippet
            ? `"${confirmDeleteSnippet.title}" sẽ bị xóa khỏi kho vĩnh viễn. Hành động này không thể hoàn tác.`
            : ''
        }
        confirmLabel="Xóa vĩnh viễn"
        onClose={() => setConfirmDeleteSnippet(null)}
        onConfirm={() => {
          if (confirmDeleteSnippet) deleteSnippetForever(confirmDeleteSnippet);
          setConfirmDeleteSnippet(null);
        }}
      />

      <ConfirmModal
        open={Boolean(confirmDeleteCategory)}
        title={confirmDeleteCategory ? `Xóa "${confirmDeleteCategory.name}"?` : ''}
        message="Các đoạn mã trong danh mục này sẽ được chuyển về Chưa phân loại — không có dữ liệu nào bị xóa."
        confirmLabel="Xóa danh mục"
        onClose={() => setConfirmDeleteCategory(null)}
        onConfirm={() => {
          if (confirmDeleteCategory) deleteCategory(confirmDeleteCategory);
        }}
      />

      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </div>
  );
}
