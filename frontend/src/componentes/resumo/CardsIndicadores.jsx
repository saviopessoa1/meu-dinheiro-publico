import Icone from '../Icone';
import { formatarReal, formatarPercentual } from '../../utilitarios/formatadores';

export default function CardsIndicadores({ entradas, saidas, variacaoMes, fontesAtivas }) {
  const saldo = entradas - saidas;
  const percentualSaidas = entradas > 0 ? (saidas / entradas) * 100 : 0;
  const variacaoPositiva = variacaoMes >= 0;

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
      {/* Saldo disponível */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-space-sm">
          <span className="font-label-md text-label-md text-on-surface-variant">Saldo Disponível</span>
          <div className="w-9 h-9 rounded-full bg-primary-fixed flex items-center justify-center text-primary">
            <Icone nome="account_balance_wallet" className="text-[20px]" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-display-currency text-display-currency text-on-surface tracking-tight">
            {formatarReal(saldo)}
          </span>
          <div className="flex items-center gap-1.5 mt-1">
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-label-sm text-label-sm font-semibold ${
                variacaoPositiva
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-error-container text-on-error-container'
              }`}
            >
              <Icone nome={variacaoPositiva ? 'arrow_upward' : 'arrow_downward'} className="text-[14px]" />
              {variacaoPositiva ? '+ ' : '- '}
              {formatarReal(Math.abs(variacaoMes))} este mês
            </span>
          </div>
        </div>
      </div>

      {/* Total de entradas */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-space-sm">
          <span className="font-label-md text-label-md text-on-surface-variant">Total de Entradas</span>
          <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center text-secondary">
            <Icone nome="arrow_circle_up" className="text-[20px]" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-display-currency text-display-currency text-secondary tracking-tight">
            {formatarReal(entradas)}
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            {fontesAtivas} {fontesAtivas === 1 ? 'fonte ativa registrada' : 'fontes ativas registradas'}
          </span>
        </div>
      </div>

      {/* Total de saídas */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-space-sm">
          <span className="font-label-md text-label-md text-on-surface-variant">Total de Saídas</span>
          <div className="w-9 h-9 rounded-full bg-error-container flex items-center justify-center text-tertiary">
            <Icone nome="arrow_circle_down" className="text-[20px]" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="font-display-currency text-display-currency text-tertiary tracking-tight">
            {formatarReal(saidas)}
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            {formatarPercentual(percentualSaidas)} do total recebido
          </span>
        </div>
      </div>
    </section>
  );
}
