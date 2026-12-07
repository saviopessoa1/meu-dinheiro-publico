import Icone from '../Icone';

export default function DicaDividas() {
  return (
    <div className="bg-surface-container-high/40 rounded-xl p-space-md md:p-space-lg flex flex-col sm:flex-row items-start gap-space-md shadow-sm">
      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0 shadow-sm">
        <Icone nome="lightbulb" className="text-[22px]" />
      </div>
      <div className="flex flex-col gap-1.5 text-on-surface">
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="font-label-lg text-label-lg font-bold text-primary">Dica Importante do Meu Dinheiro</h4>
          <span className="px-2 py-0.5 rounded bg-surface-container font-label-sm text-[10px] text-on-surface-variant font-medium">
            Educação Financeira
          </span>
        </div>
        <p className="font-body-md text-body-md text-on-surface">
          Ao renegociar, compare sempre o <strong>custo total</strong> (parcelas × meses + taxas contratuais), não
          apenas o valor da parcela mensal que cabe no bolso. <strong>Ordem 1 = prioridade absoluta para quitação.</strong>
        </p>
        <div className="mt-1 flex items-start gap-1.5 text-on-surface-variant font-body-sm text-body-sm">
          <Icone nome="verified" className="text-secondary text-[17px] shrink-0 mt-0.5" />
          <span>
            <strong>Dica de ouro:</strong> Continue pagando pontualmente o valor mínimo de todas as outras contas
            enquanto direciona todo o valor extra economizado exclusivamente para liquidar a dívida indicada como{' '}
            <strong>nº 1</strong>!
          </span>
        </div>
      </div>
    </div>
  );
}   