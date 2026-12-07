import Icone from '../Icone';

export default function CabecalhoResumo({ mes, meses, onMudarMes }) {
  return (
    <header className="resumo-cabecalho flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e4e7ec]">
      <div>
        <span className="resumo-microtitulo">Módulo contábil / Visão mensal</span>
        <h1 className="resumo-titulo mt-1">Resumo do mês</h1>
        <p className="resumo-descricao mt-1">Acompanhe seus resultados e a distribuição do orçamento no período.</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <label htmlFor="seletorMes" className="sr-only">Selecione o mês</label>
        <div className="resumo-seletor flex items-center gap-2 px-3 py-2 bg-white rounded border border-[#e4e7ec]">
          <Icone nome="calendar_month" className="text-[17px] text-[#64748b]" />
          <select id="seletorMes" value={mes} onChange={(evento) => onMudarMes(evento.target.value)} className="min-w-0 max-w-44 bg-transparent text-xs font-semibold text-[#111317] focus:outline-none cursor-pointer">
            {meses.map((grupo) => (
              <optgroup key={grupo.ano} label={grupo.ano}>
                {grupo.opcoes.map((opcao) => <option key={opcao.valor} value={opcao.valor}>{opcao.rotulo}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
