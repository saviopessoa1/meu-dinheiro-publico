import { useState } from 'react';
import Modal from './Modal';
import { converterTextoParaNumero, dataDeHoje } from '../../utilitarios/formatadores';
import { gerarChaveRequisicao } from '../../utilitarios/chaveRequisicao';

const CAMPO_AZUL =
  'w-full h-11 px-3 bg-surface-variant/40 hover:bg-surface-variant/60 focus:bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-lg outline-none ring-2 ring-primary/40 focus:ring-primary transition-all';

export default function ModalAporte({ titulo, onConfirmar, onFechar }) {
  const [valor, setValor] = useState('');
  const [data, setData] = useState(dataDeHoje());
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  // A mesma chave em uma nova tentativa evita registrar o aporte duas vezes
  const [chaveRequisicao] = useState(gerarChaveRequisicao);

  const enviar = async (evento) => {
    evento.preventDefault();
    const valorNumerico = converterTextoParaNumero(valor);

    if (valorNumerico <= 0) return setErro('Informe um valor maior que zero.');
    if (!data) return setErro('Informe a data.');

    setErro('');
    setEnviando(true);
    try {
      await onConfirmar({ chaveRequisicao, data, valor: valorNumerico, descricao: descricao.trim() });
    } catch (erroServidor) {
      setErro(erroServidor.message);
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={titulo}
      subtitulo="O aporte entra na tela Lançamentos como saída da categoria Reserva e metas."
      onFechar={onFechar}
    >
      <form className="flex flex-col gap-space-md" onSubmit={enviar} noValidate>
        <div className="grid grid-cols-2 gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoValorAporte">
              Valor (R$)
            </label>
            <input
              id="campoValorAporte"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,00"
              value={valor}
              onChange={(evento) => setValor(evento.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoDataAporte">
              Data
            </label>
            <input
              id="campoDataAporte"
              type="date"
              className={CAMPO_AZUL}
              value={data}
              onChange={(evento) => setData(evento.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="font-label-lg text-label-lg text-primary" htmlFor="campoDescricaoAporte">
            Descrição (opcional)
          </label>
          <input
            id="campoDescricaoAporte"
            type="text"
            className={CAMPO_AZUL}
            placeholder="Se ficar vazio, usamos um texto padrão"
            value={descricao}
            onChange={(evento) => setDescricao(evento.target.value)}
          />
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Já guardava dinheiro antes de usar o app? Registre o aporte com a data de quando começou.
        </p>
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
            {enviando ? 'Salvando...' : 'Registrar aporte'}
          </button>
        </div>
      </form>
    </Modal>
  );
}