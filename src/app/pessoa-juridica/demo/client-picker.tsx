'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { clientById, clients } from './data';
import { useEscape } from './escape';
import { HIDDEN, millions, updateStamp } from './format';
import { Icon } from './icons';

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const ordered = [...clients].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

/** Seletor de cliente com busca (combobox): setas, Enter e Esc funcionam pelo teclado. */
export function ClientPicker({
  clientId,
  hidden,
  onSelect,
}: {
  clientId: string;
  hidden: boolean;
  onSelect: (id: string) => void;
}) {
  const client = clientById(clientId);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  const results = useMemo(() => {
    const term = normalize(query.trim());
    return term ? ordered.filter((c) => normalize(c.name).includes(term)) : ordered;
  }, [query]);

  function close(focusTrigger = true) {
    setOpen(false);
    setQuery('');
    if (focusTrigger) trigger.current?.focus();
  }
  function choose(id: string) {
    onSelect(id);
    close();
  }
  useEscape(() => close(), open, 2);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Mantém a opção ativa visível rolando apenas a lista (nunca a página).
  useEffect(() => {
    const node = list.current?.children[active] as HTMLElement | undefined;
    const box = list.current;
    if (!node || !box) return;
    if (node.offsetTop < box.scrollTop) box.scrollTop = node.offsetTop;
    else if (node.offsetTop + node.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = node.offsetTop + node.offsetHeight - box.clientHeight;
  }, [active, open]);

  return (
    <div className="wd-client-picker" ref={root}>
      <button
        type="button"
        ref={trigger}
        className="wd-client-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Cliente: ${client.name}. Trocar cliente`}
        onClick={() => {
          if (open) return close();
          setActive(Math.max(0, ordered.findIndex((c) => c.id === clientId)));
          setOpen(true);
        }}
      >
        <span className="wd-avatar wd-avatar-lg" data-tone={client.id.charCodeAt(client.id.length - 1) % 4}>
          {client.initials}
        </span>
        <span className="wd-client-text">
          <strong>{client.name}</strong>
          <small>
            <span data-profile={client.profile}>{client.profile}</span>
            <span className="wd-client-updated" title="Última atualização">
              <Icon name="clock" />
              <span className="wd-sr">Atualizado em </span>
              <time dateTime={client.updatedAt}>{updateStamp(client.updatedAt)}</time>
            </span>
          </small>
        </span>
        <Icon name="chevronDown" className="wd-client-chevron" />
      </button>
      {open && (
        <div className="wd-client-pop">
          <label className="wd-search">
            <Icon name="search" />
            <input
              ref={input}
              type="search"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results[active] ? `${listId}-${results[active].id}` : undefined}
              aria-label="Buscar cliente"
              placeholder="Buscar entre 86 clientes"
              autoComplete="off"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const delta = e.key === 'ArrowDown' ? 1 : -1;
                  setActive((a) => Math.max(0, Math.min(results.length - 1, a + delta)));
                } else if (e.key === 'Enter' && results[active]) {
                  e.preventDefault();
                  choose(results[active].id);
                }
              }}
            />
          </label>
          <ul className="wd-client-list" role="listbox" id={listId} ref={list} aria-label="Clientes">
            {results.map((c, i) => (
              <li
                key={c.id}
                id={`${listId}-${c.id}`}
                role="option"
                aria-selected={c.id === clientId}
                data-active={i === active || undefined}
                onPointerMove={() => setActive(i)}
                onClick={() => choose(c.id)}
              >
                <span className="wd-avatar" data-tone={c.id.charCodeAt(c.id.length - 1) % 4}>
                  {c.initials}
                </span>
                <span className="wd-name">{c.name}</span>
                <small>{c.profile}</small>
                <b>{hidden ? HIDDEN : millions(c.total)}</b>
                {c.id === clientId && <Icon name="check" className="wd-client-check" />}
              </li>
            ))}
          </ul>
          {!results.length && <p className="wd-empty">Nenhum cliente encontrado.</p>}
          <p className="wd-client-count">
            {results.length} de {clients.length} clientes
          </p>
        </div>
      )}
    </div>
  );
}
