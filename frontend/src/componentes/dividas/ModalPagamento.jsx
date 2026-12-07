import { useState } from 'react';
import Modal from '../metas/Modal';
import { converterTextoParaNumero, dataDeHoje, formatarReal } from '../../utilitarios/formatadores';
import { gerarChaveRequisicao } from '../../utilitarios/chaveRequisicao';

const CAMPO_AZUL =
  'w-full h-11 px-3 bg-surface-variant/40 hover:bg-surface-variant/60 focus:bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-lg outline-none ring-2 ring-primary/40 focus:ring-primary transition-all';

export default function ModalPagamento({ divida, onConfirmar, onFechar }) {
  const [valorTotal, setValorTotal] = useState('');
  const [valorJuros, setValorJuros] = useState('');
  const [data, setData] = useState(dataDeHoje());
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  // A mesma chave em uma nova tentativa evita registrar o pagamento duas vezes
  const [chaveRequisicao] = useState(gerarChaveRequisicao);

  const enviar = async (evento) => {
    evento.preventDefault();
    const total = converterTextoParaNumero(valorTotal);
    const juros = converterTextoParaNumero(valorJuros);

    if (total <= 0) return setErro('Informe o valor pago.');
    if (juros > total) return setErro('A parte de juros não pode ser maior que o valor pago.');
    if (total > divida.saldoAtual) {
      return setErro(`O pagamento não pode ser maior que o saldo atual (${formatarReal(divida.saldoAtual)}).`);
    }
    if (!data) return setErro('Informe a data.');

    setErro('');
    setEnviando(true);
    try {
      await onConfirmar({
        chaveRequisicao,
        data,
        valorTotal: total,
        valorJuros: juros,
        descricao: descricao.trim(),
      });
    } catch (erroServidor) {
      setErro(erroServidor.message);
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={`Pagamento: ${divida.credor}`}
      subtitulo={`Saldo atual: ${formatarReal(divida.saldoAtual)}. O pagamento também aparece na tela Lançamentos.`}
      onFechar={onFechar}
    >
      <form className="flex flex-col gap-space-md" onSubmit={enviar} noValidate>
        <div className="grid grid-cols-2 gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoValorPago">
              Valor pago (R$)
            </label>
            <input
              id="campoValorPago"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,00"
              value={valorTotal}
              onChange={(evento) => setValorTotal(evento.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoValorJuros">
              Parte de juros (R$)
            </label>
            <input
              id="campoValorJuros"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,00"
              value={valorJuros}
              onChange={(evento) => setValorJuros(evento.target.value)}
            />
          </div>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Se o extrato mostrar quanto do valor foi juros, informe ali. Se não souber, deixe em branco: o valor todo
          abate o saldo.
        </p>
        <div className="grid grid-cols-2 gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoDataPagamento">
              Data
            </label>
            <input
              id="campoDataPagamento"
              type="date"
              className={CAMPO_AZUL}
              value={data}
              onChange={(evento) => setData(evento.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoDescricaoPagamento">
              Descrição (opcional)
            </label>
            <input
              id="campoDescricaoPagamento"
              type="text"
              className={CAMPO_AZUL}
              placeholder="Texto padrão se vazio"
              value={descricao}
              onChange={(evento) => setDescricao(evento.target.value)}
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
            {enviando ? 'Salvando...' : 'Registrar pagamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}