import Icone from './Icone';
export default function BarraTopo({ periodo, onSair }) {
  return <header className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center justify-between border-b border-[#d4d4d8] bg-white px-4 lg:left-[260px] lg:px-8">
    <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#71717a]"><span>Organização financeira</span><span>/</span><span className="text-black">{periodo.mes} {periodo.ano}</span></div>
    <button type="button" onClick={onSair} title="Encerrar sessão" className="flex items-center gap-2 border border-[#d4d4d8] px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-black hover:bg-[#ebedee]"><Icone nome="logout" className="text-base"/> Sair</button>
  </header>;
}
