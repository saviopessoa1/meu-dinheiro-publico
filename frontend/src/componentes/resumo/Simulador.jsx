import { useState } from 'react';
import Icone from '../Icone';
import { formatarReal } from '../../utilitarios/formatadores';

const CAMPO_EDITAVEL =
  'w-full bg-[#EFF6FF] border border-[#93C5FD] focus:border-[#2563EB] focus:outline-none focus:ring-4 focus:ring-primary/20 rounded-lg px-space-md py-2.5 font-body-md text-body-md text-on-surface placeholder:text-outline transition-all';
const CAMPO_CALCULADO =
  'w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-space-md py-2.5 font-body-md text-body-md text-on-surface font-semibold cursor-default select-none focus:outline-none';

export default function Simulador() {
  // Campos que o usuário preenche
  const [renda, setRenda] = useState('1500');
  const [meta, setMeta] = useState('20');
  // 'ocioso' | 'salvando' | 'salvo'
  const [status, setStatus] = useState('ocioso');

  // Campos calculados (derivados, não precisam de estado próprio)
  const rendaNum = parseFloat(renda) || 0;
  const metaNum = parseFloat(meta) || 0;
  const reserva = (rendaNum * metaNum) / 100;
  const restante = Math.max(0, rendaNum - reserva);

  const limpar = () => {
    setRenda('');
    setMeta('20');
    document.getElementById('rendaInput')?.focus();
  };

  const salvar = (evento) => {
    evento.preventDefault();
    setStatus('salvando');
    // TODO: trocar o setTimeout por api.enviar('/api/lancamentos', { renda: rendaNum, meta: metaNum })
    setTimeout(() => {
      setStatus('salvo');
      setTimeout(() => setStatus('ocioso'), 1800);
    }, 600);
  };

  return (
    <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-sm border-b border-outline-variant/10">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-2">
            <Icone nome="calculate" className="text-primary text-[24px]" />
            Exemplo Prático: Simulador de Entrada e Economia
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
            Experimente alterar a renda ou a meta. Os campos calculados se adaptam em tempo real.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-surface-container rounded-full text-on-surface-variant font-label-sm text-label-sm self-start sm:self-auto">
          <Icone nome="auto_fix_high" className="text-[16px] text-primary" />
          Fórmulas automatizadas
        </div>
      </div>

      <form className="flex flex-col gap-space-lg" onSubmit={salvar}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg">
          {/* Editável: renda */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="font-label-lg text-label-lg text-on-surface flex items-center gap-1.5" htmlFor="rendaInput">
                Sua Bolsa de Estágio / Renda (R$)
                <span className="text-primary">*</span>
              </label>
              <span className="font-label-sm text-label-sm font-semibold text-primary">Você preenche</span>
            </div>
            <div className="relative">
              <input
                id="rendaInput"
                type="number"
                step="50"
                className={CAMPO_EDITAVEL}
                placeholder="Digite o valor (ex: R$ 1.500,00)"
                value={renda}
                onChange={(evento) => setRenda(evento.target.value)}
              />
              <Icone
                nome="edit_note"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3B82F6] text-[20px] pointer-events-none"
              />
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Insira o valor líquido estimado para o mês atual.
            </span>
          </div>

          {/* Editável: meta */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="font-label-lg text-label-lg text-on-surface flex items-center gap-1.5" htmlFor="metaInput">
                Meta de Economia Mensal (%)
                <span className="text-primary">*</span>
              </label>
              <span className="font-label-sm text-label-sm font-semibold text-primary">Você preenche</span>
            </div>
            <div className="relative">
              <input
                id="metaInput"
                type="number"
                min="0"
                max="100"
                className={CAMPO_EDITAVEL}
                placeholder="20%"
                value={meta}
                onChange={(evento) => setMeta(evento.target.value)}
              />
              <Icone
                nome="percent"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3B82F6] text-[20px] pointer-events-none"
              />
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Recomendamos entre 10% a 30% para iniciar sua reserva de emergência.
            </span>
          </div>

          {/* Calculado: reserva */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="font-label-lg text-label-lg text-on-surface-variant flex items-center gap-1" htmlFor="reservaCalculada">
                Valor a Guardar na Reserva
              </label>
              <span className="font-label-sm text-label-sm font-semibold text-on-surface-variant flex items-center gap-1">
                <Icone nome="lock" className="text-[14px]" />
                Automático
              </span>
            </div>
            <div className="relative">
              <input
                id="reservaCalculada"
                type="text"
                readOnly
                className={CAMPO_CALCULADO}
                title="Calculado automaticamente pelo Meu Dinheiro"
                value={formatarReal(reserva)}
              />
              <Icone
                nome="lock"
                title="Calculado automaticamente pelo Meu Dinheiro"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] text-[18px]"
              />
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
              <Icone nome="info" className="text-[14px] text-secondary" />
              Calculado automaticamente (Somente leitura).
            </span>
          </div>

          {/* Calculado: saldo restante */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="font-label-lg text-label-lg text-on-surface-variant flex items-center gap-1" htmlFor="saldoRestante">
                Saldo Restante para Despesas
              </label>
              <span className="font-label-sm text-label-sm font-semibold text-on-surface-variant flex items-center gap-1">
                <Icone nome="lock" className="text-[14px]" />
                Automático
              </span>
            </div>
            <div className="relative">
              <input
                id="saldoRestante"
                type="text"
                readOnly
                className={CAMPO_CALCULADO}
                title="Calculado automaticamente pelo Meu Dinheiro"
                value={formatarReal(restante)}
              />
              <Icone
                nome="lock"
                title="Calculado automaticamente pelo Meu Dinheiro"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] text-[18px]"
              />
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
              <Icone nome="lightbulb" className="text-[14px] text-primary" />
              Disponível para moradia, transporte e lazer.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-space-sm pt-space-sm border-t border-outline-variant/10">
          <button
            type="button"
            onClick={limpar}
            className="px-space-md py-2.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-label-lg text-label-lg transition-colors flex items-center gap-1.5"
          >
            <Icone nome="restart_alt" className="text-[18px]" />
            Limpar
          </button>
          <button
            type="submit"
            disabled={status !== 'ocioso'}
            className={`px-space-lg py-2.5 rounded-lg text-on-primary font-label-lg text-label-lg shadow-sm hover:shadow transition-all flex items-center gap-2 ${
              status === 'salvo' ? 'bg-secondary' : 'bg-primary-container hover:bg-primary'
            }`}
          >
            {status === 'salvando' && (
              <>
                <Icone nome="refresh" className="text-[18px] animate-spin" /> Salvando...
              </>
            )}
            {status === 'salvo' && (
              <>
                <Icone nome="done_all" className="text-[18px]" /> Salvo com Sucesso!
              </>
            )}
            {status === 'ocioso' && (
              <>
                <Icone nome="check_circle" className="text-[18px]" /> Salvar Lançamento
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
