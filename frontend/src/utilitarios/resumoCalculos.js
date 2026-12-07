import { GRUPOS_DA_REGRA } from '../constantes/resumo';

export const calcularPercentual = (parte, total) => (total > 0 ? (parte / total) * 100 : 0);

// 'verde' = sobrou, 'vermelho' = gastou mais do que ganhou, 'cinza' = sem entradas
export function descobrirStatus(entradas, saidas) {
  if (entradas <= 0) return 'cinza';
  return saidas > entradas ? 'vermelho' : 'verde';
}

// Soma o gasto de cada grupo usando o grupo escolhido (grupoEfetivo) de cada categoria
export function somarPorGrupo(categorias) {
  const totais = { Necessidade: 0, Desejo: 0, Futuro: 0 };
  categorias.forEach((categoria) => {
    if (categoria.grupoEfetivo in totais) totais[categoria.grupoEfetivo] += categoria.total;
  });
  return totais;
}

// Uma linha da tabela 50/30/20 para cada grupo
export function montarLinhasDaRegra(renda, realPorGrupo, idealPorGrupo) {
  return GRUPOS_DA_REGRA.map((grupo) => {
    const idealPercentual = idealPorGrupo[grupo];
    const meta = (renda * idealPercentual) / 100;
    const real = realPorGrupo[grupo];
    const diferenca = real - meta;
    const centavos = Math.round(diferenca * 100);

    // Necessidade e Desejo: real até a meta é bom. Futuro: real a partir da meta é bom.
    let situacao;
    if (grupo === 'Futuro') situacao = centavos >= 0 ? 'dentro' : 'abaixo';
    else situacao = centavos <= 0 ? 'dentro' : 'acima';

    return { grupo, idealPercentual, meta, real, diferenca, situacao };
  });
}

export function montarBarraIdeal(idealPorGrupo) {
  const soma = GRUPOS_DA_REGRA.reduce((total, grupo) => total + idealPorGrupo[grupo], 0);
  const base = Math.max(100, soma);
  return GRUPOS_DA_REGRA.map((grupo) => ({
    grupo,
    largura: (idealPorGrupo[grupo] / base) * 100,
    percentual: idealPorGrupo[grupo],
  }));
}

// Se gastou mais do que ganhou, a barra usa o gasto como base para não passar de 100%
export function montarBarraReal(renda, realPorGrupo) {
  const totalGasto = GRUPOS_DA_REGRA.reduce((total, grupo) => total + realPorGrupo[grupo], 0);
  const base = Math.max(renda, totalGasto);
  const sobra = Math.max(0, renda - totalGasto);

  return {
    segmentos: GRUPOS_DA_REGRA.map((grupo) => ({
      grupo,
      largura: base > 0 ? (realPorGrupo[grupo] / base) * 100 : 0,
      percentualDaRenda: calcularPercentual(realPorGrupo[grupo], renda),
    })),
    sobraLargura: base > 0 ? (sobra / base) * 100 : 0,
    percentualGasto: calcularPercentual(totalGasto, renda),
    percentualSobra: calcularPercentual(sobra, renda),
  };
}