import '../estilos-resumo.css';
import { useEffect, useState } from 'react';
import CabecalhoResumo from '../componentes/resumo/CabecalhoResumo';
import CartoesDoMes from '../componentes/resumo/CartoesDoMes';
import FaixaDeStatus from '../componentes/resumo/FaixaDeStatus';
import GastoPorCategoria from '../componentes/resumo/GastoPorCategoria';
import RegraCinquentaTrintaVinte from '../componentes/resumo/RegraCinquentaTrintaVinte';
import Icone from '../componentes/Icone';
import { buscarResumo } from '../servicos/resumoApi';
import { mesAbreviadoDaData } from '../utilitarios/formatadores';
import { montarMesesDoSeletor } from '../utilitarios/periodos';
import { lerPreferencias, salvarPreferencias } from '../utilitarios/preferenciasResumo';
import {
  calcularPercentual,
  descobrirStatus,
  montarBarraIdeal,
  montarBarraReal,
  montarLinhasDaRegra,
  somarPorGrupo,
} from '../utilitarios/resumoCalculos';

export default function Resumo({ periodo }) {
  const chavePeriodo = `${periodo.ano}-${String(periodo.numero).padStart(2, '0')}`;

  const [mes, setMes] = useState(chavePeriodo);
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [tentativa, setTentativa] = useState(0);
  // Percentuais ideais e grupos escolhidos pelo usuário (guardados só neste navegador)
  const [preferencias, setPreferencias] = useState(lerPreferencias);

  useEffect(() => {
    let cancelado = false;
    setCarregando(true);
    setErroCarga('');

    buscarResumo(mes)
      .then((resultado) => {
        if (!cancelado) setDados(resultado);
      })
      .catch((erro) => {
        if (!cancelado) {
          setDados(null);
          setErroCarga(erro.message);
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [mes, tentativa]);

  const atualizarPreferencias = (novas) => {
    setPreferencias(novas);
    salvarPreferencias(novas);
  };

  const mudarIdeal = (grupo, texto) => {
    const numero = Math.min(100, Math.max(0, Number(texto) || 0));
    atualizarPreferencias({ ...preferencias, ideal: { ...preferencias.ideal, [grupo]: numero } });
  };

  const mudarGrupo = (categoria, grupo) => {
    atualizarPreferencias({ ...preferencias, grupos: { ...preferencias.grupos, [categoria]: grupo } });
  };

  const renderizarConteudo = () => {
    if (!dados) {
      if (carregando) {
        return <p className="py-12 text-center font-body-md text-body-md text-on-surface-variant">Carregando resumo...</p>;
      }
      return (
        <div className="py-12 flex flex-col items-center gap-space-sm text-center">
          <p className="font-body-md text-body-md text-error">{erroCarga}</p>
          <button
            type="button"
            onClick={() => setTentativa((atual) => atual + 1)}
            className="px-space-md py-2 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg"
          >
            Tentar de novo
          </button>
        </div>
      );
    }

    const { entradas, saidas, saldoContas = 0, creditoComprometido = 0, saldoDisponivel = saldoContas - creditoComprometido } = dados;
    const sobra = entradas - saidas;
    const categorias = dados.categorias.map((categoria) => ({
      ...categoria,
      grupoEfetivo: preferencias.grupos[categoria.categoria] ?? categoria.grupo,
    }));

    const realPorGrupo = somarPorGrupo(categorias);
    const linhas = montarLinhasDaRegra(entradas, realPorGrupo, preferencias.ideal);
    const somaIdeal = Object.values(preferencias.ideal).reduce((total, valor) => total + valor, 0);

    return (
      <div className={`flex flex-col gap-7 transition-opacity ${carregando ? 'opacity-60' : ''}`}>
        <CartoesDoMes
          entradas={entradas}
          saidas={saidas}
          categoriasComGasto={categorias.filter((categoria) => categoria.total > 0).length}
          percentualSobra={calcularPercentual(sobra, entradas)}
          saldoContas={saldoContas}
          creditoComprometido={creditoComprometido}
          saldoDisponivel={saldoDisponivel}
        />
        <FaixaDeStatus status={descobrirStatus(entradas, saidas)} sobra={sobra} />
        <GastoPorCategoria
          categorias={categorias}
          renda={entradas}
          totalSaidas={saidas}
          onMudarGrupo={mudarGrupo}
        />
        <RegraCinquentaTrintaVinte
          rotuloMes={mesAbreviadoDaData(`${mes}-01`)}
          renda={entradas}
          linhas={linhas}
          barraIdeal={montarBarraIdeal(preferencias.ideal)}
          barraReal={montarBarraReal(entradas, realPorGrupo)}
          somaIdeal={somaIdeal}
          onMudarIdeal={mudarIdeal}
        />
      </div>
    );
  };

  return (
    <div className="pagina-resumo flex flex-col w-full gap-7 pb-10">
      <CabecalhoResumo mes={mes} meses={montarMesesDoSeletor(periodo.ano)} onMudarMes={setMes} />

      {renderizarConteudo()}

      <footer className="resumo-rodape bg-white border border-[#e4e7ec] p-4 rounded flex items-start gap-3">
        <div className="w-7 h-7 rounded bg-[#efefe9] flex items-center justify-center shrink-0 text-[#475569]">
          <Icone nome="lightbulb" className="text-[24px]" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
            Com renda mais baixa, Necessidade costuma passar de 50%.
          </p>
          <p className="text-xs sm:text-sm text-[#64748b] mt-1 leading-relaxed">
            Não se preocupe: isso é comum no início da vida universitária ou início de carreira. O grande objetivo
            desta tela é dar clareza de onde você está hoje e para onde quer ir amanhã.
          </p>
        </div>
      </footer>
    </div>
  );
}