import { useEffect, useState } from 'react';
import Icone from '../Icone';
import Modal from '../metas/Modal';
import { converterTextoParaNumero, dataDeHoje, formatarReal } from '../../utilitarios/formatadores';
import { gerarChaveRequisicao } from '../../utilitarios/chaveRequisicao';
import { buscarFinanceiro } from '../../servicos/financeiroApi';

const CAMPO = 'lc-campo';
const MEIOS = [
  ['Pix', 'Pix'], ['Dinheiro', 'Dinheiro'], ['Cartao_Debito', 'Cartão de débito'],
  ['Transferencia', 'Transferência'], ['Boleto', 'Boleto'],
];

export default function ModalPagamentoLancamento({ lancamento, onConfirmar, onFechar }) {
  const pendente = Number(lancamento.valorPendente ?? lancamento.valor);
  const [valor, setValor] = useState(pendente.toFixed(2).replace('.', ','));
  const [dataPagamento, setDataPagamento] = useState(dataDeHoje());
  const [meioPagamento, setMeioPagamento] = useState('Pix');
  const [contas, setContas] = useState([]);
  const [contaId, setContaId] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [chaveRequisicao] = useState(gerarChaveRequisicao);

  useEffect(() => {
    buscarFinanceiro().then((dados) => setContas(dados.contas || [])).catch(() => setContas([]));
  }, []);

  const enviar = async (evento) => {
    evento.preventDefault();
    const valorNumerico = converterTextoParaNumero(valor);
    if (valorNumerico <= 0) return setErro('Informe um valor maior que zero.');
    if (valorNumerico > pendente + 0.000001) return setErro(`O valor não pode ultrapassar ${formatarReal(pendente)}.`);
    if (!dataPagamento) return setErro('Informe a data do pagamento.');
    if (!contaId) return setErro('Selecione a conta bancária de onde sairá o dinheiro.');

    setErro('');
    setEnviando(true);
    try {
      await onConfirmar({ valor: valorNumerico, dataPagamento, meioPagamento, contaId: Number(contaId), chaveRequisicao });
    } catch (erroServidor) {
      setErro(erroServidor.message);
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={`Registrar pagamento`}
      subtitulo={`${lancamento.descricao} · Valor pendente: ${formatarReal(pendente)}`}
      onFechar={onFechar}
    >
      <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-[#59667a]" htmlFor="valorPagamentoLancamento">Valor pago (R$)</label>
          <input id="valorPagamentoLancamento" className={CAMPO} inputMode="decimal" value={valor} onChange={(evento) => setValor(evento.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#59667a]" htmlFor="dataPagamentoLancamento">Data do pagamento</label>
            <input id="dataPagamentoLancamento" type="date" className={CAMPO} value={dataPagamento} onChange={(evento) => setDataPagamento(evento.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#59667a]" htmlFor="meioPagamentoLancamento">Meio de pagamento</label>
            <select id="meioPagamentoLancamento" className={CAMPO} value={meioPagamento} onChange={(evento) => setMeioPagamento(evento.target.value)}>
              {MEIOS.map(([valorMeio, rotulo]) => <option key={valorMeio} value={valorMeio}>{rotulo}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-[#59667a]" htmlFor="contaPagamentoLancamento">Conta bancária</label>
          <select id="contaPagamentoLancamento" className={CAMPO} value={contaId} onChange={(evento) => setContaId(evento.target.value)}>
            <option value="">Selecione a conta</option>
            {contas.map((conta) => <option key={conta.id} value={conta.id}>{conta.nome} — {conta.instituicao || 'Conta'}</option>)}
          </select>
          {!contas.length && <span className="text-xs text-[#991b1b]">Cadastre uma conta na tela Contas e cartões antes de registrar o pagamento.</span>}
        </div>
        <p className="font-body-sm text-body-sm text-[#59667a]">Você pode pagar uma parte agora e registrar o restante depois. O valor será debitado da conta selecionada.</p>
        {erro && <p className="font-label-md text-label-md text-[#991b1b]">{erro}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onFechar} className="lc-botao h-10">Cancelar</button>
          <button type="submit" disabled={enviando || !contas.length} className="lc-botao-preto h-10">
            <Icone nome="payments" className="text-[18px]" />{enviando ? 'Salvando...' : 'Confirmar pagamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
