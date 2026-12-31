import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Split from 'react-split';
import CodeMirror from '@uiw/react-codemirror';
import { html as htmlLang } from '@codemirror/lang-html';
import { css as cssLang } from '@codemirror/lang-css';
import { javascript as jsLang } from '@codemirror/lang-javascript';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Monitor,
  RefreshCw,
  Save,
  Smartphone,
  Tablet,
} from 'lucide-react';
import MetadataPanel from './MetadataPanel';
import ThemeToggle from './ThemeToggle';
import { useDebounce } from '../hooks/useDebounce';
import { buildCombinedHtml, buildEditorSrcDoc } from '../utils/preview';
import { openInNewTab } from '../utils/exportImport';

const TABS = [
  { key: 'html', label: 'HTML' },
  { key: 'css', label: 'CSS' },
  { key: 'js', label: 'JS' },
  { key: 'meta', label: 'Thông tin & Xem trước' },
];

const VIEWPORTS = [
  { key: 'desktop', label: 'Máy tính', icon: Monitor, width: '100%' },
  { key: 'tablet', label: 'Máy tính bảng', icon: Tablet, width: 768 },
  { key: 'mobile', label: 'Điện thoại', icon: Smartphone, width: 375 },
];

export default function SnippetEditor({
  snippet,
  theme,
  onToggleTheme,
  onChange,
  onBack,
  toast,
}) {
  const [activeTab, setActiveTab] = useState('html');
  const [viewport, setViewport] = useState('desktop');
  const [refreshKey, setRefreshKey] = useState(0);
  const [copiedKey, setCopiedKey] = useState(null);

  const [html, setHtml] = useState(snippet.html);
  const [css, setCss] = useState(snippet.css);
  const [js, setJs] = useState(snippet.js);
  const [title, setTitle] = useState(snippet.title);

  const debouncedHtml = useDebounce(html, 300);
  const debouncedCss = useDebounce(css, 300);
  const debouncedJs = useDebounce(js, 300);
  const debouncedTitle = useDebounce(title, 300);

  const snippetIdRef = useRef(snippet.id);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (snippet.id !== snippetIdRef.current) {
      snippetIdRef.current = snippet.id;
      setHtml(snippet.html);
      setCss(snippet.css);
      setJs(snippet.js);
      setTitle(snippet.title);
      setActiveTab('html');
    }
  }, [snippet]);

  // Tự động lưu sau khi ngừng gõ 300ms
  useEffect(() => {
    const patch = {};
    if (debouncedHtml !== snippet.html) patch.html = debouncedHtml;
    if (debouncedCss !== snippet.css) patch.css = debouncedCss;
    if (debouncedJs !== snippet.js) patch.js = debouncedJs;
    if (debouncedTitle !== snippet.title) patch.title = debouncedTitle;

    if (Object.keys(patch).length > 0) {
      onChange(patch);
    }
  }, [
    debouncedHtml,
    debouncedCss,
    debouncedJs,
    debouncedTitle,
    snippet.html,
    snippet.css,
    snippet.js,
    snippet.title,
    onChange,
  ]);

  // Lưu ngay lập tức vào IndexedDB và hiện thông báo
  const handleManualSave = useCallback(async () => {
    await onChange({
      html,
      css,
      js,
      title,
    });
    toast('Đã lưu đoạn mã');
  }, [css, html, js, onChange, title, toast]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleManualSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleManualSave]);

  const previewDoc = useMemo(
    () => buildEditorSrcDoc({ html: debouncedHtml, css: debouncedCss, js: debouncedJs }),
    [debouncedHtml, debouncedCss, debouncedJs]
  );

  const handleCopy = async (kind) => {
    const content =
      kind === 'combined'
        ? buildCombinedHtml({ ...snippet, html, css, js, title })
        : kind === 'html'
        ? html
        : kind === 'css'
        ? css
        : js;
    await navigator.clipboard.writeText(content);
    setCopiedKey(kind);
    setTimeout(() => setCopiedKey(null), 1500);
    toast(
      kind === 'combined'
        ? 'Đã sao chép HTML gộp vào bộ nhớ tạm'
        : `Đã sao chép ${kind.toUpperCase()} vào bộ nhớ tạm`
    );
  };

  const extensions = useMemo(
    () => ({
      html: [htmlLang({ autoCloseTags: true })],
      css: [cssLang()],
      js: [jsLang()],
    }),
    []
  );

  const activeViewportWidth = VIEWPORTS.find((v) => v.key === viewport).width;

  return (
    <div className="h-full flex flex-col bg-ink-950 light-theme:bg-slate-100">
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-ink-700 light-theme:border-slate-200 bg-ink-900 light-theme:bg-white shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="btn-ghost !px-2"
          title="Quay lại"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Đoạn mã chưa có tiêu đề"
          className="bg-transparent text-sm font-semibold text-slate-100 light-theme:text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-500/50 rounded px-1.5 py-0.5 min-w-0 flex-1"
        />
        <span className="text-[10px] font-mono text-slate-500">{snippet.version}</span>
        <button
          type="button"
          onClick={handleManualSave}
          className="btn-primary !py-1.5 !px-3 text-xs font-semibold"
          title="Lưu đoạn mã ngay"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Lưu</span>
        </button>
        <button
          type="button"
          onClick={() => handleCopy('combined')}
          className="btn-secondary !py-1.5 !px-2.5 text-xs"
          title="Sao chép HTML gộp"
        >
          {copiedKey === 'combined' ? (
            <Check className="w-3.5 h-3.5 text-success-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">Sao chép HTML gộp</span>
        </button>
        <button
          type="button"
          onClick={() => openInNewTab({ ...snippet, html, css, js, title })}
          className="btn-secondary !py-1.5 !px-2.5 text-xs"
          title="Mở trong tab mới"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Mở tab mới</span>
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <Split
        className="flex-1 flex min-h-0"
        sizes={[45, 55]}
        minSize={260}
        gutterSize={6}
        gutter={(_, direction) => {
          const el = document.createElement('div');
          el.className = `gutter gutter-${direction}`;
          el.style.cssText =
            'width:6px;cursor:col-resize;background:var(--gutter-bg,#232a3a);transition:background .15s;';
          return el;
        }}
      >
        <div className="flex flex-col min-w-0 bg-ink-900 light-theme:bg-white overflow-hidden">
          <div className="flex items-center gap-1 px-2 pt-1.5 pb-0 border-b border-ink-700 light-theme:border-slate-200 shrink-0 overflow-x-auto">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-t-md transition whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-ink-800 light-theme:bg-slate-100 text-brand-300 border border-b-0 border-ink-700 light-theme:border-slate-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            {activeTab === 'meta' ? (
              <div className="flex-1 overflow-y-auto p-4">
                <MetadataPanel snippet={snippet} onChange={onChange} toast={toast} />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-2 py-1 shrink-0">
                  <span className="text-[10px] font-mono text-slate-500 uppercase px-1">
                    {activeTab === 'html'
                      ? 'index.html'
                      : activeTab === 'css'
                      ? 'style.css'
                      : 'script.js'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(activeTab)}
                    className="btn-ghost !py-1 !px-1.5 text-[11px]"
                    title={`Sao chép ${activeTab.toUpperCase()}`}
                  >
                    {copiedKey === activeTab ? (
                      <Check className="w-3 h-3 text-success-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Sao chép
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-hidden">
                  <CodeMirror
                    value={activeTab === 'html' ? html : activeTab === 'css' ? css : js}
                    height="100%"
                    theme={theme}
                    extensions={extensions[activeTab]}
                    onChange={(val) => {
                      if (activeTab === 'html') setHtml(val);
                      else if (activeTab === 'css') setCss(val);
                      else setJs(val);
                    }}
                    basicSetup={{
                      foldGutter: false,
                      autocompletion: true,
                      highlightActiveLine: true,
                    }}
                    className="h-full text-sm"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col min-w-0 bg-ink-850 light-theme:bg-slate-200 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-ink-700 light-theme:border-slate-300 shrink-0">
            <div className="flex gap-0.5">
              {VIEWPORTS.map((vp) => (
                <button
                  key={vp.key}
                  type="button"
                  onClick={() => setViewport(vp.key)}
                  title={vp.label}
                  className={`p-1.5 rounded-md transition ${
                    viewport === vp.key
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-400 hover:bg-ink-700 light-theme:hover:bg-slate-300'
                  }`}
                >
                  <vp.icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
            <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
              {activeViewportWidth === '100%' ? '100%' : `${activeViewportWidth}px`}
            </span>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="btn-ghost !p-1.5"
              title="Làm mới xem trước"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-auto p-2 flex justify-center">
            <iframe
              key={`${refreshKey}-${snippet.id}`}
              title="live-preview"
              sandbox="allow-scripts allow-modals allow-popups allow-forms"
              srcDoc={previewDoc}
              className="bg-white rounded-lg shadow-lg border border-ink-600 light-theme:border-slate-300 transition-all duration-300"
              style={{ width: activeViewportWidth, height: '100%', minHeight: 300 }}
            />
          </div>
        </div>
      </Split>
    </div>
  );
}
