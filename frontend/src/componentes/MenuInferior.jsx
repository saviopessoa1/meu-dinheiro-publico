import Icone from './Icone';
import { MENU } from '../constantes/menu';

export default function MenuInferior({ paginaAtiva, onNavegar }) {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-surface-container-lowest border-t border-outline-variant/30 z-50 flex items-center justify-around px-space-xs">
      {MENU.map((item) => {
        const ativo = item.id === paginaAtiva;
        return (
          <a
            key={item.id}
            href="#"
            aria-current={ativo ? 'page' : undefined}
            onClick={(evento) => {
              evento.preventDefault();
              onNavegar(item.id);
            }}
            className={`flex flex-col items-center justify-center flex-1 py-1 ${
              ativo ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icone nome={item.icone} className="text-[20px]" />
            <span className="font-label-sm text-[10px] mt-0.5">{item.rotuloCurto}</span>
          </a>
        );
      })}
    </nav>
  );
}
