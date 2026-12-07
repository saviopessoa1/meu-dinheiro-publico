import { useState } from 'react';
import './autenticacaoAdaptativa.css';
import Icone from '../componentes/Icone';
import { TAMANHO_MINIMO_DA_SENHA } from '../constantes/seguranca';
import { cadastrar, entrar } from '../servicos/autenticacaoApi';

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLASSE_CAMPO = 'w-full min-h-12 border-2 border-black bg-[#EBEDEE]/60 px-4 py-3 pr-12 text-sm font-medium text-black placeholder:text-[#9ca3af] transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/20';
const CLASSE_ROTULO = 'font-mono text-[10px] font-bold uppercase tracking-[.12em] text-black sm:text-[11px]';
const CLASSE_BOTAO = 'flex min-h-12 w-full items-center justify-center gap-3 border-2 border-black bg-black px-5 py-3 font-mono text-xs font-bold uppercase tracking-[.13em] text-white transition-colors hover:bg-[#252525] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-wait disabled:opacity-60';

function IconeCampo({ nome }) {
  return <Icone nome={nome} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] text-black/75" />;
}

function Campo({ id, rotulo, direita, children }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <label htmlFor={id} className={CLASSE_ROTULO}>{rotulo} <span className="text-[#059669]">*</span></label>
        {direita}
      </div>
      {children}
    </div>
  );
}

function Mensagem({ tipo = 'erro', children }) {
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={`mb-4 border-2 px-3 py-2.5 font-mono text-[11px] leading-relaxed ${tipo === 'erro' ? 'border-[#9f1239] bg-[#fff1f2] text-[#9f1239]' : 'border-black bg-[#EBEDEE] text-black'}`}>
      {children}
    </div>
  );
}

function CampoSenha({ id, rotulo, valor, onChange, mostrar, onAlternar, autocomplete, placeholder, direita }) {
  return (
    <Campo id={id} rotulo={rotulo} direita={direita}>
      <div className="relative">
        <input id={id} type={mostrar ? 'text' : 'password'} value={valor} onChange={(e) => onChange(e.target.value)}
          autoComplete={autocomplete} required maxLength={128} placeholder={placeholder} className={`${CLASSE_CAMPO} font-mono`} />
        <button type="button" onClick={onAlternar} aria-label={mostrar ? 'Ocultar senha' : 'Mostrar senha'}
          title={mostrar ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute right-0 top-0 flex h-full w-11 items-center justify-center text-black/70 transition-colors hover:bg-[#d4d4d8] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black">
          <Icone nome={mostrar ? 'visibility_off' : 'visibility'} className="text-[19px]" />
        </button>
      </div>
    </Campo>
  );
}

// Mantém as rotas reais do backend, validação e a sessão já utilizada pelo aplicativo.
export default function Autenticacao({ aviso, onAutenticado }) {
  const [visualizacaoMovel, setVisualizacaoMovel] = useState('entrar');
  const [login, setLogin] = useState({ email: '', senha: '' });
  const [cadastro, setCadastro] = useState({ nome: '', email: '', senha: '', confirmacao: '' });
  const [mostrarSenhaLogin, setMostrarSenhaLogin] = useState(false);
  const [mostrarSenhaCadastro, setMostrarSenhaCadastro] = useState(false);
  const [mostrarAjuda, setMostrarAjuda] = useState(false);
  const [erroLogin, setErroLogin] = useState('');
  const [erroCadastro, setErroCadastro] = useState('');
  const [processando, setProcessando] = useState(false);

  async function enviarLogin(evento) {
    evento.preventDefault();
    if (processando) return;
    setErroLogin('');
    const email = login.email.trim();
    if (!FORMATO_EMAIL.test(email)) return setErroLogin('Informe um e-mail válido.');
    if (!login.senha) return setErroLogin('Informe sua senha.');

    setProcessando(true);
    try {
      const resposta = await entrar({ email, senha: login.senha });
      onAutenticado(resposta.usuario, false);
    } catch (erro) {
      setErroLogin(erro.message || 'Não foi possível entrar. Tente novamente.');
    } finally {
      setProcessando(false);
    }
  }

  async function enviarCadastro(evento) {
    evento.preventDefault();
    if (processando) return;
    setErroCadastro('');
    const nome = cadastro.nome.trim();
    const email = cadastro.email.trim();
    if (!nome) return setErroCadastro('Informe seu nome.');
    if (!FORMATO_EMAIL.test(email)) return setErroCadastro('Informe um e-mail válido.');
    if (cadastro.senha.length < TAMANHO_MINIMO_DA_SENHA) return setErroCadastro(`A senha deve ter pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.`);
    if (cadastro.senha !== cadastro.confirmacao) return setErroCadastro('A confirmação da senha está diferente.');

    setProcessando(true);
    try {
      const resposta = await cadastrar({ nome, email, senha: cadastro.senha });
      onAutenticado(resposta.usuario, true);
    } catch (erro) {
      setErroCadastro(erro.message || 'Não foi possível criar a conta.');
    } finally {
      setProcessando(false);
    }
  }

  const senhaValida = cadastro.senha.length >= TAMANHO_MINIMO_DA_SENHA;
  const confirmacaoValida = !!cadastro.confirmacao && cadastro.senha === cadastro.confirmacao;
  const telaCadastro = visualizacaoMovel === 'cadastrar';

  return (
    <main className="autenticacao-brutalista flex min-h-[100dvh] flex-col bg-[#EBEDEE] text-black">
      {/* Painel institucional à esquerda e UM formulário alternável à direita. */}
      <div className="autenticacao-grade mx-auto grid w-full max-w-[1700px] flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <aside className="autenticacao-painel flex flex-col justify-between bg-black px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-[clamp(28px,4vw,72px)] lg:py-8">
          {/* 1. Topo */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/25 pb-5">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[.15em]">
              <span className="h-2 w-2 bg-[#10B981]" aria-hidden="true" /> Organização financeira pessoal
            </div>
          </div>

          {/* 2. Conteúdo central com mais presença vertical */}
          <div className="my-auto flex flex-col gap-10 py-8 lg:gap-14">
            <div>
              <p className="mb-4 font-mono text-xs font-bold uppercase tracking-[.18em] text-[#10B981]">
        // Gestão racional e previsível
              </p>
              <h1 className="autenticacao-slogan font-heading text-[clamp(36px,3.8vw,62px)] font-black uppercase leading-[1.02] tracking-[-.045em]">
                Seu dinheiro com mais clareza, menos improviso e mais controle.
              </h1>
              <p className="mt-6 max-w-[580px] text-base leading-relaxed text-[#d4d4d8]">
                Entradas, saídas, cartões e objetivos organizados em uma visão clara, sem atalhos ou fórmulas mágicas.
              </p>
            </div>

            {/* Lista alinhada de ponta a ponta com mais respiro */}
            <div className="w-full border-t border-white/25">
              {[
                ['01', 'Planejamento 50/30/20', 'Necessidade, desejo e futuro com organização.'],
                ['02', 'Faturas e cartões', 'Limites, vencimentos e histórico de faturas.'],
                ['03', 'Metas e reserva', 'Acompanhe objetivos e sua reserva financeira.'],
              ].map(([numero, titulo, descricao]) => (
                <div key={numero} className="flex items-center gap-6 border-b border-white/20 py-7">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-white font-mono text-sm font-black text-black">
                    {numero}
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-black uppercase leading-none tracking-wide">
                      {titulo}
                    </h2>
                    <p className="mt-2 font-mono text-sm leading-snug text-[#a1a1aa]">
                      {descricao}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Rodapé */}
          <div className="border-t border-white/25 pt-5 font-mono text-[10px] uppercase tracking-wider text-[#a1a1aa]">
            <p><span className="mr-2 inline-block h-1.5 w-1.5 bg-[#10B981]" />Sistema de gestão financeira pessoal</p>
            <p className="mt-2">Meu Dinheiro // Organização e controle</p>
          </div>
        </aside>

        <section className="autenticacao-area-formulario flex min-w-0 flex-col items-center justify-center px-4 py-8 sm:px-8 lg:px-7 lg:py-4" aria-label={telaCadastro ? 'Criar conta' : 'Entrar na conta'}>
          <div className="w-full max-w-[550px]">
            {aviso && <Mensagem tipo="aviso">{aviso}</Mensagem>}
            <div className="autenticacao-cartao flex flex-col border-2 border-black bg-white p-5 shadow-[7px_7px_0_0_#000] sm:p-7 lg:p-7">
              <div className="autenticacao-cabecalho mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-black">
                  <span className="flex h-7 w-7 items-center justify-center bg-black text-white">M</span>
                  Credenciais de acesso
                </div>
                <span className="flex items-center gap-2 font-mono text-[9px] uppercase text-[#71717a]"><span className="h-1.5 w-1.5 bg-[#10B981]" /> Sessão local</span>
              </div>
              <div className="autenticacao-titulo mb-5">
                <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[.15em] text-[#71717a]">// {telaCadastro ? 'Primeiro acesso' : 'Acesso ao sistema'}</p>
                <h2 className="font-heading text-[clamp(25px,2.4vw,36px)] font-black uppercase leading-tight tracking-tight text-black">
                  {telaCadastro ? 'Criar conta no Meu Dinheiro' : 'Entrar no Meu Dinheiro'}
                </h2>
                <p className="mt-2 font-mono text-[11px] leading-relaxed text-[#52525b]">
                  {telaCadastro ? 'Preencha seus dados para criar uma conta e começar a organizar suas finanças.' : 'Digite suas credenciais registradas para autenticar no sistema.'}
                </p>
              </div>

              {telaCadastro ? (
                <form key="cadastro" onSubmit={enviarCadastro} className="autenticacao-formulario space-y-3.5">
                  {erroCadastro && <Mensagem>{erroCadastro}</Mensagem>}
                  <Campo id="cadastro-nome" rotulo="Nome completo">
                    <div className="relative">
                      <input id="cadastro-nome" type="text" autoComplete="name" required maxLength={100} placeholder="Seu nome completo" value={cadastro.nome}
                        onChange={(e) => setCadastro((atual) => ({ ...atual, nome: e.target.value }))} className={CLASSE_CAMPO} />
                      <IconeCampo nome="person" />
                    </div>
                  </Campo>
                  <Campo id="cadastro-email" rotulo="E-mail">
                    <div className="relative">
                      <input id="cadastro-email" type="email" autoComplete="email" required maxLength={150} placeholder="seu@email.com" value={cadastro.email}
                        onChange={(e) => setCadastro((atual) => ({ ...atual, email: e.target.value }))} className={CLASSE_CAMPO} />
                      <IconeCampo nome="alternate_email" />
                    </div>
                  </Campo>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <CampoSenha id="cadastro-senha" rotulo="Senha" valor={cadastro.senha} onChange={(valor) => setCadastro((atual) => ({ ...atual, senha: valor }))}
                      mostrar={mostrarSenhaCadastro} onAlternar={() => setMostrarSenhaCadastro((atual) => !atual)} autocomplete="new-password" placeholder={`Mínimo ${TAMANHO_MINIMO_DA_SENHA} caracteres`} />
                    <CampoSenha id="cadastro-confirmacao" rotulo="Confirmar senha" valor={cadastro.confirmacao} onChange={(valor) => setCadastro((atual) => ({ ...atual, confirmacao: valor }))}
                      mostrar={mostrarSenhaCadastro} onAlternar={() => setMostrarSenhaCadastro((atual) => !atual)} autocomplete="new-password" placeholder="Repita sua senha" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-black/30 bg-[#EBEDEE] px-3 py-2 font-mono text-[10px] uppercase">
                    <span>Senha: mínimo {TAMANHO_MINIMO_DA_SENHA} caracteres</span>
                    <span className={`font-bold ${senhaValida && confirmacaoValida ? 'text-[#047857]' : 'text-[#71717a]'}`}>
                      {senhaValida && confirmacaoValida ? '✓ Senhas conferem' : 'Aguardando preenchimento'}
                    </span>
                  </div>
                  <button type="submit" disabled={processando} className={CLASSE_BOTAO}>
                    {processando ? 'Processando...' : 'Criar conta'} <Icone nome="arrow_forward" className="text-[18px]" />
                  </button>
                </form>
              ) : (
                <form key="login" onSubmit={enviarLogin} className="autenticacao-formulario space-y-4">
                  {erroLogin && <Mensagem>{erroLogin}</Mensagem>}
                  <Campo id="login-email" rotulo="E-mail">
                    <div className="relative">
                      <input id="login-email" type="email" required autoComplete="email" maxLength={150} placeholder="seu@email.com" className={CLASSE_CAMPO}
                        value={login.email} onChange={(e) => setLogin((atual) => ({ ...atual, email: e.target.value }))} />
                      <IconeCampo nome="alternate_email" />
                    </div>
                  </Campo>
                  <CampoSenha id="login-senha" rotulo="Senha" valor={login.senha} onChange={(valor) => setLogin((atual) => ({ ...atual, senha: valor }))}
                    mostrar={mostrarSenhaLogin} onAlternar={() => setMostrarSenhaLogin((atual) => !atual)} autocomplete="current-password" placeholder="Sua senha de acesso"
                    direita={<button type="button" onClick={() => setMostrarAjuda((atual) => !atual)} className="font-mono text-[10px] font-bold text-black underline underline-offset-2 hover:text-[#047857]">Esqueci minha senha</button>} />
                  {mostrarAjuda && <Mensagem tipo="aviso">A recuperação por e-mail ainda não está disponível. No computador que executa o backend, utilize o terminal na pasta <strong>backend</strong>:<code className="mt-2 block overflow-x-auto bg-black px-2 py-2 text-white">npm run redefinir-senha -- seu@email.com</code></Mensagem>}
                  <div className="flex items-center gap-2 border-t border-[#d4d4d8] pt-4 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                    <span className="h-2 w-2 bg-[#10B981]" /> Acesso protegido por autenticação e sessão
                  </div>
                  <button type="submit" disabled={processando} className={CLASSE_BOTAO}>
                    {processando ? 'Processando...' : 'Entrar'} <Icone nome="arrow_forward" className="text-[18px]" />
                  </button>
                </form>
              )}

              <div className="autenticacao-alternancia mt-5 border-t border-[#d4d4d8] pt-4 text-center font-mono text-[11px] text-[#52525b]">
                {telaCadastro ? (
                  <>Já tem uma conta?{' '}<button type="button" onClick={() => { setVisualizacaoMovel('entrar'); setErroCadastro(''); }} className="font-bold uppercase text-black underline underline-offset-4 hover:text-[#047857]">Fazer login</button></>
                ) : (
                  <>Ainda não tem conta?{' '}<button type="button" onClick={() => { setVisualizacaoMovel('cadastrar'); setErroLogin(''); }} className="font-bold uppercase text-black underline underline-offset-4 hover:text-[#047857]">Cadastre-se</button></>
                )}
              </div>
            </div>
            <p className="autenticacao-rodape mt-3 text-center font-mono text-[9px] uppercase tracking-wider text-[#71717a]">Meu Dinheiro // Acesso à sua área financeira</p>
          </div>
        </section>
      </div>
    </main>
  );
}