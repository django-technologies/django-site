'use client';

import { AnalyticsView } from './analytics';
import { CashflowView } from './cashflow';
import { MonitorView } from './monitor';
import { Overview } from './overview';
import { Sidebar } from './sidebar';
import { WealthView } from './wealth';
import { FEATURES, useDemo } from './state';

/**
 * Aplicação Django Wealth. É a mesma instância de componentes no notebook, no modo ampliado e no
 * celular; `layout` só muda o dimensionamento.
 */
export function WealthApp({ layout }: { layout: 'framed' | 'expanded' | 'flow' }) {
  const { state } = useDemo();
  const flow = layout === 'flow';
  return (
    <div className="wd-app" data-layout={layout}>
      <Sidebar flow={flow} />
      <div
        className="wd-main"
        data-feature={state.feature}
        id="wd-panel"
        role="region"
        aria-label={'Django Wealth — ' + FEATURES.find((f) => f.id === state.feature)!.label}
      >
        <div className="wd-view" key={state.feature}>
          {state.feature === 'overview' ? (
            <Overview flow={flow} />
          ) : state.feature === 'wealth' ? (
            <WealthView flow={flow} />
          ) : state.feature === 'analytics' ? (
            <AnalyticsView flow={flow} />
          ) : state.feature === 'monitor' ? (
            <MonitorView />
          ) : (
            <CashflowView flow={flow} />
          )}
        </div>
      </div>
    </div>
  );
}
