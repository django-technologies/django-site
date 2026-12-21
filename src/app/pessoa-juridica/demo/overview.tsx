'use client';

import { CLIENT_COUNT, PERIODS, REFERENCE_DATE, TOTAL, periodSummary } from './data';
import { HIDDEN, compactMoney, longDate, millions, money, signedPercent } from './format';
import { AllocationChart } from './allocation-chart';
import { ClientsTable } from './clients-table';
import { PageControls, periodPhrase } from './controls';
import { MetricCard } from './metric-card';
import { PerformanceChart } from './performance-chart';
import { useDemo } from './state';

const hide = (hidden: boolean, text: string) => (hidden ? 'R$ ' + HIDDEN : text);
const signedMillions = (value: number) => (value < 0 ? '−' : '+') + millions(Math.abs(value));

export function Overview({ flow }: { flow: boolean }) {
  const { state } = useDemo();
  const { period, hidden } = state;
  const s = periodSummary(period);
  const periodLabel = PERIODS.find((p) => p.id === period)!.label;

  return (
    <div className="wd-overview">
      <header className="wd-page-head">
        <div>
          <h2>Visão geral</h2>
          <p>Acompanhe o patrimônio e o desempenho dos seus clientes.</p>
        </div>
        <PageControls />
      </header>

      <div className="wd-metrics">
        <MetricCard
          label="Patrimônio consolidado"
          icon="wallet"
          value={hide(hidden, money(TOTAL))}
          compact={hidden ? undefined : compactMoney(TOTAL)}
          detail={
            <>
              <span data-tone={s.variation >= 0 ? 'up' : 'down'}>{hide(hidden, signedMillions(s.variation))}</span> em{' '}
              {periodLabel}
            </>
          }
          hint={`Posição em ${longDate(REFERENCE_DATE)}. A variação inclui aportes, resgates e resultado de mercado.`}
        />
        <MetricCard
          label="Clientes"
          icon="users"
          value={CLIENT_COUNT}
          detail={<>Posição em {longDate(REFERENCE_DATE)}</>}
        />
        <MetricCard
          label="Rentabilidade"
          icon="trend"
          tone={s.return >= 0 ? 'up' : 'down'}
          value={signedPercent(s.return)}
          detail={<>Resultado {hide(hidden, signedMillions(s.marketGain))}</>}
          hint="Rentabilidade ponderada no tempo (por cotas): desconsidera o efeito de aportes e resgates."
        />
        <MetricCard
          label="Captação líquida"
          icon="inflow"
          tone={s.netFlow >= 0 ? 'up' : 'down'}
          value={hide(hidden, (s.netFlow < 0 ? '−' : '') + money(Math.abs(s.netFlow)))}
          compact={hidden ? undefined : compactMoney(s.netFlow)}
          detail={
            <>
              Aportes {hide(hidden, millions(s.deposits))} · Resgates {hide(hidden, millions(s.withdrawals))}
            </>
          }
          hint="Aportes menos resgates no período."
        />
      </div>

      <div className="wd-charts">
        <div className="wd-card wd-performance">
          <div className="wd-card-head">
            <h3>Evolução patrimonial</h3>
            <span>{periodPhrase(period)}</span>
          </div>
          <PerformanceChart period={period} hidden={hidden} />
        </div>
        <div className="wd-card wd-allocation-card">
          <div className="wd-card-head">
            <h3>Alocação patrimonial</h3>
          </div>
          <AllocationChart hidden={hidden} />
        </div>
      </div>

      <ClientsTable fixedRows={flow ? 6 : undefined} />
    </div>
  );
}
