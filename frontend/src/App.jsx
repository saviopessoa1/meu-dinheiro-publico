import { useCallback, useEffect, useRef, useState } from 'react';
import BarraLateral from './componentes/BarraLateral';
import BarraTopo from './componentes/BarraTopo';
import MenuInferior from './componentes/MenuInferior';
import Autenticacao from './paginas/Autenticacao';
import ComoUsar from './paginas/ComoUsar';
import Lancamentos from './paginas/Lancamentos';
import Resumo from './paginas/Resumo';
import MetasReserva from './paginas/MetasReserva';
import Dividas from './paginas/Dividas';
import Financeiro from './paginas/Financeiro';
import { MINUTOS_DE_INATIVIDADE } from './constantes/seguranca';
import { definirAoSessaoExpirar } from './servicos/api';
import { buscarUsuarioAtual, sair } from './servicos/autenticacaoApi';
import { mesPorExtenso } from './utilitarios/formatadores';

// Telas já criadas. As outras mostram um aviso até serem feitas.
const PAGINAS = {
  'como-usar': ComoUsar,
  lancamentos: Lancamentos,
  resumo: Resumo,
  'metas-e-reserva': MetasReserva,
  dividas: Dividas,
  financeiro: Financeiro,
};

const EVENTOS_DE_ATIVIDADE = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];

export default function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('financeiro');
  const [usuario, setUsuario] = useState(null); // null = ninguém logado
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [avisoDeSessao, setAvisoDeSessao] = useState('');
  const ultimaAtividade = useRef(Date.now());

  const [periodo] = useState(() => {
    const hoje = new Date();
    return { numero: hoje.getMonth() + 1, mes: mesPorExtenso(hoje), ano: hoje.getFullYear() };
  });

  const [ultimaSincronizacao] = useState('Hoje, 10:42');

  // Ao abrir o site, pergunta ao servidor se ainda existe uma sessão válida
  useEffect(() => {
    let cancelado = false;
    buscarUsuarioAtual()
      .then((usuarioLogado) => {
        if (!cancelado) setUsuario(usuarioLogado);
      })
      .catch(() => {
        if (!cancelado) setUsuario(null);
      })
      .finally(() => {
        if (!cancelado) setVerificandoSessao(false);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  // Qualquer tela que receber "sessão expirada" do servidor volta para o login
  useEffect(() => {
    definirAoSessaoExpirar(() => {
      setUsuario(null);
      setAvisoDeSessao('Sua sessão expirou. Entre novamente.');
    });
  }, []);

  const encerrarSessao = useCallback(async (aviso = '') => {
    try {
      await sair();
    } catch {
      // Mesmo sem conseguir avisar o servidor, esta tela volta para o login
    }
    setUsuario(null);
    setAvisoDeSessao(aviso);
  }, []);

  // Sai da conta sozinho depois de um tempo sem uso (computador deixado aberto)
  useEffect(() => {
    if (!usuario) return undefined;

    ultimaAtividade.current = Date.now();
    const registrarAtividade = () => {
      ultimaAtividade.current = Date.now();
    };
    EVENTOS_DE_ATIVIDADE.forEach((evento) => window.addEventListener(evento, registrarAtividade, { passive: true }));

    const verificador = setInterval(() => {
      const parado = Date.now() - ultimaAtividade.current;
      if (parado > MINUTOS_DE_INATIVIDADE * 60 * 1000) {
        encerrarSessao('Você foi desconectado por inatividade. Entre novamente para continuar.');
      }
    }, 30 * 1000);

    return () => {
      EVENTOS_DE_ATIVIDADE.forEach((evento) => window.removeEventListener(evento, registrarAtividade));
      clearInterval(verificador);
    };
  }, [usuario, encerrarSessao]);

  if (verificandoSessao) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="font-body-md text-body-md text-on-surface-variant">Carregando...</p>
      </div>
    );
  }

  if (!usuario) {
    return (
      <Autenticacao
        aviso={avisoDeSessao}
        onAutenticado={(usuarioLogado, ehCadastroNovo) => {
          setUsuario(usuarioLogado);
          setPaginaAtiva(ehCadastroNovo ? 'como-usar' : 'financeiro');
          setAvisoDeSessao('');
        }}
      />
    );
  }

  const Pagina = PAGINAS[paginaAtiva];

  return (
    <>
      <BarraLateral
        paginaAtiva={paginaAtiva}
        onNavegar={setPaginaAtiva}
        usuario={usuario}
        ultimaSincronizacao={ultimaSincronizacao}
        onSair={() => encerrarSessao()}
      />

      <div className="lg:pl-[260px] flex flex-col min-h-screen bg-[#ebedee]">
        <BarraTopo periodo={periodo} onSair={() => encerrarSessao()} />

        <main className="w-full pt-14 pb-20 lg:pb-12 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto flex-1">
          <div className="pt-6 lg:pt-8">
            {Pagina ? (
              <Pagina onNavegar={setPaginaAtiva} periodo={periodo} />
            ) : (
              <p className="font-body-lg text-body-lg text-on-surface-variant">Esta tela ainda será criada.</p>
            )}
          </div>
        </main>
      </div>

      <MenuInferior paginaAtiva={paginaAtiva} onNavegar={setPaginaAtiva} />
    </>
  );
}