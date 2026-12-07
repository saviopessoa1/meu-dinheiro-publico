import { useMemo, useState } from 'react';
import { formatarReal, formatarDataBR, dataDeHoje, iniciaisDoNome } from '../../utilitarios/formatadores';
import { ROTULO_STATUS, ordenarFaturas, faturaQuitada, diasAteVencimento, textoPrazo, percentualPago } from '../../utilitarios/faturasCalculos';

const rotulo = 'block font-mono text-[10px] font-bold uppercase tracking-[.13em] text-[#71717a]';
const btnClaro = '!rounded-none border border-black bg-white px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wide text-black transition-colors hover:bg-[#ebedee] disabled:opacity-50';
const btnEscuro = '!rounded-none border border-black bg-black px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#27272a] disabled:opacity-50';
const moeda = (v) => formatarReal(Number(v) || 0);
const dataValida = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const dataCurta = (v) => dataValida(v) ? formatarDataBR(v) : 'Não informado';
const percentual = (valor, total) => Number(total) > 0 ? Math.min(100, Math.max(0, (Number(valor) || 0) / Number(total) * 100)) : 0;
const percentualTexto = (valor) => `${valor.toFixed(1).replace('.', ',')}%`;
const nomeMes = (v) => dataValida(v) ? new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' }).format(new Date(`${v}T12:00:00Z`)).replace('.', '').toUpperCase() : '';
const vencimentoCurto = (v) => dataValida(v) ? `${v.slice(8, 10)} ${nomeMes(v)}` : '—';
const textoAte = (v, hoje) => dataValida(v) ? textoPrazo(diasAteVencimento(v, hoje)) : 'Sem data';
// Mesmo critério usado no backend: fechamento no mês anterior ao vencimento.
const calcularFechamento = (vencimento, diaFechamento) => {
  if (!dataValida(vencimento) || !Number(diaFechamento)) return null;
  const [ano, mes] = vencimento.split('-').map(Number);
  const mesAnterior = new Date(Date.UTC(ano, mes - 2, 1));
  const ultimoDia = new Date(Date.UTC(mesAnterior.getUTCFullYear(), mesAnterior.getUTCMonth() + 1, 0)).getUTCDate();
  const dia = Math.min(Number(diaFechamento), ultimoDia);
  return `${mesAnterior.getUTCFullYear()}-${String(mesAnterior.getUTCMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
};

function EtiquetaStatus({ fatura }) {
  const quitada = faturaQuitada(fatura);
  const atrasada = fatura.grupo === 'vencida';
  return <span className={`inline-flex items-center gap-2 border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wide ${quitada ? 'border-black bg-[#ebedee] text-black' : atrasada ? 'border-black bg-black text-white' : 'border-black bg-white text-black'}`}>
    {!quitada && !atrasada && <span className="h-1.5 w-1.5 !rounded-full bg-[#10b981]" />}
    {ROTULO_STATUS[fatura.status] || fatura.status}
  </span>;
}

function Metricas({ fatura, cartao, hoje, mostrarLimite = true }) {
  const limite = Number(cartao?.limiteTotal) || 0;
  const comprometido = Number(cartao?.valorEmAberto) || 0;
  const usado = percentual(comprometido, limite);
  const disponivel = Math.max(0, limite - comprometido);
  const fechamento = fatura.fechamento || fatura.dataFechamento || calcularFechamento(fatura.vencimento, cartao?.dia_fechamento);
  return <>
    <div className={`grid grid-cols-2 gap-5 border-b border-[#d4d4d8] py-6 ${mostrarLimite ? 'md:grid-cols-4' : 'md:grid-cols-3'} md:gap-6`}>
      <div><span className={rotulo}>Vencimento</span><p className="mt-2 font-heading text-base font-black uppercase text-black md:text-lg">{dataCurta(fatura.vencimento)}</p><p className="mt-1 font-mono text-[10px] uppercase text-[#71717a]">{faturaQuitada(fatura) ? 'Fatura quitada' : textoAte(fatura.vencimento, hoje)}</p></div>
      <div><span className={rotulo}>Fechamento</span><p className="mt-2 font-heading text-base font-black uppercase text-black md:text-lg">{dataCurta(fechamento)}</p><p className="mt-1 font-mono text-[10px] uppercase text-[#71717a]">{fatura.status === 'Aberta' ? 'Fatura aberta' : 'Situação registrada'}</p></div>
      {mostrarLimite && <div><span className={rotulo}>Limite comprometido do cartão</span><p className="mt-2 font-heading text-base font-black text-black md:text-lg">{percentualTexto(usado)}</p><p className="mt-1 font-mono text-[10px] uppercase text-[#71717a]">{moeda(comprometido)} de {moeda(limite)}</p></div>}
      <div className="md:text-right"><span className={rotulo}>Total da fatura</span><p className="mt-1 font-heading text-2xl font-black tracking-tight text-black md:text-3xl">{moeda(fatura.total)}</p><p className="mt-1 font-mono text-[10px] uppercase text-[#71717a]">Pago {moeda(fatura.totalPago)} · restante {moeda(fatura.saldo)}</p></div>
    </div>
    {mostrarLimite && <div className="border-b border-[#d4d4d8] py-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase text-[#71717a]"><span>Progresso do limite comprometido</span><span className="text-black">Disponível: {moeda(disponivel)} ({percentualTexto(100 - usado)})</span></div>
      <div className="h-3 border border-black bg-[#ebedee]" role="progressbar" aria-label="Porcentagem do limite comprometida" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(usado)}><div className="h-full bg-black" style={{ width: `${usado}%` }} /></div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[10px] uppercase text-[#71717a]"><span>Limite é referente ao cartão inteiro, não apenas a esta fatura</span><span>Fatura {percentualPago(fatura)}% paga</span></div>
    </div>}
  </>;
}

function Itens({ itens, carregando }) {
  return <div className="py-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h4 className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-black"><span className="h-2.5 w-2.5 bg-black" /> Compras e lançamentos da fatura</h4><span className="font-mono text-[10px] uppercase text-[#71717a]">{itens.length} {itens.length === 1 ? 'lançamento' : 'lançamentos'}</span></div>
    {carregando ? <p className="border border-[#d4d4d8] p-5 text-sm">Carregando compras...</p> : !itens.length ? <p className="border border-[#d4d4d8] p-5 text-sm text-[#71717a]">Esta fatura ainda não possui lançamentos.</p> : <div className="overflow-x-auto border border-black"><table className="w-full min-w-[580px] border-collapse text-left"><thead className="border-b border-black bg-[#ebedee] font-mono text-[10px] uppercase text-black"><tr><th className="px-4 py-3">Data</th><th className="px-4 py-3">Descrição do lançamento</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Parcela</th><th className="px-4 py-3 text-right">Valor (R$)</th></tr></thead><tbody className="divide-y divide-[#d4d4d8]">{itens.map((item) => <tr key={item.id} className="hover:bg-[#f4f4f5]"><td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-black">{dataValida(item.data) ? formatarDataBR(item.data) : '—'}</td><td className="px-4 py-3 text-xs font-bold uppercase text-black">{item.descricao}</td><td className="px-4 py-3"><span className="border border-[#d4d4d8] px-2 py-1 font-mono text-[10px] uppercase text-black">{String(item.tipo || '—').replaceAll('_', ' ')}</span></td><td className="px-4 py-3 font-mono text-[11px]">{item.parcelaNumero ? `${item.parcelaNumero}/${item.parcelaTotal}` : '—'}</td><td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-black">{moeda(item.valor)}</td></tr>)}</tbody></table></div>}
  </div>;
}

function FaturaCard({ fatura, cartao, hoje, expandida, itens, carregandoItens, processando, aoAlternarDetalhes, aoFechar, aoPagar }) {
  const principal = fatura.grupo === 'atual';
  const quitada = faturaQuitada(fatura);
  return <article className={`!rounded-none bg-white p-5 text-black md:p-8 ${principal ? 'border-2 border-black' : 'border border-black'}`} style={principal ? { boxShadow: '6px 6px 0 #000' } : undefined}>
    <header className={`flex flex-col justify-between gap-4 border-b ${principal ? 'border-b-2' : ''} border-black pb-5 md:flex-row md:items-center`}>
      <div className="flex min-w-0 items-center gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center border border-black bg-[#ebedee] font-mono text-sm font-black">{iniciaisDoNome(fatura.cartao)}</div><div className="min-w-0"><h3 className="font-heading text-lg font-black uppercase tracking-tight text-black md:text-xl">{fatura.cartao}</h3><p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-[#71717a]">{cartao?.instituicao || 'Instituição não informada'} // Fatura #{fatura.id}</p></div></div>
      <div className="flex flex-wrap gap-2">{principal && <span className="bg-black px-3 py-1 font-mono text-[10px] font-bold uppercase text-white">Fatura atual</span>}{fatura.grupo === 'proxima' && <span className="border border-black px-3 py-1 font-mono text-[10px] font-bold uppercase">Próxima fatura</span>}{fatura.grupo === 'vencida' && <span className="bg-black px-3 py-1 font-mono text-[10px] font-bold uppercase text-white">Vencida</span>}<EtiquetaStatus fatura={fatura} /></div>
    </header>
    <Metricas fatura={fatura} cartao={cartao} hoje={hoje} mostrarLimite={fatura.grupo !== 'proxima'} />
    {expandida && <Itens itens={itens} carregando={carregandoItens} />}
    <footer className="flex flex-col justify-between gap-4 border-t border-black pt-5 md:flex-row md:items-center"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#71717a]">{quitada ? 'Pagamento concluído' : `Saldo pendente: ${moeda(fatura.saldo)}`}</span><div className="flex flex-wrap gap-2"><button type="button" className={btnClaro} aria-expanded={expandida} onClick={() => aoAlternarDetalhes(fatura.id)}>{expandida ? 'Ocultar compras' : 'Ver compras'}</button>{fatura.status === 'Aberta' && <button type="button" className={btnClaro} disabled={processando} onClick={() => aoFechar(fatura.id)}>Fechar fatura</button>}{!quitada && Number(fatura.saldo) > 0 && <button type="button" className={btnEscuro} onClick={() => aoPagar(fatura)}>Pagar fatura <span aria-hidden="true">→</span></button>}</div></footer>
  </article>;
}

export default function FaturasPorCartao({ cartoes, faturas, cartaoSelecionado, aoSelecionarCartao, faturaExpandida, itensFatura, carregandoItens, processando, aoAlternarDetalhes, aoFechar, aoPagar }) {
  const hoje = dataDeHoje();
  const [situacao, setSituacao] = useState('todas');
  const [busca, setBusca] = useState('');
  const ordenadas = useMemo(() => ordenarFaturas(faturas), [faturas]);
  const naoQuitadas = ordenadas.filter((f) => !faturaQuitada(f) && Number(f.saldo) > 0);
  const vencidas = naoQuitadas.filter((f) => dataValida(f.vencimento) && f.vencimento < hoje);
  const totalAberto = naoQuitadas.reduce((s, f) => s + Number(f.saldo || 0), 0);
  const totalVencido = vencidas.reduce((s, f) => s + Number(f.saldo || 0), 0);
  const proximo = naoQuitadas.filter((f) => dataValida(f.vencimento) && f.vencimento >= hoje).sort((a, b) => a.vencimento.localeCompare(b.vencimento))[0];
  const faturasVisiveis = ordenadas.filter((f) => {
    if (cartaoSelecionado !== 'todos' && String(f.cartaoId) !== String(cartaoSelecionado)) return false;
    if (situacao === 'pagas' && !faturaQuitada(f)) return false;
    if (situacao === 'abertas' && faturaQuitada(f)) return false;
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return !termo || `${f.cartao} ${f.vencimento} ${f.status} ${f.id}`.toLocaleLowerCase('pt-BR').includes(termo);
  });
  const controle = (ativo) => `!rounded-none border px-4 py-2 font-mono text-[11px] font-bold uppercase transition-colors ${ativo ? 'border-black bg-black text-white' : 'border-black bg-white text-black hover:bg-[#f4f4f5]'}`;
  return <section id="controle-faturas" className="space-y-7 text-black">
    <header className="flex flex-col justify-between gap-6 border-b-2 border-black pb-5 lg:flex-row lg:items-end">
      <div><p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[.15em] text-[#71717a]">Organização financeira // Contas e cartões</p><h2 className="font-heading text-3xl font-black uppercase tracking-tight md:text-4xl">Faturas e liquidações</h2></div>
      <div className="flex flex-wrap border-2 border-black bg-white md:divide-x md:divide-black"><div className="min-w-36 flex-1 p-4"><span className={rotulo}>Próximo vencimento</span><p className="mt-2 font-heading text-xl font-black uppercase">{proximo ? vencimentoCurto(proximo.vencimento) : '—'}</p><span className="font-mono text-[10px] uppercase text-[#71717a]">{proximo ? textoAte(proximo.vencimento, hoje) : 'Nenhuma a vencer'}</span></div><div className="min-w-36 flex-1 border-l border-black p-4"><span className={rotulo}>Em aberto</span><p className="mt-2 font-heading text-xl font-black">{moeda(totalAberto)}</p></div><div className="min-w-36 flex-1 border-l border-black p-4"><span className={rotulo}>Vencidas</span><p className="mt-2 font-heading text-xl font-black">{moeda(totalVencido)}</p><span className="font-mono text-[10px] uppercase text-[#71717a]">{vencidas.length === 0 ? 'Regular' : `${vencidas.length} pendentes`}</span></div></div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-4 border border-[#d4d4d8] bg-white p-4"><div className="flex flex-wrap items-center gap-2"><span className="mr-1 font-mono text-[11px] font-bold uppercase text-[#71717a]">Filtrar:</span><button type="button" className={controle(cartaoSelecionado === 'todos')} onClick={() => aoSelecionarCartao('todos')}>Todos os cartões</button>{cartoes.map((c) => <button type="button" key={c.id} className={controle(String(c.id) === String(cartaoSelecionado))} onClick={() => aoSelecionarCartao(String(c.id))}>{c.nome}</button>)}<button type="button" className={controle(situacao === 'pagas')} onClick={() => setSituacao(situacao === 'pagas' ? 'todas' : 'pagas')}>Pagas</button><button type="button" className={controle(situacao === 'abertas')} onClick={() => setSituacao(situacao === 'abertas' ? 'todas' : 'abertas')}>Em aberto</button></div><label className="flex w-full items-center gap-2 border border-black bg-[#ebedee] px-3 py-2 md:w-64"><span className="material-symbols-outlined text-base">search</span><input className="min-w-0 flex-1 bg-transparent font-mono text-xs text-black outline-none placeholder:text-[#71717a]" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="BUSCAR CARTÃO OU FATURA" aria-label="Buscar cartão ou fatura" /></label></div>
    <div className="space-y-7">{faturasVisiveis.length ? faturasVisiveis.map((f) => <FaturaCard key={f.id} fatura={f} cartao={cartoes.find((c) => String(c.id) === String(f.cartaoId))} hoje={hoje} expandida={String(faturaExpandida) === String(f.id)} itens={String(faturaExpandida) === String(f.id) ? itensFatura : []} carregandoItens={carregandoItens} processando={processando} aoAlternarDetalhes={aoAlternarDetalhes} aoFechar={aoFechar} aoPagar={aoPagar} />) : <p className="border border-[#d4d4d8] bg-white p-6 text-sm text-[#71717a]">{faturas.length ? 'Nenhuma fatura corresponde aos filtros selecionados.' : 'Ainda não existem faturas. Cadastre um cartão e registre uma compra ou Pix no crédito.'}</p>}</div>
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-black pt-5 font-mono text-[10px] uppercase tracking-wider text-[#71717a]"><strong className="font-heading text-xs font-black text-black">Meu Dinheiro</strong><span>Faturas e pagamentos registrados no sistema • Valores atualizados pela API</span></footer>
  </section>;
}
