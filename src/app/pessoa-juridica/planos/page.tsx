import Header from '../../../components/header';
import Footer from '../../../components/footer';
import { Configurator } from './configurator';
import { faq } from './content';
import styles from './planos.module.css';

const title = 'Planos e preços | Django Wealth';
const description =
  'Monte seu Django Wealth: comece com a consolidação patrimonial, adicione as ferramentas que fazem sentido para o seu escritório e pague por cliente ativo.';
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
          <p className={styles.eyebrow}>Planos e preços</p>
          <h1>
            Monte seu Django Wealth<em>.</em>
          </h1>
          <p className={styles.lead}>
            Comece com a consolidação patrimonial e adicione as ferramentas que fazem sentido para a operação do seu
            escritório.
          </p>
        </section>

        {/* As perguntas entram como conteúdo do configurador para a barra móvel acompanhar toda a página
            e parar antes do rodapé, sem cobri-lo. */}
        <Configurator>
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
        </Configurator>
      </main>
      <Footer />
    </>
  );
}
