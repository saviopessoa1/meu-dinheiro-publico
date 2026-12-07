import Icone from '../Icone';
import { formatarReal } from '../../utilitarios/formatadores';
import { escolherIconeDaMeta } from '../../utilitarios/metasCalculos';

const CABECALHO_AZUL = 'py-2.5 px-3 bg-surface-container-low text-primary font-bold';
const CABECALHO_CINZA = 'py-2.5 px-3 bg-surface-container/50 text-on-surface font-semibold';

function corDaBarra(percentual) {
  if (percentual >= 100) return 'bg-secondary';
  return percentual > 0 ? 'bg-primary' : 'bg-outline';
}

export default function TabelaMetas({ metas, onNova, onEditar, onRemover, onAporte }) {
  return (
    <section className="bg-surface-container-lowest rounded-xl shadow-sm p-space-md lg:p-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md pb-space-md border-b border-surface-container">
        <div className="flex items-center gap-space-sm">
          <div className="w-9 h-9 rounded-lg bg-surface-container-high text-primary flex items-center justify-center font-bold">
            2
          </div>
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Minhas Metas</h2>
            <p className="font-body-sm text-body-sm text-primary font-semibold flex items-center gap-1">
              <Icone nome="calculate" className="text-[15px]" />
              Regra prática: Valor total ÷ meses = quanto guardar por mês.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNova}
          className="inline-flex items-center justify-center gap-1.5 px-space-md py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-semibold shadow-sm transition-colors self-start sm:self-auto"
        >
          <Icone nome="add" className="text-[18px]" />
          Adicionar nova meta
        </button>
      </div>

      <div className="w-full overflow-x-auto pt-space-md">
        <table className="w-full text-left border-collapse min-w-[860px]">
          <thead>
            <tr className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
              <th className={`${CABECALHO_AZUL} rounded-l-lg`}>
                Meta <span className="text-[10px] font-normal block normal-case">Você digita</span>
              </th>
              <th className={CABECALHO_AZUL}>
                Valor Total <span className="text-[10px] font-normal block normal-case">Você digita</span>
              </th>
              <th className={CABECALHO_CINZA}>
                Já Guardado <Icone nome="lock" className="text-[12px] inline text-outline" />
                <span className="text-[10px] font-normal block normal-case">Soma dos aportes</span>
              </th>
              <th className={CABECALHO_AZUL}>
                Prazo <span className="text-[10px] font-normal block normal-case">Meses restantes</span>
              </th>
              <th className={CABECALHO_CINZA}>
                Falta <Icone nome="lock" className="text-[12px] inline text-outline" />
              </th>
              <th className={CABECALHO_CINZA}>
                Por Mês <Icone nome="lock" className="text-[12px] inline text-outline" />
              </th>
              <th className={`${CABECALHO_CINZA} w-40`}>% Concluído</th>
              <th className={`${CABECALHO_CINZA} rounded-r-lg text-right`}>Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container text-body-md font-body-md text-on-surface">
            {metas.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 px-3 text-center text-on-surface-variant">
                  Nenhuma meta ainda. Clique em "Adicionar nova meta" para criar a primeira.
                </td>
              </tr>
            )}
            {metas.map((meta) => (
              <tr key={meta.id} className="hover:bg-surface-container-low/40 transition-colors">
                <td className="py-3 px-3">
                  <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-2 py-1 rounded text-primary font-semibold">
                    <Icone nome={escolherIconeDaMeta(meta.nome)} className="text-[16px]" />
                    {meta.nome}
                  </div>
                </td>
                <td className="py-3 px-3">
                  <span className="bg-surface-container-low px-2 py-1 rounded font-semibold text-primary">
                    {formatarReal(meta.valorAlvo)}
                  </span>
                </td>
                <td className="py-3 px-3 font-medium text-on-surface-variant">{formatarReal(meta.guardado)}</td>
                <td className="py-3 px-3">
                  <span className="bg-surface-container-low px-2 py-1 rounded font-semibold text-primary">
                    {meta.prazoMeses} {meta.prazoMeses === 1 ? 'mês' : 'meses'}
                  </span>
                </td>
                <td className="py-3 px-3 font-medium text-on-surface-variant">{formatarReal(meta.falta)}</td>
                <td className="py-3 px-3 font-bold text-primary whitespace-nowrap">
                  {meta.concluida ? (
                    <span className="inline-flex items-center gap-1 text-secondary">
                      <Icone nome="check_circle" className="text-[16px]" /> Concluída
                    </span>
                  ) : (
                    `${formatarReal(meta.porMes)} /mês`
                  )}
                </td>
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2">
                    <div className="w-full bg-surface-container rounded-full h-2">
                      <div
                        className={`${corDaBarra(meta.percentual)} h-2 rounded-full`}
                        style={{ width: `${meta.percentual}%` }}
                      ></div>
                    </div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant font-bold w-9 text-right">
                      {Math.round(meta.percentual)}%
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onAporte(meta)}
                      title="Registrar aporte"
                      className="p-1 rounded text-on-surface-variant hover:text-secondary transition-colors"
                    >
                      <Icone nome="add_circle" className="text-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditar(meta)}
                      title="Editar meta"
                      className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors"
                    >
                      <Icone nome="edit" className="text-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemover(meta)}
                      title="Remover meta"
                      className="p-1 rounded text-on-surface-variant hover:text-error transition-colors"
                    >
                      <Icone nome="delete" className="text-[18px]" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}