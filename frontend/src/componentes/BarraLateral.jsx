import Icone from './Icone';
import { MENU } from '../constantes/menu';

export default function BarraLateral({ paginaAtiva, onNavegar, usuario, onSair }) {
  const iniciais = (usuario?.nome || 'Usuário').trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase();
  return <aside className="fixed left-0 top-0 z-50 hidden h-screen w-[260px] flex-col border-r border-[#27272a] bg-black text-white lg:flex">
    <div className="flex h-20 items-center gap-3 border-b border-[#27272a] px-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-white font-heading text-lg font-black text-black">MD</div>
      <div className="min-w-0"><p className="font-heading text-sm font-black uppercase tracking-wider">Meu Dinheiro</p><p className="font-mono text-[9px] uppercase tracking-widest text-[#a1a1aa]">Sistema financeiro</p></div>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-6">
      <p className="mb-3 px-3 font-mono text-[10px] font-bold uppercase tracking-widest text-[#71717a]">Navegação principal</p>
      <nav className="flex flex-col gap-1" aria-label="Navegação principal">
        {MENU.map((item) => { const ativo = item.id === paginaAtiva; return <a href="#" key={item.id} aria-current={ativo ? 'page' : undefined} onClick={(e) => { e.preventDefault(); onNavegar(item.id); }} className={`flex min-h-[44px] items-center gap-3 border-l-4 px-3 py-3 text-[13px] transition-colors ${ativo ? 'border-white bg-[#18181b] font-bold uppercase text-white' : 'border-transparent text-[#a1a1aa] hover:bg-[#18181b] hover:text-white'}`}><Icone nome={item.icone} className="text-[20px]"/><span>{item.rotulo}</span></a>; })}
      </nav>
    </div>
    <div className="flex items-center gap-3 border-t border-[#27272a] bg-[#0a0a0a] p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#3f3f46] bg-[#18181b] font-heading text-sm font-black">{iniciais}</div>
      <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{usuario?.nome || 'Usuário'}</p><p className="mt-1 font-mono text-[10px] uppercase text-[#a1a1aa]"><span className="text-[#10b981]">●</span> Sessão ativa</p></div>
      <button type="button" title="Sair" aria-label="Encerrar sessão" onClick={onSair} className="p-1 text-[#a1a1aa] hover:text-white"><Icone nome="logout" className="text-xl" /></button>
    </div>
  </aside>;
}
