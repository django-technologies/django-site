'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExpandedView } from './expanded-view';
import { FeatureNavigation } from './feature-navigation';
import { Icon } from './icons';
import { LaptopFrame } from './laptop-frame';
import { DemoProvider, useDemo, type FeatureId } from './state';
import { useMedia } from './use-size';
import { WealthApp } from './wealth-app';
import './demo.css';

/** Altura do cabeçalho fixo do site, usada no cálculo do enquadramento. */
function useHeaderHeight(target: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = document.querySelector('header');
    const node = target.current;
    if (!header || !node) return;
    const observer = new ResizeObserver(() =>
      node.style.setProperty('--header-h', header.getBoundingClientRect().height + 'px'),
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, [target]);
}

function Demo() {
  const { state, dispatch } = useDemo();
  const band = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [returnFocus, setReturnFocus] = useState<HTMLElement | null>(null);
  const flow = useMedia('(max-width: 767px)');
  useHeaderHeight(band);

  /** Enquadra menu e notebook apenas quando ainda não estão inteiramente visíveis. */
  const frame = useCallback(() => {
    const node = stage.current;
    if (!node) return;
    const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const rect = node.getBoundingClientRect();
    const available = window.innerHeight - header;
    const visible = rect.top >= header - 1 && rect.bottom <= window.innerHeight + 1;
    if (visible) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const delta =
      rect.height <= available
        ? rect.top < header
          ? rect.top - header - 8
          : rect.bottom - window.innerHeight + 8
        : rect.top - header - 8;
    window.scrollBy({ top: delta, behavior });
  }, []);

  /**
   * Celular: o menu fica fixo sob o cabeçalho. Se o usuário já rolou para dentro do aplicativo, a nova
   * funcionalidade abre a partir do topo, com o título logo abaixo do cabeçalho e do menu (nunca encoberto).
   */
  const reveal = useCallback(() => {
    const app = stage.current?.querySelector<HTMLElement>('.wd-device-lite');
    const bar = stage.current?.querySelector<HTMLElement>('.wd-band-bar');
    if (!app || !bar) return;
    requestAnimationFrame(() => {
      const line = bar.getBoundingClientRect().bottom + 8;
      const top = app.getBoundingClientRect().top;
      if (top >= line - 1) return;
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      window.scrollBy({ top: top - line, behavior });
    });
  }, []);

  const select = useCallback(
    (feature: FeatureId) => {
      dispatch({ type: 'feature', feature });
      if (flow) reveal();
      else frame();
    },
    [dispatch, flow, frame, reveal],
  );
  const close = useCallback(() => dispatch({ type: 'expanded', expanded: false }), [dispatch]);

  return (
    <section id="plataforma" className="wd-root wd-band" ref={band} aria-label="Demonstração interativa do Django Wealth">
      <div className="wd-stage" ref={stage}>
        <p className="wd-explore">
          <span aria-hidden="true" />
          Explore a plataforma
        </p>
        <div className="wd-band-bar">
          <FeatureNavigation onSelect={select} />
          <button
            type="button"
            className="wd-expand"
            ref={trigger}
            aria-haspopup="dialog"
            onClick={() => {
              setReturnFocus(trigger.current);
              dispatch({ type: 'expanded', expanded: true });
            }}
          >
            <Icon name="expand" />
            <span className="wd-expand-label">Ampliar demonstração</span>
          </button>
        </div>
        {flow ? (
          <div className="wd-device-lite">{!state.expanded && <WealthApp layout="flow" />}</div>
        ) : (
          <LaptopFrame>
            {state.expanded ? (
              <div className="wd-placeholder">Demonstração aberta em tela ampliada</div>
            ) : (
              <WealthApp layout="framed" />
            )}
          </LaptopFrame>
        )}
      </div>
      {state.expanded && (
        <ExpandedView onClose={close} returnFocus={returnFocus}>
          <WealthApp layout={flow ? 'flow' : 'expanded'} />
        </ExpandedView>
      )}
    </section>
  );
}

/** Demonstração interativa do Django Wealth: menu externo, notebook e modo ampliado. */
export function WealthDemo() {
  return (
    <DemoProvider>
      <Demo />
    </DemoProvider>
  );
}
