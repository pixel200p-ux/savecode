import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { useCategories } from '../hooks/useSnippets';

const PREVIEW_MODES = [
  {
    key: 'custom',
    label: 'Bản xem trước tùy chỉnh',
    hint: 'Chỉ khác mã gốc khi có nội dung tùy chỉnh; ô trống sẽ dùng mã gốc',
  },
  {
    key: 'source',
    label: 'Mã nguồn gốc',
    hint: 'Hiển thị HTML/CSS gốc; JS chỉ chạy khi rê chuột vào thẻ',
  },
  {
    key: 'image',
    label: 'Ảnh tĩnh / GIF',
    hint: 'Hiển thị ảnh hoặc GIF đã chọn thay cho bản xem trước mã',
  },
];

export default function MetadataPanel({ snippet, onChange, toast }) {
  const categories = useCategories();
  const [tagInput, setTagInput] = useState('');

  const addTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean || snippet.tags.includes(clean)) {
      setTagInput('');
      return;
    }
    onChange({ tags: [...snippet.tags, clean] });
    setTagInput('');
  };

  const handleImageUpload = (file) => {
    if (file.size > 2 * 1024 * 1024) {
      toast('Ảnh lớn hơn 2MB — vui lòng chọn tệp nhỏ hơn', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChange({ previewMode: 'image', previewImageUrl: String(reader.result) });
      toast('Đã tải lên ảnh xem trước');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <section>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Mô tả
        </label>
        <textarea
          value={snippet.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={3}
          placeholder="Đoạn mã này làm gì? Dùng trong trường hợp nào?"
          className="input-base resize-y"
        />
      </section>

      <section>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Danh mục
        </label>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChange({ categoryId: cat.id })}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition ${
                snippet.categoryId === cat.id
                  ? 'border-transparent text-white'
                  : 'border-ink-600 text-slate-400 hover:text-slate-200 hover:border-ink-500'
              }`}
              style={snippet.categoryId === cat.id ? { backgroundColor: cat.color } : undefined}
            >
              <span>{cat.icon}</span> {cat.name}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Thẻ (Tags)
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {snippet.tags.map((tag) => (
            <span
              key={tag}
              className="flex items-center gap-1 text-xs bg-brand-500/15 text-brand-300 px-2 py-0.5 rounded-full font-mono"
            >
              #{tag}
              <button
                type="button"
                onClick={() => onChange({ tags: snippet.tags.filter((t) => t !== tag) })}
                className="hover:text-danger-400"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {snippet.tags.length === 0 && (
            <span className="text-xs text-slate-500">Chưa có thẻ nào</span>
          )}
        </div>
        <input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder="Nhập thẻ và nhấn Enter (ví dụ: dark-mode)"
          className="input-base"
        />
      </section>

      <section>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Phiên bản
        </label>
        <input
          value={snippet.version}
          onChange={(e) => onChange({ version: e.target.value })}
          placeholder="v1.0"
          className="input-base font-mono"
        />
      </section>

      <section className="card-surface p-4">
        <h3 className="text-sm font-semibold text-slate-200 light-theme:text-slate-800 mb-1">
          Xem trước trên thẻ
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          Ở chế độ mã, HTML/CSS tĩnh luôn hiển thị; JavaScript chỉ chạy khi rê chuột vào thẻ.
        </p>
        <div className="space-y-2">
          {PREVIEW_MODES.map((mode) => (
            <label
              key={mode.key}
              className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition ${
                snippet.previewMode === mode.key
                  ? 'border-brand-500/60 bg-brand-500/10'
                  : 'border-ink-600 hover:border-ink-500 light-theme:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="previewMode"
                checked={snippet.previewMode === mode.key}
                onChange={() => onChange({ previewMode: mode.key })}
                className="mt-0.5 accent-brand-500"
              />
              <div>
                <div className="text-sm text-slate-200 light-theme:text-slate-800">
                  {mode.label}
                </div>
                <div className="text-[11px] text-slate-500">{mode.hint}</div>
              </div>
            </label>
          ))}
        </div>

        {snippet.previewMode === 'custom' && (
          <div className="mt-3 grid grid-cols-1 gap-2">
            <textarea
              value={snippet.previewCustomHtml}
              onChange={(e) => onChange({ previewCustomHtml: e.target.value })}
              rows={3}
              placeholder="HTML xem trước (để trống sẽ dùng HTML chính)"
              className="input-base font-mono text-xs"
            />
            <textarea
              value={snippet.previewCustomCss}
              onChange={(e) => onChange({ previewCustomCss: e.target.value })}
              rows={3}
              placeholder="CSS xem trước (để trống sẽ dùng CSS chính)"
              className="input-base font-mono text-xs"
            />
            <textarea
              value={snippet.previewCustomJs}
              onChange={(e) => onChange({ previewCustomJs: e.target.value })}
              rows={3}
              placeholder="JS xem trước (để trống sẽ dùng JS chính)"
              className="input-base font-mono text-xs"
            />
          </div>
        )}

        {snippet.previewMode === 'image' && (
          <div className="mt-3 space-y-2">
            <input
              value={(snippet.previewImageUrl || '').startsWith('data:') ? '' : snippet.previewImageUrl || ''}
              onChange={(e) => onChange({ previewImageUrl: e.target.value })}
              placeholder="Dán đường dẫn ảnh (https://...)"
              className="input-base"
            />
            <label className="btn-secondary cursor-pointer !py-1.5 text-xs w-fit">
              <Upload className="w-3.5 h-3.5" /> Tải ảnh lên (tối đa 2MB)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
              />
            </label>
            {snippet.previewImageUrl && (
              <div className="relative w-40 rounded-lg overflow-hidden border border-ink-600">
                <img
                  src={snippet.previewImageUrl}
                  alt="Xem trước"
                  className="w-full h-24 object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChange({ previewImageUrl: '' })}
                  className="absolute top-1 right-1 p-0.5 bg-black/60 rounded text-white hover:bg-danger-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            {!snippet.previewImageUrl && (
              <p className="text-xs text-slate-500">
                Chưa có ảnh; thẻ sẽ tạm hiển thị mã nguồn cho đến khi bạn thêm ảnh.
              </p>
            )}
          </div>
        )}
      </section>

      <section>
        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
          Trạng thái
        </label>
        <div className="flex gap-1.5">
          {[
            { key: 'editing', label: 'Đang làm' },
            { key: 'archived', label: 'Lưu trữ' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onChange({ status: item.key })}
              className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                snippet.status === item.key
                  ? 'bg-brand-600 border-brand-600 text-white'
                  : 'border-ink-600 text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
