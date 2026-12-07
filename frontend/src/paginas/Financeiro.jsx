import { useEffect, useMemo, useState } from 'react';
import { buscarFinanceiro, buscarItensFatura, cadastrarConta, cadastrarCartao, registrarPixCredito, fecharFatura, pagarFatura } from '../servicos/financeiroApi';
import { gerarChaveRequisicao } from '../utilitarios/chaveRequisicao';
import { formatarReal, formatarDataBR, dataDeHoje, iniciaisDoNome } from '../utilitarios/formatadores';
import { ROTULO_STATUS, ordenarFaturas, diasAteVencimento, textoPrazo, faturaQuitada } from '../utilitarios/faturasCalculos';
import FaturasPorCartao from '../componentes/financeiro/FaturasPorCartao';

const arredondar = (valor) => Math.round(valor * 100) / 100;

// Ordenação apenas visual: não modifica os registros recebidos da API.
function ordenarPorMaiorValor(itens, campo) {
  return [...itens].sort((a, b) => {
    const diferenca = (Number(b[campo]) || 0) - (Number(a[campo]) || 0);
    return diferenca || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' });
  });
}


const ROTULO_CAMPO = 'block font-mono text-[10px] font-bold uppercase tracking-[.10em] text-[#52525b]';
const campo = 'mt-2 w-full !rounded-none border border-[#d4d4d8] bg-white px-4 py-3 text-sm text-black outline-none transition-colors focus:border-black focus:ring-1 focus:ring-black/10';
const botao = '!rounded-none bg-black px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#27272a] disabled:opacity-50';
const painel = '!rounded-none border border-[#d4d4d8] bg-white';
const seloIniciais = 'flex h-9 w-9 shrink-0 items-center justify-center bg-black font-mono text-[11px] font-bold text-white';
const SOMBRA_BRUTALISTA = 'shadow-[10px_10px_0_0_rgba(0,0,0,0.98)]';
const ALTURA_LISTA_PAINEL = 'max-h-[19.5rem]';

// As instituicoes de cartoes sao derivadas das contas bancarias ja cadastradas.
// Nao ha lista fixa: o cadastro da conta define o nome da instituicao.
function instituicoesDasContas(contas) {
  const unicas = new Map();
  for (const conta of contas) {
    const instituicao = String(conta.instituicao || '').trim();
    if (instituicao) {
      const chave = instituicao.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
      if (!unicas.has(chave)) unicas.set(chave, instituicao);
    }
  }
  return [...unicas.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

const ABAS = [
  ['pix', 'Pix no crédito'],
  ['conta', 'Nova conta'],
  ['cartao', 'Novo cartão'],
  ['pagar', 'Pagar fatura'],
];

function Campo({ rotulo, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className={ROTULO_CAMPO}>{rotulo}</span>
      {children}
    </label>
  );
}

function TituloDoFormulario({ titulo, descricao }) {
  return (
    <div className="sm:col-span-2">
      <h2 className="font-heading text-2xl font-black uppercase tracking-tight text-black">{titulo}</h2>
      {descricao && <p className="mt-1 text-xs leading-relaxed text-on-surface-variant sm:text-sm">{descricao}</p>}
    </div>
  );
}

function PainelContas({ contas, total }) {
  return (
    <section className={`flex flex-col border-2 border-black bg-white p-6 text-black md:p-8 ${SOMBRA_BRUTALISTA}`}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black pb-5">
        <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center border border-black bg-[#ebedee] font-mono text-xl font-black">01</span><div><p className="font-mono text-[10px] font-bold uppercase tracking-[.13em] text-[#71717a]">Controle de liquidez</p><h2 className="font-heading text-xl font-black uppercase tracking-tight">Contas bancárias</h2></div></div>
        <div className="text-right"><span className={ROTULO_CAMPO}>Saldo consolidado</span><p className="mt-1 font-heading text-2xl font-black">{formatarReal(total)}</p></div>
      </header>

      {contas.length ? (
        <div className="mt-1 min-h-0 flex-1 overflow-hidden">
          <div className={`rolagem-brutalista ${ALTURA_LISTA_PAINEL} overflow-y-auto pr-2`}>
            <div className="divide-y divide-[#d4d4d8]">
              {contas.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center gap-4 py-5 transition-colors hover:bg-[#f4f4f5]">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-black bg-[#ebedee] font-mono text-sm font-black">{iniciaisDoNome(c.nome)}</span>
                  <div className="min-w-0 flex-1"><h3 className="font-heading text-base font-black uppercase tracking-tight">{c.nome}</h3><p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">{c.instituicao || 'Instituição não informada'} // Conta cadastrada</p></div>
                  <div className="text-right"><span className={ROTULO_CAMPO}>Saldo atual</span><strong className={`mt-1 block font-heading text-lg font-black ${Number(c.saldoAtual) < 0 ? 'text-red-700' : 'text-black'}`}>{formatarReal(c.saldoAtual)}</strong></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : <p className="py-8 text-sm text-[#71717a]">Nenhuma conta cadastrada. Use “Nova conta” para começar.</p>}

      <footer className="mt-auto border-t border-black pt-5 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">{contas.length} {contas.length === 1 ? 'conta cadastrada' : 'contas cadastradas'} // Saldo calculado a partir das movimentações do sistema</footer>
    </section>
  );
}

function PainelCartoes({ cartoes, total, disponivel }) {
  return (
    <section className={`flex flex-col border-2 border-black bg-white p-6 text-black md:p-8 ${SOMBRA_BRUTALISTA}`}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black pb-5">
        <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center border border-black bg-[#ebedee] font-mono text-xl font-black">02</span><div><p className="font-mono text-[10px] font-bold uppercase tracking-[.13em] text-[#71717a]">Controle de crédito</p><h2 className="font-heading text-xl font-black uppercase tracking-tight">Cartões de crédito</h2></div></div>
        <div className="text-right"><span className={ROTULO_CAMPO}>Limite total</span><p className="mt-1 font-heading text-2xl font-black">{formatarReal(total)}</p></div>
      </header>

      {cartoes.length ? (
        <div className="mt-1 min-h-0 flex-1 overflow-hidden">
          <div className={`rolagem-brutalista ${ALTURA_LISTA_PAINEL} overflow-y-auto pr-2`}>
            <div className="divide-y divide-[#d4d4d8]">
              {cartoes.map((c) => {
                const limite = Number(c.limiteTotal) || 0;
                const usado = Math.max(0, Number(c.valorEmAberto) || 0);
                const fracao = limite > 0 ? Math.min(100, usado / limite * 100) : 0;
                return <div key={c.id} className="py-5 transition-colors hover:bg-[#f4f4f5]">
                  <div className="flex flex-wrap items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center border border-black bg-[#ebedee] font-mono text-sm font-black">{iniciaisDoNome(c.nome)}</span>
                    <div className="min-w-0 flex-1"><h3 className="font-heading text-base font-black uppercase tracking-tight">{c.nome}</h3><p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#71717a]">{c.instituicao || 'Cartão'} // Fecha dia {c.dia_fechamento} · vence dia {c.dia_vencimento}</p></div>
                    <div className="text-right"><span className={ROTULO_CAMPO}>Limite utilizado</span><strong className="mt-1 block font-heading text-lg font-black">{formatarReal(usado)}</strong><p className="font-mono text-[10px] text-[#71717a]">de {formatarReal(limite)}</p></div>
                  </div>
                  <div className="mt-4 flex justify-between gap-3 font-mono text-[10px] font-bold uppercase text-[#71717a]"><span>Limite comprometido</span><span className="text-black">{fracao.toFixed(1).replace('.', ',')}%</span></div>
                  <div className="mt-2 h-2 border border-black bg-[#ebedee]" role="progressbar" aria-label={`Limite utilizado em ${c.nome}`} aria-valuenow={Math.round(fracao)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-black" style={{ width: `${fracao}%` }}/></div>
                </div>;
              })}
            </div>
          </div>
        </div>
      ) : <p className="py-8 text-sm text-[#71717a]">Nenhum cartão cadastrado. Use “Novo cartão” para começar.</p>}

      <footer className="mt-auto flex flex-wrap justify-between gap-2 border-t border-black pt-5 font-mono text-[10px] uppercase tracking-wider text-[#71717a]"><span>Limite disponível estimado</span><strong className="text-black">{formatarReal(disponivel)}</strong></footer>
    </section>
  );
}

function PainelIndicadores({ dados, totais }) {
  const hoje = dataDeHoje();
  const mesAtual = hoje.slice(0, 7);
  const faturasMes = dados.faturas.filter((f) => f.vencimento?.slice(0, 7) === mesAtual && !faturaQuitada(f));
  const saldoFaturasMes = arredondar(faturasMes.reduce((s, f) => s + Math.max(0, Number(f.saldo || 0)), 0));
  const vencimentos = dados.faturas.filter((f) => !faturaQuitada(f) && Number(f.saldo) > 0 && f.vencimento).sort((a,b) => a.vencimento.localeCompare(b.vencimento));
  const dias = vencimentos.length ? diasAteVencimento(vencimentos[0].vencimento, hoje) : null;
  const disponivel = Math.max(0, arredondar(totais.limiteTotal - totais.emAbertoCartoes));
  const percentual = totais.limiteTotal > 0 ? Math.round(disponivel / totais.limiteTotal * 100) : 0;
  return (
    <section className="grid grid-cols-1 border-2 border-black md:grid-cols-3">
      <article className="flex min-h-[238px] flex-col justify-between bg-black p-6 text-white lg:p-7">
        <div>
          <div className="mb-5 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#a1a1aa]">
            <span>01 // Saldo disponível</span><span className="border border-[#27272a] bg-[#18181b] px-2 py-1 text-[#10b981]">● ATIVO</span>
          </div>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wide text-[#a1a1aa]">Saldo em contas</h2>
          <p className="mt-2 break-words font-heading text-3xl font-black tracking-tight lg:text-4xl">{formatarReal(totais.saldoContas)}</p>
        </div>
        <div className="mt-8 flex justify-between gap-3 border-t border-[#27272a] pt-5 font-mono text-[10px] uppercase text-[#a1a1aa]">
          <span>{dados.contas.length} {dados.contas.length === 1 ? 'conta cadastrada' : 'contas cadastradas'}</span>
          <strong className="text-white">Saldo consolidado</strong>
        </div>
      </article>
      <article className="flex min-h-[238px] flex-col justify-between border-t-2 border-black bg-white p-6 text-black md:border-l-2 md:border-t-0 lg:p-7">
        <div>
          <div className="mb-5 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#71717a]"><span>02 // Limite total</span><span>{dados.cartoes.length} cartões</span></div>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wide text-[#71717a]">Limite de crédito total</h2>
          <p className="mt-2 break-words font-heading text-3xl font-black tracking-tight lg:text-4xl">{formatarReal(totais.limiteTotal)}</p>
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-2 border-t border-black pt-5 font-mono text-[10px] uppercase text-[#71717a]">
          <span>Disponível estimado</span><strong className="text-black">{formatarReal(disponivel)} ({percentual}%)</strong>
        </div>
      </article>
      <article className="flex min-h-[238px] flex-col justify-between border-t-2 border-black bg-white p-6 text-black md:border-l-2 md:border-t-0 lg:p-7">
        <div>
          <div className="mb-5 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#71717a]"><span>03 // Faturas atuais</span><span className="border border-black bg-[#ebedee] px-2 py-1 text-black">{dias === null ? 'Sem pendências' : textoPrazo(dias)}</span></div>
          <h2 className="font-heading text-xs font-bold uppercase tracking-wide text-[#71717a]">Faturas com vencimento no mês</h2>
          <p className="mt-2 break-words font-heading text-3xl font-black tracking-tight lg:text-4xl">{formatarReal(saldoFaturasMes)}</p>
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-2 border-t border-black pt-5 font-mono text-[10px] uppercase text-[#71717a]"><span>Faturas pendentes no mês</span><strong className="text-black">{faturasMes.length} {faturasMes.length === 1 ? 'fatura' : 'faturas'}</strong></div>
      </article>
    </section>
  );
}

export default function Financeiro() {
  const [dados, setDados] = useState({ contas: [], cartoes: [], faturas: [] });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [processando, setProcessando] = useState(false);
  const [aba, setAba] = useState('pix');
  const [cartaoSelecionado, setCartaoSelecionado] = useState('todos');
  const [faturaExpandida, setFaturaExpandida] = useState('');
  const [itensFatura, setItensFatura] = useState([]);
  const [carregandoItens, setCarregandoItens] = useState(false);
  const [conta, setConta] = useState({ nome: '', instituicao: '', saldoInicial: '0' });
  const [cartao, setCartao] = useState({ nome: '', instituicao: '', limiteTotal: '', diaFechamento: '10', diaVencimento: '17' });
  const [pix, setPix] = useState({ contaId: '', cartaoId: '', valorTransferido: '', valorFatura: '', data: dataDeHoje(), descricao: 'Pix no crédito', chaveRequisicao: gerarChaveRequisicao() });
  const [pagamento, setPagamento] = useState({ faturaId: '', contaId: '', valor: '', data: dataDeHoje(), chaveRequisicao: gerarChaveRequisicao() });

  async function carregar() {
    setCarregando(true); setErro('');
    try { const resposta = await buscarFinanceiro(); setDados(resposta); }
    catch (e) { setErro(e.message); }
    finally { setCarregando(false); }
  }
  useEffect(() => {
    let cancelado = false;
    buscarFinanceiro().then((resposta) => { if (!cancelado) setDados(resposta); })
      .catch((e) => { if (!cancelado) setErro(e.message); })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, []);

  const instituicoesCadastradas = useMemo(() => instituicoesDasContas(dados.contas), [dados.contas]);
  const faturaSelecionada = useMemo(() => dados.faturas.find((f) => String(f.id) === String(pagamento.faturaId)), [dados.faturas, pagamento.faturaId]);
  // Mesma ordem da seção "Faturas por cartão": atual, próximas, vencidas e pagas
  const faturasParaPagar = useMemo(() => ordenarFaturas(dados.faturas.filter((f) => f.saldo > 0)), [dados.faturas]);
  const totais = useMemo(() => ({
    saldoContas: arredondar(dados.contas.reduce((soma, c) => soma + Number(c.saldoAtual || 0), 0)),
    emAbertoCartoes: arredondar(dados.cartoes.reduce((soma, c) => soma + Number(c.valorEmAberto || 0), 0)),
    limiteTotal: arredondar(dados.cartoes.reduce((soma, c) => soma + Number(c.limiteTotal || 0), 0)),
  }), [dados.contas, dados.cartoes]);

  function selecionarCartao(id) {
    setCartaoSelecionado(id); setFaturaExpandida(''); setItensFatura([]);
  }

  async function alternarDetalhesFatura(id) {
    if (String(faturaExpandida) === String(id)) { setFaturaExpandida(''); setItensFatura([]); return; }
    setFaturaExpandida(id); setItensFatura([]); setCarregandoItens(true);
    try { const resposta = await buscarItensFatura(id); setItensFatura(resposta.itens || []); }
    catch (e) { setErro(e.message); }
    finally { setCarregandoItens(false); }
  }

  async function executar(acao) {
    setProcessando(true); setErro(''); setMensagem('');
    try { const resultado = await acao(); setMensagem(resultado?.mensagem || 'Operação realizada com sucesso.'); await carregar(); return resultado; }
    catch (e) { setErro(e.message); return null; }
    finally { setProcessando(false); }
  }
  async function salvarConta(e) { e.preventDefault(); const r = await executar(() => cadastrarConta({ ...conta, instituicao: conta.instituicao.trim() })); if (r) { setConta({ nome: '', instituicao: '', saldoInicial: '0' }); } }
  async function salvarCartao(e) { e.preventDefault(); const r = await executar(() => cadastrarCartao(cartao)); if (r) { setCartao({ nome: '', instituicao: '', limiteTotal: '', diaFechamento: '10', diaVencimento: '17' }); } }
  async function salvarPix(e) { e.preventDefault(); const r = await executar(() => registrarPixCredito({ ...pix, contaId: Number(pix.contaId), cartaoId: Number(pix.cartaoId), valorTransferido: Number(pix.valorTransferido), valorFatura: Number(pix.valorFatura) })); if (r) setPix({ ...pix, valorTransferido: '', valorFatura: '', chaveRequisicao: gerarChaveRequisicao() }); }
  async function confirmarPagamento(e) { e.preventDefault(); const r = await executar(() => pagarFatura(Number(pagamento.faturaId), { contaId: Number(pagamento.contaId), valor: Number(pagamento.valor), data: pagamento.data, chaveRequisicao: pagamento.chaveRequisicao })); if (r) setPagamento((atual) => ({ ...atual, chaveRequisicao: gerarChaveRequisicao() })); }

  if (carregando) {
    return <p className="py-12 text-center font-mono text-xs uppercase tracking-wider text-on-surface-variant">Carregando contas e cartões...</p>;
  }

  return (
    <div className="pagina-financeiro flex flex-col gap-7 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-black pb-5">
        <div>
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[.15em] text-[#71717a]">Organização financeira // Gestão de liquidez e crédito</p>
          <h1 className="font-heading text-4xl font-black uppercase tracking-tight text-black md:text-5xl">Contas e cartões</h1>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-wider text-[#71717a]">
          <span>Visão consolidada</span>
          <button type="button" onClick={carregar} className="border border-black bg-black px-3 py-2 text-white hover:bg-[#27272a]">↻ Atualizar dados</button>
        </div>
      </header>

      {erro && (
        <div role="alert" className="rounded border border-l-2 border-error/30 border-l-error bg-error-container/30 px-4 py-3 text-sm text-on-error-container">{erro}</div>
      )}
      {mensagem && (
        <div role="status" className="rounded border border-l-2 border-secondary/30 border-l-secondary bg-secondary-container/30 px-4 py-3 text-sm text-on-secondary-container">{mensagem}</div>
      )}

      <PainelIndicadores dados={dados} totais={totais} />

      <section className="grid gap-7 lg:grid-cols-2">
        <PainelContas contas={ordenarPorMaiorValor(dados.contas, 'saldoAtual')} total={totais.saldoContas} />
        <PainelCartoes cartoes={ordenarPorMaiorValor(dados.cartoes, 'limiteTotal')} total={totais.limiteTotal} disponivel={Math.max(0, totais.limiteTotal - totais.emAbertoCartoes)} />
      </section>

      <section id="operacoes-financeiras" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 border-y border-[#d4d4d8] bg-white px-4 py-4" role="group" aria-label="Operações">
          <span className="mr-2 hidden font-mono text-[11px] uppercase tracking-wider text-outline lg:inline">Operação:</span>
          {ABAS.map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={aba === id}
              onClick={() => setAba(id)}
              className={`whitespace-nowrap !rounded-none px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                aba === id
                  ? 'bg-black text-white'
                  : 'border border-black bg-white text-black hover:bg-[#f4f4f5]'
              }`}
            >
              {nome}
            </button>
          ))}
        </div>

        <div className={`${painel} border-black p-5 sm:p-8`}>
          {aba === 'conta' && (
            <form onSubmit={salvarConta} className="grid gap-4 sm:grid-cols-2">
              <TituloDoFormulario titulo="Cadastrar conta bancária" />
              <Campo rotulo="Nome da conta">
                <input required maxLength="80" className={campo} value={conta.nome} onChange={(e) => setConta({ ...conta, nome: e.target.value })} placeholder="Minha conta Nubank" />
              </Campo>
              <Campo rotulo="Instituição">
                <input
                  required
                  className={campo}
                  maxLength={80}
                  value={conta.instituicao}
                  onChange={(e) => setConta((atual) => ({ ...atual, instituicao: e.target.value }))}
                  placeholder="Ex.: Nubank, Mercado Pago, Itaú"
                />
              </Campo>
              <Campo rotulo="Saldo inicial">
                <input required type="number" min="0" step="0.01" className={campo} value={conta.saldoInicial} onChange={(e) => setConta({ ...conta, saldoInicial: e.target.value })} />
              </Campo>
              <div className="sm:col-span-2"><button className={botao} disabled={processando}>Salvar conta</button></div>
            </form>
          )}

          {aba === 'cartao' && (
            <form onSubmit={salvarCartao} className="grid gap-4 sm:grid-cols-2">
              <TituloDoFormulario titulo="Cadastrar cartão de crédito" />
              <Campo rotulo="Nome do cartão">
                <input required maxLength="80" className={campo} value={cartao.nome} onChange={(e) => setCartao({ ...cartao, nome: e.target.value })} placeholder="Cartão principal" />
              </Campo>
              <Campo rotulo="Instituição">
                <select
                  required
                  className={campo}
                  value={instituicoesCadastradas.includes(cartao.instituicao) ? cartao.instituicao : ''}
                  onChange={(e) => setCartao((atual) => ({ ...atual, instituicao: e.target.value }))}
                  disabled={!instituicoesCadastradas.length}
                >
                  <option value="">{instituicoesCadastradas.length ? 'Selecione uma instituição cadastrada' : 'Cadastre uma conta bancária primeiro'}</option>
                  {instituicoesCadastradas.map((instituicao) => (
                    <option key={instituicao} value={instituicao}>{instituicao}</option>
                  ))}
                </select>
                {!instituicoesCadastradas.length && (
                  <p className="mt-2 text-xs text-[#71717a]">Crie uma conta na aba Nova conta para habilitar a instituição no cadastro do cartão.</p>
                )}
              </Campo>
              <Campo rotulo="Limite total">
                <input required type="number" min="0.01" step="0.01" className={campo} value={cartao.limiteTotal} onChange={(e) => setCartao({ ...cartao, limiteTotal: e.target.value })} />
              </Campo>
              <Campo rotulo="Dia de fechamento">
                <input required type="number" min="1" max="31" className={campo} value={cartao.diaFechamento} onChange={(e) => setCartao({ ...cartao, diaFechamento: e.target.value })} />
              </Campo>
              <Campo rotulo="Dia de vencimento">
                <input required type="number" min="1" max="31" className={campo} value={cartao.diaVencimento} onChange={(e) => setCartao({ ...cartao, diaVencimento: e.target.value })} />
              </Campo>
              <p className="rounded bg-surface-container-low p-3 text-xs leading-relaxed text-on-surface-variant sm:col-span-2">
                O sistema usa o dia de fechamento para direcionar compras às faturas. Compras no próprio dia de fechamento entram na fatura atual.
              </p>
              <div className="sm:col-span-2"><button className={botao} disabled={processando}>Salvar cartão</button></div>
            </form>
          )}

          {aba === 'pix' && (
            <form onSubmit={salvarPix} className="grid gap-4 sm:grid-cols-2">
              <TituloDoFormulario
                titulo="Registrar Pix no crédito"
                descricao="O valor transferido aumenta o saldo da conta, mas não é contabilizado como renda. O valor cobrado entra na fatura."
              />
              <Campo rotulo="Conta que recebeu o Pix">
                <select required className={campo} value={pix.contaId} onChange={(e) => setPix({ ...pix, contaId: e.target.value })}>
                  <option value="">Selecione</option>
                  {dados.contas.map((c) => <option key={c.id} value={c.id}>{c.nome} — {c.instituicao}</option>)}
                </select>
              </Campo>
              <Campo rotulo="Cartão utilizado">
                <select required className={campo} value={pix.cartaoId} onChange={(e) => setPix({ ...pix, cartaoId: e.target.value })}>
                  <option value="">Selecione</option>
                  {dados.cartoes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </Campo>
              <Campo rotulo="Valor enviado">
                <input required type="number" min="0.01" step="0.01" className={campo} value={pix.valorTransferido} onChange={(e) => setPix({ ...pix, valorTransferido: e.target.value })} placeholder="100,00" />
              </Campo>
              <Campo rotulo="Valor total cobrado na fatura">
                <input required type="number" min="0.01" step="0.01" className={campo} value={pix.valorFatura} onChange={(e) => setPix({ ...pix, valorFatura: e.target.value })} placeholder="110,00" />
              </Campo>
              <Campo rotulo="Data da operação">
                <input required type="date" className={campo} value={pix.data} onChange={(e) => setPix({ ...pix, data: e.target.value })} />
              </Campo>
              <Campo rotulo="Descrição">
                <input maxLength="150" className={campo} value={pix.descricao} onChange={(e) => setPix({ ...pix, descricao: e.target.value })} />
              </Campo>
              <div className="rounded bg-surface-container-low p-3 sm:col-span-2">
                <p className="text-sm text-on-surface">
                  Encargos estimados:{' '}
                  <strong className="font-mono tabular-nums">{formatarReal(Math.max(0, Number(pix.valorFatura || 0) - Number(pix.valorTransferido || 0)))}</strong>
                </p>
                <p className="mt-1 text-xs text-on-surface-variant">Informe o valor total efetivamente cobrado pelo banco. Não é aplicada taxa fixa.</p>
              </div>
              <div className="sm:col-span-2">
                <button className={botao} disabled={processando || !dados.contas.length || !dados.cartoes.length}>Registrar operação</button>
              </div>
            </form>
          )}

          {aba === 'pagar' && (
            <form onSubmit={confirmarPagamento} className="grid gap-4 sm:grid-cols-2">
              <TituloDoFormulario
                titulo="Pagar fatura"
                descricao="Faturas abertas aceitam pagamento parcial. Faturas fechadas exigem quitação integral do saldo restante."
              />
              <Campo rotulo="Fatura">
                <select
                  required
                  className={campo}
                  value={pagamento.faturaId}
                  onChange={(e) => {
                    const f = dados.faturas.find((x) => String(x.id) === e.target.value);
                    setPagamento({ ...pagamento, faturaId: e.target.value, valor: f ? String(f.saldo) : '' });
                  }}
                >
                  <option value="">Selecione</option>
                  {faturasParaPagar.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.cartao} · vence {formatarDataBR(f.vencimento)} · saldo {formatarReal(f.saldo)} ({ROTULO_STATUS[f.status] || f.status})
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Conta de onde sairá o dinheiro">
                <select required className={campo} value={pagamento.contaId} onChange={(e) => setPagamento({ ...pagamento, contaId: e.target.value })}>
                  <option value="">Selecione</option>
                  {dados.contas.map((c) => <option key={c.id} value={c.id}>{c.nome} · {formatarReal(c.saldoAtual)}</option>)}
                </select>
              </Campo>
              <Campo rotulo="Valor do pagamento">
                <input required type="number" min="0.01" step="0.01" className={campo} value={pagamento.valor} onChange={(e) => setPagamento({ ...pagamento, valor: e.target.value })} />
              </Campo>
              <Campo rotulo="Data do pagamento">
                <input required type="date" className={campo} value={pagamento.data} onChange={(e) => setPagamento({ ...pagamento, data: e.target.value })} />
              </Campo>
              {faturaSelecionada && (
                <p className="rounded bg-surface-container-low p-3 text-sm text-on-surface-variant sm:col-span-2">
                  Saldo restante: <strong className="font-mono tabular-nums text-on-surface">{formatarReal(faturaSelecionada.saldo)}</strong>
                  {' '}· Situação: <strong className="text-on-surface">{ROTULO_STATUS[faturaSelecionada.status] || faturaSelecionada.status}</strong>
                </p>
              )}
              <div className="sm:col-span-2"><button className={botao} disabled={processando}>Registrar pagamento</button></div>
            </form>
          )}
        </div>
      </section>

      <FaturasPorCartao
        cartoes={dados.cartoes}
        faturas={dados.faturas}
        cartaoSelecionado={cartaoSelecionado}
        aoSelecionarCartao={selecionarCartao}
        faturaExpandida={faturaExpandida}
        itensFatura={itensFatura}
        carregandoItens={carregandoItens}
        processando={processando}
        aoAlternarDetalhes={alternarDetalhesFatura}
        aoFechar={(id) => executar(() => fecharFatura(id))}
        aoPagar={(fatura) => {
          setAba('pagar');
          setPagamento((atual) => ({ ...atual, faturaId: String(fatura.id), valor: String(fatura.saldo) }));
          document.getElementById('operacoes-financeiras')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />

      <p className="border-t border-outline-variant/50 pt-5 text-xs leading-relaxed text-on-surface-variant">
        <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-on-surface">Observação</span>
        Compras com cartão cadastradas em Lançamentos são vinculadas à fatura e baixadas quando ela é paga. O saldo das contas considera o saldo inicial, receitas únicas recebidas em uma conta, despesas à vista e pagamentos registrados com conta, Pix no crédito recebido e pagamentos de fatura. Séries futuras ainda não movimentam o saldo antes de serem efetivamente pagas.
      </p>
    </div>
  );
}