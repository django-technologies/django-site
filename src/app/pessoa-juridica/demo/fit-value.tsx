'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Valor que nunca transborda: mostra a forma completa quando cabe na largura real do contêiner e,
 * caso contrário, a forma abreviada (ex.: "R$ 248,75 mi"), mantendo o valor completo na dica e para
 * leitores de tela. A medição usa uma cópia invisível do texto completo.
 */
export function FitValue({ full, compact }: { full: string; compact: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const shortProbe = useRef<HTMLSpanElement>(null);
  const [short, setShort] = useState(false);
  // Último recurso: se nem a forma abreviada couber, o valor quebra a linha em vez de transbordar.
  const [wrap, setWrap] = useState(false);

  useLayoutEffect(() => {
    const node = box.current;
    const measure = probe.current;
    if (!node || !measure) return;
    const check = () => {
      const parent = node.parentElement ?? node;
      const st = getComputedStyle(parent);
      const available = parent.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight);
      setShort(measure.offsetWidth > available + 0.5);
      setWrap((shortProbe.current?.offsetWidth ?? 0) > available + 0.5);
    };
    const observer = new ResizeObserver(check);
    observer.observe(node.parentElement ?? node);
    return () => observer.disconnect();
  }, [full]);

  const abbreviated = short && compact !== full;
  return (
    <span className="wd-fit" ref={box} title={abbreviated ? full : undefined} data-wrap={(abbreviated && wrap) || undefined}>
      <span aria-hidden={abbreviated || undefined}>{abbreviated ? compact : full}</span>
      {abbreviated && <span className="wd-sr">{full}</span>}
      <span className="wd-fit-probe" ref={probe} aria-hidden="true">
        {full}
      </span>
      <span className="wd-fit-probe" ref={shortProbe} aria-hidden="true">
        {compact}
      </span>
    </span>
  );
}
