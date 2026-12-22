import Image from 'next/image';
import Link from 'next/link';
import Header from '../../../components/header';
import Footer from '../../../components/footer';
import logo from '../../../../public/product/django-wealth-logo-light.png';
import { Comparison } from './comparison';
import { faq } from './content';
import { PricingExplorer } from './pricing-explorer';
import styles from './planos.module.css';

const title = 'Planos e preços | Django Wealth';
const description =
  'Conheça os planos do Django Wealth e simule a mensalidade de acordo com a quantidade de clientes ativos do seu escritório.';
const url = '/pessoa-juridica/planos';

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, locale: 'pt_BR', siteName: 'Django Technologies', type: 'website' },
  twitter: { title, description, card: 'summary_large_image' as const },
  // Fora dos buscadores até a publicação da área de Pessoa Jurídica.
  robots: { index: false },
};

export default function PlansPage() {
  return (
    <>
      <Header />
      <main id="conteudo" className={styles.page}>
        <section className={styles.hero}>
          {/* Versão para fundo claro (texto preto, barras verdes), derivada do logotipo oficial. */}
          <Image src={logo} alt="Django Wealth" sizes="150px" priority className={styles.brand} />
          <h1>
            Um plano para todo o escritório<em>.</em>
          </h1>
          <p>Escolha as ferramentas que sua equipe precisa e pague apenas pelos clientes ativos.</p>
          <p className={styles.heroNote}>
            Sem mensalidade mínima, taxa de implantação ou cobranças adicionais por instituição conectada.
          </p>
        </section>

        <PricingExplorer />

        <Comparison />

        <section className={styles.practice} aria-labelledby="na-pratica">
          <h2 id="na-pratica">
            Conheça o Django Wealth na prática<em>.</em>
          </h2>
          <p>
            Explore a plataforma, navegue pelas funcionalidades e descubra como elas se aplicam à rotina do seu
            escritório.
          </p>
          <div className={styles.practiceActions}>
            <Link href="/pessoa-juridica#plataforma" className={styles.light}>
              Explorar plataforma <span aria-hidden="true">→</span>
            </Link>
            <Link href="/pessoa-juridica/demonstracao" className={styles.outline}>
              Agendar demonstração <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>

        <section className={styles.faq} aria-labelledby="perguntas-planos">
          <h2 id="perguntas-planos">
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
      </main>
      <Footer />
    </>
  );
}
