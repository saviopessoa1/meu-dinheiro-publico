import { useEffect } from 'react';
import Icone from '../Icone';

export default function Modal({ titulo, subtitulo, onFechar, children }) {
  // Esc fecha a janela
  useEffect(() => {
    const aoApertar = (evento) => {
      if (evento.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', aoApertar);
    return () => window.removeEventListener('keydown', aoApertar);
  }, [onFechar]);

  return (
    <div
      className="fixed inset-0 z-[60] bg-inverse-surface/40 flex items-center justify-center p-space-md"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onFechar();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="bg-surface-container-lowest rounded-xl shadow-lg w-full max-w-md p-space-lg flex flex-col gap-space-md"
      >
        <div className="flex items-start justify-between gap-space-sm">
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">{titulo}</h2>
            {subtitulo && <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">{subtitulo}</p>}
          </div>
          <button
            type="button"
            onClick={onFechar}
            title="Fechar"
            className="p-1 rounded text-on-surface-variant hover:text-on-surface"
          >
            <Icone nome="close" className="text-[22px]" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}