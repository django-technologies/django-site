'use client';

import Image from 'next/image';
import { useState } from 'react';
import logo from '../../../../public/product/django-wealth-logo.png';
import { Icon } from './icons';
import { FEATURES, useDemo } from './state';

/** Menu lateral da aplicação; no modo fluido (celular) vira barra superior com gaveta. */
export function Sidebar({ flow }: { flow: boolean }) {
  const { state, dispatch } = useDemo();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="wd-side-nav" aria-label="Menu do Django Wealth">
      {FEATURES.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-current={state.feature === f.id ? 'page' : undefined}
          onClick={() => {
            dispatch({ type: 'feature', feature: f.id });
            setOpen(false);
          }}
        >
          <Icon name={f.icon} />
          <span>{f.label}</span>
        </button>
      ))}
    </nav>
  );
  const user = (
    <div className="wd-user">
      <span className="wd-user-avatar" aria-hidden="true">
        PA
      </span>
      <span>
        <strong title="Pedro Almeida">
          Pedro<span className="wd-user-last"> Almeida</span>
        </strong>
        <small>Administrador</small>
      </span>
    </div>
  );

  return (
    <div className="wd-sidebar" data-open={open || undefined}>
      <div className="wd-brand">
        <Image src={logo} alt="Django Wealth" sizes="160px" />
        {flow && (
          <button
            type="button"
            className="wd-menu-toggle"
            aria-expanded={open}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        )}
      </div>
      {(!flow || open) && (
        <div className="wd-side-body">
          {nav}
          {user}
        </div>
      )}
    </div>
  );
}
