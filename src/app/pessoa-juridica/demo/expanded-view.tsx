'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useEscape } from './escape';
import { Icon } from './icons';

/**
 * Overlay de tela ampliada. Recebe a mesma aplicação (não há cópia): enquanto aberto, o notebook
 * deixa de renderizá-la. Esc fecha, o foco fica preso no diálogo e volta ao botão de origem.
 */
export function ExpandedView({
  children,
  onClose,
  returnFocus,
}: {
  children: ReactNode;
  onClose: () => void;
  returnFocus: HTMLElement | null;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEscape(onClose, true, 0);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialog.current) return;
      const focusable = [
        ...dialog.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input, [tabindex]:not([tabindex="-1"]), a[href]',
        ),
      ].filter((el) => el.offsetParent !== null);
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overflow = previous;
      returnFocus?.focus({ preventScroll: true });
    };
  }, [returnFocus]);

  return createPortal(
    <div className="wd-root wd-expanded" role="dialog" aria-modal="true" aria-label="Demonstração ampliada do Django Wealth" ref={dialog}>
      <div className="wd-expanded-bar">
        <span>
          Django Wealth <small>Demonstração interativa · dados ilustrativos</small>
        </span>
        <button type="button" ref={close} onClick={onClose}>
          <Icon name="close" />
          Fechar
        </button>
      </div>
      <div className="wd-expanded-body">{children}</div>
    </div>,
    document.body,
  );
}
