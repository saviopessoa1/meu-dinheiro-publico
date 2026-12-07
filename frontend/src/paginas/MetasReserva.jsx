import { useEffect, useRef, useState } from 'react';
import CabecalhoMetas from '../componentes/metas/CabecalhoMetas';
import ReservaEmergencia from '../componentes/metas/ReservaEmergencia';
import TabelaMetas from '../componentes/metas/TabelaMetas';
import BalancoDasMetas from '../componentes/metas/BalancoDasMetas';
import ModalMeta from '../componentes/metas/ModalMeta';
import ModalAporte from '../componentes/metas/ModalAporte';
import {
  buscarMetas,
  buscarReserva,
  criarMeta,
  editarMeta,
  registrarAporteNaMeta,
  registrarAporteNaReserva,
  removerMeta,
  salvarReserva,
} from '../servicos/metasApi';
import { buscarResumo } from '../servicos/resumoApi';
import { converterTextoParaNumero, dataDeHoje, formatarNumeroParaCampo, mesAbreviadoDaData } from '../utilitarios/formatadores';
import { calcularMeta, calcularReserva, somarPorMes } from '../utilitarios/metasCalculos';
import { lerAporteMensal, salvarAporteMensal } from '../utilitarios/preferenciasMetas';

export default function MetasReserva({ periodo }) {
  const chavePeriodo = `${periodo.ano}-${String(periodo.numero).padStart(2, '0')}`;

  const [perfis, setPerfis] = useState([]);
  const [reservaSalva, setReservaSalva] = useState(null);
  const [guardadoReserva, setGuardadoReserva] = useState(0);
  const [metas, setMetas] = useState([]);
  const [sobraDoMes, setSobraDoMes] = useState(null);

  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  // Sobe 1 a cada alteração (ou clique em "Tentar de novo") para recarregar do servidor
  const [versao, setVersao] = useState(0);

  // Campos da reserva: custo e perfil vão para o servidor; o aporte mensal fica só neste navegador
  const [formulario, setFormulario] = useState({ custo: '', perfilId: '', aporteMensal: lerAporteMensal() });
  const formularioIniciado = useRef(false);
  const [salvandoReserva, setSalvandoReserva] = useState(false);
  const [mensagemReserva, setMensagemReserva] = useState('');
  const [erroReserva, setErroReserva] = useState('');

  const [modalMeta, setModalMeta] = useState(null); // null = fechado, {} = nova, meta = editar
  const [modalAporte, setModalAporte] = useState(null); // null = fechado, { meta } ou { meta: null } = reserva

  useEffect(() => {
    let cancelado = false;
    setCarregando(true);
    setErroCarga('');

    Promise.all([
      buscarReserva(),
      buscarMetas(),
      // Se o resumo falhar, a tela funciona sem a comparação com a sobra
      buscarResumo(chavePeriodo).catch(() => null),
    ])
      .then(([reserva, listaDeMetas, resumo]) => {
        if (cancelado) return;
        setPerfis(reserva.perfis);
        setReservaSalva(reserva.reserva);
        setGuardadoReserva(reserva.guardado);
        setMetas(listaDeMetas);
        setSobraDoMes(resumo ? resumo.entradas - resumo.saidas : null);

        // Preenche os campos só na primeira carga (não apaga o que o usuário está digitando)
        if (!formularioIniciado.current) {
          formularioIniciado.current = true;
          setFormulario((atual) => ({
            ...atual,
            custo: reserva.reserva ? formatarNumeroParaCampo(reserva.reserva.custoEssencial) : '',
            perfilId: reserva.reserva?.perfilId ?? reserva.perfis[0]?.id ?? '',
          }));
        }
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
  }, [chavePeriodo, versao]);

  const recarregar = () => setVersao((atual) => atual + 1);

  const mudarCampo = (campo, valor) => {
    setFormulario((atual) => ({ ...atual, [campo]: valor }));
    setMensagemReserva('');
    if (campo === 'aporteMensal') salvarAporteMensal(valor);
  };

  const perfilEscolhido = perfis.find((perfil) => perfil.id === Number(formulario.perfilId));
  const custoNumerico = converterTextoParaNumero(formulario.custo);
  const aporteMensalNumerico = converterTextoParaNumero(formulario.aporteMensal);

  const calculoReserva = calcularReserva({
    custoEssencial: custoNumerico,
    perfil: perfilEscolhido,
    guardado: guardadoReserva,
    aporteMensal: aporteMensalNumerico,
  });

  const parametrosAlterados = reservaSalva
    ? Number(formulario.perfilId) !== reservaSalva.perfilId || custoNumerico !== reservaSalva.custoEssencial
    : custoNumerico > 0;

  const salvarParametros = async () => {
    setSalvandoReserva(true);
    setErroReserva('');
    setMensagemReserva('');
    try {
      const salva = await salvarReserva({
        perfilId: Number(formulario.perfilId),
        custoEssencial: custoNumerico,
      });
      setReservaSalva(salva);
      setMensagemReserva('Parâmetros salvos.');
    } catch (erro) {
      setErroReserva(erro.message);
    } finally {
      setSalvandoReserva(false);
    }
  };

  const hoje = dataDeHoje();
  const metasCalculadas = metas.map((meta) => calcularMeta(meta, hoje));
  const metasAbertas = metasCalculadas.filter((meta) => !meta.concluida);

  const salvarMeta = async (dados) => {
    if (modalMeta?.id) await editarMeta(modalMeta.id, dados);
    else await criarMeta(dados);
    setModalMeta(null);
    recarregar();
  };

  const pedirRemocao = async (meta) => {
    const confirmou = window.confirm(
      `Remover a meta "${meta.nome}"? Os aportes já feitos continuam no histórico da tela Lançamentos.`
    );
    if (!confirmou) return;
    try {
      await removerMeta(meta.id);
      recarregar();
    } catch (erro) {
      window.alert(erro.message);
    }
  };

  const confirmarAporte = async (dados) => {
    if (modalAporte.meta) await registrarAporteNaMeta(modalAporte.meta.id, dados);
    else await registrarAporteNaReserva(dados);
    setModalAporte(null);
    recarregar();
  };

  if (!perfis.length && carregando) {
    return <p className="py-12 text-center font-body-md text-body-md text-on-surface-variant">Carregando metas e reserva...</p>;
  }

  if (erroCarga && !perfis.length) {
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

  return (
    <div className="flex flex-col w-full gap-space-lg pb-12">
      <CabecalhoMetas />

      <ReservaEmergencia
        perfis={perfis}
        formulario={{ ...formulario, aporteMensalNumero: aporteMensalNumerico }}
        perfilEscolhido={perfilEscolhido}
        guardado={guardadoReserva}
        calculo={calculoReserva}
        alterado={parametrosAlterados}
        salvando={salvandoReserva}
        mensagem={mensagemReserva}
        erro={erroReserva}
        onMudar={mudarCampo}
        onSalvar={salvarParametros}
        onAporte={() => setModalAporte({ meta: null })}
      />

      <TabelaMetas
        metas={metasCalculadas}
        onNova={() => setModalMeta({})}
        onEditar={setModalMeta}
        onRemover={pedirRemocao}
        onAporte={(meta) => setModalAporte({ meta })}
      />

      <BalancoDasMetas
        metasAbertas={metasAbertas}
        totalPorMes={somarPorMes(metasAbertas)}
        sobra={sobraDoMes}
        rotuloMes={mesAbreviadoDaData(`${chavePeriodo}-01`)}
      />

      {modalMeta && (
        <ModalMeta
          meta={modalMeta.id ? modalMeta : null}
          onSalvar={salvarMeta}
          onFechar={() => setModalMeta(null)}
        />
      )}

      {modalAporte && (
        <ModalAporte
          titulo={modalAporte.meta ? `Aporte na meta ${modalAporte.meta.nome}` : 'Aporte na reserva de emergência'}
          onConfirmar={confirmarAporte}
          onFechar={() => setModalAporte(null)}
        />
      )}
    </div>
  );
}