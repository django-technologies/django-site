'use client';

import { useCallback, useRef } from 'react';
import {
  clientById,
  clientPositions,
  classBreakdown,
  institutionBreakdown,
  periodSummary,
  reconciliation,
  type AssetClassId,
} from './data';
import { AllocationChart } from './allocation-chart';
import { AssetDetail } from './asset-detail';
import { ClientPicker } from './client-picker';
import { PageControls, periodPhrase } from './controls';
import { HIDDEN, compactMoney, money, plural, signedPercent } from './format';
import { Icon } from './icons';
import { InstitutionChart } from './institution-chart';
import { MetricCard } from './metric-card';
import { OriginsPanel } from './origins-panel';
import { PositionsTable } from './positions-table';
import { DEFAULT_CLIENT_ID, useDemo } from './state';

/** Funcionalidade Patrimônio: carteira consolidada de cada cliente. */
export function WealthView({ flow }: { flow: boolean }) {
  const { state, dispatch } = useDemo();
  const { period, hidden } = state;
  const w = state.wealth;
  const clientId = w.clientId ?? DEFAULT_CLIENT_ID;
  const client = clientById(clientId);
  const own = clientPositions(clientId);
  const opener = useRef<HTMLElement | null>(null);

  const banks = institutionBreakdown(clientId);
  const main = [...banks].filter((b) => b.id !== 'outras').sort((a, b) => b.value - a.value)[0];
  const classes = classBreakdown(clientId);
  const origin = reconciliation(clientId);
  const detail = w.detail ? own.find((p) => p.id === w.detail) : undefined;

  const restore = () => {
    const node = opener.current;
    if (node?.isConnected) node.focus({ preventScroll: true });
  };
  const closeDetail = useCallback(() => {
    dispatch({ type: 'detail', positionId: null });
    restore();
  }, [dispatch]);
  const closeOrigins = useCallback(() => {
    dispatch({ type: 'origins', open: false });
    restore();
  }, [dispatch]);

  return (
    <div className="wd-wealth">
      <header className="wd-page-head">
        <div>
          <h2>Patrimônio</h2>
          <p>Explore a carteira consolidada de cada cliente.</p>
        </div>
        <PageControls>
          <button
            type="button"
            className="wd-button wd-button-quiet"
            onClick={() => dispatch({ type: 'analyze', clientId })}
          >
            <Icon name="analytics" />
            Analisar carteira
          </button>
        </PageControls>
      </header>

      <div className="wd-wealth-top">
        <ClientPicker
          clientId={clientId}
          hidden={hidden}
          onSelect={(id) => dispatch({ type: 'selectClient', clientId: id })}
        />
        <MetricCard
          label="Patrimônio consolidado"
          icon="wallet"
          value={hidden ? 'R$ ' + HIDDEN : money(client.total)}
          compact={hidden ? undefined : compactMoney(client.total)}
          detail={
            <button
              type="button"
              className="wd-link"
              aria-haspopup="dialog"
              onClick={(e) => {
                opener.current = e.currentTarget;
                dispatch({ type: 'origins', open: true });
              }}
            >
              Ver origens
            </button>
          }
          hint={`Soma de ${plural(own.length, 'posição', 'posições')}, sem dupla contagem.`}
        />
        <MetricCard
          label="Instituições"
          icon="building"
          value={client.institutionIds.length}
          detail={main ? <>Principal: {main.name}</> : null}
        />
        <MetricCard
          label="Ativos"
          icon="layers"
          value={own.length}
          detail={
            <>
              {plural(classes.length, 'classe', 'classes')} · {plural(origin.sources.length, 'fonte', 'fontes')}
            </>
          }
        />
        <MetricCard
          label={'Rentabilidade ' + period}
          icon="trend"
          tone={client.returns[period] < 0 ? 'down' : 'up'}
          value={signedPercent(client.returns[period])}
          detail={<>Escritório {signedPercent(periodSummary(period).return)}</>}
          hint={`${periodPhrase(period)}. Rentabilidade ponderada no tempo, sem efeito de aportes e resgates.`}
        />
      </div>

      <div className="wd-composition">
        <div className="wd-card wd-composition-card">
          <div className="wd-card-head">
            <h3>Distribuição por instituição</h3>
            <span>Clique para filtrar</span>
          </div>
          <InstitutionChart
            clientId={clientId}
            total={client.total}
            hidden={hidden}
            selected={w.institution}
            onSelect={(institution) => dispatch({ type: 'filterInstitution', institution })}
          />
        </div>
        <div className="wd-card wd-allocation-card">
          <div className="wd-card-head">
            <h3>Distribuição por classe</h3>
          </div>
          <AllocationChart
            hidden={hidden}
            slices={classes}
            total={client.total}
            selected={w.classId}
            onSelect={(id) => dispatch({ type: 'filterClass', classId: id as AssetClassId })}
            label={`Classes da carteira de ${client.name}`}
          />
        </div>
      </div>

      <PositionsTable
        clientId={clientId}
        flow={flow}
        onOpen={(positionId, node) => {
          opener.current = node;
          dispatch({ type: 'detail', positionId });
        }}
      />

      {detail && <AssetDetail position={detail} period={period} hidden={hidden} onClose={closeDetail} />}
      {w.origins && <OriginsPanel clientId={clientId} hidden={hidden} onClose={closeOrigins} />}
      <p className="wd-sr" aria-live="polite">
        {`Carteira de ${client.name}, ${plural(own.length, 'posição', 'posições')}.`}
      </p>
    </div>
  );
}
