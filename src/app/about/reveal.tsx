'use client';

import { useEffect } from 'react';

/**
 * Revela os blocos marcados com data-reveal quando entram na viewport.
 * Sem JavaScript, sem IntersectionObserver ou com movimento reduzido, nada é escondido:
 * o conteúdo é renderizado visível e só os blocos ainda fora da tela são "armados".
 */
export function Reveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = [...document.querySelectorAll<HTMLElement>('main [data-reveal]')].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.visible = '';
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );
    for (const el of targets) {
      el.dataset.armed = '';
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);
  return null;
}
