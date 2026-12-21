'use client';

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './icons';
import { FEATURES, useDemo, type FeatureId } from './state';

/** Menu horizontal acima do notebook; controla o conteúdo da tela (mesmo estado da sidebar). */
export function FeatureNavigation({ onSelect }: { onSelect: (feature: FeatureId) => void }) {
  const { state } = useDemo();
  const list = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    const place = () => {
      const button = node.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!button) return;
      setIndicator({ left: button.offsetLeft, width: button.offsetWidth });
      // No celular o menu rola na horizontal: centraliza o item ativo sempre que ele não estiver
      // inteiramente visível fora das bordas esmaecidas (sem rolar a página).
      const edge = node.scrollWidth > node.clientWidth ? 28 : 0;
      const right = button.offsetLeft + button.offsetWidth;
      if (button.offsetLeft < node.scrollLeft + edge || right > node.scrollLeft + node.clientWidth - edge) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        node.scrollTo({
          left: button.offsetLeft - (node.clientWidth - button.offsetWidth) / 2,
          behavior: reduce ? 'auto' : 'smooth',
        });
      }
      updateFade();
    };
    const updateFade = () => {
      const max = node.scrollWidth - node.clientWidth;
      node.dataset.fadeStart = node.scrollLeft > 4 ? 'true' : 'false';
      node.dataset.fadeEnd = max > 4 && node.scrollLeft < max - 4 ? 'true' : 'false';
    };
    node.addEventListener('scroll', updateFade, { passive: true });
    place();
    const observer = new ResizeObserver(place);
    observer.observe(node);
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', updateFade);
    };
  }, [state.feature]);

  function onKey(e: KeyboardEvent, index: number) {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const target =
      e.key === 'Home' ? 0 : e.key === 'End' ? FEATURES.length - 1 : delta ? (index + delta + FEATURES.length) % FEATURES.length : null;
    if (target === null) return;
    e.preventDefault();
    onSelect(FEATURES[target].id);
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[target]?.focus();
  }

  return (
    <div className="wd-features" ref={list} role="tablist" aria-label="Funcionalidades do Django Wealth">
      {FEATURES.map((f, i) => {
        const selected = state.feature === f.id;
        return (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="wd-panel"
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(f.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <Icon name={f.icon} />
            {f.label}
          </button>
        );
      })}
      {indicator && (
        <i className="wd-features-indicator" style={{ left: indicator.left, width: indicator.width }} aria-hidden="true" />
      )}
    </div>
  );
}
