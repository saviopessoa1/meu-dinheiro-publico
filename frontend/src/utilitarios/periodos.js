import { mesAbreviadoDaData, rotuloDaChaveMes } from './formatadores';

// O filtro de mês guarda "2026-10" (um mês) ou "ano-2026" (o ano todo)
export function pertenceAoPeriodo(dataIso, filtroMes) {
  if (filtroMes.startsWith('ano-')) return dataIso.startsWith(filtroMes.slice(4));
  return dataIso.startsWith(filtroMes);
}

export function rotuloDoPeriodo(filtroMes) {
  if (filtroMes.startsWith('ano-')) return `Ano ${filtroMes.slice(4)}`;
  return rotuloDaChaveMes(filtroMes);
}

// Opções do filtro: meses que têm lançamentos, o mês atual e o "ano completo"
export function montarOpcoesMes(chavesDosMeses, chaveAtual) {
  const chaves = new Set([chaveAtual, ...chavesDosMeses]);

  const meses = [...chaves]
    .sort()
    .reverse()
    .map((chave) => ({ valor: chave, rotulo: rotuloDaChaveMes(chave).replace(' ', ' / ') }));

  const anos = [...new Set([...chaves].map((chave) => chave.slice(0, 4)))]
    .sort()
    .reverse()
    .map((ano) => ({ valor: `ano-${ano}`, rotulo: `Ano completo (${ano})` }));

  return [...meses, ...anos];
}

export const somarPorTipo = (lancamentos, tipo) =>
  lancamentos.filter((l) => l.tipo === tipo).reduce((total, l) => total + l.valor, 0);


// Meses do seletor da tela Resumo: o ano informado e o seguinte
export function montarMesesDoSeletor(ano) {
  return [ano, ano + 1].map((anoDoGrupo) => ({
    ano: String(anoDoGrupo),
    opcoes: Array.from({ length: 12 }, (_, indice) => {
      const chave = `${anoDoGrupo}-${String(indice + 1).padStart(2, '0')}`;
      return { valor: chave, rotulo: mesAbreviadoDaData(`${chave}-01`).replace('/', ' / ') };
    }),
  }));
}