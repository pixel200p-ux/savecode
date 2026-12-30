import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { CATEGORY_COLORS } from '../db/seedData';

export default function CategoryModal({ editing, open, onClose, onSave }) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📁');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? '');
      setIcon(editing?.icon ?? '📁');
      setColor(editing?.color ?? CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]);
    }
  }, [open, editing]);

  const handleSubmit = () => {
    if (!name.trim()) return;
    onSave(name.trim(), icon || '📁', color);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Đổi tên danh mục' : 'Tạo danh mục mới'}
    >
      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            value={icon}
            onChange={(e) => setIcon(e.target.value.slice(0, 2))}
            className="input-base !w-14 text-center text-lg"
            aria-label="Biểu tượng"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            placeholder="Tên danh mục"
            className="input-base flex-1"
            autoFocus
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Màu sắc
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                className={`w-7 h-7 rounded-full transition ${
                  color === hex
                    ? 'ring-2 ring-offset-2 ring-offset-ink-850 ring-white scale-110'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`màu ${hex}`}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Hủy
          </button>
          <button type="button" onClick={handleSubmit} className="btn-primary">
            {editing ? 'Lưu' : 'Tạo'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
