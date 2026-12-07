import { useState } from 'react';
import Modal from './Modal';
import { converterTextoParaNumero, formatarNumeroParaCampo } from '../../utilitarios/formatadores';

const CAMPO_AZUL =
  'w-full h-11 px-3 bg-surface-variant/40 hover:bg-surface-variant/60 focus:bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-lg outline-none ring-2 ring-primary/40 focus:ring-primary transition-all';

// meta = null cria uma meta nova; com meta, edita a meta existente
export default function ModalMeta({ meta, onSalvar, onFechar }) {
  const [nome, setNome] = useState(meta?.nome ?? '');
  const [valorAlvo, setValorAlvo] = useState(meta ? formatarNumeroParaCampo(meta.valorAlvo) : '');
  const [prazoMeses, setPrazoMeses] = useState(meta ? String(meta.prazoMeses) : '12');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    const valorNumerico = converterTextoParaNumero(valorAlvo);
    const prazo = Number(prazoMeses);

    if (!nome.trim()) return setErro('Informe o nome da meta.');
    if (valorNumerico <= 0) return setErro('Informe um valor total maior que zero.');
    if (!Number.isInteger(prazo) || prazo < 1) return setErro('O prazo deve ser de pelo menos 1 mês.');

    setErro('');
    setEnviando(true);
    try {
      await onSalvar({ nome: nome.trim(), valorAlvo: valorNumerico, prazoMeses: prazo });
    } catch (erroServidor) {
      setErro(erroServidor.message);
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={meta ? 'Editar meta' : 'Nova meta'}
      subtitulo="Regra prática: valor total ÷ meses = quanto guardar por mês."
      onFechar={onFechar}
    >
      <form className="flex flex-col gap-space-md" onSubmit={enviar} noValidate>
        <div className="flex flex-col gap-1.5">
          <label className="font-label-lg text-label-lg text-primary" htmlFor="campoNomeMeta">
            Nome da meta
          </label>
          <input
            id="campoNomeMeta"
            type="text"
            className={CAMPO_AZUL}
            placeholder="Ex: Viagem"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoValorMeta">
              Valor total (R$)
            </label>
            <input
              id="campoValorMeta"
              type="text"
              inputMode="decimal"
              className={CAMPO_AZUL}
              placeholder="0,00"
              value={valorAlvo}
              onChange={(evento) => setValorAlvo(evento.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-label-lg text-label-lg text-primary" htmlFor="campoPrazoMeta">
              Prazo (meses)
            </label>
            <input
              id="campoPrazoMeta"
              type="number"
              min="1"
              className={CAMPO_AZUL}
              value={prazoMeses}
              onChange={(evento) => setPrazoMeses(evento.target.value)}
            />
          </div>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          O prazo conta a partir de hoje. O valor já guardado vem dos aportes registrados na meta.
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
            {enviando ? 'Salvando...' : 'Salvar meta'}
          </button>
        </div>
      </form>
    </Modal>
  );
}