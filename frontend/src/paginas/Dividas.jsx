import { useEffect, useState } from 'react';
import CabecalhoDividas from '../componentes/dividas/CabecalhoDividas';
import CartoesDeEstrategia from '../componentes/dividas/CartoesDeEstrategia';
import TabelaDividas from '../componentes/dividas/TabelaDividas';
import DicaDividas from '../componentes/dividas/DicaDividas';
import ModalDivida from '../componentes/dividas/ModalDivida';
import ModalPagamento from '../componentes/dividas/ModalPagamento';
import Icone from '../componentes/Icone';
import {
  buscarDividas,
  criarDivida,
  editarDivida,
  registrarPagamento,
  removerDivida,
} from '../servicos/dividasApi';
import { calcularTotais, classificarDividas, ordenarPorEstrategia } from '../utilitarios/dividasCalculos';

export default function Dividas() {
  const [dividas, setDividas] = useState([]);
  const [estrategia, setEstrategia] = useState('avalanche'); // 'avalanche' ou 'bolaDeNeve'
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  // Sobe 1 a cada alteração (ou clique em "Tentar de novo") para recarregar do servidor
  const [versao, setVersao] = useState(0);
  const [modalDivida, setModalDivida] = useState(null); // null = fechado, {} = nova, divida = editar
  const [modalPagamento, setModalPagamento] = useState(null); // null = fechado, divida = pagar
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let cancelado = false;
    setCarregando(true);
    setErroCarga('');

    buscarDividas()
      .then((lista) => {
        if (!cancelado) setDividas(lista);
      })
      .catch((erro) => {
        if (!cancelado) setErroCarga(erro.message);
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [versao]);

  const recarregar = () => setVersao((atual) => atual + 1);

  const mostrarAviso = (texto) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 6000);
  };

  const salvarDivida = async (dados) => {
    if (modalDivida?.id) await editarDivida(modalDivida.id, dados);
    else await criarDivida(dados);
    setModalDivida(null);
    recarregar();
  };

  const pedirRemocao = async (divida) => {
    const confirmou = window.confirm(
      `Remover "${divida.credor}" da lista? Ela será marcada como renegociada/encerrada e o histórico de pagamentos continua na tela Lançamentos.`
    );
    if (!confirmou) return;
    try {
      await removerDivida(divida.id);
      recarregar();
    } catch (erro) {
      window.alert(erro.message);
    }
  };

  const confirmarPagamento = async (dados) => {
    const divida = modalPagamento;
    const resposta = await registrarPagamento(divida.id, dados);
    setModalPagamento(null);
    recarregar();
    if (resposta.quitada) mostrarAviso(`Parabéns! A dívida "${divida.credor}" foi quitada.`);
  };

  if (!dividas.length && carregando) {
    return <p className="py-12 text-center font-body-md text-body-md text-on-surface-variant">Carregando dívidas...</p>;
  }

  if (erroCarga && !dividas.length) {
    return (
      <div className="py-12 flex flex-col items-center gap-space-sm text-center">
        <p className="font-body-md text-body-md text-error">{erroCarga}</p>
        <button
          type="button"
          onClick={recarregar}
          className="px-space-md py-2 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  const classificadas = classificarDividas(dividas);
  const listaOrdenada = ordenarPorEstrategia(classificadas, estrategia);

  return (
    <div className="flex flex-col w-full pb-12 gap-space-lg">
      <CabecalhoDividas />

      <CartoesDeEstrategia estrategia={estrategia} />

      {aviso && (
        <div className="bg-secondary-container/30 border border-secondary/30 rounded-xl p-space-md flex items-center gap-space-sm text-on-secondary-container">
          <Icone nome="celebration" className="text-[22px]" />
          <p className="font-label-lg text-label-lg">{aviso}</p>
        </div>
      )}

      <TabelaDividas
        dividas={listaOrdenada}
        totais={calcularTotais(dividas)}
        estrategia={estrategia}
        onMudarEstrategia={setEstrategia}
        onNova={() => setModalDivida({})}
        onEditar={setModalDivida}
        onRemover={pedirRemocao}
        onPagar={setModalPagamento}
      />

      <DicaDividas />

      {modalDivida && (
        <ModalDivida
          divida={modalDivida.id ? modalDivida : null}
          onSalvar={salvarDivida}
          onFechar={() => setModalDivida(null)}
        />
      )}

      {modalPagamento && (
        <ModalPagamento
          divida={modalPagamento}
          onConfirmar={confirmarPagamento}
          onFechar={() => setModalPagamento(null)}
        />
      )}
    </div>
  );
}