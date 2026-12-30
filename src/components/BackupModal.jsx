import React, { useRef, useState } from 'react';
import { FileJson, Download, Upload } from 'lucide-react';
import Modal from './Modal';
import { db } from '../db/database';
import { exportBackupJson, parseBackupJson } from '../utils/exportImport';

export default function BackupModal({ open, onClose, snippets, categories, toast }) {
  const fileInputRef = useRef(null);
  const [loadedBackup, setLoadedBackup] = useState(null);

  const handleExport = () => {
    exportBackupJson(snippets, categories);
    toast(`Đã xuất ${snippets.length} đoạn mã và ${categories.length} danh mục`);
  };

  const handleFileChange = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackupJson(String(reader.result));
        setLoadedBackup(parsed);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Nhập dữ liệu thất bại', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async (mode) => {
    if (!loadedBackup) return;
    try {
      if (mode === 'overwrite') {
        await db.transaction('rw', db.snippets, db.categories, async () => {
          await db.snippets.clear();
          await db.categories.clear();
          await db.snippets.bulkPut(loadedBackup.snippets);
          await db.categories.bulkPut(loadedBackup.categories);
        });
        toast(`Đã ghi đè bằng ${loadedBackup.snippets.length} đoạn mã`);
      } else {
        const existingSnippetIds = new Set((await db.snippets.toArray()).map((s) => s.id));
        const existingCategoryIds = new Set((await db.categories.toArray()).map((c) => c.id));
        const newSnippets = loadedBackup.snippets.filter((s) => !existingSnippetIds.has(s.id));
        const newCategories = loadedBackup.categories.filter((c) => !existingCategoryIds.has(c.id));
        await db.transaction('rw', db.snippets, db.categories, async () => {
          await db.snippets.bulkPut(newSnippets);
          await db.categories.bulkPut(newCategories);
        });
        toast(`Đã gộp ${newSnippets.length} đoạn mã mới, ${newCategories.length} danh mục mới`);
      }
      setLoadedBackup(null);
      onClose();
    } catch {
      toast('Nhập dữ liệu thất bại khi ghi vào cơ sở dữ liệu', 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Sao lưu & Khôi phục">
      {loadedBackup ? (
        <div className="space-y-4">
          <div className="card-surface p-3 text-sm space-y-1">
            <p className="text-slate-200 light-theme:text-slate-800 font-medium">
              Đã đọc tệp sao lưu
            </p>
            <p className="text-slate-400 text-xs">
              {loadedBackup.snippets.length} đoạn mã · {loadedBackup.categories.length} danh mục ·
              xuất lúc {new Date(loadedBackup.exportedAt).toLocaleString('vi-VN')}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Chọn chế độ nhập
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleImport('merge')}
                className="btn-secondary !py-2.5 flex-col !gap-1"
              >
                <span className="font-semibold text-brand-300">Gộp thêm</span>
                <span className="text-[10px] text-slate-500 font-normal">
                  Giữ dữ liệu cũ, thêm mục mới
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleImport('overwrite')}
                className="btn-secondary !py-2.5 flex-col !gap-1"
              >
                <span className="font-semibold text-danger-400">Ghi đè tất cả</span>
                <span className="text-[10px] text-slate-500 font-normal">
                  Thay thế toàn bộ dữ liệu
                </span>
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLoadedBackup(null)}
            className="btn-ghost text-xs"
          >
            Chọn tệp khác
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="card-surface p-4 flex items-start gap-3">
            <FileJson className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-slate-200 light-theme:text-slate-800">
                Xuất JSON
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tải xuống toàn bộ đoạn mã (Đang làm, Lưu trữ, Thùng rác) cùng danh mục thành một
                tệp sao lưu.
              </p>
              <button
                type="button"
                onClick={handleExport}
                className="btn-primary !py-1.5 !px-3 text-xs mt-2.5"
              >
                <Download className="w-3.5 h-3.5" /> Xuất bản sao lưu
              </button>
            </div>
          </div>
          <div className="card-surface p-4 flex items-start gap-3">
            <Upload className="w-5 h-5 text-accent-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-slate-200 light-theme:text-slate-800">
                Nhập JSON
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tải lên tệp sao lưu trước đó. Bạn sẽ chọn gộp thêm hoặc ghi đè trước khi dữ liệu
                được cập nhật.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary !py-1.5 !px-3 text-xs mt-2.5"
              >
                <Upload className="w-3.5 h-3.5" /> Chọn tệp sao lưu
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
              />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
