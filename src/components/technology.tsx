'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import SoftwareArchitectureVisual, { meta as softwareMeta } from './technology/software';
import DataEngineeringVisual, { meta as dataMeta } from './technology/data';
import ArtificialIntelligenceVisual, { meta as intelligenceMeta } from './technology/intelligence';
import QuantResearchVisual, { meta as quantMeta } from './technology/quant';
import { delay } from './technology/signals';
import './technology/studio.css';

const skills = [
  [
    'Engenharia de software',
    'Desenvolvemos plataformas que integram ferramentas, informações e processos em uma única experiência.',
  ],
  [
    'Engenharia de dados',
    'Coletamos, estruturamos e integramos dados financeiros provenientes de múltiplas fontes.',
  ],
  [
    'Inteligência artificial',
    'Desenvolvemos agentes e modelos que interpretam informações, contextualizam acontecimentos e apoiam decisões de investimento.',
  ],
  [
    'Pesquisa quantitativa',
    'Aplicamos métodos matemáticos e estatísticos à investigação do comportamento dos mercados, à análise de ativos e à mensuração de riscos.',
  ],
];

const visuals = [
  [SoftwareArchitectureVisual, softwareMeta],
  [DataEngineeringVisual, dataMeta],
  [ArtificialIntelligenceVisual, intelligenceMeta],
  [QuantResearchVisual, quantMeta],
] as const;

/** Atraso do hover no desktop, para evitar trocas acidentais ao atravessar a lista. */
const HOVER_DELAY = 320;
/** Saída da visualização anterior antes da entrada da nova. */
const EXIT = 180;

export default function Technology() {
  const [active, setActive] = useState(0);
  const [selected, select] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, pause] = useState(false);
  const [finished, finish] = useState(false);
  const [run, replay] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const hover = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [Scene, meta] = visuals[active];

  useEffect(() => {
    const node = stage.current!;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.08,
    });
    observer.observe(node);
    // Altura real do cabeçalho fixo, usada no cálculo do espaço disponível.
    const header = document.querySelector('header');
    const measure = () => {
      if (header) section.current?.style.setProperty('--header-h', header.offsetHeight + 'px');
    };
    measure();
    const resize = header ? new ResizeObserver(measure) : undefined;
    if (header) resize?.observe(header);
    return () => {
      resize?.disconnect();
      observer.disconnect();
      clearTimeout(hover.current);
    };
  }, []);
  useEffect(() => {
    if (selected === active) return;
    const timer = setTimeout(
      () => {
        setActive(selected);
        pause(false);
        finish(false);
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : EXIT,
    );
    return () => clearTimeout(timer);
  }, [selected, active]);

  /**
   * Após uma escolha explícita, enquadra o conjunto abaixo do cabeçalho fixo quando parte dele
   * estiver fora da tela. Se o conjunto não couber, prioriza a visualização.
   */
  function frame() {
    const grid = gridRef.current,
      node = stage.current;
    if (!grid || !node) return;
    const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const top = Math.max(0, header) + 16,
      bottom = window.innerHeight - 16;
    const stacked = window.matchMedia('(max-width: 1079px)').matches;
    const target = stacked ? node : grid;
    const box = target.getBoundingClientRect();
    let delta = 0;
    if (stacked) {
      // Empilhado: só aproxima o palco quando pouco dele está visível.
      if (box.top < top || box.top > top + (bottom - top) * 0.45) delta = box.top - top;
    } else if (box.height <= bottom - top) {
      if (box.top < top) delta = box.top - top;
      else if (box.bottom > bottom) delta = box.bottom - bottom;
    } else {
      // Maior que o espaço: alinha o topo abaixo do cabeçalho, mostrando o máximo possível.
      delta = box.top - top;
    }
    if (Math.abs(delta) < 4) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: delta, behavior: reduce ? 'auto' : 'smooth' });
  }
  function choose(i: number, explicit = true) {
    clearTimeout(hover.current);
    select(i);
    if (explicit) frame();
  }
  function toggle() {
    if (finished) {
      replay((n) => n + 1);
      finish(false);
      pause(false);
    } else pause(!paused);
  }

  return (
    <section ref={section} className="technologyStudio" aria-labelledby="tech-title">
      <div className="studioInner">
        <h2 id="tech-title">
          A tecnologia por trás das nossas soluções<span>.</span>
        </h2>
        <div className="studioGrid" ref={gridRef}>
          <div className="skills" role="group" aria-label="Competências">
            {skills.map(([title, text], i) => (
              <button
                type="button"
                key={title}
                aria-pressed={selected === i}
                aria-controls="technology-stage"
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') {
                    clearTimeout(hover.current);
                    hover.current = setTimeout(() => select(i), HOVER_DELAY);
                  }
                }}
                onPointerLeave={() => clearTimeout(hover.current)}
                onClick={() => choose(i)}
                onKeyDown={(e) => {
                  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key))
                    return;
                  e.preventDefault();
                  const next =
                    e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                        ? 3
                        : (i + (['ArrowUp', 'ArrowLeft'].includes(e.key) ? 3 : 1)) % 4;
                  choose(next);
                  e.currentTarget.parentElement?.querySelectorAll('button')[next].focus();
                }}
              >
                <b>0{i + 1}</b>
                <strong>{title}</strong>
                <span>{text}</span>
              </button>
            ))}
            <div className="mobileDescription">{skills[selected][1]}</div>
          </div>
          <div
            ref={stage}
            id="technology-stage"
            className="studio"
            data-paused={paused || !visible || selected !== active}
          >
            <div className="studioBar">
              <div>
                <strong aria-live="polite">{meta.name}</strong>
                <small>Simulação ilustrativa · dados fictícios</small>
              </div>
              <button
                type="button"
                onClick={toggle}
                aria-label={
                  finished ? 'Repetir animação' : paused ? 'Retomar animação' : 'Pausar animação'
                }
              >
                <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" fill="currentColor">
                  {finished ? (
                    <path
                      d="M5 6H1V1M2 6a8 8 0 1 1 0 8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  ) : (
                    <path d={paused ? 'M4 2L17 10 4 18Z' : 'M4 3H8V17H4ZM12 3H16V17H12Z'} />
                  )}
                </svg>
                <span>{finished ? 'Repetir' : paused ? 'Retomar' : 'Pausar'}</span>
              </button>
            </div>
            <div
              className="stageBody"
              key={active + '-' + run}
              style={{ '--run': meta.duration + 's' } as CSSProperties}
            >
              <div className="playtime" onAnimationEnd={() => finish(true)} />
              <div className="scene" data-leaving={selected !== active}>
                <Scene />
              </div>
              <ol className="steps" style={{ '--count': meta.steps.length } as CSSProperties}>
                {meta.steps.map(([label, start], i) => {
                  const end = meta.steps[i + 1]?.[1] ?? meta.duration - 1.2;
                  return (
                    <li key={label} style={{ '--span': end - start + 's' } as CSSProperties}>
                      <i className="stepFill" style={delay(start)} />
                      <span className="stepLabel" style={delay(start)}>
                        <b>0{i + 1}</b> {label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
