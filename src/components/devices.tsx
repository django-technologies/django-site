import Image from 'next/image';
import styles from '../app/home.module.css';

// Request extra detail for the small dashboard labels on low-density displays.
// At higher densities the browser already selects a larger srcset candidate.
const laptopSizes = [
  '(max-resolution: 1.49dppx) and (max-width: 640px) calc(194vw - 78px)',
  '(max-resolution: 1.49dppx) and (max-width: 800px) 174vw',
  '(max-resolution: 1.49dppx) min(102vw, 1536px)',
  '(max-width: 640px) calc(97vw - 39px)',
  '(max-width: 800px) 87vw',
  'min(51vw, 765px)',
].join(', ');

const phoneSizes = [
  '(max-resolution: 1.49dppx) and (max-width: 800px) 38vw',
  '(max-resolution: 1.49dppx) min(24vw, 346px)',
  '(max-width: 800px) 19vw',
  'min(12vw, 173px)',
].join(', ');

export default function Devices() {
  return (
    <div className={styles.devices}>
      <Image
        className={styles.laptop}
        src="/product/django-wealth-laptop.png"
        alt="Painel do Django Wealth com patrimônio consolidado, evolução patrimonial e distribuição de investimentos."
        width={1536}
        height={1024}
        sizes={laptopSizes}
        quality={90}
        preload
      />
      <Image
        className={styles.phone}
        src="/product/django-ai-smartphone.png"
        alt="Aplicativo Django AI com ranking quantitativo de ações brasileiras."
        width={887}
        height={1774}
        sizes={phoneSizes}
        quality={90}
        loading="eager"
      />
    </div>
  );
}
