import Image from 'next/image';
import Link from 'next/link';

import styles from './footer.module.css';

const columns = [
  { title: 'Soluções', links: [
    ['Django Wealth', '/pessoa-juridica'],
    ['Django AI', '/pessoa-fisica'],
    ['Planos Django Wealth', '/pessoa-juridica/planos'],
  ] },
  { title: 'Empresa', links: [
    ['Sobre nós', '/about'],
    ['Contato', '/pessoa-fisica/contact'],
  ] },
  { title: 'Publicações', links: [
    ['Insights', '/pessoa-fisica/insights'],
    ['Memorandos', '/pessoa-fisica/memorando'],
    ['Relatórios', '/pessoa-fisica/reports'],
  ] },
  { title: 'Legal', links: [
    ['Política de Privacidade', 'https://go.djangotechnologies.com/privacidade'],
    ['Termos de Uso', 'https://go.djangotechnologies.com/termos-de-uso'],
    ['Avisos legais', '#avisos-legais'],
  ] },
];

const LEGAL_DISCLAIMER =
  'Conteúdo exclusivamente informacional, educacional e analítico. Não constitui recomendação de investimento, consultoria de valores mobiliários, análise de valores mobiliários, gestão de carteira, oferta pública, intermediação, distribuição, solicitação de compra ou venda de ativos, nem promessa de rentabilidade. Investimentos envolvem riscos, incluindo perda parcial ou total do capital. Rentabilidade passada, simulações e backtests não garantem resultados futuros.';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.columns}>
          <div className={styles.brand}>
            <Link href="/" aria-label="Django Technologies — início">
              <Image src="/logo_djangotech_horizontal_transparent.png" alt="Django Technologies" width={212} height={47} />
            </Link>
            <p>Tecnologia financeira para profissionais e investidores.</p>
            <a href="mailto:django@djangotechnologies.com">django@djangotechnologies.com</a>
          </div>
          {columns.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              {links.map(([label, href]) => (
                <Link key={href} href={href}>{label}</Link>
              ))}
              {title === 'Legal' && <small>Política e termos do Django AI.</small>}
            </nav>
          ))}
        </div>
        <div id="avisos-legais" className={styles.legal} tabIndex={-1}>
          <p>{LEGAL_DISCLAIMER}</p>
          <div>
            <p>© {new Date().getFullYear()} Django Technologies. Todos os direitos reservados.</p>
            <p>Conteúdo não personalizado. Sem promessa de rentabilidade.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
