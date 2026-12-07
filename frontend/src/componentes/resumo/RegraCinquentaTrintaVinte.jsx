import Icone from '../Icone';
import { COR_DO_GRUPO, DESCRICAO_DO_GRUPO } from '../../constantes/resumo';
import { formatarPercentual, formatarReal } from '../../utilitarios/formatadores';

const SITUACOES = {
  dentro: { rotulo: 'Dentro do ideal', icone: 'check_circle', corIcone: 'text-secondary', fundo: 'bg-secondary-fixed text-on-secondary-fixed' },
  acima: { rotulo: 'Acima do ideal', icone: 'warning', corIcone: 'text-tertiary', fundo: 'bg-surface-container-high text-on-surface' },
  abaixo: { rotulo: 'Abaixo do ideal', icone: 'trending_down', corIcone: 'text-outline', fundo: 'bg-surface-container-high text-on-surface' },
};

const COR_DA_DIFERENCA = {
  dentro: 'text-secondary',
  acima: 'text-tertiary',
  abaixo: 'text-on-surface-variant',
};

// Mostra o percentual dentro do trecho da barra só quando há espaço
const Trecho = ({ cor, largura, rotulo, dica, corTexto = 'text-on-primary' }) => (
  <div
    className={`${cor} ${corTexto} flex items-center justify-center font-label-sm font-bold transition-all overflow-hidden`}
    style={{ width: `${largura}%` }}
    title={dica}
  >
    {largura >= 6 ? rotulo : ''}
  </div>
);

export default function RegraCinquentaTrintaVinte({
  rotuloMes,
  renda,
  linhas,
  barraIdeal,
  barraReal,
  somaIdeal,
  onMudarIdeal,
}) {
  const sobraPositiva = barraReal.percentualGasto <= 100;

  return (
    <section className="resumo-planejamento bg-transparent flex flex-col gap-5">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="resumo-subtitulo">Planejamento 50/30/20</h2>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label-sm text-label-sm font-semibold bg-surface-container-high text-primary">
            Planejamento
          </span>
        </div>
        <p className="font-body-md text-body-md text-on-surface-variant mt-1">
          Ponto de partida. Ajuste os percentuais azuis à sua realidade.
        </p>
      </div>

      {/* Gráfico: ideal x real */}
      <div className="bg-white border border-[#e4e7ec] p-4 lg:p-5 rounded flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <span className="font-label-lg text-label-lg font-bold text-on-surface">Comparação: Ideal vs. Real</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
            <Icone nome="info" className="text-[14px]" /> Base de cálculo: {formatarReal(renda)}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-label-sm font-label-sm">
            <span className="font-bold text-on-surface">Ideal (50/30/20)</span>
            <span className="text-on-surface-variant">{somaIdeal}% da renda</span>
          </div>
          <div className="w-full h-5 rounded-sm overflow-hidden flex border border-[#e4e7ec] bg-[#efefe9]">
            {barraIdeal.map((trecho) => (
              <Trecho
                key={trecho.grupo}
                cor={COR_DO_GRUPO[trecho.grupo]}
                largura={trecho.largura}
                rotulo={`${trecho.percentual}%`}
                dica={`${trecho.grupo}: ${trecho.percentual}%`}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-label-sm font-label-sm">
            <span className="font-bold text-on-surface">Real ({rotuloMes})</span>
            <span className="text-on-surface-variant">
              {sobraPositiva
                ? `${formatarPercentual(barraReal.percentualGasto)} gasto + ${formatarPercentual(barraReal.percentualSobra)} sobra`
                : `${formatarPercentual(barraReal.percentualGasto)} gasto (acima da renda)`}
            </span>
          </div>
          <div className="w-full h-5 rounded-sm overflow-hidden flex border border-[#e4e7ec] bg-[#efefe9]">
            {barraReal.segmentos.map((trecho) => (
              <Trecho
                key={trecho.grupo}
                cor={COR_DO_GRUPO[trecho.grupo]}
                largura={trecho.largura}
                rotulo={formatarPercentual(trecho.percentualDaRenda)}
                dica={`${trecho.grupo} real: ${formatarPercentual(trecho.percentualDaRenda)}`}
              />
            ))}
            <Trecho
              cor="bg-secondary-container"
              corTexto="text-on-secondary-container"
              largura={barraReal.sobraLargura}
              rotulo={formatarPercentual(barraReal.percentualSobra)}
              dica={`Sobra do mês: ${formatarPercentual(barraReal.percentualSobra)}`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-label-sm font-label-sm">
          {barraIdeal.map((trecho) => (
            <div key={trecho.grupo} className="flex items-center gap-1.5">
              <span className={`w-3.5 h-3.5 rounded ${COR_DO_GRUPO[trecho.grupo]}`}></span>
              <span className="text-on-surface">{DESCRICAO_DO_GRUPO[trecho.grupo]}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-secondary-container"></span>
            <span className="text-on-surface">Sobra não alocada</span>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto rounded border border-[#e4e7ec] bg-white">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-[#fafaf9] border-b border-[#e4e7ec] text-[#64748b] font-mono text-[10px] uppercase tracking-wider">
              <th className="py-3 px-4 rounded-l-lg">Grupo</th>
              <th className="py-3 px-4">Ideal (%)</th>
              <th className="py-3 px-4 text-right">Meta (R$)</th>
              <th className="py-3 px-4 text-right">Real (R$)</th>
              <th className="py-3 px-4 text-right">Diferença (R$)</th>
              <th className="py-3 px-4 text-center rounded-r-lg">Situação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container font-body-md text-body-md">
            {linhas.map((linha) => {
              const situacao = SITUACOES[linha.situacao];
              return (
                <tr key={linha.grupo} className="hover:bg-surface-container-low transition-colors">
                  <td className="py-4 px-4 font-bold text-on-surface">
                    <span className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${COR_DO_GRUPO[linha.grupo]}`}></span>
                      {linha.grupo}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="bg-[#f7f7f5] border border-[#e3e3dc] text-[#334155] rounded font-medium px-2 py-1 inline-flex items-center gap-1">
                      <label className="sr-only" htmlFor={`ideal-${linha.grupo}`}>
                        Percentual ideal de {linha.grupo}
                      </label>
                      <input
                        id={`ideal-${linha.grupo}`}
                        type="number"
                        min="0"
                        max="100"
                        value={linha.idealPercentual}
                        onChange={(evento) => onMudarIdeal(linha.grupo, evento.target.value)}
                        className="w-10 bg-transparent text-right font-bold focus:outline-none"
                      />
                      <span>%</span>
                      <Icone nome="edit" className="text-[14px]" />
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right font-headline-sm text-headline-sm text-on-surface-variant">
                    {formatarReal(linha.meta)}
                  </td>
                  <td className="py-4 px-4 text-right font-headline-sm text-headline-sm text-on-surface font-semibold">
                    {formatarReal(linha.real)}
                  </td>
                  <td className={`py-4 px-4 text-right font-headline-sm text-headline-sm font-bold ${COR_DA_DIFERENCA[linha.situacao]}`}>
                    {linha.diferenca >= 0 ? '+' : '−'} {formatarReal(Math.abs(linha.diferenca))}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label-sm text-label-sm font-semibold ${situacao.fundo}`}>
                      <Icone nome={situacao.icone} className={`text-[15px] ${situacao.corIcone}`} />
                      {situacao.rotulo}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {somaIdeal !== 100 && (
        <p className="font-body-sm text-body-sm text-tertiary flex items-center gap-1">
          <Icone nome="warning" className="text-[16px]" />
          Os percentuais ideais somam {somaIdeal}%. Para a regra completa, a soma deve ser 100%.
        </p>
      )}

      <div className="bg-white border border-[#e4e7ec] p-4 rounded flex items-start gap-3 text-[#475569]">
        <Icone nome="help_outline" className="text-[#64748b] text-[18px] shrink-0 mt-0.5" />
        <p className="font-body-sm text-body-sm leading-relaxed">
          <strong className="text-on-surface">Critério de situação:</strong> Necessidade e Desejo ficam{' '}
          <span className="text-secondary font-semibold">"Dentro do ideal"</span> quando o real é menor ou igual à meta
          estipulada. Já a categoria Futuro (reserva e quitação de pendências) fica{' '}
          <span className="text-secondary font-semibold">"Dentro do ideal"</span> quando o valor poupado/investido é
          maior ou igual à meta planejada.
        </p>
      </div>
    </section>
  );
}