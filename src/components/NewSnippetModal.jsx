import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { UNCATEGORIZED_ID } from '../db/seedData';

export default function NewSnippetModal({ open, onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('editing');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle('');
      setStatus('editing');
      setError('');
    }
  }, [open]);

  const handleCreate = () => {
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề cho đoạn mã.');
      return;
    }
    onCreate({
      title: title.trim(),
      description: '',
      status,
      categoryId: UNCATEGORIZED_ID,
      tags: [],
      sourceUrl: '',
      version: 'v1.0',
      html: '',
      css: '',
      js: '',
      previewMode: 'custom',
      previewCustomHtml: '',
      previewCustomCss: '',
      previewCustomJs: '',
      previewImageUrl: '',
      isPinned: false,
      trashedAt: null,
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Tạo đoạn mã mới">
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Tiêu đề
          </label>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="Ví dụ: Thẻ kính mờ Glassmorphism"
            className="input-base"
          />
          {error && <p className="text-xs text-danger-400 mt-1">{error}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Lưu vào
          </label>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setStatus('editing')}
              className={`flex-1 py-2 rounded-lg text-xs border transition ${
                status === 'editing'
                  ? 'bg-brand-600 border-brand-600 text-white'
                  : 'border-ink-600 text-slate-400'
              }`}
            >
              Đang làm (Nháp)
            </button>
            <button
              type="button"
              onClick={() => setStatus('archived')}
              className={`flex-1 py-2 rounded-lg text-xs border transition ${
                status === 'archived'
                  ? 'bg-brand-600 border-brand-600 text-white'
                  : 'border-ink-600 text-slate-400'
              }`}
            >
              Lưu trữ (Kho)
            </button>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary">
            Hủy
          </button>
          <button type="button" onClick={handleCreate} className="btn-primary">
            Tạo &amp; Chỉnh sửa
          </button>
        </div>
      </div>
    </Modal>
  );
}
