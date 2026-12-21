import { Lines, Allocation } from './charts';
import { clients, sources } from './data';
import { overview, money, pct, consolidated, positions } from './model';

export const sections = [
  ['visao-geral', 'Visão geral'],
  ['patrimonio', 'Patrimônio'],
  ['analises', 'Análises'],
  ['monitor', 'Inteligência artificial'],
  ['fluxo', 'Fluxo de caixa'],
  ['perguntas', 'Perguntas frequentes'],
];

export function Dashboard() {
  const { balances, total, deposits, withdrawals } = overview();
  const end = balances[balances.length - 1];
  return (
    <div className="dashboard panel">
      <aside>
        <strong>
          <i /> Django Wealth
        </strong>
        <nav aria-label="Recursos do Django Wealth">
          {sections.map(([id, text]) => (
            <a href={'#' + id} key={id}>
              {text}
            </a>
          ))}
        </nav>
      </aside>
      <div className="desk">
        <div className="bar">
          <h3>Visão geral</h3>
          <small>Últimos 12 meses · Dados ilustrativos</small>
        </div>
        <div className="metrics">
          <span>
            Patrimônio consolidado<strong>{money(end)}</strong>
          </span>
          <span>
            Clientes<strong>86</strong>
          </span>
          <span>
            Rentabilidade<strong>+{pct(total)}</strong>
          </span>
          <span>
            Fluxo líquido<strong>{money(deposits - withdrawals)}</strong>
          </span>
        </div>
        <div className="overview">
          <div>
            <h4>Evolução patrimonial</h4>
            <Lines
              label="Patrimônio consolidado em reais"
              mode="balance"
              lines={[{ name: 'Patrimônio', color: '#219031', values: balances }]}
            />
            <small>
              Aportes {money(deposits)} · Retiradas {money(withdrawals)}
            </small>
          </div>
          <div>
            <h4>Distribuição por classe</h4>
            <Allocation compact amount={end} />
          </div>
        </div>
        <table>
          <caption>Clientes em destaque</caption>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Segmento</th>
              <th>Patrimônio</th>
              <th>Retorno 12M</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(([id, segment, value, r]) => (
              <tr key={id}>
                <td>{id}</td>
                <td>{segment}</td>
                <td>{money(value)}</td>
                <td>+{pct(id === 'Cliente 047' ? total : r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Consolidation() {
  return (
    <div className="consolidation">
      <div className="feeds">
        <h4>01 &nbsp; Recebimento</h4>
        {sources.map(([origin, name, code, value, time]) => (
          <div key={origin}>
            <b>{origin}</b>
            <span>{money(value)}</span>
            <small>
              {code} · {name} · {time}
            </small>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 120 350" preserveAspectRatio="none" aria-hidden="true">
        {[35, 105, 175, 245, 315].map((y) => (
          <path key={y} d={`M0 ${y} C60 ${y} 60 175 120 175`} />
        ))}
      </svg>
      <div className="reconcile">
        <strong>Django Wealth</strong>
        <h4>02 &nbsp; Identificação</h4>
        <p>Cinco registros de origem, quatro posições distintas.</p>
        <h4>03 &nbsp; Reconciliação</h4>
        <p>A mesma posição A17 aparece na B3 e no Open Finance. Os R$ 180.000 entram uma única vez.</p>
      </div>
      <svg viewBox="0 0 120 350" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 175H120" />
      </svg>
      <div className="result">
        <h4>04 &nbsp; Carteira consolidada</h4>
        <strong>{money(consolidated)}</strong>
        {positions.map(([, name, code, value]) => (
          <div key={code}>
            <span>{name}</span>
            <b>{pct((100 * value) / consolidated, 0)}</b>
          </div>
        ))}
        <small>Dados ilustrativos · Posições por classe</small>
      </div>
    </div>
  );
}
