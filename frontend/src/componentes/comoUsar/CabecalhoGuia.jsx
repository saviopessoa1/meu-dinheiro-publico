import Icone from '../Icone';

export default function CabecalhoGuia() {
  return (
    <header className="relative overflow-hidden bg-surface-container-lowest rounded-xl shadow-sm p-space-lg lg:p-space-xl">
      <div className="relative z-10 max-w-3xl flex flex-col gap-space-sm">
        <div className="inline-flex items-center gap-space-xs bg-surface-container px-space-sm py-1 rounded-full self-start">
          <Icone nome="verified" className="text-[16px] text-primary" />
          <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider">
            Guia Rápido de Introdução
          </span>
        </div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Meu Dinheiro em 1 lugar</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
          Organize entradas, saídas, metas e dívidas em poucos minutos. Um método prático e descomplicado para você
          tomar o controle da sua rotina financeira sem estresse.
        </p>
      </div>
      <div className="absolute -right-12 -top-12 w-64 h-64 bg-surface-container-high/60 rounded-full blur-3xl pointer-events-none"></div>
    </header>
  );
}
