import Image from 'next/image';
import Header from '../../../components/header';
import Footer from '../../../components/footer';
import logo from '../../../../public/product/django-wealth-logo.png';
import { getPlan, parseClientsParam } from '@/lib/wealth-plans';
import { DemoRequestForm } from './demo-request-form';
import styles from './demonstracao.module.css';

const title = 'Agende uma demonstração | Django Wealth';
const description =
  'Agende uma demonstração personalizada do Django Wealth para sua consultoria, assessoria ou family office.';
const url = '/pessoa-juridica/demonstracao';

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, locale: 'pt_BR', siteName: 'Django Technologies', type: 'website' },
  twitter: { title, description, card: 'summary_large_image' as const },
  robots: { index: false },
};

const BENEFITS = [
  { icon: 'screen', text: 'Apresentação personalizada da plataforma.' },
  { icon: 'compass', text: 'Exploração das funcionalidades de interesse.' },
  { icon: 'chat', text: 'Conversa sobre as necessidades do escritório.' },
  { icon: 'check', text: 'Demonstração sem compromisso.' },
] as const;

function BenefitIcon({ name }: { name: (typeof BENEFITS)[number]['icon'] }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'screen' && (
        <>
          <rect x="3" y="4.5" width="18" height="12" rx="1.6" />
          <path d="M9 20h6M12 16.5V20M7 12.5l3-3 2.5 2 4-4" />
        </>
      )}
      {name === 'compass' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m15.2 8.8-1.9 4.5-4.5 1.9 1.9-4.5z" />
        </>
      )}
      {name === 'chat' && (
        <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-7.5L7 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5ZM8 10h8M8 13h5" />
      )}
      {name === 'check' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m8.3 12.2 2.5 2.5 5-5.2" />
        </>
      )}
    </svg>
  );
}

/** Contexto vindo da página de planos (?plano=professional&clientes=50). Valores inválidos são ignorados. */
function planContext(query: Record<string, string | string[] | undefined>) {
  const plan = getPlan(query.plano);
  if (!plan) return undefined;
  return { plan: plan.id, planName: plan.name, clients: parseClientsParam(query.clientes) };
}

export default async function DemoRequestPage({ searchParams }: PageProps<'/pessoa-juridica/demonstracao'>) {
  const context = planContext(await searchParams);
  return (
    <>
      <Header />
      <main id="conteudo" className={styles.page}>
        <div className={styles.layout}>
          <div className={styles.intro}>
            {/* O logotipo oficial é desenhado para fundo escuro: apresentado sobre a placa da marca, sem alterar cores. */}
            <span className={styles.brand}>
              <Image src={logo} alt="Django Wealth" sizes="140px" priority />
            </span>
            <h1>
              Vamos conhecer a sua operação<em>.</em>
            </h1>
            <p>
              Agende uma demonstração personalizada do Django Wealth e descubra como nossa tecnologia pode
              contribuir para a gestão do patrimônio dos seus clientes.
            </p>
          </div>

          <div className={styles.formArea}>
            <DemoRequestForm context={context} />
          </div>

          <ul className={styles.benefits} aria-label="O que esperar da demonstração">
            {BENEFITS.map((b) => (
              <li key={b.icon}>
                <BenefitIcon name={b.icon} />
                {b.text}
              </li>
            ))}
          </ul>

          <p className={styles.contact}>
            Prefere falar diretamente?{' '}
            <a href="mailto:django@djangotechnologies.com">django@djangotechnologies.com</a>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
