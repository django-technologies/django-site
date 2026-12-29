import { describe, expect, it } from 'vitest';
import {
  ContactRateLimiter,
  DEMO_KIND,
  INSTITUTION_TYPES,
  buildContactEmail,
  buildDemoRequestEmail,
  formatBrazilianPhone,
  isDemoRequest,
  isValidBrazilianPhone,
  parseDemoRequest,
  clientIp,
  escapeHtml,
  isSameOrigin,
  parseContact,
} from './contact';

const valid = { name: 'Maria Silva', email: 'maria@example.com', message: 'Olá, gostaria de conversar.' };

describe('parseContact', () => {
  it('accepts a valid submission and trims fields', () => {
    expect(parseContact({ ...valid, name: '  Maria Silva ' })).toEqual({ ok: true, value: valid });
  });

  it.each([
    ['missing name', { ...valid, name: '' }],
    ['non-string field', { ...valid, email: { $ne: '' } }],
    ['invalid e-mail', { ...valid, email: 'not-an-email' }],
    ['name too long', { ...valid, name: 'a'.repeat(121) }],
    ['message too long', { ...valid, message: 'a'.repeat(5001) }],
    ['header injection in name', { ...valid, name: 'Maria\r\nBcc: victim@example.com' }],
    ['header injection in e-mail', { ...valid, email: 'maria@example.com\nBcc: x@example.com' }],
    ['not an object', 'hello'],
    ['null', null],
  ])('rejects %s', (_label, body) => {
    expect(parseContact(body)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('flags the honeypot as spam', () => {
    expect(parseContact({ ...valid, website: 'http://spam.example' })).toEqual({ ok: false, reason: 'spam' });
  });

  it('ignores an empty honeypot', () => {
    expect(parseContact({ ...valid, website: '' }).ok).toBe(true);
  });

  it('is stable across repeated calls (no regex state leak)', () => {
    for (let i = 0; i < 3; i++) expect(parseContact(valid).ok).toBe(true);
  });
});

describe('escapeHtml / buildContactEmail', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<script>alert("x")</script>&'`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;',
    );
  });

  it('never puts raw user HTML in the e-mail body', () => {
    const { html, subject } = buildContactEmail({
      name: '<img src=x onerror=alert(1)>',
      email: 'a@example.com',
      message: '<a href="https://phish.example">clique</a>',
    });
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<a href');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(subject.length).toBeLessThanOrEqual(160);
  });
});

describe('isSameOrigin', () => {
  it('accepts same host', () => {
    expect(isSameOrigin('https://www.djangotechnologies.com', 'www.djangotechnologies.com')).toBe(true);
  });
  it.each([
    ['https://evil.example', 'www.djangotechnologies.com'],
    [null, 'www.djangotechnologies.com'],
    ['not a url', 'www.djangotechnologies.com'],
    ['https://www.djangotechnologies.com', null],
  ])('rejects origin=%s host=%s', (origin, host) => {
    expect(isSameOrigin(origin, host)).toBe(false);
  });
});

describe('ContactRateLimiter', () => {
  it('allows 5 messages per IP per window, then blocks with Retry-After', () => {
    let now = 0;
    const rl = new ContactRateLimiter(5, 600_000, 100, () => now);
    for (let i = 0; i < 5; i++) expect(rl.check('1.1.1.1').allowed).toBe(true);
    expect(rl.check('1.1.1.1')).toEqual({ allowed: false, retryAfterSeconds: 600 });
    expect(rl.check('2.2.2.2').allowed).toBe(true);
    now = 600_000;
    expect(rl.check('1.1.1.1').allowed).toBe(true);
  });

  it('stays bounded in memory', () => {
    const rl = new ContactRateLimiter(5, 600_000, 2, () => 0);
    rl.check('a');
    rl.check('b');
    rl.check('c');
    expect(rl.check('c').allowed).toBe(true);
  });
});

describe('clientIp', () => {
  it('uses the first X-Forwarded-For hop', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }))).toBe('203.0.113.5');
  });
  it('falls back to unknown', () => {
    expect(clientIp(new Headers())).toBe('unknown');
  });
});

describe('Django Wealth demo request helpers', () => {
  const demo = {
    kind: DEMO_KIND,
    name: ' Ana  Souza ',
    email: 'ana@escritorio.com.br',
    phone: '+55 (31) 3456-7890',
    company: 'Alfa Capital',
    institution: 'Gestora de recursos',
  };

  it('normalizes a valid request', () => {
    expect(parseDemoRequest(demo)).toEqual({
      ok: true,
      value: {
        name: 'Ana Souza',
        email: 'ana@escritorio.com.br',
        phone: '(31) 3456-7890',
        company: 'Alfa Capital',
        institution: 'Gestora de recursos',
      },
    });
  });

  it('requires the five fields and accepts no others as required', () => {
    for (const key of ['name', 'email', 'phone', 'company', 'institution'] as const)
      expect(parseDemoRequest({ ...demo, [key]: '' }).ok).toBe(false);
    expect(INSTITUTION_TYPES).toHaveLength(7);
  });

  it.each([
    ['(31) 99876-5432', true],
    ['31 3456-7890', true],
    ['+55 11 91234-5678', true],
    ['5511912345678', true],
    ['(31) 89876-5432', false], // 11 dígitos sem o 9
    ['(31) 9876-5432', false], // fixo não começa com 9
    ['(01) 3456-7890', false],
    ['3456-7890', false],
  ])('validates Brazilian phone %s → %s', (phone, ok) => {
    expect(isValidBrazilianPhone(phone)).toBe(ok);
  });

  it.each([
    ['3', '(3'],
    ['31', '(31'],
    ['319', '(31) 9'],
    ['319987', '(31) 9987'],
    ['3134567890', '(31) 3456-7890'],
    ['31998765432', '(31) 99876-5432'],
    ['3199876543299', '(31) 99876-5432'],
  ])('formats %s as %s while typing', (input, out) => {
    expect(formatBrazilianPhone(input)).toBe(out);
  });

  it('builds the commercial subject and escapes every field', () => {
    const mail = buildDemoRequestEmail({
      name: '<script>',
      email: 'a@b.co',
      phone: '(31) 99876-5432',
      company: 'Beta & Cia',
      institution: 'Outra',
    });
    expect(mail.subject).toBe('[Django Wealth] Solicitação de demonstração — Beta & Cia');
    expect(mail.html).toContain('&lt;script&gt;');
    expect(mail.html).toContain('Beta &amp; Cia');
  });

  it('accepts the configuration from the pricing page and validates it', () => {
    const ok = parseDemoRequest({ ...demo, modules: ['contexto', 'consolidacao'], clients: '50' });
    expect(ok.ok && ok.value.modules).toEqual(['consolidacao', 'contexto']);
    expect(ok.ok && ok.value.clients).toBe(50);
    expect(parseDemoRequest({ ...demo, modules: '', clients: '' }).ok).toBe(true);
    expect(parseDemoRequest({ ...demo, modules: ['consolidacao'] }).ok).toBe(true);
    for (const patch of [
      { modules: ['enterprise'] },
      { modules: [{ id: 'contexto' }] },
      { modules: [] },
      { modules: ['consolidacao'], clients: '-3' },
      { modules: ['consolidacao'], clients: '2.5' },
      { modules: ['consolidacao'], clients: '0' },
      { modules: ['consolidacao'], clients: '9999999' },
      { clients: '50' },
    ])
      expect(parseDemoRequest({ ...demo, ...patch }).ok, JSON.stringify(patch)).toBe(false);
  });

  it('adds the configuration to the e-mail without changing the subject', () => {
    const mail = buildDemoRequestEmail({
      name: 'Ana Souza',
      email: 'a@b.co',
      phone: '(31) 99876-5432',
      company: 'Alfa',
      institution: 'Outra',
      modules: ['consolidacao', 'fluxo-de-caixa'],
      clients: 1500,
    });
    expect(mail.subject).toBe('[Django Wealth] Solicitação de demonstração — Alfa');
    const text = mail.text.replace(/\u00a0/g, ' ');
    expect(text).toContain('Configuração de interesse: Consolidação patrimonial + Fluxo de Caixa');
    expect(text).toContain('Preço por cliente ativo/mês: R$ 69,80');
    expect(text).toContain('Investimento mensal estimado: R$ 104.700,00');
    expect(mail.text).toContain('Clientes simulados: 1.500 clientes');
  });

  it('is only selected when kind matches', () => {
    expect(isDemoRequest(demo)).toBe(true);
    expect(isDemoRequest({ ...demo, kind: 'x' })).toBe(false);
    expect(isDemoRequest(null)).toBe(false);
  });
});
