// Regras de classificação e ordenação das faturas de cartão.
// Usa somente os campos que a API já devolve: vencimento (AAAA-MM-DD), status, total, totalPago e saldo.

const MARGEM_CENTAVOS = 0.005;
const MILISSEGUNDOS_POR_DIA = 86400000;

export const ROTULO_STATUS = {
  Aberta: 'Aberta',
  Fechada: 'Fechada',
  Atrasada: 'Vencida',
  Paga: 'Paga',
};

// Fatura paga pelo status, ou paga antecipadamente (ainda aberta, mas sem saldo a pagar)
export function faturaQuitada(fatura) {
  return fatura.status === 'Paga' || (fatura.total > 0 && fatura.saldo <= MARGEM_CENTAVOS);
}

export function faturaVencida(fatura) {
  return fatura.status === 'Atrasada' && !faturaQuitada(fatura);
}

// Datas AAAA-MM-DD podem ser comparadas como texto, sem criar objetos Date (evita erro de fuso horário)
const porVencimentoCrescente = (a, b) =>
  a.vencimento.localeCompare(b.vencimento)
  || a.cartao.localeCompare(b.cartao, 'pt-BR')
  || Number(a.id) - Number(b.id);

const porVencimentoDecrescente = (a, b) => porVencimentoCrescente(b, a);

// Devolve uma nova lista, já ordenada, com o campo `grupo` em cada fatura:
//   'atual'   → por cartão, a fatura não paga e não vencida com o vencimento mais próximo
//   'proxima' → demais faturas a vencer, da mais próxima para a mais distante
//   'vencida' → vencidas e não pagas (a mais antiga primeiro)
//   'paga'    → quitadas (a mais recente primeiro)
export function ordenarFaturas(faturas) {
  const aVencer = [];
  const vencidas = [];
  const pagas = [];

  faturas.forEach((fatura) => {
    if (faturaQuitada(fatura)) pagas.push({ ...fatura, grupo: 'paga' });
    else if (faturaVencida(fatura)) vencidas.push({ ...fatura, grupo: 'vencida' });
    else aVencer.push(fatura);
  });

  aVencer.sort(porVencimentoCrescente);

  const cartoesComAtual = new Set();
  const atuais = [];
  const proximas = [];
  aVencer.forEach((fatura) => {
    if (cartoesComAtual.has(fatura.cartaoId)) {
      proximas.push({ ...fatura, grupo: 'proxima' });
    } else {
      cartoesComAtual.add(fatura.cartaoId);
      atuais.push({ ...fatura, grupo: 'atual' });
    }
  });

  vencidas.sort(porVencimentoCrescente);
  pagas.sort(porVencimentoDecrescente);

  return [...atuais, ...proximas, ...vencidas, ...pagas];
}

const paraUtc = (dataIso) => {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  return Date.UTC(ano, mes - 1, dia);
};

// Positivo = ainda vai vencer; 0 = vence hoje; negativo = já venceu
export const diasAteVencimento = (vencimento, referencia) =>
  Math.round((paraUtc(vencimento) - paraUtc(referencia)) / MILISSEGUNDOS_POR_DIA);

export function textoPrazo(dias) {
  if (dias === 0) return 'vence hoje';
  if (dias === 1) return 'vence amanhã';
  if (dias > 1) return `vence em ${dias} dias`;
  if (dias === -1) return 'venceu ontem';
  return `venceu há ${Math.abs(dias)} dias`;
}

// Nunca mostra 100% enquanto ainda houver saldo (arredonda para baixo)
export function percentualPago(fatura) {
  if (faturaQuitada(fatura)) return 100;
  if (!(fatura.total > 0)) return 0;
  return Math.max(0, Math.min(99, Math.floor((fatura.totalPago / fatura.total) * 100)));
}