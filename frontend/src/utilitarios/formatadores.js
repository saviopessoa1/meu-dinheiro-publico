const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatarReal = (valor) => brl.format(Number(valor) || 0);

export const formatarPercentual = (valor) => `${(Number(valor) || 0).toFixed(1).replace('.', ',')}%`;

export const mesPorExtenso = (data = new Date()) => {
  const mes = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(data);
  return mes.charAt(0).toUpperCase() + mes.slice(1);
};

const MESES_ABREVIADOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_POR_EXTENSO = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

// Datas são guardadas no formato AAAA-MM-DD (o mesmo que o MySQL e o campo de data usam)
export const dataDeHoje = () => {
  const hoje = new Date();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${hoje.getFullYear()}-${mes}-${dia}`;
};

// "2026-10-05" vira "05/10/2026"
export const formatarDataBR = (dataIso) => dataIso.split('-').reverse().join('/');

// "2026-10-05" vira "2026-10" (chave usada para agrupar por mês)
export const chaveDoMes = (dataIso) => dataIso.slice(0, 7);

// "2026-10-05" vira "Out/2026"
export const mesAbreviadoDaData = (dataIso) => {
  if (!dataIso) return '-';
  const [ano, mes] = dataIso.split('-');
  return `${MESES_ABREVIADOS[Number(mes) - 1]}/${ano}`;
};

// "2026-10" vira "Outubro 2026"
export const rotuloDaChaveMes = (chave) => {
  const [ano, mes] = chave.split('-');
  return `${MESES_POR_EXTENSO[Number(mes) - 1]} ${ano}`;
};

// Aceita "1500", "1500,50", "1.500,50" e "12.50"
export const converterTextoParaNumero = (texto) => {
  const limpo = String(texto).trim().replace(/[R$\s]/g, '');
  if (!limpo) return 0;
  let normalizado;
  if (limpo.includes(',')) {
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  } else if (/^\d+\.\d{1,2}$/.test(limpo)) {
    normalizado = limpo;
  } else {
    normalizado = limpo.replace(/\./g, '');
  }
  const numero = Number(normalizado);
  return Number.isFinite(numero) ? numero : 0;
};

// 2500.5 vira "2500,5" (para mostrar dentro de um campo de texto)
export const formatarNumeroParaCampo = (valor) => String(valor).replace('.', ',');
// "Nubank Ultravioleta" vira "NU" (usado no selo dos cartões e contas)
export const iniciaisDoNome = (nome) => String(nome || '').split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase();