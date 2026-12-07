import Icone from '../Icone';

export default function JornadaVazia({ onInserirGasto }) {
  return (
    <section className="bg-surface-container-lowest rounded-xl p-space-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-space-lg border-2 border-dashed border-outline-variant/40">
      <div className="flex flex-col items-center md:items-start text-center md:text-left max-w-xl">
        <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary mb-space-sm">
          <Icone nome="rocket_launch" className="text-[28px]" />
        </div>
        <h3 className="font-headline-md text-headline-md text-on-surface">Sua jornada financeira começa hoje!</h3>
        <p className="font-body-md text-body-md text-on-surface-variant mt-2 leading-relaxed">
          Este painel é o seu espaço seguro. Você pode registrar suas receitas de estágio, bolsas de estudo ou
          pequenos trabalhos, sem complicação ou cálculos manuais.
        </p>
        <div className="flex flex-wrap items-center gap-space-sm mt-space-md">
          <button
            type="button"
            onClick={onInserirGasto}
            className="inline-flex items-center gap-2 px-space-md py-2 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-sm hover:bg-primary-container transition-colors"
          >
            <Icone nome="add_circle" className="text-[18px]" />
            Inserir Primeiro Gasto
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-2 px-space-md py-2 rounded-lg bg-surface-container-low text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
          >
            <Icone nome="play_circle" className="text-[18px]" />
            Ver Dicas em Vídeo
          </button>
        </div>
      </div>

      <div className="relative w-full max-w-[280px] h-[180px] bg-surface-container-low rounded-xl flex items-center justify-center p-space-md overflow-hidden shrink-0">
        <div className="absolute inset-0 bg-gradient-to-tr from-primary-fixed/20 to-transparent"></div>
        <div className="relative flex flex-col items-center gap-2 z-10">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-surface-container-lowest shadow-sm flex items-center justify-center text-secondary">
              <Icone nome="savings" className="text-[34px]" />
            </div>
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-secondary text-on-secondary flex items-center justify-center text-[11px] font-bold">
              ✓
            </span>
          </div>
          <span className="font-label-sm text-label-sm text-on-surface-variant font-medium text-center">
            Pronto para receber seus dados
          </span>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-primary/40"></span>
            <span className="w-4 h-2 rounded-full bg-primary"></span>
            <span className="w-2 h-2 rounded-full bg-primary/40"></span>
          </div>
        </div>
      </div>
    </section>
  );
}
