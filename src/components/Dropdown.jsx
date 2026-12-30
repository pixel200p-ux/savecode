import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function Dropdown({ trigger, children, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (
        !triggerRef.current?.contains(e.target) &&
        !menuRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const anchor = triggerRef.current?.getBoundingClientRect();
      if (!anchor || !menuRef.current) return;

      const menu = menuRef.current;
      const width = menu.offsetWidth;
      const height = menu.offsetHeight;
      const left = align === 'right' ? anchor.right - width : anchor.left;
      const spaceBelow = window.innerHeight - anchor.bottom - 8;
      const placeAbove = height > spaceBelow && anchor.top > spaceBelow;
      const top = placeAbove ? anchor.top - height - 6 : anchor.bottom + 6;

      setPosition({
        left: Math.max(8, Math.min(left, window.innerWidth - width - 8)),
        top: Math.max(8, Math.min(top, window.innerHeight - height - 8)),
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [align, open]);

  return (
    <>
      <div
        ref={triggerRef}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        {trigger}
      </div>
      {open && (
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[10000] min-w-[210px] max-w-[calc(100vw-16px)] overflow-y-auto card-surface !rounded-lg p-1.5 shadow-xl shadow-black/40 animate-scale-in"
            style={{
              left: position?.left ?? 8,
              top: position?.top ?? 8,
              maxHeight: 'calc(100vh - 16px)',
              visibility: position ? 'visible' : 'hidden',
            }}
          >
            {children(() => setOpen(false))}
          </div>,
          document.body
        )
      )}
    </>
  );
}

export function DropdownItem({ icon, label, onClick, danger, disabled, hint }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-sm text-left transition ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-ink-700'
      } ${
        danger ? 'text-danger-400 hover:!bg-danger-600/15' : 'text-slate-200'
      } light-theme:hover:bg-slate-100 light-theme:text-slate-700`}
    >
      {icon && <span className="text-slate-400 [&>svg]:w-4 [&>svg]:h-4">{icon}</span>}
      <span className="flex-1">{label}</span>
      {hint && <span className="text-[11px] text-slate-500 font-mono">{hint}</span>}
    </button>
  );
}

export function DropdownLabel({ children }) {
  return (
    <div className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
      {children}
    </div>
  );
}

export function DropdownDivider() {
  return <div className="my-1 h-px bg-ink-700 light-theme:bg-slate-200" />;
}
