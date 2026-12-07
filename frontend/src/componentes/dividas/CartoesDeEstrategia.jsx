import Icone from '../Icone';

export default function CartoesDeEstrategia({ estrategia }) {
  const bolaAtiva = estrategia === 'bolaDeNeve';
  const avalancheAtiva = estrategia === 'avalanche';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
      <div
        className={`bg-surface-container-lowest rounded-xl p-space-lg transition-all duration-300 flex flex-col justify-between ${
          bolaAtiva ? 'shadow-md ring-1 ring-primary/30' : 'shadow-sm'
        }`}
      >
        <div className="flex items-start gap-space-md">
          <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary shrink-0">
            <Icone nome="ac_unit" className="text-[28px]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline-md text-headline-md text-on-surface font-bold">Bola de Neve</h2>
              <span className="px-2 py-0.5 rounded-full bg-surface-container text-primary font-label-sm text-[10px]">
                Foco Comportamental
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Quita primeiro o <strong>menor saldo devedor</strong>, independente dos juros. Gera vitórias rápidas e
              motivação psicológica para manter o plano firme.
            </p>
          </div>
        </div>
        <div className="mt-space-md bg-surface-container-low/60 rounded-lg p-space-sm flex items-center gap-2">
          <Icone nome="psychology" className="text-primary text-[18px]" />
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            <strong>Ideal para:</strong> quem precisa de ânimo imediato e deseja eliminar contas e boletos da lista
            rapidamente.
          </span>
        </div>
      </div>

      <div
        className={`bg-surface-container-lowest rounded-xl p-space-lg transition-all duration-300 flex flex-col justify-between ${
          avalancheAtiva ? 'shadow-md ring-1 ring-primary/30' : 'shadow-sm'
        }`}
      >
        <div className="flex items-start gap-space-md">
          <div className="w-12 h-12 rounded-xl bg-secondary-container/40 flex items-center justify-center text-secondary shrink-0">
            <Icone nome="bolt" className="text-[28px]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline-md text-headline-md text-on-surface font-bold">Avalanche</h2>
              <span className="px-2 py-0.5 rounded-full bg-secondary-container/60 text-on-secondary-container font-label-sm text-[10px]">
                Mais Econômica
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Quita primeiro os <strong>maiores juros</strong> mensais. É matematicamente a rota que mais economiza
              dinheiro ao longo do tempo e combate juros compostos.
            </p>
          </div>
        </div>
        <div className="mt-space-md bg-secondary-container/20 rounded-lg p-space-sm flex items-center gap-2">
          <Icone nome="trending_down" className="text-secondary text-[18px]" />
          <span className="font-body-sm text-body-sm text-on-surface-variant">
            <strong>Ideal para:</strong> estancar sangrias financeiras pesadas como rotativo do cartão de crédito e
            cheque especial.
          </span>
        </div>
      </div>
    </div>
  );
}