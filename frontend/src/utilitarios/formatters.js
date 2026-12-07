const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatBRL = (valor) => brl.format(Number(valor) || 0);

export const formatPercent = (valor) => `${(Number(valor) || 0).toFixed(1).replace('.', ',')}%`;

export const mesPorExtenso = (data = new Date()) => {
  const mes = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(data);
  return mes.charAt(0).toUpperCase() + mes.slice(1);
};
