// Soma meses a uma data AAAA-MM-DD mantendo o dia (31/01 + 1 mês = 28/02, ou 29/02 em ano bissexto)
export function adicionarMeses(dataIso, meses) {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  const indiceMes = mes - 1 + meses;
  const anoNovo = ano + Math.floor(indiceMes / 12);
  const mesNovo = (indiceMes % 12) + 1;
  const ultimoDia = new Date(Date.UTC(anoNovo, mesNovo, 0)).getUTCDate();
  const diaNovo = Math.min(dia, ultimoDia);
  return `${anoNovo}-${String(mesNovo).padStart(2, '0')}-${String(diaNovo).padStart(2, '0')}`;
}

// Lista os lançamentos que serão criados:
// - Unico: um só, na data informada
// - Parcelado: valor total dividido em N parcelas, uma por mês (os centavos que sobram vão para as primeiras)
// - Fixo: o mesmo valor repetido todo mês, por N meses
export function gerarOcorrencias({ data, valor, formaPagamento, quantidade }) {
  if (formaPagamento === 'Parcelado') {
    const centavosTotais = Math.round(valor * 100);
    const centavosBase = Math.floor(centavosTotais / quantidade);
    const sobra = centavosTotais - centavosBase * quantidade;
    return Array.from({ length: quantidade }, (_, indice) => ({
      data: adicionarMeses(data, indice),
      valor: (centavosBase + (indice < sobra ? 1 : 0)) / 100,
      parcelaNumero: indice + 1,
      parcelaTotal: quantidade,
    }));
  }

  if (formaPagamento === 'Fixo') {
    return Array.from({ length: quantidade }, (_, indice) => ({
      data: adicionarMeses(data, indice),
      valor,
      parcelaNumero: null,
      parcelaTotal: null,
    }));
  }

  return [{ data, valor, parcelaNumero: null, parcelaTotal: null }];
}