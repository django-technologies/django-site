'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import {
  assetById,
  assetClasses,
  clientById,
  institutionById,
  positionSeries,
  type PeriodId,
  type Position,
} from './data';
import { periodPhrase } from './controls';
import { useEscape } from './escape';
import { HIDDEN, dateOnly, money, price, quantity, readableDate, share, signedMoney, signedPercent, updateStamp } from './format';
import { Icon } from './icons';
import { useSize } from './use-size';

/** Evolução compacta da posição no período (área com linha). */
function MiniChart({ position, period, hidden }: { position: Position; period: PeriodId; hidden: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const series = positionSeries(position, period);
  const gradient = useId();
  let path = '',
    area = '';
  if (size && size.width > 20) {
    const values = series.map((p) => p.value);
    const min = Math.min(...values),
      max = Math.max(...values);
    const span = max - min || max * 0.01;
    const w = size.width,
      h = size.height;
    const x = (i: number) => (i / (series.length - 1)) * w;
    const y = (v: number) => 4 + (1 - (v - min) / span) * (h - 8);
    path = series.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
    area = `${path}L${w} ${h}L0 ${h}Z`;
  }
  const up = series.at(-1)!.value >= series[0].value;
  return (
    <figure className="wd-mini">
      <figcaption>
        <span>Evolução · {periodPhrase(period).toLowerCase()}</span>
        <b data-tone={up ? 'up' : 'down'}>{signedPercent(position.returns[period])}</b>
      </figcaption>
      <div className="wd-mini-chart" ref={box}>
        {size && (
          <svg width={size.width} height={size.height} aria-hidden="true">
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2f9e44" stopOpacity=".18" />
                <stop offset="1" stopColor="#2f9e44" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g className="wd-reveal" key={period + position.id}>
              <path d={area} fill={`url(#${gradient})`} />
              <path d={path} className="wd-line" />
            </g>
          </svg>
        )}
      </div>
      <p className="wd-mini-axis">
        <span>
          {readableDate(series[0].date)} · {hidden ? HIDDEN : money(series[0].value)}
        </span>
        <span>
          {readableDate(series.at(-1)!.date)} · {hidden ? HIDDEN : money(series.at(-1)!.value)}
        </span>
      </p>
    </figure>
  );
}

/** Painel lateral com o detalhamento de uma posição, dentro da tela da aplicação. */
export function AssetDetail({
  position,
  period,
  hidden,
  onClose,
}: {
  position: Position;
  period: PeriodId;
  hidden: boolean;
  onClose: () => void;
}) {
  const asset = assetById(position.assetId);
  const institution = institutionById(position.institutionId);
  const client = clientById(position.clientId);
  const assetClass = assetClasses.find((c) => c.id === position.classId)!;
  const close = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  useEscape(onClose);
  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, [position.id]);

  const amount = (v: number) => (hidden ? 'R$ ' + HIDDEN : money(v));
  const result = position.value - position.invested;
  const sinceStart = position.value / position.invested - 1;
  const rows: [string, ReactNode][] = [
    ['Classe', assetClass.name],
    ['Instituição', institution.name],
    ['Valor investido', amount(position.invested)],
  ];
  if (position.quantity !== undefined) rows.push(['Quantidade', quantity(position.quantity)]);
  if (position.averagePrice !== undefined)
    rows.push(['Preço médio', hidden ? 'R$ ' + HIDDEN : price(position.averagePrice)]);
  rows.push(
    ['Resultado financeiro', <span key="r" data-tone={result < 0 ? 'down' : 'up'}>{hidden ? 'R$ ' + HIDDEN : signedMoney(result)}</span>],
    ['Rentabilidade desde a aplicação', <span key="s" data-tone={sinceStart < 0 ? 'down' : 'up'}>{signedPercent(sinceStart)}</span>],
    ['Rentabilidade ' + period, <span key="p" data-tone={position.returns[period] < 0 ? 'down' : 'up'}>{signedPercent(position.returns[period])}</span>],
    ['Participação na carteira', share((position.value / client.total) * 100)],
  );
  if (asset.indexer) rows.push(['Indexador', asset.indexer]);
  if (asset.maturity) rows.push(['Vencimento', dateOnly(asset.maturity)]);
  rows.push(
    [
      'Origem da informação',
      <span key="o" className="wd-origin">
        {position.source}
        {position.duplicate && <small>Também recebida via Open Finance · reconciliada</small>}
      </span>,
    ],
    ['Última atualização', updateStamp(position.updatedAt)],
  );

  return (
    <div className="wd-layer">
      <div className="wd-scrim" onClick={onClose} aria-hidden="true" />
      <aside className="wd-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="wd-drawer-head">
          <div>
            <span className="wd-kind">
              <i style={{ background: assetClass.color }} />
              {assetClass.name} · {asset.kind}
            </span>
            <h3 id={titleId}>{asset.name}</h3>
            <p>{asset.description}</p>
          </div>
          <button type="button" className="wd-ghost" ref={close} onClick={onClose} aria-label="Fechar detalhes">
            <Icon name="close" />
          </button>
        </header>
        <div className="wd-drawer-body">
          <div className="wd-detail-value">
            <small>Valor atual</small>
            <strong>{amount(position.value)}</strong>
            <span data-tone={result < 0 ? 'down' : 'up'}>
              {hidden ? 'R$ ' + HIDDEN : signedMoney(result)} ({signedPercent(sinceStart)}) desde a aplicação
            </span>
          </div>
          <MiniChart position={position} period={period} hidden={hidden} />
          <dl className="wd-facts">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  );
}
