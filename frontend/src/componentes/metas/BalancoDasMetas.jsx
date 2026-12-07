import Icone from '../Icone';
import { formatarReal } from '../../utilitarios/formatadores';

export default function BalancoDasMetas({ metasAbertas, totalPorMes, sobra, rotuloMes }) {
  const temSobra = sobra !== null;
  const diferenca = temSobra ? sobra - totalPorMes : 0;
  const cabe = temSobra && Math.round(diferenca * 100) >= 0;
  const formula =
    metasAbertas.length > 0 && metasAbertas.length <= 5
      ? metasAbertas.map((meta) => formatarReal(meta.porMes)).join(' + ')
      : `${metasAbertas.length} metas em andamento`;

  return (
    <section className="bg-surface-container-lowest rounded-xl shadow-sm p-space-md lg:p-space-lg flex flex-col gap-space-md">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        <div className="bg-surface-container-low p-space-md rounded-xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-md text-label-md font-semibold">Total por mês necessário</span>
            <Icone nome="toll" className="text-[18px] text-primary" />
          </div>
          <div className="mt-2">
            <p className="font-display-currency-mobile text-display-currency-mobile text-on-surface font-bold">
              {formatarReal(totalPorMes)}
            </p>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-0.5">
              {metasAbertas.length > 0 ? formula : 'Nenhuma meta em andamento'}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-low p-space-md rounded-xl flex flex-col justify-between">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-md text-label-md font-semibold">Sobra do mês</span>
            <span className="font-label-sm text-[10px] bg-secondary-container/40 text-on-secondary-container px-2 py-0.5 rounded-full font-bold">
              Sincronizado {rotuloMes}
            </span>
          </div>
          <div className="mt-2">
            <p
              className={`font-display-currency-mobile text-display-currency-mobile font-bold ${
                temSobra && sobra < 0 ? 'text-tertiary' : 'text-secondary'
              }`}
            >
              {temSobra ? formatarReal(sobra) : '—'}
            </p>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-0.5">
              {temSobra ? 'Vem da tela Resumo (entradas − saídas)' : 'Não foi possível obter a sobra do mês'}
            </p>
          </div>
        </div>

        <div
          className={`p-space-md rounded-xl flex flex-col justify-between border ${
            cabe || !temSobra ? 'bg-secondary-container/20 border-secondary/30' : 'bg-error-container/30 border-error-container'
          }`}
        >
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className={`font-label-md text-label-md font-semibold ${cabe || !temSobra ? 'text-secondary' : 'text-tertiary'}`}>
              {cabe ? 'Folga mensal' : 'Diferença mensal'}
            </span>
            <Icone
              nome={cabe || !temSobra ? 'check_circle' : 'priority_high'}
              className={`text-[18px] ${cabe || !temSobra ? 'text-secondary' : 'text-tertiary'}`}
            />
          </div>
          <div className="mt-2">
            <p
              className={`font-display-currency-mobile text-display-currency-mobile font-bold ${
                cabe || !temSobra ? 'text-secondary' : 'text-tertiary'
              }`}
            >
              {temSobra ? `${diferenca >= 0 ? '' : '- '}${formatarReal(Math.abs(diferenca))}` : '—'}
            </p>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-0.5">
              {cabe ? 'Sobra depois de cobrir todas as metas' : 'Déficit para cobrir todas as metas'}
            </p>
          </div>
        </div>
      </div>

      {metasAbertas.length === 0 && (
        <div className="bg-surface-container-low border border-surface-container rounded-xl p-space-md flex items-start gap-space-sm text-on-surface-variant">
          <Icone nome="info" className="text-[20px] shrink-0" />
          <p className="font-body-md text-body-md">Cadastre uma meta para comparar com a sobra do mês.</p>
        </div>
      )}

      {metasAbertas.length > 0 && temSobra && !cabe && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-space-md flex items-start gap-space-sm text-amber-950">
          <div className="w-8 h-8 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
            <Icone nome="warning" className="text-[20px]" />
          </div>
          <div className="flex-1">
            <h3 className="font-label-lg text-label-lg font-bold text-amber-900">
              Atenção: As metas NÃO cabem na sobra do mês.
            </h3>
            <p className="font-body-md text-body-md text-amber-900/90 mt-0.5">
              Você precisa de {formatarReal(totalPorMes)}, mas sua sobra atual é de {formatarReal(sobra)} (diferença de -
              {formatarReal(Math.abs(diferenca))}).
            </p>
            <div className="mt-space-sm inline-flex items-center gap-1 text-label-sm font-label-sm font-semibold bg-amber-100 text-amber-900 px-space-sm py-1 rounded">
              <Icone nome="tips_and_updates" className="text-[16px]" />
              Dica prática: aumente o prazo dos seus objetivos, reduza os valores previstos ou busque aumentar sua
              renda extra para fechar a conta.
            </div>
          </div>
        </div>
      )}

      {metasAbertas.length > 0 && cabe && (
        <div className="bg-secondary-container/20 border border-secondary/30 rounded-xl p-space-md flex items-start gap-space-sm">
          <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 mt-0.5">
            <Icone nome="check_circle" className="text-[20px]" />
          </div>
          <div className="flex-1">
            <h3 className="font-label-lg text-label-lg font-bold text-secondary">
              Excelente: As metas cabem na sobra do mês!
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
              Sua capacidade mensal de economia cobre todos os objetivos planejados sem comprometer seus custos
              essenciais.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}