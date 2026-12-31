import React, { useCallback, useEffect, useRef } from 'react';
import ThemeToggle from './ThemeToggle';
import { buildShowcaseDoc } from '../utils/preview';
import { openInNewTab } from '../utils/exportImport';

export default function HeroShowcase({
  snippets,
  activeIndex,
  onIndexChange,
  onClose,
  onEdit,
  theme,
  onToggleTheme,
}) {
  const iframeRef = useRef(null);
  const rightRef = useRef(null);
  const titleRef = useRef(null);

  const snippet = snippets[activeIndex] || null;

  const syncPreviewCenter = useCallback(() => {
    const iframe = iframeRef.current;
    const rightEl = rightRef.current;
    if (!iframe || !rightEl) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc?.documentElement) return;
      if (window.innerWidth > 820) {
        const anchor = titleRef.current || rightEl;
        const textLeft = anchor.getBoundingClientRect().left;
        const padRight = Math.max(0, window.innerWidth - textLeft);
        doc.documentElement.style.setProperty('--cv-pad-right', `${padRight}px`);
      } else {
        doc.documentElement.style.setProperty('--cv-pad-right', '0px');
      }
    } catch {
      // Bỏ qua lỗi cross-origin nếu có
    }
  }, []);

  const step = useCallback(
    (delta) => {
      if (snippets.length <= 1) return;
      onIndexChange((activeIndex + delta + snippets.length) % snippets.length);
    },
    [activeIndex, onIndexChange, snippets.length]
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && snippets.length > 1) step(-1);
      else if (e.key === 'ArrowRight' && snippets.length > 1) step(1);
    };

    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', syncPreviewCenter);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', syncPreviewCenter);
    };
  }, [onClose, snippets.length, step, syncPreviewCenter]);

  if (!snippet) return null;

  const rawTitle = (snippet.title || 'XEM TRƯỚC MÃ').trim();
  const words = rawTitle.split(/\s+/);
  const srcDoc = buildShowcaseDoc(snippet);

  return (
    <div id="cv-hero-overlay" className="cv-hero-overlay">
      <div className="absolute top-4 right-4 z-[10001]">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div className="cv-hero-left">
        <iframe
          key={`${snippet.id}-${snippet.updatedAt}`}
          ref={iframeRef}
          title={`showcase-${snippet.id}`}
          className="cv-hero-iframe"
          sandbox="allow-scripts allow-same-origin allow-modals allow-popups allow-forms"
          srcDoc={srcDoc}
          onLoad={syncPreviewCenter}
        />
      </div>

      <div ref={rightRef} className="cv-hero-right">
        <p className="cv-hero-eyebrow">TRÌNH CHIẾU MÃ TRỰC TIẾP</p>
        <h2 ref={titleRef} className="cv-hero-title">
          {words.length >= 2 ? (
            <>
              {words[0]} <span className="cv-hero-accent">{words[1]}</span>
              {words.length > 2 && (
                <>
                  <br />
                  {words.slice(2).join(' ')}
                </>
              )}
            </>
          ) : (
            <span className="cv-hero-accent">{rawTitle}</span>
          )}
        </h2>
        {snippet.description && <p className="cv-hero-desc">{snippet.description}</p>}
        <div className="cv-hero-divider" />
        <div className="cv-hero-ctas">
          <button
            type="button"
            className="cv-hero-cta-primary"
            onClick={() => onEdit(snippet)}
          >
            CHỈNH SỬA
          </button>
          <button
            type="button"
            className="cv-hero-cta-secondary"
            onClick={() => openInNewTab(snippet)}
          >
            MỞ TAB MỚI
          </button>
        </div>
      </div>

      <button
        type="button"
        className="cv-hero-back"
        title="Quay lại danh sách thẻ (Esc)"
        onClick={onClose}
      >
        &#8592;
      </button>

      <div className="cv-hero-counter">
        {activeIndex + 1} / {snippets.length}
      </div>

      {snippets.length > 1 && (
        <>
          <button
            type="button"
            className="cv-hero-nav cv-hero-prev"
            title="Trước (←)"
            onClick={() => step(-1)}
          >
            &#8249;
          </button>
          <button
            type="button"
            className="cv-hero-nav cv-hero-next"
            title="Tiếp (→)"
            onClick={() => step(1)}
          >
            &#8250;
          </button>
        </>
      )}
    </div>
  );
}
