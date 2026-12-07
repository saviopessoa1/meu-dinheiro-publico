import Icone from '../Icone';

export default function CabecalhoDividas() {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md pt-2">
      <div className="flex flex-col max-w-2xl">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-primary w-fit mb-space-xs shadow-sm">
          <Icone nome="account_balance_wallet" className="text-[16px]" />
          <span className="font-label-sm text-label-sm uppercase tracking-wider font-bold">Estratégia de Quitação</span>
        </div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">Dívidas: qual pagar primeiro?</h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          <strong className="font-semibold text-primary">Bola de neve:</strong> menor saldo primeiro (motivação
          rápida). <strong className="font-semibold text-primary">Avalanche:</strong> maior juros primeiro (economiza
          mais dinheiro no total).
        </p>
        <div className="flex items-center gap-1.5 mt-2 text-outline">
          <Icone nome="info" className="text-[15px]" />
          <span className="font-label-sm text-label-sm">
            Confira a taxa de juros exata no extrato ou contrato de cada dívida.
          </span>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-sm rounded-xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-space-md shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-primary-fixed border border-primary-container shrink-0"></span>
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">Azul claro</span>
            <span className="font-body-sm text-on-surface-variant text-[11px] leading-none">Você preenche</span>
          </div>
        </div>
        <div className="w-px h-6 bg-surface-container-high hidden sm:block"></div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-surface-container-low flex items-center justify-center shrink-0 text-on-surface-variant">
            <Icone nome="lock" className="text-[12px]" />
          </div>
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">Branco / Cadeado</span>
            <span className="font-body-sm text-on-surface-variant text-[11px] leading-none">Cálculo automático</span>
          </div>
        </div>
      </div>
    </div>
  );
}