import Link from 'next/link';
import Header from '../../components/header';
import Footer from '../../components/footer';
import { WealthDemo } from './demo/wealth-demo';
import { faq } from './content';
import './wealth.css';

const title = 'Django Wealth | Gestão Patrimonial e Inteligência de Mercado';
const description =
  'Plataforma para consultorias, assessorias e family offices consolidarem investimentos, analisarem carteiras e acompanharem o mercado com inteligência artificial.';
const url = '/pessoa-juridica';

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    locale: 'pt_BR',
    siteName: 'Django Technologies',
    type: 'website',
  },
  twitter: { title, description, card: 'summary_large_image' as const },
  robots: { index: false },
};

function Demo({ label = 'Agendar uma demonstração' }: { label?: string }) {
  return (
    <Link href="/pessoa-juridica/demonstracao" className="demo">
      {label} <span aria-hidden="true">↗</span>
    </Link>
  );
}

function Hero() {
  return (
    <section id="visao-geral" className="hero wd-hero">
      <div className="intro">
        <small className="eyebrow">Django Wealth</small>
        <h1>
          Toda a inteligência que sua gestão patrimonial precisa<em>.</em>
        </h1>
        <p>
          Consolide investimentos, analise carteiras e identifique oportunidades de mercado em uma única
          plataforma desenvolvida para consultorias, assessorias e family offices.
        </p>
        <div className="actions">
          <Demo />
          <Link href="/pessoa-juridica/planos">
            Conhecer planos <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function Security() {
  return (
    <section className="security" id="privacidade">
      <div>
        <small className="eyebrow">Segurança e privacidade</small>
        <h2>
          A confiança começa com os dados<em>.</em>
        </h2>
        <p>
          O tratamento de informações financeiras exige responsabilidade, transparência e atenção à
          privacidade dos clientes. Conheça os processos de integração e tratamento de dados do Django Wealth.
        </p>
        <Demo label="Converse com nossa equipe" />
      </div>
      <ol aria-label="Fluxo ilustrativo de informações">
        <li>
          Autorização<span>Cliente</span>
        </li>
        <li>
          Conexão<span>Fontes de dados</span>
        </li>
        <li>
          Informações financeiras<span>Django Wealth</span>
        </li>
      </ol>
    </section>
  );
}

function FAQ() {
  return (
    <section className="faq" id="perguntas">
      <h2>
        Perguntas frequentes<em>.</em>
      </h2>
      <div>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Wealth() {
  return (
    <>
      <Header />
      <main id="conteudo">
        <div className="wealth">
          <Hero />
        </div>
        {/* Demonstração interativa: fica fora de .wealth, cujas regras de elemento vazariam para a aplicação. */}
        <WealthDemo />
        <div className="wealth">
          <Security />
          <FAQ />
          <section className="forest final" id="demonstracao">
            <h2>
              Conheça o Django Wealth na prática<em>.</em>
            </h2>
            <p>
              Agende uma apresentação personalizada e descubra como a plataforma pode se integrar à rotina da
              sua empresa.
            </p>
            <Demo />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
