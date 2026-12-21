'use client';

import { useId, useState } from 'react';
import { CATEGORIES, PLANS, categoryIncluded } from '@/lib/wealth-plans';
import { CheckIcon, ChevronIcon, DashIcon } from './icons';
import styles from './planos.module.css';

type CategoryId = (typeof CATEGORIES)[number]['id'];

/** Nome com hifenização opcional: em telas estreitas a coluna quebra sem cortar o nome. */
function hyphenate(name: string): string {
  const breaks: Record<string, string> = {
    Essential: 'Essen\u00adtial',
    Professional: 'Profes\u00adsional',
    Intelligence: 'Intelli\u00adgence',
  };
  return breaks[name] ?? name;
}

function Mark({ included, plan }: { included: boolean; plan: string }) {
  return included ? (
    <span className={styles.yes}>
      <CheckIcon label={`Incluído no ${plan}`} />
    </span>
  ) : (
    <span className={styles.no}>
      <DashIcon label={`Não incluído no ${plan}`} />
    </span>
  );
}

export function Comparison() {
  const id = useId();
  const [open, setOpen] = useState<Record<CategoryId, boolean>>(
    () => Object.fromEntries(CATEGORIES.map((c, i) => [c.id, i === 0])) as Record<CategoryId, boolean>,
  );
  const allOpen = CATEGORIES.every((c) => open[c.id]);

  function toggleAll() {
    setOpen(Object.fromEntries(CATEGORIES.map((c) => [c.id, !allOpen])) as Record<CategoryId, boolean>);
  }

  return (
    <section className={styles.compare} aria-labelledby={`${id}-title`} id="comparar">
      <div className={styles.compareHead}>
        <div>
          <h2 id={`${id}-title`}>
            Compare as funcionalidades<em>.</em>
          </h2>
          <p>Conheça em detalhes o que está incluído em cada plano.</p>
        </div>
        <button type="button" className={styles.toggleAll} aria-expanded={allOpen} onClick={toggleAll}>
          {allOpen ? 'Recolher todas' : 'Expandir todas'}
          <ChevronIcon />
        </button>
      </div>

      <table className={styles.table}>
        <caption className={styles.srOnly}>Funcionalidades incluídas em cada plano do Django Wealth</caption>
        <colgroup>
          <col />
          {PLANS.map((p) => (
            <col key={p.id} data-plan={p.id} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Funcionalidade</th>
            {PLANS.map((p) => (
              <th scope="col" key={p.id} data-plan={p.id}>
                <span className={styles.colName}>{hyphenate(p.name)}</span>
                {p.badge && <small>{p.badge}</small>}
              </th>
            ))}
          </tr>
        </thead>
        {CATEGORIES.map((category) => {
          const expanded = open[category.id];
          const rows = `${id}-${category.id}`;
          return [
            <tbody key={`${category.id}-head`} className={styles.categoryHead}>
              <tr>
                <th scope="rowgroup">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={rows}
                    onClick={() => setOpen((o) => ({ ...o, [category.id]: !o[category.id] }))}
                  >
                    <ChevronIcon />
                    <span>{category.title}</span>
                    <small>{category.features.length}</small>
                  </button>
                </th>
                {PLANS.map((p) => (
                  <td key={p.id} data-plan={p.id}>
                    <Mark included={categoryIncluded(category, p.id)} plan={p.name} />
                  </td>
                ))}
              </tr>
            </tbody>,
            <tbody key={`${category.id}-rows`} id={rows} hidden={!expanded} className={styles.rows}>
              {category.features.map((feature) => (
                <tr key={feature.id}>
                  <th scope="row">{feature.label}</th>
                  {PLANS.map((p) => (
                    <td key={p.id} data-plan={p.id}>
                      <Mark included={categoryIncluded(category, p.id)} plan={p.name} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>,
          ];
        })}
      </table>
    </section>
  );
}
