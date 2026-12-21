'use client';

import { useEffect, useRef } from 'react';

/**
 * Camadas que fecham com Esc. Apenas uma responde por vez: a de maior prioridade e, entre iguais, a
 * aberta mais recentemente. Prioridades: 0 = modo ampliado; 1 = painéis internos; 2 = seletores.
 * (A prioridade é necessária porque, ao ampliar com um painel aberto, os efeitos dos filhos rodam
 * antes dos do overlay.)
 */
type Entry = { current: () => void; priority: number; order: number };
const stack: Entry[] = [];
let counter = 0;

function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !stack.length) return;
  e.preventDefault();
  const top = stack.reduce((a, b) => (b.priority > a.priority || (b.priority === a.priority && b.order > a.order) ? b : a));
  top.current();
}

export function useEscape(handler: () => void, active = true, priority = 1) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    if (!active) return;
    const entry: Entry = { current: () => latest.current(), priority, order: ++counter };
    if (!stack.length) document.addEventListener('keydown', onKey);
    stack.push(entry);
    return () => {
      stack.splice(stack.indexOf(entry), 1);
      if (!stack.length) document.removeEventListener('keydown', onKey);
    };
  }, [active, priority]);
}
