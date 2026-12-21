'use client';

import { useEffect, useId, useRef } from 'react';
import { assetById, clientById, institutionById, reconciliation, type Source } from './data';
import { useEscape } from './escape';
import { HIDDEN, money, plural, quantity, updateStamp } from './format';
import { Icon, type IconName } from './icons';

const SOURCE_ICON: Record<Source, IconName> = {
  B3: 'analytics',
  'Open Finance': 'link',
  'Extrato da instituição': 'building',
  'Documento enviado': 'layers',
};
const UNIT: Partial<Record<string, string>> = {
  Ação: 'ações',
  ETF: 'cotas',
  'Fundo imobiliário': 'cotas',
  'Título público': 'títulos',
  Debênture: 'debêntures',
};
const dayStamp = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Como a carteira do cliente foi consolidada: registros, fontes e reconciliação de duplicidades. */
export function OriginsPanel({ clientId, hidden, onClose }: { clientId: string; hidden: boolean; onClose: () => void }) {
  const client = clientById(clientId);
  const r = reconciliation(clientId);
  const example = r.example!;
  const asset = assetById(example.assetId);
  const institution = institutionById(example.institutionId);
  const duplicate = example.duplicate!;
  const maxRecords = Math.max(...r.sources.map((s) => s.records));
  const close = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const amount = (v: number) => (hidden ? 'R$ ' + HIDDEN : money(v));
  useEscape(onClose);
  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, []);

  const steps: [string, string][] = [
    ['Registros recebidos', String(r.records)],
    ['Fontes de informação', String(r.sources.length)],
    ['Posições identificadas', String(r.positions)],
    ['Duplicidades reconciliadas', String(r.duplicates)],
    ['Patrimônio consolidado', amount(r.total)],
  ];

  return (
    <div className="wd-layer">
      <div className="wd-scrim" onClick={onClose} aria-hidden="true" />
      <section className="wd-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="wd-drawer-head">
          <div>
            <span className="wd-kind">
              <Icon name="database" />
              Rastreabilidade
            </span>
            <h3 id={titleId}>Origens da carteira</h3>
            <p>Como o patrimônio de {client.name} foi consolidado.</p>
          </div>
          <button type="button" className="wd-ghost" ref={close} onClick={onClose} aria-label="Fechar origens">
            <Icon name="close" />
          </button>
        </header>
        <div className="wd-sheet-body">
          <ol className="wd-pipeline">
            {steps.map(([label, value], i) => (
              <li key={label} data-final={i === steps.length - 1 || undefined}>
                <strong>{value}</strong>
                <span>{label}</span>
              </li>
            ))}
          </ol>

          <div className="wd-origins-grid">
            <div className="wd-sources">
              <h4>Fontes de informação</h4>
              <ul>
                {r.sources.map((s) => (
                  <li key={s.source}>
                    <span className="wd-source-icon">
                      <Icon name={SOURCE_ICON[s.source]} />
                    </span>
                    <span className="wd-source-name">{s.source}</span>
                    <span className="wd-source-bar" aria-hidden="true">
                      <i style={{ width: `${(s.records / maxRecords) * 100}%` }} />
                    </span>
                    <b>
                      {s.records} {s.records === 1 ? 'registro' : 'registros'}
                    </b>
                  </li>
                ))}
              </ul>
              <p className="wd-note">
                {plural(r.records, 'registro recebido resultou', 'registros recebidos resultaram')} em{' '}
                {plural(r.positions, 'posição', 'posições')}: {r.duplicates}{' '}
                {r.duplicates === 1 ? 'registro duplicado foi reconhecido' : 'registros duplicados foram reconhecidos'} e
                contabilizado{r.duplicates === 1 ? '' : 's'} uma única vez.
              </p>
            </div>

            <div className="wd-match" key={example.id}>
              <h4>Exemplo de reconciliação</h4>
              <div className="wd-match-flow">
                <div className="wd-records">
                  {[
                    { source: 'B3', value: example.value, date: updateStamp(example.updatedAt) },
                    { source: 'Open Finance', value: duplicate.value, date: dayStamp(duplicate.date) + ' · fechamento' },
                  ].map((rec) => (
                    <div className="wd-record" key={rec.source}>
                      <span className="wd-record-source">
                        <Icon name={rec.source === 'B3' ? 'analytics' : 'link'} />
                        {rec.source}
                        <Icon name="check" className="wd-record-check" />
                      </span>
                      <strong>{asset.name}</strong>
                      <small>
                        {institution.name}
                        {example.quantity !== undefined && ` · ${quantity(example.quantity)} ${UNIT[asset.kind] ?? 'unidades'}`}
                      </small>
                      <span className="wd-record-value">
                        {amount(rec.value)} <small>{rec.date}</small>
                      </span>
                    </div>
                  ))}
                </div>
                <svg className="wd-connector" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 25 C 22 25, 18 50, 40 50" pathLength={1} />
                  <path d="M0 75 C 22 75, 18 50, 40 50" pathLength={1} />
                </svg>
                <div className="wd-merged">
                  <span className="wd-merged-badge">
                    <Icon name="check" />
                  </span>
                  <small>Posição consolidada</small>
                  <strong>{asset.name}</strong>
                  <span className="wd-record-value">{amount(example.value)}</span>
                  <em>Contabilizada uma única vez</em>
                </div>
              </div>
              <p className="wd-note">
                Mesmo ativo, mesma instituição e mesma quantidade: os dois registros correspondem ao mesmo investimento.
                Prevalece o registro mais recente (B3); o valor reportado pelo Open Finance
                {hidden ? '' : ` (${money(duplicate.value)})`} não é somado novamente.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
