'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  FULL_DISCOUNT_PERCENT,
  FULL_PACKAGE_NAME,
  FULL_QUOTE,
  INITIAL_SELECTION,
  MODULES,
  OPTIONAL_MODULES,
  PRICING,
  REQUIRED_MODULES,
  activeClientsLabel,
  clampClients,
  clientsLabel,
  configurationLabel,
  formatCents,
  monthlyTotal,
  parseClients,
  resolveSelection,
  selectAll,
  toggleModule,
  upgradeOffer,
  type ClientsParse,
  type ResolvedSelection,
  type WealthModule,
} from '@/lib/wealth-pricing';
import { CheckIcon, ChevronIcon, CloseIcon, MinusIcon, ModuleIcon, PlusIcon } from './icons';
import styles from './planos.module.css';

const UNLOCKED = 'Você desbloqueou o Django Wealth completo pelo melhor preço.';

const CLIENT_ERRORS: Record<Exclude<ClientsParse, { ok: true }>['reason'], string> = {
  empty: 'Informe a quantidade de clientes.',
  invalid: 'Use apenas números inteiros.',
  negative: 'Informe uma quantidade maior que zero.',
  below: 'Informe uma quantidade maior que zero.',
  decimal: 'Use um número inteiro de clientes.',
  above: `O simulador aceita até ${clientsLabel(PRICING.maxClients)}.`,
};

/** Transição numérica discreta: interpola o valor exibido (em centavos) até o novo preço. */
function useTween(target: number, duration = 320) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = reduce ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      current.current = from + (target - from) * eased;
      setShown(Math.round(current.current));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}

function Price({ cents }: { cents: number }) {
  const shown = useTween(cents);
  return (
    <>
      <span aria-hidden="true">{formatCents(shown)}</span>
      <span className={styles.srOnly}>{formatCents(cents)}</span>
    </>
  );
}

/** Mensagem do pacote: desbloqueio ou, se algo foi desmarcado, o que segue disponível sem custo. */
function packageMessage({ fullPackage, available }: ResolvedSelection): string | null {
  if (!fullPackage) return null;
  if (!available.length) return UNLOCKED;
  const names = available.map((m) => m.name).join(', ');
  return `O pacote completo continua sendo a opção mais vantajosa. ${names} segue disponível sem custo adicional.`;
}

/** Sugestão contextual quando falta muito pouco para o pacote completo. */
function upgradeMessage(selection: ResolvedSelection): string | null {
  const offer = upgradeOffer(selection);
  if (!offer) return null;
  const what = offer.module ? `o ${offer.module.name}` : 'mais um módulo';
  return `Adicione ${what} por apenas ${formatCents(offer.extra)} a mais por cliente e tenha acesso ao Django Wealth completo.`;
}

function monthlySavings({ discount }: ResolvedSelection, clients: number): string | null {
  return discount ? formatCents(monthlyTotal(discount, clients)) : null;
}

function Upgrade({ message, onUpgrade }: { message: string; onUpgrade: () => void }) {
  return (
    <div className={styles.upgrade}>
      <p>{message}</p>
      <button type="button" onClick={onUpgrade} aria-label="Adicionar e ativar o Django Wealth completo">
        Adicionar
      </button>
    </div>
  );
}

/** Anúncio único e espaçado para leitores de tela (os valores mudam a cada clique ou tecla). */
function Announcer({ selection, clients }: { selection: ResolvedSelection; clients: number }) {
  const savings = monthlySavings(selection, clients);
  const text = [
    `${formatCents(selection.total)} por cliente ativo por mês.`,
    `${formatCents(monthlyTotal(selection.total, clients))} por mês para ${activeClientsLabel(clients)}.`,
    packageMessage(selection),
    savings && `Você economiza ${savings} por mês com o pacote completo.`,
    upgradeMessage(selection),
  ]
    .filter(Boolean)
    .join(' ');
  const [announced, setAnnounced] = useState('');
  const first = useRef(text);
  useEffect(() => {
    if (first.current === text) return;
    const timer = setTimeout(() => {
      first.current = '';
      setAnnounced(text);
    }, 600);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <p className={styles.srOnly} aria-live="polite">
      {announced}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Módulos

function ModuleRow({
  module,
  selected,
  granted,
  available,
  onToggle,
}: {
  module: WealthModule;
  selected: boolean;
  granted: boolean;
  /** Desmarcado, mas coberto pelo pacote completo em vigor. */
  available?: boolean;
  onToggle?: () => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const tag = module.required ? 'Incluído' : granted ? 'Incluído no pacote' : available ? 'Incluído sem custo adicional' : null;

  const head = (
    <>
      <span className={styles.moduleIcon}>
        <ModuleIcon module={module.id} />
      </span>
      <span className={styles.moduleText}>
        <span className={styles.moduleTitle}>
          <span id={`${id}-name`} className={styles.moduleName}>
            {module.name}
          </span>
          {tag && (
            <span id={`${id}-tag`} className={styles.tag} data-available={available || undefined}>
              {tag}
            </span>
          )}
        </span>
        <span id={`${id}-price`} className={styles.modulePrice}>
          <strong>
            {module.required ? '' : '+ '}
            {formatCents(module.price)}
          </strong>{' '}
          por cliente/mês
        </span>
        <span id={`${id}-description`} className={styles.moduleDescription}>
          {module.description}
        </span>
      </span>
      <span className={styles.check} aria-hidden="true">
        <CheckIcon />
      </span>
    </>
  );

  return (
    <li className={styles.module} data-selected={selected || undefined} data-required={module.required || undefined}>
      {onToggle ? (
        <>
          <input
            type="checkbox"
            id={`${id}-input`}
            className={styles.moduleInput}
            checked={selected}
            onChange={onToggle}
            aria-labelledby={`${id}-name ${id}-price`}
            aria-describedby={tag ? `${id}-tag ${id}-description` : `${id}-description`}
          />
          {/* O ::after do rótulo cobre o módulo inteiro: qualquer ponto dele seleciona. */}
          <label htmlFor={`${id}-input`} className={styles.moduleHead}>
            {head}
          </label>
        </>
      ) : (
        <div className={styles.moduleHead}>{head}</div>
      )}

      <button
        type="button"
        className={styles.detailsToggle}
        aria-expanded={open}
        aria-controls={`${id}-features`}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Ocultar' : 'Ver'} funcionalidades
        <span className={styles.srOnly}> de {module.name}</span>
        <ChevronIcon />
      </button>
      <div id={`${id}-features`} className={styles.details} data-open={open || undefined} inert={!open}>
        <ul>
          {module.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
    </li>
  );
}

function FullPackage({ complete, onSelect }: { complete: boolean; onSelect: () => void }) {
  return (
    <section className={styles.full} data-selected={complete || undefined} aria-labelledby="pacote-completo">
      <div>
        <div className={styles.fullTitle}>
          <h3 id="pacote-completo">{FULL_PACKAGE_NAME}</h3>
          <span className={styles.badge}>Economize {FULL_DISCOUNT_PERCENT}%</span>
        </div>
        <p>Todas as ferramentas da plataforma para o seu escritório.</p>
      </div>
      <div className={styles.fullOffer}>
        <p className={styles.fullPrice}>
          <s>
            <span className={styles.srOnly}>De </span>
            {formatCents(FULL_QUOTE.subtotal)}
          </s>{' '}
          <span>
            <span className={styles.srOnly}>por </span>
            <strong>{formatCents(FULL_QUOTE.total)}</strong> por cliente/mês
          </span>
        </p>
        {/* aria-disabled em vez de disabled: o foco permanece no botão depois do clique. */}
        <button type="button" className={styles.selectAll} aria-disabled={complete} onClick={complete ? undefined : onSelect}>
          {complete && <CheckIcon />}
          {complete ? 'Todos selecionados' : 'Selecionar todos'}
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Resumo

function ClientsField({ clients, onChange }: { clients: number; onChange: (n: number) => void }) {
  const id = useId();
  /** Texto em edição; null quando o campo apenas reflete a quantidade atual. */
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? null : parseClients(draft);
  // Vazio durante a edição é um estado normal, não um erro.
  const error = parsed && !parsed.ok && parsed.reason !== 'empty' ? CLIENT_ERRORS[parsed.reason] : null;

  function edit(raw: string) {
    setDraft(raw);
    const next = parseClients(raw);
    if (next.ok) onChange(next.value);
  }

  /** Ao finalizar, valores recuperáveis viram o inteiro válido mais próximo; os demais voltam ao último válido. */
  function finish() {
    if (parsed && !parsed.ok && parsed.suggestion !== undefined) onChange(parsed.suggestion);
    setDraft(null);
  }

  function step(delta: number) {
    setDraft(null);
    onChange(clampClients(clients + delta));
  }

  const atMin = clients <= PRICING.minClients;
  const atMax = clients >= PRICING.maxClients;

  return (
    <div className={styles.clients}>
      <div className={styles.clientsRow}>
        <label htmlFor={`${id}-clients`}>Clientes ativos</label>
        <div className={styles.stepper} data-error={error ? true : undefined}>
          <button type="button" aria-label="Diminuir clientes ativos" aria-disabled={atMin} onClick={() => step(-1)}>
            <MinusIcon />
          </button>
          <input
            id={`${id}-clients`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={9}
            value={draft ?? String(clients)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(e) => edit(e.target.value)}
            onBlur={finish}
            onKeyDown={(e) => {
              if (e.key === 'Enter') finish();
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                step(e.key === 'ArrowUp' ? 1 : -1);
              }
            }}
          />
          <button type="button" aria-label="Aumentar clientes ativos" aria-disabled={atMax} onClick={() => step(1)}>
            <PlusIcon />
          </button>
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.clientsError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function demoHref(selection: ResolvedSelection, clients: number) {
  // Os módulos contratados, não só os marcados: o pacote inclui também o que foi desmarcado.
  const modules = selection.contracted.map((m) => m.id).join(',');
  return `/pessoa-juridica/demonstracao?modulos=${modules}&clientes=${clients}`;
}

function Summary({
  selection,
  clients,
  onClients,
  onUpgrade,
  titleId,
}: {
  selection: ResolvedSelection;
  clients: number;
  onClients: (n: number) => void;
  onUpgrade: () => void;
  titleId: string;
}) {
  const { modules, subtotal, discount, total } = selection;
  const message = packageMessage(selection);
  const upgrade = upgradeMessage(selection);
  const savings = monthlySavings(selection, clients);
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <>
      <h2 ref={title} id={titleId} tabIndex={-1} className={styles.summaryTitle}>
        Seu Django Wealth
      </h2>

      <ul className={styles.lines} data-compact={modules.length > 3 || undefined} aria-label="Módulos selecionados">
        {modules.map((m) => (
          <li key={m.id}>
            <span>{m.name}</span>
            <span>{formatCents(m.price)}</span>
          </li>
        ))}
      </ul>

      {discount > 0 && (
        <dl className={styles.discount}>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatCents(subtotal)}</dd>
          </div>
          <div data-discount>
            <dt>Desconto pacote completo</dt>
            <dd>−{formatCents(discount)}</dd>
          </div>
        </dl>
      )}

      <div className={styles.unit}>
        {discount > 0 && <p className={styles.unitLabel}>Total por cliente</p>}
        <p className={styles.unitPrice}>
          <strong>
            <Price cents={total} />
          </strong>{' '}
          <span>por cliente ativo/mês</span>
        </p>
        {message && <p className={styles.message}>{message}</p>}
        {upgrade && (
          <Upgrade
            message={upgrade}
            onUpgrade={() => {
              onUpgrade();
              title.current?.focus({ preventScroll: true }); // o botão deixa de existir
            }}
          />
        )}
      </div>

      <ClientsField clients={clients} onChange={onClients} />

      <div className={styles.monthly}>
        <p>Investimento mensal estimado</p>
        <p>
          <strong>
            <Price cents={monthlyTotal(total, clients)} />
          </strong>
        </p>
      </div>
      {savings && (
        <p className={styles.savings}>
          Você economiza <strong>{savings}</strong> por mês com o pacote completo.
        </p>
      )}

      <Link href={demoHref(selection, clients)} className={styles.cta}>
        Solicitar demonstração <span aria-hidden="true">↗</span>
      </Link>
      <p className={styles.noMinimum}>Sem mensalidade mínima.</p>
      <Announcer selection={selection} clients={clients} />
    </>
  );
}

// ---------------------------------------------------------------------------

export function Configurator({ children }: { children: ReactNode }) {
  const id = useId();
  const [state, setState] = useState(INITIAL_SELECTION);
  const [clients, setClients] = useState<number>(PRICING.initialClients);
  const panel = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const selection = resolveSelection(state);
  const complete = selection.modules.length === MODULES.length;
  const upgrade = upgradeMessage(selection);
  const openSheet = useRef<HTMLButtonElement>(null);
  const choosePackage = () => setState(selectAll());

  // Painel mais alto que a janela (notebooks baixos): o CSS usa esta altura para fixá-lo pela base,
  // mantendo preço e ação visíveis em vez de cortá-los.
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      element.style.setProperty('--panel-height', `${element.offsetHeight}px`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Ao passar para o layout de duas colunas (rotação do tablet), o resumo já está na página.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const close = () => wide.matches && sheet.current?.close();
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  return (
    <>
      <div className={styles.configurator}>
        <section className={styles.modules} aria-label="Módulos disponíveis">
          <ul className={styles.list}>
            {REQUIRED_MODULES.map((m) => (
              <ModuleRow key={m.id} module={m} selected granted={false} />
            ))}
          </ul>

          <h2 className={styles.addTitle}>Adicione ferramentas</h2>
          <FullPackage complete={complete} onSelect={choosePackage} />
          <ul className={styles.list}>
            {OPTIONAL_MODULES.map((m) => (
              <ModuleRow
                key={m.id}
                module={m}
                selected={selection.modules.includes(m)}
                granted={selection.granted.includes(m.id)}
                available={selection.available.includes(m)}
                onToggle={() => setState((s) => toggleModule(s, m.id))}
              />
            ))}
          </ul>
        </section>

        <aside ref={panel} className={`${styles.summary} ${styles.panel}`} aria-labelledby={`${id}-panel`}>
          <Summary selection={selection} clients={clients} onClients={setClients} onUpgrade={choosePackage} titleId={`${id}-panel`} />
        </aside>
      </div>

      {children}

      <div className={styles.bar} role="region" aria-label="Resumo da assinatura">
        {complete && <p className={styles.barMessage}>{UNLOCKED}</p>}
        {upgrade && (
          <Upgrade
            message={upgrade}
            onUpgrade={() => {
              choosePackage();
              openSheet.current?.focus({ preventScroll: true });
            }}
          />
        )}
        <div className={styles.barRow}>
          <p>
            <span className={styles.barPrice}>
              <strong>
                <Price cents={selection.total} />
              </strong>{' '}
              por cliente/mês
            </span>
            <span className={styles.barDetail}>{configurationLabel(selection.modules.map((m) => m.id))}</span>
          </p>
          <button ref={openSheet} type="button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
            Ver resumo
          </button>
        </div>
        <Announcer selection={selection} clients={clients} />
      </div>

      <dialog
        ref={sheet}
        className={styles.sheet}
        aria-labelledby={`${id}-sheet`}
        onClick={(e) => {
          // Só o próprio <dialog> recebe o clique no fundo; o conteúdo ocupa toda a folha.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={styles.summary}>
          <button type="button" className={styles.sheetClose} aria-label="Fechar resumo" onClick={() => sheet.current?.close()}>
            <CloseIcon />
          </button>
          <Summary selection={selection} clients={clients} onClients={setClients} onUpgrade={choosePackage} titleId={`${id}-sheet`} />
        </div>
      </dialog>
    </>
  );
}
