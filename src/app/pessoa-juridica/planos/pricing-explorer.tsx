'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  PLANS,
  PRICING,
  SLIDER_STEPS,
  activeClientsLabel,
  clientsLabel,
  formatCount,
  clientsToSlider,
  formatBRL,
  markPosition,
  monthlyPrice,
  parseClients,
  sliderToClients,
  type ClientsParse,
  type Plan,
} from '@/lib/wealth-plans';
import { PlanIcon, CheckIcon } from './icons';
import styles from './planos.module.css';

const MESSAGES: Record<Exclude<ClientsParse, { ok: true }>['reason'], string> = {
  empty: 'Informe a quantidade de clientes.',
  invalid: 'Use apenas números inteiros.',
  negative: 'Informe uma quantidade maior que zero.',
  below: 'Informe uma quantidade maior que zero.',
  decimal: 'Use um número inteiro de clientes.',
  above: `O simulador aceita até ${clientsLabel(PRICING.maxClients)}.`,
};

/** Transição numérica discreta: interpola o valor exibido até o novo preço. */
function useTween(target: number, duration = 320) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = reduce ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      current.current = from + (target - from) * eased;
      setShown(Math.round(current.current));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}

function Price({ value }: { value: number }) {
  const shown = useTween(value);
  return (
    <>
      <span aria-hidden="true">{formatBRL(shown)}</span>
      <span className={styles.srOnly}>{formatBRL(value)}</span>
    </>
  );
}

function demoHref(plan: Plan, clients: number) {
  return `/pessoa-juridica/demonstracao?plano=${plan.id}&clientes=${clients}`;
}

function PlanCard({ plan, previous, clients }: { plan: Plan; previous?: Plan; clients: number }) {
  const price = monthlyPrice(plan, clients);
  const titleId = useId();
  return (
    <article className={styles.plan} data-plan={plan.id} aria-labelledby={titleId}>
      <header className={styles.planHead}>
        <div className={styles.planName}>
          <span className={styles.planIcon} aria-hidden="true">
            <PlanIcon plan={plan.id} />
          </span>
          <h3 id={titleId}>{plan.name}</h3>
          {plan.badge && <span className={styles.badge}>{plan.badge}</span>}
        </div>
        <p>{plan.description}</p>
      </header>

      <div className={styles.priceBlock}>
        <p className={styles.unit}>
          <strong>{formatBRL(plan.pricePerClient)}</strong>
          <span>por cliente ativo / mês</span>
        </p>
        <div className={styles.total}>
          <p>Total mensal estimado</p>
          <p>
            <strong>
              <Price value={price} />
            </strong>{' '}
            para {activeClientsLabel(clients)}
          </p>
        </div>
      </div>

      <ul className={styles.features}>
        {previous && plan.includesPrevious && (
          <li className={styles.includes}>
            <CheckIcon />
            Tudo do {previous.name}.
          </li>
        )}
        {plan.highlights.map((h) => (
          <li key={h.label}>
            <CheckIcon />
            {h.label}.
          </li>
        ))}
      </ul>

      <Link href={demoHref(plan, clients)} className={styles.planCta} aria-label={`${plan.cta} do plano ${plan.name}`}>
        {plan.cta} <span aria-hidden="true">↗</span>
      </Link>
    </article>
  );
}

export function PricingExplorer() {
  const id = useId();
  const [clients, setClients] = useState<number>(PRICING.initialClients);
  const [draft, setDraft] = useState(String(PRICING.initialClients));
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // Anúncio único e espaçado para leitores de tela (o slider muda muitas vezes por segundo).
  useEffect(() => {
    const timer = setTimeout(() => {
      const prices = PLANS.map((p) => `${p.name} ${formatBRL(monthlyPrice(p, clients))}`).join(', ');
      setAnnouncement(`${activeClientsLabel(clients)}: ${prices} por mês.`);
    }, 700);
    return () => clearTimeout(timer);
  }, [clients]);

  function commit(n: number) {
    setClients(n);
    setDraft(String(n));
    setError(null);
  }

  function onField(raw: string) {
    setDraft(raw);
    const parsed = parseClients(raw);
    if (parsed.ok) {
      setClients(parsed.value);
      setError(null);
    } else setError(MESSAGES[parsed.reason]);
  }

  /** Ao sair do campo, valores recuperáveis viram o inteiro válido mais próximo; vazio volta ao último válido. */
  function onFieldBlur() {
    const parsed = parseClients(draft);
    if (parsed.ok) return commit(parsed.value);
    commit(parsed.suggestion ?? clients);
  }

  /** Teclado no slider: passo de 1 cliente (a escala é não linear). */
  function onSliderKey(event: KeyboardEvent<HTMLInputElement>) {
    const base = Math.min(clients, PRICING.sliderMax);
    const steps: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    let next: number | undefined;
    if (event.key in steps) next = base + steps[event.key];
    if (event.key === 'Home') next = PRICING.minClients;
    if (event.key === 'End') next = PRICING.sliderMax;
    if (next === undefined) return;
    event.preventDefault();
    commit(Math.min(PRICING.sliderMax, Math.max(PRICING.minClients, next)));
  }

  const position = clientsToSlider(clients);
  const beyond = clients > PRICING.sliderMax;

  return (
    <>
      <section className={styles.simulator} aria-labelledby={`${id}-title`}>
        <div className={styles.simHead}>
          <h2 id={`${id}-title`}>Quanto custa para o seu escritório?</h2>
          {PRICING.illustrative && <p className={styles.notice}>{PRICING.illustrativeLabel}</p>}
        </div>
        <p className={styles.billing}>
          Informe a quantidade de clientes ativos e compare o investimento mensal de cada plano.
        </p>

        <div className={styles.control}>
          <div className={styles.sliderWrap}>
            <input
              type="range"
              className={styles.slider}
              min={0}
              max={SLIDER_STEPS}
              step={1}
              value={position}
              style={{ '--p': position / SLIDER_STEPS } as React.CSSProperties}
              aria-label="Quantidade de clientes ativos"
              aria-valuetext={
                beyond ? `${activeClientsLabel(clients)} (acima de ${formatCount(PRICING.sliderMax)})` : activeClientsLabel(clients)
              }
              onChange={(e) => commit(sliderToClients(Number(e.target.value)))}
              onKeyDown={onSliderKey}
            />
            <div className={styles.marks} aria-hidden="true">
              {PRICING.marks.map((m) => (
                <button
                  key={m}
                  type="button"
                  tabIndex={-1}
                  data-active={clients === m || undefined}
                  style={{ '--x': markPosition(m) } as React.CSSProperties}
                  onClick={() => commit(m)}
                >
                  {formatCount(m)}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.count}>
            <label htmlFor={`${id}-clients`} className={styles.srOnly}>
              Quantidade de clientes ativos
            </label>
            <input
              id={`${id}-clients`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="done"
              className={styles.countInput}
              value={draft}
              maxLength={9}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-hint`}
              onChange={(e) => onField(e.target.value)}
              onBlur={onFieldBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onFieldBlur();
              }}
            />
            <span aria-hidden="true">{clients === 1 && !error ? 'cliente ativo' : 'clientes ativos'}</span>
          </div>
        </div>
        <p id={`${id}-hint`} className={styles.hint} data-error={error ? true : undefined} aria-live="polite">
          {error ?? (beyond ? `Acima de ${formatCount(PRICING.sliderMax)} clientes, ajuste pelo campo numérico.` : '')}
        </p>
        <p className={styles.srOnly} aria-live="polite">
          {announcement}
        </p>
      </section>

      <div className={styles.plans}>
        {PLANS.map((plan, i) => (
          <PlanCard key={plan.id} plan={plan} previous={PLANS[i - 1]} clients={clients} />
        ))}
      </div>
    </>
  );
}
