import { formatarReal, formatarPercentual } from '../../utilitarios/formatadores';
export default function ResumoDoPeriodo({ entradas, saidas, rotuloSaldo, lancamentos }) {
  const saldo = entradas - saidas;
  const qtd = (tipo) => lancamentos.filter((l) => l.tipo === tipo).length;
  const itens = [
    { titulo: 'Entradas', valor: entradas, prefixo: '+ ', selo: `${qtd('Entrada')} registros`, detalhe: 'Entradas do período', extra: 'Total registrado' },
    { titulo: 'Saídas', valor: saidas, prefixo: '− ', selo: `${qtd('Saida')} registros`, detalhe: 'Comprometido no período', extra: entradas > 0 ? `${formatarPercentual(saidas / entradas * 100)} da renda` : 'Sem renda registrada' },
    { titulo: rotuloSaldo, valor: saldo, prefixo: '', selo: saldo > 0 ? 'Superávit' : saldo < 0 ? 'Déficit' : 'Equilíbrio', detalhe: 'Entradas menos saídas', extra: entradas > 0 ? `${formatarPercentual(saldo / entradas * 100)} da renda` : 'Saldo do período' },
  ];
  return <section aria-label="Resumo financeiro do período" className="grid gap-3 sm:grid-cols-3 sm:gap-4">{itens.map((item, i) => <article key={item.titulo} className={`lc-painel flex min-w-0 flex-col justify-between gap-3 p-4 sm:p-5 ${i === 2 ? 'lc-sombra-sm' : ''}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="lc-nota font-bold">// 0{i + 1}. {item.titulo}</span><span className={`lc-etiqueta ${i === 2 ? 'bg-black text-white' : 'bg-[#ebedee]'}`}>{item.selo}</span></div><p className="break-words font-heading text-[clamp(1.45rem,2.7vw,2.35rem)] font-bold tracking-tight tabular-nums">{item.prefixo}{formatarReal(item.valor)}</p><div className="flex flex-wrap justify-between gap-1 border-t border-black/20 pt-2 font-mono text-[10px] uppercase text-zinc-600"><span>{item.detalhe}</span><strong className="text-black">{item.extra}</strong></div></article>)}</section>;
}
