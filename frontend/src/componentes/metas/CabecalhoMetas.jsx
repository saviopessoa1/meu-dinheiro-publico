import Icone from '../Icone';

export default function CabecalhoMetas() {
  return (
    <header className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
      <div className="flex flex-col">
        <div className="flex items-center gap-space-xs text-primary mb-1">
          <Icone nome="savings" className="text-[24px]" />
          <span className="font-label-md text-label-md uppercase tracking-wider text-primary font-bold">
            Planejamento Estratégico
          </span>
        </div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Metas e Reserva</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
          Planeje sua rede de segurança financeira e seus objetivos de curto e médio prazo de forma descomplicada.
        </p>
      </div>
      <div className="inline-flex items-center gap-space-md bg-surface-container-lowest px-space-md py-2.5 rounded-xl shadow-sm text-on-surface-variant shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-surface-container-high border-2 border-primary"></span>
          <span className="font-label-sm text-label-sm text-primary font-semibold">Azul: Você digita</span>
        </div>
        <span className="text-outline-variant font-body-sm">•</span>
        <div className="flex items-center gap-1.5">
          <Icone nome="lock" className="text-outline text-[15px]" />
          <span className="font-label-sm text-label-sm text-on-surface-variant font-medium">
            Branco/Cadeado: Automático
          </span>
        </div>
      </div>
    </header>
  );
}