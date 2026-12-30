import React, { useState } from 'react';
import {
  Archive,
  Bookmark,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  MousePointer2,
  PenLine,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  Dropdown,
  DropdownDivider,
  DropdownItem,
  DropdownLabel,
} from './Dropdown';
import { buildCardSrcDoc, detectSnippetType, getPreviewParts } from '../utils/preview';
import {
  downloadSingleRaw,
  downloadSingleZip,
  downloadSnippetZip,
  openInNewTab,
} from '../utils/exportImport';
import { formatRelativeTime } from '../utils/format';

const TYPE_BADGES = {
  HTML: {
    label: 'HTML',
    cls: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
  },
  'HTML+CSS': {
    label: 'HTML+CSS',
    cls: 'bg-brand-500/20 text-brand-300 border-brand-400/40',
  },
  'HTML+CSS+JS': {
    label: 'HTML+CSS+JS',
    cls: 'bg-success-500/20 text-success-400 border-success-400/40',
  },
};

function IconButton({ children, title, onClick }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-ink-700 transition light-theme:hover:bg-slate-200 light-theme:hover:text-slate-700"
    >
      {children}
    </button>
  );
}

function CardActions({
  snippet,
  onEdit,
  onDuplicate,
  onTogglePin,
  onArchive,
  onBackToEditing,
  onTrash,
  onRestore,
  onDeleteForever,
  onCopy,
  toast,
}) {
  return (
    <>
      <IconButton
        title="Mở trong tab mới"
        onClick={() => {
          openInNewTab(snippet);
          toast('Đã mở trong tab mới', 'info');
        }}
      >
        <ExternalLink className="w-3.5 h-3.5" />
      </IconButton>

      <Dropdown
        trigger={
          <IconButton title="Tải xuống">
            <Download className="w-3.5 h-3.5" />
          </IconButton>
        }
      >
        {(close) => (
          <>
            <DropdownLabel>Tùy chọn tải xuống</DropdownLabel>
            <DropdownItem
              icon={<FileCode />}
              label="Tải tất cả (.zip)"
              onClick={() => {
                downloadSnippetZip(snippet);
                toast(`Đang tải "${snippet.title}.zip"`);
                close();
              }}
            />
            <DropdownDivider />
            <DropdownLabel>Từng tệp riêng lẻ</DropdownLabel>
            <div className="flex gap-1 px-1.5 pb-1">
              {['html', 'css', 'js'].map((part) => {
                const empty =
                  part === 'html'
                    ? !snippet.html?.trim()
                    : part === 'css'
                    ? !snippet.css?.trim()
                    : !snippet.js?.trim();
                return (
                  <button
                    key={part}
                    type="button"
                    disabled={empty}
                    onClick={() => {
                      downloadSingleRaw(snippet, part);
                      toast(`Đang tải tệp ${part.toUpperCase()}`);
                    }}
                    className={`flex-1 text-[11px] font-mono py-1.5 rounded-md border transition ${
                      empty
                        ? 'opacity-30 border-ink-600 text-slate-500'
                        : 'border-ink-600 text-slate-300 hover:bg-ink-700 hover:text-white'
                    }`}
                  >
                    {part.toUpperCase()}
                  </button>
                );
              })}
            </div>
            <DropdownDivider />
            <DropdownLabel>Từng tệp nén (.zip)</DropdownLabel>
            <div className="flex gap-1 px-1.5 pb-1">
              {['html', 'css', 'js'].map((part) => {
                const empty =
                  part === 'html'
                    ? !snippet.html?.trim()
                    : part === 'css'
                    ? !snippet.css?.trim()
                    : !snippet.js?.trim();
                return (
                  <button
                    key={part}
                    type="button"
                    disabled={empty}
                    onClick={() => {
                      downloadSingleZip(snippet, part);
                      toast(`Đang tải ${part.toUpperCase()}.zip`);
                    }}
                    className={`flex-1 text-[11px] font-mono py-1.5 rounded-md border transition ${
                      empty
                        ? 'opacity-30 border-ink-600 text-slate-500'
                        : 'border-ink-600 text-slate-300 hover:bg-ink-700 hover:text-white'
                    }`}
                  >
                    {part.toUpperCase()}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </Dropdown>

      <Dropdown
        trigger={
          <IconButton title="Thêm tùy chọn">
            <PenLine className="w-3.5 h-3.5" />
          </IconButton>
        }
      >
        {(close) => (
          <>
            {snippet.status !== 'trashed' && (
              <DropdownItem
                icon={<Pencil />}
                label="Chỉnh sửa"
                onClick={() => {
                  onEdit();
                  close();
                }}
              />
            )}
            <DropdownItem
              icon={<Copy />}
              label="Nhân bản"
              onClick={() => {
                onDuplicate();
                close();
              }}
            />
            {snippet.status === 'archived' ? (
              <DropdownItem
                icon={<Undo2 />}
                label="Chuyển về Đang làm"
                onClick={() => {
                  onBackToEditing();
                  close();
                }}
              />
            ) : snippet.status === 'editing' ? (
              <DropdownItem
                icon={<Archive />}
                label="Chuyển vào Lưu trữ"
                onClick={() => {
                  onArchive();
                  close();
                }}
              />
            ) : (
              <DropdownItem
                icon={<Undo2 />}
                label="Khôi phục"
                onClick={() => {
                  onRestore();
                  close();
                }}
              />
            )}
            {snippet.status !== 'trashed' && (
              <DropdownItem
                icon={snippet.isPinned ? <PinOff /> : <Pin />}
                label={snippet.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                onClick={() => {
                  onTogglePin();
                  close();
                }}
              />
            )}
            <DropdownDivider />
            <DropdownLabel>Sao chép mã</DropdownLabel>
            <DropdownItem
              icon={<Copy />}
              label="Sao chép HTML"
              onClick={() => {
                onCopy('html');
                close();
              }}
            />
            <DropdownItem
              icon={<Copy />}
              label="Sao chép CSS"
              disabled={!snippet.css?.trim()}
              onClick={() => {
                onCopy('css');
                close();
              }}
            />
            <DropdownItem
              icon={<Copy />}
              label="Sao chép JS"
              disabled={!snippet.js?.trim()}
              onClick={() => {
                onCopy('js');
                close();
              }}
            />
            <DropdownItem
              icon={<FileCode />}
              label="Sao chép HTML gộp"
              onClick={() => {
                onCopy('combined');
                close();
              }}
            />
            <DropdownDivider />
            {snippet.status === 'trashed' ? (
              <DropdownItem
                icon={<Trash2 />}
                label="Xóa vĩnh viễn"
                danger
                onClick={() => {
                  onDeleteForever();
                  close();
                }}
              />
            ) : (
              <DropdownItem
                icon={<Trash2 />}
                label="Chuyển vào thùng rác"
                danger
                onClick={() => {
                  onTrash();
                  close();
                }}
              />
            )}
          </>
        )}
      </Dropdown>
    </>
  );
}

export default function SnippetCard({
  snippet,
  onOpenShowcase,
  onEdit,
  onDuplicate,
  onTogglePin,
  onArchive,
  onBackToEditing,
  onTrash,
  onRestore,
  onDeleteForever,
  onCopy,
  toast,
}) {
  const [hovered, setHovered] = useState(false);
  const typeBadge = TYPE_BADGES[detectSnippetType(snippet)];
  const statusBadge =
    snippet.status === 'trashed'
      ? { label: 'Thùng rác', cls: 'bg-danger-500/15 text-danger-400 border-danger-500/30' }
      : snippet.status === 'editing'
      ? { label: 'Bản nháp', cls: 'bg-warning-500/15 text-warning-400 border-warning-500/30' }
      : null;

  const previewParts = getPreviewParts(snippet);
  const staticDoc = buildCardSrcDoc(previewParts, { runScript: false, freezeAnimations: true });
  const imagePreview =
    snippet.previewMode === 'image' && Boolean(snippet.previewImageUrl);
  const liveDoc = hovered && !imagePreview ? buildCardSrcDoc(previewParts) : null;

  return (
    <div
      className="relative min-h-[470px] w-full max-w-[360px] aspect-[0.7] card-surface !rounded-[1.75rem] !p-0 overflow-hidden group cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:shadow-2xl hover:shadow-black/50 animate-fade-in"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="absolute inset-0 overflow-hidden bg-black"
        onClick={onOpenShowcase}
      >
        {imagePreview ? (
          <img
            src={snippet.previewImageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <iframe
            key={`${snippet.id}-${hovered ? 'live' : 'static'}`}
            title={`preview-${snippet.id}`}
            sandbox={hovered ? 'allow-scripts' : ''}
            srcDoc={liveDoc ?? staticDoc}
            className="absolute inset-0 h-full w-full border-0 pointer-events-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent via-45% to-black/95" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      </div>

      <div
        className="relative z-10 flex h-full flex-col justify-end p-6 pt-20"
        onClick={onOpenShowcase}
      >
        <div className="absolute top-4 left-4 right-4 flex gap-1.5 pointer-events-none">
          <span
            className={`text-[10px] font-semibold px-2 py-1 rounded-full border backdrop-blur-md ${typeBadge.cls}`}
          >
            {typeBadge.label}
          </span>
          {statusBadge && (
            <span
              className={`text-[10px] font-semibold px-2 py-1 rounded-full border backdrop-blur-md ${statusBadge.cls}`}
            >
              {statusBadge.label}
            </span>
          )}
          {snippet.isPinned && (
            <span className="text-[10px] font-semibold px-2 py-1 rounded-full border bg-warning-500/15 text-warning-300 border-warning-400/40 backdrop-blur-md flex items-center gap-1">
              <Pin className="w-2.5 h-2.5" /> Ghim
            </span>
          )}
        </div>

        {!liveDoc && !imagePreview && (
          <span className="absolute top-4 right-4 flex items-center gap-1 text-[10px] px-2 py-1 rounded-full border border-white/15 text-slate-200 bg-black/45 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
            <MousePointer2 className="w-3 h-3" /> Rê chuột để chạy
          </span>
        )}

        <div className="mt-auto">
          <h3 className="text-[22px] font-bold leading-[1.12] tracking-tight text-white drop-shadow-md mb-3">
            {snippet.title}
          </h3>
          {snippet.description && (
            <p className="text-[13px] text-slate-300 leading-relaxed line-clamp-3 mb-6 drop-shadow">
              {snippet.description}
            </p>
          )}
          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
            <span className="opacity-90 flex items-center gap-1.5">
              <Pencil className="w-3 h-3 text-slate-400" /> {formatRelativeTime(snippet.updatedAt)}
            </span>
            <div
              className="flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="flex items-center gap-1 text-white">
                <Bookmark className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400" />
                {snippet.isPinned ? 'Đã ghim' : snippet.version}
              </span>
              <CardActions
                snippet={snippet}
                onEdit={onEdit}
                onDuplicate={onDuplicate}
                onTogglePin={onTogglePin}
                onArchive={onArchive}
                onBackToEditing={onBackToEditing}
                onTrash={onTrash}
                onRestore={onRestore}
                onDeleteForever={onDeleteForever}
                onCopy={onCopy}
                toast={toast}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
