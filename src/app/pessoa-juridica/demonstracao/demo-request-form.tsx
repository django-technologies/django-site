'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  DEMO_KIND,
  DEMO_LIMITS,
  INSTITUTION_TYPES,
  LIMITS,
  formatBrazilianPhone,
  isValidBrazilianPhone,
  isValidEmail,
} from '@/lib/contact';
import { clientsLabel, configurationLabel, type ModuleId } from '@/lib/wealth-pricing';
import styles from './demonstracao.module.css';

type Field = 'name' | 'email' | 'phone' | 'company' | 'institution';
type Values = Record<Field, string>;
type Status = 'idle' | 'sending' | 'sent' | 'error';

const EMPTY: Values = { name: '', email: '', phone: '', company: '', institution: '' };
const ORDER: Field[] = ['name', 'email', 'phone', 'company', 'institution'];
const CONTACT = 'django@djangotechnologies.com';
const PRIVACY = 'https://go.djangotechnologies.com/privacidade';

function validate(field: Field, raw: string): string | null {
  const value = raw.trim();
  switch (field) {
    case 'name':
      if (!value) return 'Informe seu nome completo.';
      if (value.split(/\s+/).length < 2) return 'Informe nome e sobrenome.';
      return value.length > LIMITS.name ? 'Use no máximo 120 caracteres.' : null;
    case 'email':
      if (!value) return 'Informe seu e-mail profissional.';
      return isValidEmail(value) ? null : 'Informe um e-mail válido, como nome@empresa.com.br.';
    case 'phone':
      if (!value) return 'Informe um telefone ou WhatsApp.';
      return isValidBrazilianPhone(value) ? null : 'Informe DDD e número, como (31) 99876-5432.';
    case 'company':
      if (!value) return 'Informe o nome da empresa.';
      return value.length > DEMO_LIMITS.company ? 'Use no máximo 160 caracteres.' : null;
    case 'institution':
      return value ? null : 'Selecione o tipo de instituição.';
  }
}

/** Mensagem de erro do servidor: só repassa as que fazem sentido para quem preenche. */
function failure(status: number): string {
  if (status === 429) return 'Recebemos várias solicitações em pouco tempo. Aguarde alguns minutos e tente novamente.';
  if (status === 400 || status === 413) return 'Não foi possível validar os dados. Revise os campos e tente novamente.';
  return 'Não foi possível enviar sua solicitação agora.';
}

export type PricingContext = { modules: ModuleId[]; clients?: number };

export function DemoRequestForm({ context }: { context?: PricingContext }) {
  const id = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const success = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === 'sent') success.current?.focus();
  }, [status]);

  const errors = Object.fromEntries(ORDER.map((f) => [f, validate(f, values[f])])) as Record<Field, string | null>;
  const shown = (f: Field) => (touched[f] ? errors[f] : null);

  function update(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: field === 'phone' ? formatBrazilianPhone(value) : value }));
    if (status === 'error') setStatus('idle');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return; // impede envio duplicado (duplo clique, Enter repetido)
    const invalid = ORDER.find((f) => errors[f]);
    if (invalid) {
      setTouched({ name: true, email: true, phone: true, company: true, institution: true });
      form.current?.querySelector<HTMLElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    sending.current = true;
    setStatus('sending');
    setError(null);
    const trap = new FormData(event.currentTarget).get('website');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: DEMO_KIND,
          ...Object.fromEntries(ORDER.map((f) => [f, values[f].trim()])),
          ...(context && { modules: context.modules, clients: context.clients }),
          website: typeof trap === 'string' ? trap : '',
        }),
      });
      if (!res.ok) {
        setError(failure(res.status));
        setStatus('error');
        return;
      }
      setStatus('sent');
    } catch {
      setError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
      setStatus('error');
    } finally {
      sending.current = false;
    }
  }

  if (status === 'sent') {
    return (
      <div className={`${styles.card} ${styles.success}`} role="status">
        <span className={styles.check} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h2 ref={success} tabIndex={-1}>
          Recebemos sua solicitação<em>.</em>
        </h2>
        <p>
          Nossa equipe entrará em contato para conhecer melhor sua operação e combinar o melhor horário para a
          demonstração.
        </p>
        <div className={styles.successActions}>
          <Link href="/pessoa-juridica" className={styles.primary}>
            Explorar Django Wealth <span aria-hidden="true">↗</span>
          </Link>
          <Link href="/" className={styles.secondary}>
            Voltar ao início
          </Link>
        </div>
      </div>
    );
  }

  const field = (name: Field) => ({
    id: `${id}-${name}`,
    name,
    value: values[name],
    required: true,
    'aria-invalid': shown(name) ? true : undefined,
    'aria-describedby': shown(name) ? `${id}-${name}-error` : undefined,
    onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
  });

  const label = (name: Field, text: string) => (
    <label htmlFor={`${id}-${name}`}>{text}</label>
  );

  const message = (name: Field) =>
    shown(name) ? (
      <span className={styles.fieldError} id={`${id}-${name}-error`}>
        {shown(name)}
      </span>
    ) : null;

  return (
    <form ref={form} className={styles.card} onSubmit={submit} noValidate aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Agende sua demonstração</h2>
      {context && (
        <p className={styles.interest}>
          {configurationLabel(context.modules)}
          {context.clients !== undefined && <span> · {clientsLabel(context.clients)}</span>}
        </p>
      )}
      <p className={styles.required}>Todos os campos são obrigatórios.</p>

      {/* Campo-armadilha anti-spam: invisível para pessoas, preenchido por robôs. */}
      <div className={styles.trap} aria-hidden="true">
        <label>
          Não preencha este campo
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className={styles.fields}>
        <div className={`${styles.field} ${styles.wide}`}>
          {label('name', 'Nome completo')}
          <input {...field('name')} type="text" autoComplete="name" maxLength={LIMITS.name} onChange={(e) => update('name', e.target.value)} />
          {message('name')}
        </div>
        <div className={styles.field}>
          {label('email', 'E-mail profissional')}
          <input
            {...field('email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            maxLength={LIMITS.email}
            placeholder="nome@empresa.com.br"
            onChange={(e) => update('email', e.target.value)}
          />
          {message('email')}
        </div>
        <div className={styles.field}>
          {label('phone', 'Telefone / WhatsApp')}
          <input
            {...field('phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            maxLength={15}
            placeholder="(00) 00000-0000"
            onChange={(e) => update('phone', e.target.value)}
          />
          {message('phone')}
        </div>
        <div className={styles.field}>
          {label('company', 'Empresa')}
          <input
            {...field('company')}
            type="text"
            autoComplete="organization"
            maxLength={DEMO_LIMITS.company}
            onChange={(e) => update('company', e.target.value)}
          />
          {message('company')}
        </div>
        <div className={styles.field}>
          {label('institution', 'Tipo de instituição')}
          <span className={styles.select}>
            <select {...field('institution')} onChange={(e) => update('institution', e.target.value)} data-empty={!values.institution || undefined}>
              <option value="" disabled>
                Selecione
              </option>
              {INSTITUTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </span>
          {message('institution')}
        </div>
      </div>

      <p className={styles.privacy}>
        Usaremos seus dados de contato apenas para responder a esta solicitação e combinar a demonstração, sem
        uso para outras finalidades. Saiba mais na{' '}
        <a href={PRIVACY} target="_blank" rel="noopener noreferrer">
          Política de Privacidade
        </a>
        .
      </p>

      <div className={styles.submitRow}>
        <button type="submit" className={styles.primary} disabled={status === 'sending'} aria-disabled={status === 'sending'}>
          {status === 'sending' ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              Enviando…
            </>
          ) : (
            <>
              Solicitar demonstração <span aria-hidden="true">↗</span>
            </>
          )}
        </button>
      </div>

      <div className={styles.formError} role="alert">
        {status === 'error' && error && (
          <p>
            {error} Se preferir, escreva para <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
          </p>
        )}
      </div>
    </form>
  );
}
