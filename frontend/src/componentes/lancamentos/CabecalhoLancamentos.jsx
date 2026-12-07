import Icone from '../Icone';
export default function CabecalhoLancamentos({ rotuloPeriodo, onNovo, onAtualizar, carregando }) {
  return <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-black pb-4">
    <div><p className="lc-nota mb-2 tracking-widest">// Registro de fluxo de caixa // {rotuloPeriodo}</p><h1 className="font-heading text-4xl font-bold uppercase tracking-tight md:text-5xl">Lançamentos</h1></div>
    <div className="flex flex-wrap items-center gap-2"><button type="button" className="lc-botao h-10" onClick={onAtualizar} disabled={carregando}><Icone nome="refresh" className="text-base"/> Atualizar dados</button><button type="button" className="lc-botao-preto lc-sombra-sm h-10" onClick={onNovo}><Icone nome="add" className="text-base"/> Novo lançamento</button></div>
  </header>;
}
