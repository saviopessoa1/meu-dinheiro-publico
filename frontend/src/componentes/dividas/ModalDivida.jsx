import { useState } from 'react';
import Modal from '../metas/Modal';
import { converterTextoParaNumero, formatarNumeroParaCampo, formatarReal } from '../../utilitarios/formatadores';

const CAMPO_AZUL =
  'w-full h-11 px-3 bg-surface-variant/40 hover:bg-surface-variant/60 focus:bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-lg outline-none ring-2 ring-primary/40 focus:ring-primary transition-all';

// divida = null cria uma dívida nova; com divida, edita (o saldo só diminui com pagamentos)
export default function ModalDivida({ divida, onSalvar, onFechar }) {
  const [credor, setCredor] = useState(divida?.credor ?? '');
  const [saldo, setSaldo] = useState('');
  const [taxa, setTaxa] = useState(divida ? formatarNumeroParaCampo(divida.taxaPercentual) : '');
  const [parcela, setParcela] = useState(divida ? formatarNumeroParaCampo(divida.parcelaMinima) : '');
  const [dia, setDia] = useState(divida ? String(divida.diaVencimento) : '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    const saldoNumerico = converterTextoParaNumero(saldo);
    const diaNumerico = Number(dia);

    if (!credor.trim()) return setErro('Informe o nome da dívida ou do credor.');
    if (!divida && saldoNumerico <= 0) return setErro('Informe um saldo devedor maior que zero.');
    if (taxa.trim() === '') return setErro('Informe a taxa de juros ao mês (use 0 se não houver).');
    if (!Number.isInteger(diaNumerico) || diaNumerico < 1 || diaNumerico > 31) {
      return setErro('O dia de vencimento deve ser de 1 a 31.');
    }

    setErro('');
    setEnviando(true);
    try {
      await onSalvar({
        credor: credor.trim(),
        saldo: saldoNumerico,
        taxaPercentual: converterTextoParaNumero(taxa),
        parcelaMinima: converterTextoParaNumero(parcela),
        diaVencimento: diaNumerico,
      });
    } catch (erroServidor) {
      setErro(erroServidor.message);
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={divida ? 'Editar dívida' : 'Nova dívida'}
      subtitulo="Confira a taxa de juros exata no extrato ou contrato."
      onFechar={onFechar}
    >
      <form className="flex flex-col gap-space-md" onSubmit={enviar} noValidate>
        <div className="flex flex-col gap-1.5">
          <label className="font-label-lg text-label-lg text-primary" htmlFor="campoCredor">
            Dívida / Credor
          </label>
          <input
            id="campoCredor"
            type="text"
            className={CAMPO_AZUL}
            placeholder="Ex: Cartão de crédito (rotativo)"
            value={credor}
            onChange={(evento) => setCredor(evento.target.value)}
          />
        </div>

        {divida ? (
          <div className="bg-surface-container-low rounded-lg p-space-sm">
            <p className="font-label-md text-label-md text-on-surface-variant">Saldo devedor atual (automático)</p>
            <p className="font-headline-sm text-headline-sm text-on-surface font-bold">{formatarReal(divida.saldoAtual)}</p>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              O saldo diminui quando você registra um pagamento (ícone de pagamento na linha).
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoSaldo">
              Saldo devedor (R$)
            </label>
            <input
              id="campoSaldo"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,00"
              value={saldo}
              onChange={(evento) => setSaldo(evento.target.value)}
            />
          </div>
        )}

        <div className="grid grid-cols-3 gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoTaxa">
              Juros (% ao mês)
            </label>
            <input
              id="campoTaxa"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,0"
              value={taxa}
              onChange={(evento) => setTaxa(evento.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoParcela">
              Parcela mínima
            </label>
            <input
              id="campoParcela"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,00"
              value={parcela}
              onChange={(evento) => setParcela(evento.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoDia">
              Vence no dia
            </label>
            <input
              id="campoDia"
              type="number"
              min="1"
              max="31"
              className={CAMPO_AZUL}
              placeholder="10"
              value={dia}
              onChange={(evento) => setDia(evento.target.value)}
            />
          </div>
        </div>

        {erro && <p className="font-label-md text-label-md text-error">{erro}</p>}
        <div className="flex justify-end gap-space-sm">
          <button
            type="button"
            onClick={onFechar}
            className="px-space-md py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-label-lg text-label-lg"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={enviando}
            className="disabled:opacity-60 px-space-lg py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg"
          >
            {enviando ? 'Salvando...' : 'Salvar dívida'}
          </button>
        </div>
      </form>
    </Modal>
  );
}