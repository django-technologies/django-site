import type { ReactNode } from 'react';

/**
 * Notebook de alumínio visto de frente, construído em HTML/CSS. A tela é um container
 * independente que recebe componentes React reais.
 */
export function LaptopFrame({ children }: { children: ReactNode }) {
  return (
    <div className="wd-laptop">
      <div className="wd-lid">
        <div className="wd-bezel">
          <i className="wd-camera" aria-hidden="true" />
          <div className="wd-screen">{children}</div>
        </div>
      </div>
      <div className="wd-base" aria-hidden="true">
        <i className="wd-notch" />
      </div>
      <i className="wd-shadow" aria-hidden="true" />
    </div>
  );
}
