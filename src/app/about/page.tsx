import Image from 'next/image';
import Link from 'next/link';
import Header from '../../components/header';
import Footer from '../../components/footer';
import beloHorizonte from '../../../public/about/belo-horizonte.webp';
import { BookIcon, LinkedInIcon, PinIcon, PrismIcon, ScatterIcon, SpiralIcon, Topography } from './art';
import { Reveal } from './reveal';
import styles from './about.module.css';

const title = 'Sobre a Django Technologies | Tecnologia Financeira';
const description =
  'Conheça a Django Technologies, empresa brasileira de tecnologia financeira que une engenharia de software, ciência de dados e pesquisa quantitativa para profissionais e investidores.';
const url = '/about';

export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, locale: 'pt_BR', siteName: 'Django Technologies', type: 'website' },
  twitter: { title, description, card: 'summary_large_image' as const },
};

const milestones = [
  {
    title: 'A origem',
    text: 'Amigos desde os tempos de colégio, Pedro Cantarutti e Bernardo Marques fundaram a Django Technologies em 2025, com o propósito de democratizar o acesso a investimentos e à educação financeira de qualidade.',
  },
  {
    title: 'Django AI',
    text: 'Nosso primeiro produto aproximou investidores individuais de ferramentas de análise quantitativa, inteligência artificial e informações sobre o mercado financeiro.',
  },
  {
    title: 'Django Wealth',
    text: 'Os desafios de consolidar informações e acompanhar carteiras distribuídas entre diferentes instituições financeiras nos levaram a desenvolver uma plataforma para consultorias, assessorias e family offices.',
  },
];

const principles = [
  {
    Icon: ScatterIcon,
    title: 'Rigor científico',
    text: 'Formulamos hipóteses, conduzimos experimentos e avaliamos criticamente nossos resultados.',
  },
  {
    Icon: PrismIcon,
    title: 'Transparência',
    text: 'Comunicamos as metodologias, os riscos e as limitações das nossas análises.',
  },
  {
    Icon: BookIcon,
    title: 'Acessibilidade',
    text: 'Tornamos ferramentas e conhecimentos financeiros sofisticados mais próximos de investidores e profissionais.',
  },
  {
    Icon: SpiralIcon,
    title: 'Evolução contínua',
    text: 'Investigamos novos problemas e desenvolvemos tecnologias para acompanhar as transformações do mercado.',
  },
];

const founders = [
  {
    id: 'pedro',
    first: 'Pedro',
    last: 'Cantarutti',
    role: 'Cofundador e CEO',
    photo: '/team/pedro-ceo.png',
    size: [1046, 1163],
    linkedin: 'https://www.linkedin.com/in/pedroarthurcantarutti/',
    bio: [
      'Mestrando em Financial Engineering pela WorldQuant University, engenheiro químico pela Universidade Federal de Minas Gerais (UFMG), com pós-graduação em Ciência de Dados pela PUC-Rio e formação avançada em Machine Learning pelo IMPA.',
      'Possui experiência em consultoria estratégica e desenvolvimento de soluções tecnológicas, com atuação em ciência de dados, inteligência artificial e pesquisa quantitativa aplicada ao mercado financeiro.',
    ],
  },
  {
    id: 'bernardo',
    first: 'Bernardo',
    last: 'Marques',
    role: 'Cofundador e CTO',
    photo: '/team/bernardo-cto-site.png',
    size: [959, 1000],
    linkedin: 'https://www.linkedin.com/in/bernardo-byrro/',
    bio: [
      'Mestrando em Financial Engineering pela WorldQuant University, engenheiro de produção pela PUC Minas, com pós-graduação em Ciência de Dados pelo Instituto Tecnológico de Aeronáutica (ITA) e formação avançada em Machine Learning pelo IMPA.',
      'Possui experiência no mercado financeiro, com atuação em renda variável e derivativos, combinando conhecimento de mercado, tecnologia e métodos quantitativos.',
    ],
  },
] as const;

// Formação acadêmica dos fundadores (não são parceiras, clientes nem apoiadoras da Django).
// Logotipos oficiais em public/images/institutions.
// `color`: versão colorida oficial, mostrada no hover. `h`: altura visual para equilíbrio óptico.
const institutions = [
  { name: 'WorldQuant University', file: 'wqu', w: 220, h: 74, color: true, size: 52 },
  { name: 'IMPA, Instituto de Matemática Pura e Aplicada', file: 'impa', w: 81, h: 44, color: false, size: 46 },
  { name: 'UFMG, Universidade Federal de Minas Gerais', file: 'ufmg', w: 149, h: 64, color: true, size: 52 },
  { name: 'ITA, Instituto Tecnológico de Aeronáutica', file: 'ita', w: 372, h: 79, color: true, size: 44, ext: 'png' },
  { name: 'PUC-Rio, Pontifícia Universidade Católica do Rio de Janeiro', file: 'puc-rio', w: 1866, h: 1100, color: false, size: 60 },
  { name: 'PUC Minas, Pontifícia Universidade Católica de Minas Gerais', file: 'puc-minas', w: 198, h: 73, color: true, size: 56 },
];

const vars = (v: Record<string, string | number>) => v as React.CSSProperties;

export default function About() {
  return (
    <>
      <Header />
      <main id="conteudo" className={styles.page}>
        {/* 1. Abertura */}
        <section className={styles.hero} aria-labelledby="sobre-titulo">
          <div className={styles.landscape}>
            <Image
              src={beloHorizonte}
              alt="Vista de Belo Horizonte em preto e branco, com a Serra do Curral ao fundo destacada por um contorno verde."
              fill
              preload
              quality={90}
              sizes="(max-width: 800px) 100vw, 68vw"
            />
            <p className={styles.place}>
              <PinIcon />
              Belo Horizonte, MG
            </p>
          </div>
          <div className={styles.wrap}>
            <div className={styles.heroText}>
              <p className={styles.eyebrow}>Sobre a Django</p>
              <h1 id="sobre-titulo">
                Ciência e tecnologia <br className={styles.desk} />a serviço dos <br className={styles.desk} />
                investimentos<span>.</span>
              </h1>
              <p className={styles.lead}>
                Fundada em 2025, em Belo Horizonte, a Django Technologies reúne engenharia de software, ciência de dados e
                pesquisa quantitativa para desenvolver soluções para profissionais e investidores.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Nossa história */}
        <section className={styles.history} aria-labelledby="historia">
          <div className={styles.wrap}>
            <p className={styles.eyebrow}>Nossa história</p>
            <h2 id="historia">
              Da pesquisa à tecnologia financeira<span>.</span>
            </h2>
            <div className={styles.timeline} data-reveal>
              <span className={styles.line} aria-hidden="true" />
              <ol>
                {milestones.map((m, i) => (
                  <li key={m.title} style={vars({ '--i': i })}>
                    <span className={styles.dot} aria-hidden="true" />
                    <h3>{m.title}</h3>
                    <p>{m.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 3 e 4. Propósito e princípios */}
        <section className={styles.purpose} aria-labelledby="proposito">
          <Topography className={styles.topo} />
          <div className={styles.wrap}>
            <div className={styles.purposeHead} data-reveal>
              <p className={styles.eyebrow}>Nosso propósito</p>
              <h2 id="proposito">
                Democratizar o acesso a investimentos, conhecimento e tecnologia financeira <span>de qualidade.</span>
              </h2>
            </div>
            <h3 className={styles.srOnly}>Nossos princípios</h3>
            <ul className={styles.principles} data-reveal>
              {principles.map(({ Icon, title: t, text }, i) => (
                <li key={t} style={vars({ '--i': i })}>
                  <Icon className={styles.icon} />
                  <h4>{t}</h4>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. Soluções */}
        <section className={styles.solutions} aria-labelledby="solucoes">
          <div className={styles.wrap}>
            <p className={styles.eyebrow}>Nossas soluções</p>
            <h2 id="solucoes">
              Duas frentes de atuação<span>.</span>
            </h2>
            <div className={styles.products}>
              <article className={styles.wealth} data-reveal>
                <div>
                  <h3>Django Wealth</h3>
                  <p>
                    Consolidação patrimonial, análise quantitativa e inteligência de mercado para consultorias, assessorias e
                    family offices.
                  </p>
                  <Link href="/pessoa-juridica" className={styles.link}>
                    Conhecer o Django Wealth <span aria-hidden="true">↗</span>
                  </Link>
                </div>
                <Image
                  src="/product/django-wealth-laptop.png"
                  alt="Painel do Django Wealth com patrimônio consolidado, evolução patrimonial e distribuição de investimentos."
                  width={1536}
                  height={1024}
                  sizes="(max-width: 800px) 92vw, (max-width: 1100px) 60vw, 34vw"
                  quality={90}
                  className={styles.laptop}
                />
              </article>
              <article className={styles.ai} data-reveal>
                <div>
                  <h3>Django AI</h3>
                  <p>Análise quantitativa, inteligência artificial e informações de mercado para investidores individuais.</p>
                  <Link href="/pessoa-fisica" className={styles.link}>
                    Conhecer o Django AI <span aria-hidden="true">↗</span>
                  </Link>
                </div>
                <Image
                  src="/product/django-ai-smartphone.png"
                  alt="Aplicativo Django AI com ranking quantitativo de ações brasileiras."
                  width={887}
                  height={1774}
                  sizes="(max-width: 800px) 36vw, 13vw"
                  quality={90}
                  className={styles.phone}
                />
              </article>
            </div>
          </div>
        </section>

        {/* 6 e 7. Fundadores e formação acadêmica */}
        <section className={styles.founders} aria-labelledby="fundadores">
          <div className={styles.wrap}>
            <p className={styles.eyebrow}>Fundadores</p>
            <h2 id="fundadores">
              Quem está por trás da Django<span>.</span>
            </h2>
            <div className={styles.people}>
              {founders.map((f) => (
                <article key={f.id} className={styles.person} data-person={f.id} data-reveal>
                  <div className={styles.portrait}>
                    <Image
                      src={f.photo}
                      alt={`Retrato de ${f.first} ${f.last}`}
                      width={f.size[0]}
                      height={f.size[1]}
                      sizes="(max-width: 560px) 70vw, (max-width: 1100px) 34vw, 18vw"
                    />
                  </div>
                  <div className={styles.bio}>
                    <h3>
                      <span>{f.first}</span> <span>{f.last}</span>
                      <a
                        href={f.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.linkedin}
                        aria-label={`LinkedIn de ${f.first} ${f.last} (abre em nova aba)`}
                      >
                        <LinkedInIcon />
                      </a>
                    </h3>
                    <p className={styles.role}>{f.role}</p>
                    {f.bio.map((p) => (
                      <p key={p.slice(0, 24)}>{p}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            <div className={styles.academic} data-reveal>
              <h3 className={styles.rule}>Formação acadêmica dos fundadores</h3>
              <ul>
                {institutions.map(({ name, file, w, h, color, size, ext = 'svg' }, i) => (
                  <li key={file} style={vars({ '--i': i, '--h': `${size}px`, '--ratio': w / h })}>
                    <Image
                      src={`/images/institutions/${file}.${ext}`}
                      alt={name}
                      width={w}
                      height={h}
                      unoptimized
                      className={styles.mono}
                    />
                    {color && (
                      <Image
                        src={`/images/institutions/${file}-color.${ext}`}
                        alt=""
                        aria-hidden
                        width={w}
                        height={h}
                        unoptimized
                        className={styles.color}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 8. Encerramento */}
        <section className={styles.closing} aria-labelledby="conversar">
          <Topography className={styles.closingTopo} lines={16} />
          <div className={styles.wrap}>
            <div className={styles.closingInner} data-reveal>
              <h2 id="conversar">Vamos conversar?</h2>
              <Link href="/pessoa-fisica/contact" className={styles.button}>
                Fale com a Django <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
