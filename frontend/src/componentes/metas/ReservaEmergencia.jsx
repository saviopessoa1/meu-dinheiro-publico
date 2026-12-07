import Icone from '../Icone';
import { formatarReal } from '../../utilitarios/formatadores';

const CAIXA_AZUL =
  'bg-surface-container-low rounded-lg p-space-sm border border-primary-fixed-dim/70 flex flex-col gap-1 transition-all focus-within:border-primary';

function CartaoMetrica({ titulo, valor, detalhe, classeValor = 'text-on-surface', classeExtra = '' }) {
  return (
    <div className={`bg-surface-container-lowest p-space-sm rounded-lg shadow-sm border border-surface-container flex flex-col justify-between ${classeExtra}`}>
      <div className="flex items-center justify-between text-on-surface-variant mb-1">
        <span className="font-label-sm text-label-sm">{titulo}</span>
        <Icone nome="lock" className="text-[14px] text-outline" />
      </div>
      <div>
        <p className={`font-headline-sm text-headline-sm font-bold ${classeValor}`}>{valor}</p>
        <p className="font-body-sm text-[11px] text-on-surface-variant mt-0.5">{detalhe}</p>
      </div>
    </div>
  );
}

export default function ReservaEmergencia({
  perfis,
  formulario,
  perfilEscolhido,
  guardado,
  calculo,
  alterado,
  salvando,
  mensagem,
  erro,
  onMudar,
  onSalvar,
  onAporte,
}) {
  const aporteMensal = Number(formulario.aporteMensalNumero) || 0;

  return (
    <section className="bg-surface-container-lowest rounded-xl shadow-sm p-space-md lg:p-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-md border-b border-surface-container">
        <div className="flex items-center gap-space-sm">
          <div className="w-9 h-9 rounded-lg bg-surface-container-high text-primary flex items-center justify-center font-bold">
            1
          </div>
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">Reserva de Emergência</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Calcule sua rede de segurança e veja quanto tempo falta para se proteger contra imprevistos.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-space-sm py-1 rounded-full bg-secondary-container/40 text-on-secondary-container font-label-sm text-label-sm font-semibold">
          <Icone nome="verified_user" className="text-[15px]" />
          Segurança Pessoal
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg pt-space-lg">
        {/* Esquerda: campos */}
        <div className="lg:col-span-5 flex flex-col gap-space-md">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-wide">
              Seus Parâmetros Mensais
            </span>
            <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
              <Icone nome="edit" className="text-[14px] text-primary" />
              Campos editáveis
            </span>
          </div>

          <div className={CAIXA_AZUL}>
            <div className="flex items-center justify-between">
              <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="custoEssencial">
                Custo essencial por mês
              </label>
              <span className="font-label-sm text-[10px] text-on-surface-variant bg-surface-container-lowest px-1.5 py-0.5 rounded">
                Moradia, comida, contas
              </span>
            </div>
            <div className="flex items-center">
              <span className="font-headline-sm text-headline-sm text-primary font-bold pl-1 pr-1.5">R$</span>
              <input
                id="custoEssencial"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={formulario.custo}
                onChange={(evento) => onMudar('custo', evento.target.value)}
                className="w-full bg-transparent font-headline-sm text-headline-sm text-on-surface font-bold focus:outline-none"
              />
              <Icone nome="edit" className="text-primary text-[18px] mr-1" />
            </div>
          </div>

          <div className={CAIXA_AZUL}>
            <div className="flex items-center justify-between">
              <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="perfilRenda">
                Perfil de renda
              </label>
              <span className="font-label-sm text-[10px] text-primary font-bold">Define os meses ideais</span>
            </div>
            <div className="relative flex items-center">
              <select
                id="perfilRenda"
                value={formulario.perfilId}
                onChange={(evento) => onMudar('perfilId', evento.target.value)}
                className="w-full bg-transparent font-headline-sm text-headline-sm text-on-surface font-bold focus:outline-none cursor-pointer appearance-none pl-1 pr-6 py-0.5"
              >
                {perfis.map((perfil) => (
                  <option key={perfil.id} value={perfil.id}>
                    {perfil.nome}
                  </option>
                ))}
              </select>
              <Icone nome="expand_more" className="text-primary text-[18px] absolute right-1 pointer-events-none" />
            </div>
          </div>

          {/* Automático: soma dos aportes */}
          <div className="bg-surface-container-lowest rounded-lg p-space-sm border border-surface-container flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface font-semibold">
                Quanto já tenho guardado
              </span>
              <span className="font-label-sm text-[10px] text-on-surface-variant flex items-center gap-1">
                <Icone nome="lock" className="text-[12px]" /> Soma dos aportes
              </span>
            </div>
            <div className="flex items-center justify-between">
              <p className="font-headline-sm text-headline-sm text-on-surface font-bold pl-1">{formatarReal(guardado)}</p>
              <button
                type="button"
                onClick={onAporte}
                className="inline-flex items-center gap-1 px-space-sm py-1 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md"
              >
                <Icone nome="add" className="text-[16px]" />
                Registrar aporte
              </button>
            </div>
          </div>

          <div className={CAIXA_AZUL}>
            <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="aporteMensal">
              Quanto posso guardar por mês
            </label>
            <div className="flex items-center">
              <span className="font-headline-sm text-headline-sm text-primary font-bold pl-1 pr-1.5">R$</span>
              <input
                id="aporteMensal"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={formulario.aporteMensal}
                onChange={(evento) => onMudar('aporteMensal', evento.target.value)}
                className="w-full bg-transparent font-headline-sm text-headline-sm text-on-surface font-bold focus:outline-none"
              />
              <Icone nome="edit" className="text-primary text-[18px] mr-1" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-space-sm">
            <button
              type="button"
              onClick={onSalvar}
              disabled={!alterado || salvando}
              className="disabled:opacity-50 px-space-md py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg"
            >
              {salvando ? 'Salvando...' : 'Salvar parâmetros'}
            </button>
            {mensagem && (
              <span className="font-label-md text-label-md text-secondary flex items-center gap-1">
                <Icone nome="check_circle" className="text-[16px]" />
                {mensagem}
              </span>
            )}
            {erro && <span className="font-label-md text-label-md text-error">{erro}</span>}
          </div>
        </div>

        {/* Direita: cálculos */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-space-md">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase font-bold tracking-wide">
              Cálculo Automático da Sua Proteção
            </span>
            <span className="font-label-sm text-label-sm text-on-surface-variant flex items-center gap-1">
              <Icone nome="lock" className="text-[14px]" />
              Sem edição manual
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-sm">
            <CartaoMetrica
              titulo="Meses ideais"
              valor={`${calculo.mesesMinimos} a ${calculo.mesesMaximos} meses`}
              detalhe={perfilEscolhido ? perfilEscolhido.nome : 'Escolha um perfil'}
            />
            <CartaoMetrica
              titulo={`Meta Mínima (${calculo.mesesMinimos}m)`}
              valor={formatarReal(calculo.metaMinima)}
              detalhe={`${formatarReal(calculo.metaMinima / (calculo.mesesMinimos || 1))} × ${calculo.mesesMinimos} meses`}
            />
            <CartaoMetrica
              titulo={`Meta Máxima (${calculo.mesesMaximos}m)`}
              valor={formatarReal(calculo.metaMaxima)}
              detalhe={`${formatarReal(calculo.metaMaxima / (calculo.mesesMaximos || 1))} × ${calculo.mesesMaximos} meses`}
            />

            <div className="bg-surface-container-lowest p-space-sm rounded-lg shadow-sm border border-primary/20 flex flex-col justify-between col-span-2">
              <div className="flex items-center justify-between text-on-surface-variant mb-1">
                <span className="font-label-sm text-label-sm text-primary font-bold">Falta para a meta mínima</span>
                <Icone nome="lock" className="text-[14px] text-primary" />
              </div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <p className="font-display-currency-mobile text-display-currency-mobile text-primary font-bold">
                  {formatarReal(calculo.falta)}
                </p>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  ({formatarReal(calculo.metaMinima)} - {formatarReal(guardado)})
                </span>
              </div>
            </div>

            <CartaoMetrica
              titulo="Tempo estimado"
              classeValor="text-secondary"
              valor={
                calculo.falta === 0 && calculo.metaMinima > 0
                  ? 'Meta atingida'
                  : calculo.mesesParaCompletar === null
                    ? '—'
                    : `${calculo.mesesParaCompletar} ${calculo.mesesParaCompletar === 1 ? 'mês' : 'meses'}`
              }
              detalhe={aporteMensal > 0 ? `guardando ${formatarReal(aporteMensal)}/mês` : 'informe quanto pode guardar'}
            />
          </div>

          <div className="bg-surface-container-low rounded-xl p-space-md flex flex-col gap-space-xs mt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Icone nome="shield" className="text-secondary text-[20px]" />
                <span className="font-label-lg text-label-lg text-on-surface font-bold">Progresso da Reserva Mínima</span>
              </div>
              <span className="font-headline-sm text-headline-sm text-secondary font-bold">
                {Math.round(calculo.percentual)}%
              </span>
            </div>
            <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden my-1">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-500 ease-out"
                style={{ width: `${calculo.percentual}%` }}
              ></div>
            </div>
            <div className="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
              <span>
                Acumulado: <strong className="text-on-surface">{formatarReal(guardado)}</strong>
              </span>
              <span>
                Alvo inicial: <strong className="text-on-surface">{formatarReal(calculo.metaMinima)}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}