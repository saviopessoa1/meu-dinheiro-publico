import '../estilos-fontes-lancamentos.css';
import { useEffect, useState } from 'react';
import CabecalhoLancamentos from '../componentes/lancamentos/CabecalhoLancamentos';
import FormularioLancamento from '../componentes/lancamentos/FormularioLancamento';
import FiltrosLancamentos from '../componentes/lancamentos/FiltrosLancamentos';
import ResumoDoPeriodo from '../componentes/lancamentos/ResumoDoPeriodo';
import TabelaLancamentos from '../componentes/lancamentos/TabelaLancamentos';
import EstadoVazio from '../componentes/lancamentos/EstadoVazio';
import Paginacao from '../componentes/lancamentos/Paginacao';
import ModalPagamentoLancamento from '../componentes/lancamentos/ModalPagamentoLancamento';
import { buscarLancamentoParaEdicao, buscarLancamentos, buscarPeriodos, enviarLancamento, alterarLancamento, excluirLancamento, registrarPagamentoLancamento } from '../servicos/lancamentosApi';
import { montarOpcoesMes, rotuloDoPeriodo, somarPorTipo } from '../utilitarios/periodos';

const TAMANHO_PAGINA = 15;

export default function Lancamentos({ periodo }) {
  const chavePeriodo = `${periodo.ano}-${String(periodo.numero).padStart(2, '0')}`;

  const [lancamentos, setLancamentos] = useState([]);
  const [mesesComDados, setMesesComDados] = useState([]);
  const [filtros, setFiltros] = useState({ mes: chavePeriodo, tipo: 'todos', categoria: 'todas' });
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [lancamentoParaPagar, setLancamentoParaPagar] = useState(null);
  const [lancamentoEdicao, setLancamentoEdicao] = useState(null);
  const [carregandoEdicaoId, setCarregandoEdicaoId] = useState(null);
  const [erroAcao, setErroAcao] = useState('');
  // Sobe 1 a cada lançamento salvo (ou clique em "Tentar de novo") para recarregar do servidor
  const [versao, setVersao] = useState(0);

  // Busca os lançamentos do mês (ou ano) escolhido
  useEffect(() => {
    let cancelado = false;
    buscarLancamentos(filtros.mes)
      .then((dados) => {
        if (!cancelado) setLancamentos(dados);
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
  }, [filtros.mes, versao]);

  // Busca quais meses têm lançamentos (para montar o filtro de mês)
  useEffect(() => {
    buscarPeriodos()
      .then(setMesesComDados)
      .catch(() => setMesesComDados([]));
  }, [versao]);

  const recarregarDados = () => {
    setCarregando(true);
    setErroCarga('');
    setVersao((atual) => atual + 1);
  };

  const mudarFiltro = (campo, valor) => {
    if (campo === 'mes' && valor !== filtros.mes) { setCarregando(true); setErroCarga(''); }
    setFiltros((anteriores) => ({ ...anteriores, [campo]: valor }));
    setPagina(1);
  };

  // Se o servidor recusar, o erro sobe e o formulário mostra a mensagem
  const salvarLancamento = async (dados) => {
    if (lancamentoEdicao) {
      await alterarLancamento(lancamentoEdicao.lancamento.id, dados);
      setLancamentoEdicao(null);
    } else {
      await enviarLancamento(dados);
    }
    recarregarDados();
    return true;
  };

  const iniciarEdicao = async (lancamento) => {
    setErroAcao('');
    setCarregandoEdicaoId(lancamento.id);
    try {
      const dados = await buscarLancamentoParaEdicao(lancamento.id);
      setLancamentoEdicao(dados);
      document.getElementById('bloco-cadastro')?.scrollIntoView({ behavior: 'smooth' });
    } catch (erro) {
      setErroAcao(erro.message);
    } finally {
      setCarregandoEdicaoId(null);
    }
  };

  const cancelarEdicao = () => {
    setLancamentoEdicao(null);
    setErroAcao('');
  };

  const removerLancamento = async (lancamento) => {
    const confirmar = window.confirm(
      `Deseja realmente excluir o lançamento "${lancamento.descricao}"? Esta ação não poderá ser desfeita.`
    );
    if (!confirmar) return;

    setErroAcao('');
    try {
      await excluirLancamento(lancamento.id);
      if (lancamentoEdicao?.lancamento?.id === lancamento.id) setLancamentoEdicao(null);
      recarregarDados();
    } catch (erro) {
      setErroAcao(erro.message);
    }
  };

  const confirmarPagamento = async (dados) => {
    await registrarPagamentoLancamento(lancamentoParaPagar.id, dados);
    setLancamentoParaPagar(null);
    recarregarDados();
  };

  const irParaFormulario = () => {
    document.getElementById('bloco-cadastro')?.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('campoDescricao')?.focus({ preventScroll: true });
  };

  // Os totais consideram o período inteiro; a tabela também aplica tipo e categoria
  const entradas = somarPorTipo(lancamentos, 'Entrada');
  const saidas = somarPorTipo(lancamentos, 'Saida');

  const filtrados = lancamentos
    .filter((l) => filtros.tipo === 'todos' || l.tipo === filtros.tipo)
    .filter((l) => filtros.categoria === 'todas' || l.categoria === filtros.categoria);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / TAMANHO_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * TAMANHO_PAGINA;
  const daPagina = filtrados.slice(inicio, inicio + TAMANHO_PAGINA);

  const ehAnoCompleto = filtros.mes.startsWith('ano-');

  const renderizarLista = () => {
    if (carregando) {
      return <p className="py-12 text-center font-body-md text-body-md text-[#59667a]">Carregando lançamentos...</p>;
    }
    if (erroCarga) {
      return (
        <div className="py-12 flex flex-col items-center gap-space-sm text-center">
          <p className="font-body-md text-body-md text-[#991b1b]">{erroCarga}</p>
          <button
            type="button"
            onClick={recarregarDados}
            className="px-space-md py-2 rounded-lg bg-[#0b1c30] text-white font-label-lg text-label-lg"
          >
            Tentar de novo
          </button>
        </div>
      );
    }
    if (filtrados.length === 0) {
      return <EstadoVazio onCriar={irParaFormulario} />;
    }
    return (
      <>
        <TabelaLancamentos lancamentos={daPagina} onPagar={setLancamentoParaPagar} onEditar={iniciarEdicao} onExcluir={removerLancamento} carregandoEdicaoId={carregandoEdicaoId} />
        <Paginacao
          pagina={paginaAtual}
          totalPaginas={totalPaginas}
          primeiro={inicio + 1}
          ultimo={inicio + daPagina.length}
          total={filtrados.length}
          onMudarPagina={setPagina}
        />
      </>
    );
  };

  return (
    <div className="pagina-lancamentos flex w-full flex-col gap-6 pb-12">
      <CabecalhoLancamentos rotuloPeriodo={rotuloDoPeriodo(filtros.mes)} onNovo={irParaFormulario} onAtualizar={recarregarDados} carregando={carregando} />
      <ResumoDoPeriodo entradas={entradas} saidas={saidas} rotuloSaldo={ehAnoCompleto ? "Saldo do ano" : "Saldo do mês"} lancamentos={lancamentos} />

      <FormularioLancamento
        key={lancamentoEdicao?.lancamento?.id ?? 'novo'}
        onSalvar={salvarLancamento}
        lancamentoEdicao={lancamentoEdicao}
        onCancelarEdicao={cancelarEdicao}
      />
      {erroAcao && (
        <div className="border border-black bg-white px-4 py-3 text-sm text-[#991b1b]">
          {erroAcao}
        </div>
      )}
      {lancamentoParaPagar && (
        <ModalPagamentoLancamento
          lancamento={lancamentoParaPagar}
          onConfirmar={confirmarPagamento}
          onFechar={() => setLancamentoParaPagar(null)}
        />
      )}

      <section className="min-w-0 lc-painel" aria-label="Histórico de lançamentos">
        <header className="border-b-2 border-black px-4 py-3"><p className="lc-nota">// Movimentações</p><h2 className="font-heading text-xl font-bold uppercase">Histórico de lançamentos</h2></header>
        <FiltrosLancamentos filtros={filtros} opcoesMes={montarOpcoesMes(mesesComDados, chavePeriodo)} onMudarFiltro={mudarFiltro} onAplicar={recarregarDados} exibindo={filtrados.length ? `${inicio + 1}–${inicio + daPagina.length}` : '0'} total={filtrados.length} />
        {renderizarLista()}
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-black pt-3 lc-nota"><strong className="text-black">Meu Dinheiro // Livro de lançamentos</strong><span>Controle financeiro · Regra 50/30/20</span></footer>
    </div>
  );
}
