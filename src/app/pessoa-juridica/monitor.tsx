'use client';

import { useEffect, useState } from 'react';
import { Lines } from './charts';
import { reaction } from './data';
import { pct } from './model';

const stages = [
  [
    'Monitoramento',
    'Acompanhamento de notícias nacionais e internacionais e documentos corporativos, com filtragem de informações irrelevantes ou repetidas.',
  ],
  [
    'Formulação de hipóteses',
    'Identificação de acontecimentos com potencial impacto sobre ativos financeiros e elaboração de hipóteses fundamentadas.',
  ],
  [
    'Análise quantitativa',
    'Comparação das movimentações de preços com ativos semelhantes, concorrentes e fatores macroeconômicos.',
  ],
  [
    'Relatório de inteligência',
    'Apresentação das hipóteses selecionadas, evidências, riscos, limitações e pontos que exigem investigação adicional.',
  ],
];
const titles = ['Notícia identificada', 'Hipótese formulada', 'Reação do mercado', 'Relatório'];

function Evidence({ step }: { step: number }) {
  if (step === 0)
    return (
      <>
        <small>10h15 · Publicação simulada · Fonte demonstrativa</small>
        <h3>Companhia Exemplo anuncia paralisação temporária de uma unidade industrial.</h3>
        <p>Evento corporativo · Setor industrial</p>
        <div className="log">
          01 &nbsp; Notícia recebida
          <br />
          02 &nbsp; Companhia e setor identificados
          <br />
          03 &nbsp; Evento selecionado para análise
        </div>
      </>
    );
  if (step === 1)
    return (
      <>
        <h3>Impacto potencial negativo</h3>
        <p>
          A interrupção temporária da produção pode reduzir o volume vendido no trimestre. O impacto
          econômico dependerá da duração da paralisação e da capacidade de compensação das demais
          unidades.
        </p>
        <div className="log">
          Horizonte de análise · Curto prazo
          <br />
          Hipótese sujeita à confirmação
        </div>
      </>
    );
  if (step === 2)
    return (
      <>
        <div className="metrics">
          {reaction.map((l) => (
            <span key={l.name}>
              <i style={{ background: l.color }} />
              {l.name}
              <strong>{pct(l.values[12], 1)}</strong>
            </span>
          ))}
        </div>
        <Lines label="Variação em torno da divulgação" lines={reaction} mode="event" />
        <p>Reação relativa de -7,2 pontos percentuais em relação às empresas comparáveis.</p>
        <small>
          É uma evidência inicial a investigar. A diferença, isoladamente, não comprova erro de
          precificação.
        </small>
      </>
    );
  return (
    <>
      <h3>Possível reação excessiva</h3>
      <p>
        A movimentação observada supera significativamente a variação das empresas comparáveis. A
        avaliação depende da confirmação do impacto financeiro e da duração da interrupção.
      </p>
      <h4>Pontos de atenção</h4>
      <ul>
        {[
          'Duração efetiva da paralisação.',
          'Participação da unidade na produção total.',
          'Possibilidade de transferência da produção.',
          'Existência de cobertura de seguros.',
          'Novos comunicados da companhia.',
        ].map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <small>
        Hipótese descartada: movimento explicado pelo comportamento geral do setor. O índice setorial
        recuou apenas 0,9%, ante queda de 8,4% da companhia.
      </small>
    </>
  );
}

export default function Monitor() {
  const [step, setStep] = useState(0);
  const [playing, play] = useState(false);
  function go(i: number) {
    play(false);
    setStep(i);
  }
  useEffect(() => {
    if (!playing || step >= 3) return;
    const timer = setTimeout(
      () => {
        if (step === 2) play(false);
        setStep(step + 1);
      },
      step === 2 ? 11000 : 8000,
    );
    return () => clearTimeout(timer);
  }, [playing, step]);
  return (
    <div className="monitor">
      <div className="steps">
        {stages.map(([name, text], i) => (
          <button key={name} aria-pressed={step === i} onClick={() => go(i)}>
            <strong>
              0{i + 1} &nbsp; {name}
            </strong>
            <span>{text}</span>
          </button>
        ))}
      </div>
      <div className="terminal">
        <div className="bar">
          <b aria-live="polite">
            0{step + 1} / {titles[step]}
          </b>
          <small>Simulação com dados fictícios.</small>
        </div>
        <div className="controls">
          <button
            onClick={() => {
              if (step === 3) setStep(0);
              play(!playing);
            }}
          >
            {playing ? 'Pausar' : step > 0 && step < 3 ? 'Continuar' : 'Simular análise'}
          </button>
          <button disabled={step === 0} onClick={() => go(step - 1)}>
            Anterior
          </button>
          <button disabled={step === 3} onClick={() => go(step + 1)}>
            Avançar
          </button>
          <button onClick={() => go(0)}>Reiniciar</button>
        </div>
        <div key={step} className="enter">
          <Evidence step={step} />
        </div>
      </div>
    </div>
  );
}
