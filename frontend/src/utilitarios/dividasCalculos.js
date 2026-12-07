// Bola de neve: menor saldo primeiro. Avalanche: maior juros primeiro.
// Em caso de empate, o critério da outra estratégia desempata (e depois o id).
export function classificarDividas(dividas) {
  const porSaldo = [...dividas].sort(
    (a, b) => a.saldoAtual - b.saldoAtual || b.taxaPercentual - a.taxaPercentual || a.id - b.id
  );
  const porJuros = [...dividas].sort(
    (a, b) => b.taxaPercentual - a.taxaPercentual || a.saldoAtual - b.saldoAtual || a.id - b.id
  );

  return dividas.map((divida) => ({
    ...divida,
    ordemBolaDeNeve: porSaldo.indexOf(divida) + 1,
    ordemAvalanche: porJuros.indexOf(divida) + 1,
  }));
}

// estrategia: 'avalanche' ou 'bolaDeNeve'
export function ordenarPorEstrategia(dividasClassificadas, estrategia) {
  const campo = estrategia === 'avalanche' ? 'ordemAvalanche' : 'ordemBolaDeNeve';
  return [...dividasClassificadas].sort((a, b) => a[campo] - b[campo]);
}

export function calcularTotais(dividas) {
  return {
    quantidade: dividas.length,
    saldoTotal: dividas.reduce((total, divida) => total + divida.saldoAtual, 0),
    parcelaMinimaTotal: dividas.reduce((total, divida) => total + divida.parcelaMinima, 0),
    maiorTaxa: dividas.reduce((maior, divida) => Math.max(maior, divida.taxaPercentual), 0),
  };
}

const TAXA_ALTA = 8;

// Frase curta sobre os juros e a cor dela
export function descreverJuros(taxaPercentual) {
  if (taxaPercentual === 0) return { texto: 'Sem cobrança de juros', classe: 'text-secondary font-semibold' };
  if (taxaPercentual >= TAXA_ALTA) return { texto: 'Juros muito altos', classe: 'text-tertiary font-semibold' };
  return { texto: 'Juros moderados', classe: 'text-on-surface-variant' };
}

export const taxaEhAlta = (taxaPercentual) => taxaPercentual >= TAXA_ALTA;

const ICONES_POR_PALAVRA = [
  ['cartão', 'credit_card'],
  ['cartao', 'credit_card'],
  ['cheque', 'money_off'],
  ['empréstimo', 'account_balance'],
  ['emprestimo', 'account_balance'],
  ['financiamento', 'account_balance'],
  ['loja', 'shopping_bag'],
  ['parcel', 'shopping_bag'],
];

export function escolherIconeDaDivida(credor) {
  const texto = credor.toLowerCase();
  const encontrado = ICONES_POR_PALAVRA.find(([palavra]) => texto.includes(palavra));
  return encontrado ? encontrado[1] : 'receipt_long';
}