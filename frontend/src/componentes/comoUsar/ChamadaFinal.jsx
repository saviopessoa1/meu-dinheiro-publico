import Icone from '../Icone';

export default function ChamadaFinal({ onComecar }) {
  return (
    <footer className="flex flex-col sm:flex-row items-center justify-between gap-space-md bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
      <div className="flex flex-col gap-space-xs text-center sm:text-left">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Tudo pronto para organizar sua grana?</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Dê o primeiro passo registrando seu primeiro ganho ou gasto de hoje.
        </p>
      </div>
      <button
        type="button"
        onClick={onComecar}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-space-sm bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg px-space-lg py-3 rounded-lg shadow-sm transition-colors duration-150 shrink-0"
      >
        <Icone nome="add_circle" className="text-[20px]" />
        <span>Começar pelos lançamentos</span>
        <Icone nome="arrow_forward" className="text-[18px]" />
      </button>
    </footer>
  );
}
