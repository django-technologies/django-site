/** Registros fictícios recebidos de duas fontes; A17 aparece nas duas. */
export const records = [
  { id: 'A17', source: 'B3', raw: 'itub4;85000,00', asset: 'ITUB4', category: 'Ações', value: 85000 },
  { id: 'A23', source: 'B3', raw: 'wege3;42000,00', asset: 'WEGE3', category: 'Ações', value: 42000 },
  { id: 'A17', source: 'Open Finance', raw: 'ITUB4 | 85.000', asset: 'ITUB4', category: 'Ações', value: 85000 },
  { id: 'R08', source: 'Open Finance', raw: 'cdb | 120.000', asset: 'CDB', category: 'Renda fixa', value: 120000 },
] as const;

/** Posições reconciliadas: um registro por identificador, com todas as fontes que o reportaram. */
export const positions = Array.from(
  records
    .reduce((map, row) => {
      const known = map.get(row.id);
      map.set(row.id, known ? { ...known, sources: [...known.sources, row.source] } : { ...row, sources: [row.source] });
      return map;
    }, new Map<string, (typeof records)[number] & { sources: string[] }>())
    .values(),
);
export const gross = records.reduce((sum, row) => sum + row.value, 0);
export const total = positions.reduce((sum, row) => sum + row.value, 0);
/** Subtotais acumulados na ordem em que as posições entram na tabela. */
export const running = positions.map((_, i) => positions.slice(0, i + 1).reduce((s, p) => s + p.value, 0));
export const currency = (value: number) => 'R$ ' + value.toLocaleString('pt-BR');
