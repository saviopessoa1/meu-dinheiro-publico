import Icone from '../Icone';

export default function LegendaCores() {
  return (
    <section className="flex flex-col gap-space-md">
      <div className="flex flex-col gap-space-xs">
        <h2 className="font-headline-md text-headline-md text-on-surface">Legenda de cores</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Entenda com clareza como preencher cada campo dentro do sistema:
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter mt-space-sm">
        {/* Campo que o usuário preenche */}
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between gap-space-lg">
          <div className="flex flex-col gap-space-sm">
            <div className="flex items-center gap-space-sm">
              <span className="w-3.5 h-3.5 rounded-full bg-primary-container shadow-sm"></span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Azul = você preenche</h3>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Campos com tom azul claro indicam que a digitação é esperada aqui. Digite suas receitas, despesas e nomes
              livremente com total controle.
            </p>
          </div>
          <div className="flex flex-col gap-space-xs">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Exemplo de campo digitável:</span>
            <div className="relative flex items-center bg-surface-container-low rounded-lg p-space-md shadow-sm">
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-label-sm text-label-sm text-primary font-semibold">Descrição e Valor</span>
                <span className="font-body-md text-body-md text-on-surface font-medium truncate">
                  Salário / Estágio — R$ 1.500,00
                </span>
              </div>
              <Icone nome="edit" className="text-primary text-[20px] shrink-0 ml-space-sm" />
            </div>
          </div>
        </div>

        {/* Campo calculado automaticamente */}
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between gap-space-lg">
          <div className="flex flex-col gap-space-sm">
            <div className="flex items-center gap-space-sm">
              <span className="w-3.5 h-3.5 rounded-full bg-surface-variant shadow-sm"></span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Branco = o app calcula sozinho</h3>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Campos protegidos com cadeado são somente leitura. O Meu Dinheiro faz a matemática para você sem risco de
              errar ou desconfigurar fórmulas.
            </p>
          </div>
          <div className="flex flex-col gap-space-xs">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Exemplo de campo automático:</span>
            <div className="relative flex items-center bg-surface-container-lowest rounded-lg p-space-md shadow-sm">
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-label-sm text-label-sm text-on-surface-variant">Sobra do Mês (Calculada)</span>
                <span className="font-body-md text-body-md text-on-surface-variant font-semibold truncate">
                  R$ 1.050,00
                </span>
              </div>
              <div className="flex items-center gap-1 text-on-surface-variant/70 shrink-0 ml-space-sm">
                <Icone nome="lock" className="text-[18px]" />
                <span className="font-label-sm text-[11px] hidden sm:inline">Somente leitura</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
