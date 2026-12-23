import Image from 'next/image';
import Link from 'next/link';
import Header from '../components/header';
import Footer from '../components/footer';
import LegacyAnchors from '../components/legacy-anchors';
import Devices from '../components/devices';
import Technology from '../components/technology';
import styles from './home.module.css';
import research from '../../public/about/pesquisa-quantitativa.webp';

export const metadata = {
  title: { absolute: 'Django Technologies | Tecnologia para o mercado financeiro' },
  alternates: { canonical: '/' },
};

const products = [
  {
    audience: 'Para pessoa jurídica', name: 'Django Wealth', href: '/pessoa-juridica',
    description: 'Consolide carteiras, acompanhe o patrimônio dos seus clientes e identifique oportunidades de mercado com inteligência artificial.',
  },
  {
    audience: 'Para pessoa física', name: 'Django AI', href: '/pessoa-fisica',
    description: 'Compare ações, acompanhe notícias e entenda os fatores por trás de cada análise.',
  },
];

export default function Home() {
  return (
    <>
      <LegacyAnchors />
      <Header />
      <main id="conteudo" className={styles.home}>
        <div className={styles.first}>
          <section className={styles.hero}>
            <div>
              <h1>Tecnologia para o mercado financeiro<span>.</span></h1>
              <p>Desenvolvemos soluções de gestão patrimonial e inteligência de mercado para consultorias, assessorias, family offices e investidores.</p>
              <Link href="/pessoa-juridica" className={styles.cta}>
                Conheça o Django Wealth <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <Devices />
          </section>
          <section aria-label="Soluções" className={styles.products}>
            {products.map(product => (
              <Link key={product.href} href={product.href}>
                <small>{product.audience}</small>
                <h2>{product.name}</h2>
                <p>{product.description}</p>
                <strong>Conheça o {product.name} <span aria-hidden="true">↗</span></strong>
              </Link>
            ))}
          </section>
        </div>
        <Technology />
        <section aria-labelledby="about-title" className={styles.aboutSection}>
          <div className={styles.wrap}>
            <div className={styles.about}>
              <div>
                <small>Sobre a Django</small>
                <h2 id="about-title">Tecnologia financeira com DNA científico<span>.</span></h2>
                <p>Somos uma empresa brasileira de tecnologia financeira, fundada em Belo Horizonte, que reúne engenharia de software, ciência de dados e pesquisa quantitativa.</p>
                <p>Nossas soluções nascem da investigação de problemas reais do mercado financeiro. Formulamos hipóteses, testamos modelos e transformamos os resultados em ferramentas para profissionais e investidores.</p>
                <Link href="/about">Conheça a Django <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          </div>
          {/* Fotografia ilustrativa da atividade de pesquisa: os números exibidos não são resultados da Django. */}
          <figure className={styles.research}>
            <Image
              src={research}
              alt="Estação de pesquisa quantitativa com desenvolvimento em Python e validação de modelos estatísticos."
              fill
              sizes="(max-width: 1100px) 100vw, 55vw"
              quality={90}
            />
          </figure>
        </section>
        <section aria-labelledby="meeting-title" className={styles.meeting}>
          <div className={styles.wrap}>
            <div className={styles.invite}>
              <div>
                <h2 id="meeting-title">Veja o Django{'\u00a0'}Wealth em ação<span>.</span></h2>
                <p>Descubra como sua equipe pode consolidar carteiras, acompanhar o patrimônio dos clientes e analisar oportunidades de mercado em uma única plataforma.</p>
              </div>
              <Link href="/pessoa-juridica/demonstracao" className={styles.cta}>
                Agendar uma demonstração <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
