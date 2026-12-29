// Contact form: validation, escaping and abuse limits for /api/contact.
// Pure functions (no I/O) so they can be unit-tested.

import {
  clientsLabel,
  configurationLabel,
  formatCents,
  monthlyTotal,
  parseClientsParam,
  parseModulesParam,
  quote,
  type ModuleId,
} from './wealth-pricing'

export const LIMITS = { name: 120, email: 254, message: 5000, bodyBytes: 16_384 } as const

export type ContactInput = { name: string; email: string; message: string }

export type ParseResult =
  | { ok: true; value: ContactInput }
  | { ok: false; reason: 'invalid' }
  | { ok: false; reason: 'spam' }

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
const HAS_CONTROL_CHAR = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const LINE_BREAKS = /[\r\n\u2028\u2029]/

function str(v: unknown): string | null {
  return typeof v === 'string' ? v : null
}

export function parseContact(body: unknown): ParseResult {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'invalid' }
  const b = body as Record<string, unknown>

  // Honeypot: a field real users never see or fill. Bots that fill every
  // input are dropped silently (the route answers 200 so they do not adapt).
  const trap = str(b.website)
  if (trap && trap.trim() !== '') return { ok: false, reason: 'spam' }

  const name = str(b.name)?.trim()
  const email = str(b.email)?.trim()
  const message = str(b.message)?.replace(CONTROL_CHARS, '').trim()
  if (!name || !email || !message) return { ok: false, reason: 'invalid' }
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
    return { ok: false, reason: 'invalid' }
  }
  // name and e-mail end up in mail headers (Subject, Reply-To): no line breaks.
  if (LINE_BREAKS.test(name) || LINE_BREAKS.test(email) || HAS_CONTROL_CHAR.test(name)) {
    return { ok: false, reason: 'invalid' }
  }
  if (!EMAIL_RE.test(email)) return { ok: false, reason: 'invalid' }
  return { ok: true, value: { name, email, message } }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildContactEmail(input: ContactInput) {
  const subject = `Contato pelo site - ${input.name}`.slice(0, 160)
  const text = `Nome: ${input.name}\nE-mail: ${input.email}\n\nMensagem:\n${input.message}`
  const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; color: #111418;">
        <p><strong>Nome:</strong> ${escapeHtml(input.name)}</p>
        <p><strong>E-mail:</strong> ${escapeHtml(input.email)}</p>
        <p><strong>Mensagem:</strong></p>
        <p style="white-space: pre-line;">${escapeHtml(input.message)}</p>
      </div>
    `
  return { subject, text, html }
}

// ---------------------------------------------------------------------------
// Django Wealth: solicitação comercial de demonstração (mesmo endpoint, mesmo
// transporte, limites e proteções; identificada pelo campo `kind`).

export const DEMO_KIND = 'wealth-demo'

export const INSTITUTION_TYPES = [
  'Consultoria de investimentos',
  'Assessoria de investimentos',
  'Family office',
  'Multi-family office',
  'Gestora de recursos',
  'Planejamento financeiro',
  'Outra',
] as const

export const DEMO_LIMITS = { company: 160 } as const

export type DemoRequestInput = {
  name: string
  email: string
  phone: string
  company: string
  institution: (typeof INSTITUTION_TYPES)[number]
  /** Contexto comercial vindo da página de planos (opcional). */
  modules?: ModuleId[]
  clients?: number
}

export type DemoParseResult =
  | { ok: true; value: DemoRequestInput }
  | { ok: false; reason: 'invalid' }
  | { ok: false; reason: 'spam' }

export function isDemoRequest(body: unknown): boolean {
  return !!body && typeof body === 'object' && (body as Record<string, unknown>).kind === DEMO_KIND
}

export function isValidEmail(email: string): boolean {
  return email.length <= LIMITS.email && EMAIL_RE.test(email)
}

/** Dígitos nacionais de um telefone brasileiro (DDD + número), sem o +55. */
export function phoneDigits(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.length > 11 && digits.startsWith('55')) digits = digits.slice(2)
  return digits
}

/** Fixo: DDD + 8 dígitos (2–5). Celular: DDD + 9 + 8 dígitos. DDD 11–99, sem zero. */
export function isValidBrazilianPhone(value: string): boolean {
  const d = phoneDigits(value)
  if (!/^[1-9][1-9]/.test(d)) return false
  if (d.length === 10) return /^[2-5]$/.test(d[2])
  if (d.length === 11) return d[2] === '9'
  return false
}

/** Formatação progressiva para digitação: (31) 99876-5432 ou (31) 3456-7890. */
export function formatBrazilianPhone(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 11)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`
  const area = `(${d.slice(0, 2)}) `
  const rest = d.slice(2)
  if (d.length <= 6) return area + rest
  if (d.length <= 10) return `${area}${rest.slice(0, 4)}-${rest.slice(4)}`
  return `${area}${rest.slice(0, 5)}-${rest.slice(5)}`
}

function singleLine(value: unknown, max: number): string | null {
  const raw = str(value)
  // Campos que podem ir para cabeçalhos (Subject, Reply-To): quebras de linha são rejeitadas antes de normalizar.
  if (!raw || HAS_CONTROL_CHAR.test(raw) || LINE_BREAKS.test(raw)) return null
  const s = raw.trim().replace(/\s+/g, ' ')
  return s && s.length <= max ? s : null
}

export function parseDemoRequest(body: unknown): DemoParseResult {
  if (!isDemoRequest(body)) return { ok: false, reason: 'invalid' }
  const b = body as Record<string, unknown>
  const trap = str(b.website)
  if (trap && trap.trim() !== '') return { ok: false, reason: 'spam' }

  const name = singleLine(b.name, LIMITS.name)
  const email = singleLine(b.email, LIMITS.email)
  const company = singleLine(b.company, DEMO_LIMITS.company)
  const rawPhone = singleLine(b.phone, 32)
  const institution = INSTITUTION_TYPES.find((t) => t === b.institution)
  if (!name || !email || !company || !rawPhone || !institution) return { ok: false, reason: 'invalid' }
  if (!isValidEmail(email) || !isValidBrazilianPhone(rawPhone)) return { ok: false, reason: 'invalid' }
  const value: DemoRequestInput = { name, email, company, institution, phone: formatBrazilianPhone(phoneDigits(rawPhone)) }

  // Contexto da página de planos: opcional, mas, se enviado, precisa ser válido.
  const absent = (v: unknown) => v === undefined || v === null || v === ''
  if (!absent(b.modules)) {
    const modules = parseModulesParam(b.modules)
    if (!modules) return { ok: false, reason: 'invalid' }
    value.modules = modules
  }
  if (!absent(b.clients)) {
    const clients = parseClientsParam(b.clients)
    if (clients === undefined || !value.modules) return { ok: false, reason: 'invalid' }
    value.clients = clients
  }
  return { ok: true, value }
}

export function buildDemoRequestEmail(input: DemoRequestInput) {
  const subject = `[Django Wealth] Solicitação de demonstração — ${input.company}`.slice(0, 200)
  const rows: [string, string][] = [
    ['Nome', input.name],
    ['E-mail', input.email],
    ['Telefone / WhatsApp', input.phone],
    ['Empresa', input.company],
    ['Tipo de instituição', input.institution],
  ]
  if (input.modules) {
    // Preço recalculado no servidor: o formulário envia apenas os módulos, nunca valores.
    const { contracted, total } = quote(input.modules)
    rows.push(
      ['Configuração de interesse', configurationLabel(input.modules)],
      ['Módulos contratados', contracted.map((m) => m.name).join(', ')],
      ['Preço por cliente ativo/mês', formatCents(total)],
    )
    if (input.clients) {
      rows.push(
        ['Clientes simulados', clientsLabel(input.clients)],
        ['Investimento mensal estimado', formatCents(monthlyTotal(total, input.clients))],
      )
    }
  }
  const text = [
    'Nova solicitação de demonstração do Django Wealth enviada pelo site.',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join('\n')
  const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; color: #111418;">
        <p><strong>Nova solicitação de demonstração do Django Wealth</strong> enviada pelo site.</p>
        ${rows.map(([k, v]) => `<p><strong>${k}:</strong> ${escapeHtml(v)}</p>`).join('\n        ')}
      </div>
    `
  return { subject, text, html }
}

// Requests must come from a page on the same host (blocks cross-site form
// posting / scripted abuse from other origins; same-origin fetch always sends
// Origin on POST).
export function isSameOrigin(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

// Best-effort per-instance limiter (no shared store on this project): a few
// messages per IP per window. Bounded memory, no timers.
export class ContactRateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>()
  constructor(
    private readonly limit = 5,
    private readonly windowMs = 10 * 60_000,
    private readonly maxKeys = 5_000,
    private readonly now: () => number = Date.now,
  ) {}

  check(key: string): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
    const now = this.now()
    let entry = this.hits.get(key)
    if (!entry || entry.resetAt <= now) {
      if (this.hits.size >= this.maxKeys) {
        for (const [k, e] of this.hits) if (e.resetAt <= now) this.hits.delete(k)
        while (this.hits.size >= this.maxKeys) {
          const oldest = this.hits.keys().next().value
          if (oldest === undefined) break
          this.hits.delete(oldest)
        }
      }
      entry = { count: 0, resetAt: now + this.windowMs }
      this.hits.set(key, entry)
    }
    entry.count += 1
    if (entry.count > this.limit) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) }
    }
    return { allowed: true }
  }
}

// Vercel overwrites X-Forwarded-For with the real client IP (no spoofing).
export function clientIp(headers: Pick<Headers, 'get'>): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip')?.trim() || 'unknown'
}
