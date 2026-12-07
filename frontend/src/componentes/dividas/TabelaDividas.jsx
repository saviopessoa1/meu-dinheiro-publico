import Icone from '../Icone';
import { formatarPercentual, formatarReal } from '../../utilitarios/formatadores';
import { descreverJuros, escolherIconeDaDivida, taxaEhAlta } from '../../utilitarios/dividasCalculos';

const ESTILO_DO_PRIMEIRO = {
  avalanche: { circulo: 'bg-secondary text-on-secondary', selo: 'bg-secondary-container text-on-secondary-container' },
  bolaDeNeve: { circulo: 'bg-primary text-on-primary', selo: 'bg-primary text-on-primary' },
};

const BOTAO_ESTRATEGIA = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-label-sm font-semibold transition-all';

function CelulaDeOrdem({ ordem, estrategia, ativa }) {
  const destaque = ativa && ordem === 1;
  const estilo = ESTILO_DO_PRIMEIRO[estrategia];

  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-label-md text-label-md ${
          destaque ? `${estilo.circulo} font-bold shadow-sm` : 'bg-surface-container text-on-surface-variant'
        }`}
      >
        {ordem}
      </span>
      {destaque && (
        <span className={`px-2 py-0.5 rounded-full font-label-sm text-[11px] font-bold shrink-0 ${estilo.selo}`}>
          Pague esta primeiro
        </span>
      )}
    </div>
  );
}

export default function TabelaDividas({
  dividas,
  totais,
  estrategia,
  onMudarEstrategia,
  onNova,
  onEditar,
  onRemover,
  onPagar,
}) {
  const avalancheAtiva = estrategia === 'avalanche';

  return (
    <div className="bg-surface-container-lowest rounded-xl shadow-sm flex flex-col overflow-hidden">
      <div className="p-space-md md:p-space-lg flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-sm">
          <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
            <Icone nome="sort" className="text-[20px]" />
          </div>
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface">Lista de Dívidas e Priorização</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Ordene e defina a ordem de ataque das parcelas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-space-md">
          <div className="flex items-center gap-2 bg-surface-container-low p-1 rounded-xl">
            <span className="font-label-sm text-label-sm text-on-surface-variant pl-2 pr-1 hidden sm:inline">
              Ver ordem por:
            </span>
            <button
              type="button"
              onClick={() => onMudarEstrategia('avalanche')}
              className={`${BOTAO_ESTRATEGIA} ${
                avalancheAtiva
                  ? 'bg-surface-container-lowest text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icone nome="bolt" className="text-[16px] text-secondary" />
              <span>⚡ Avalanche (Juros)</span>
            </button>
            <button
              type="button"
              onClick={() => onMudarEstrategia('bolaDeNeve')}
              className={`${BOTAO_ESTRATEGIA} ${
                !avalancheAtiva
                  ? 'bg-surface-container-lowest text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icone nome="ac_unit" className="text-[16px] text-primary" />
              <span>❄️ Bola de Neve (Saldo)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNova}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-lg text-label-lg shadow-sm transition-colors shrink-0"
          >
            <Icone nome="add" className="text-[18px]" />
            <span>Adicionar dívida</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-surface-container-low/60 text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">
              <th className="py-3.5 px-4 font-semibold text-primary">Dívida / Credor</th>
              <th className="py-3.5 px-4 font-semibold text-primary">Saldo Devedor</th>
              <th className="py-3.5 px-4 font-semibold text-primary">Juros ao mês</th>
              <th className="py-3.5 px-4 font-semibold text-primary">Parcela Mínima</th>
              <th
                className={`py-3.5 px-4 font-semibold text-center transition-colors ${
                  !avalancheAtiva ? 'bg-surface-container-high/40 text-primary' : ''
                }`}
              >
                <span className="inline-flex items-center justify-center gap-1">
                  <Icone nome="lock" className="text-[14px]" />
                  Ordem Bola de Neve
                </span>
              </th>
              <th
                className={`py-3.5 px-4 font-semibold text-center transition-colors ${
                  avalancheAtiva ? 'bg-surface-container-high/40 text-primary' : ''
                }`}
              >
                <span className="inline-flex items-center justify-center gap-1">
                  <Icone nome="lock" className="text-[14px]" />
                  Ordem Avalanche
                </span>
              </th>
              <th className="py-3.5 px-4 font-semibold text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="text-body-md text-on-surface divide-y divide-surface-container">
            {dividas.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 px-4 text-center text-on-surface-variant">
                  Nenhuma dívida ativa. Clique em "Adicionar dívida" para cadastrar a primeira.
                </td>
              </tr>
            )}
            {dividas.map((divida) => {
              const juros = descreverJuros(divida.taxaPercentual);
              const alta = taxaEhAlta(divida.taxaPercentual);
              return (
                <tr key={divida.id} className="hover:bg-surface-container-low/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          alta ? 'bg-tertiary-container/15 text-tertiary' : 'bg-surface-container text-primary'
                        }`}
                      >
                        <Icone nome={escolherIconeDaDivida(divida.credor)} className="text-[18px]" />
                      </div>
                      <div>
                        <p className="bg-primary-fixed/25 text-on-surface px-2.5 py-1 rounded font-label-lg text-label-lg inline-block">
                          {divida.credor}
                        </p>
                        <p className="font-body-sm text-[11px] mt-0.5">
                          <span className={juros.classe}>{juros.texto}</span>
                          <span className="text-on-surface-variant"> · vence dia {divida.diaVencimento}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-block bg-primary-fixed/25 rounded px-2.5 py-1 font-semibold text-on-surface">
                      {formatarReal(divida.saldoAtual)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block bg-primary-fixed/25 rounded px-2.5 py-1 font-semibold ${
                        alta ? 'text-tertiary' : divida.taxaPercentual === 0 ? 'text-secondary' : 'text-on-surface'
                      }`}
                    >
                      {formatarPercentual(divida.taxaPercentual)} a.m.
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-block bg-primary-fixed/25 rounded px-2.5 py-1 font-semibold text-on-surface">
                      {formatarReal(divida.parcelaMinima)}
                    </span>
                  </td>
                  <td className={`py-3.5 px-4 text-center ${!avalancheAtiva ? 'bg-surface-container-high/20' : ''}`}>
                    <CelulaDeOrdem ordem={divida.ordemBolaDeNeve} estrategia="bolaDeNeve" ativa={!avalancheAtiva} />
                  </td>
                  <td className={`py-3.5 px-4 text-center ${avalancheAtiva ? 'bg-surface-container-high/20' : ''}`}>
                    <CelulaDeOrdem ordem={divida.ordemAvalanche} estrategia="avalanche" ativa={avalancheAtiva} />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="inline-flex items-center gap-1 text-on-surface-variant">
                      <button
                        type="button"
                        onClick={() => onPagar(divida)}
                        title="Registrar pagamento"
                        className="p-1.5 hover:text-secondary rounded hover:bg-surface-container transition-colors"
                      >
                        <Icone nome="payments" className="text-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditar(divida)}
                        title="Editar"
                        className="p-1.5 hover:text-primary rounded hover:bg-surface-container transition-colors"
                      >
                        <Icone nome="edit_note" className="text-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemover(divida)}
                        title="Remover da lista"
                        className="p-1.5 hover:text-error rounded hover:bg-surface-container transition-colors"
                      >
                        <Icone nome="delete" className="text-[18px]" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="bg-surface-container-low p-space-md lg:p-space-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-sm">
          <Icone nome="calculate" className="text-primary text-[24px]" />
          <div>
            <span className="font-label-md text-label-md text-on-surface font-bold uppercase tracking-wider">
              Total de Dívidas Ativas
            </span>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {totais.quantidade} {totais.quantidade === 1 ? 'compromisso financeiro listado' : 'compromissos financeiros listados'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md w-full md:w-auto">
          <div className="flex flex-col bg-surface-container-lowest px-3.5 py-2 rounded-lg shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Saldo Devedor Total</span>
            <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {formatarReal(totais.saldoTotal)}
            </span>
          </div>
          <div className="flex flex-col bg-surface-container-lowest px-3.5 py-2 rounded-lg shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Custo Mensal Mínimo</span>
            <span className="font-headline-sm text-headline-sm font-bold text-primary">
              {formatarReal(totais.parcelaMinimaTotal)}
            </span>
          </div>
          <div className="flex flex-col bg-surface-container-lowest px-3.5 py-2 rounded-lg shadow-sm">
            <span className="font-label-sm text-label-sm text-tertiary font-semibold flex items-center gap-1">
              <Icone nome="warning" className="text-[14px]" />
              <span>Maior Taxa Ativa</span>
            </span>
            <span className="font-headline-sm text-headline-sm font-bold text-tertiary">
              {formatarPercentual(totais.maiorTaxa)} a.m.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}