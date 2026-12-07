import { useEffect, useState } from 'react';
import Icone from '../Icone';
import { CATEGORIAS, buscarCategoria } from '../../constantes/categorias';
import {
  converterTextoParaNumero,
  dataDeHoje,
  formatarDataBR,
  formatarReal,
  mesAbreviadoDaData,
} from '../../utilitarios/formatadores';
import { gerarChaveRequisicao } from '../../utilitarios/chaveRequisicao';
import { gerarOcorrencias } from '../../utilitarios/recorrencias';
import { buscarTagsLancamento, criarTagLancamento } from '../../servicos/lancamentosApi';
import { buscarFinanceiro } from '../../servicos/financeiroApi';

// Função para calcular o brilho da cor de fundo e inverter o texto (preto/branco)
function calcularCorTexto(hex) {
  const cor = String(hex || '').trim().replace(/^#/, '');
  // RGB 000000 contém zeros válidos: não usar "|| 255" após parseInt.
  if (!/^[0-9a-fA-F]{6}$/.test(cor)) return '#000000';

  const r = Number.parseInt(cor.slice(0, 2), 16);
  const g = Number.parseInt(cor.slice(2, 4), 16);
  const b = Number.parseInt(cor.slice(4, 6), 16);
  const brilho = (r * 299 + g * 587 + b * 114) / 1000;

  return brilho > 128 ? '#000000' : '#FFFFFF';
}

const CAMPO = 'lc-campo';
const BOTAO_TIPO = 'lc-seletor';

function Campo({ rotulo, htmlFor, erro, className = '', children }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={htmlFor} className="lc-rotulo">{rotulo}</label>
      {children}
      {erro && <p className="lc-erro">{erro}</p>}
    </div>
  );
}

const FORMAS_DE_PAGAMENTO = [
  { valor: 'Unico', rotulo: 'Único', icone: 'looks_one' },
  { valor: 'Parcelado', rotulo: 'Parcelado', icone: 'calendar_view_month' },
  { valor: 'Fixo', rotulo: 'Fixo', icone: 'event_repeat' },
];
// Limites aceitos pelo servidor (parcelas ou meses)
const LIMITE_DA_QUANTIDADE = { Parcelado: 72, Fixo: 60 };

export default function FormularioLancamento({ onSalvar, lancamentoEdicao, onCancelarEdicao }) {
  const lancamentoInicial = lancamentoEdicao?.lancamento;

  // Campos preenchidos pelo usuário
  const [data, setData] = useState(() => lancamentoInicial?.data ?? dataDeHoje());
  const [descricao, setDescricao] = useState(() => lancamentoInicial?.descricao ?? '');
  const [categoria, setCategoria] = useState(() => lancamentoInicial?.categoria ?? 'Mercado');
  const [tipo, setTipo] = useState(() => lancamentoInicial?.tipo ?? 'Saida');
  const [valor, setValor] = useState(() => lancamentoInicial ? Number(lancamentoInicial.valor).toFixed(2).replace('.', ',') : '');
  const [formaPagamento, setFormaPagamento] = useState('Unico');
  const [meioPagamento, setMeioPagamento] = useState(() => lancamentoInicial?.meioPagamento ?? 'Pix');
  const [cartoes, setCartoes] = useState([]);
  const [contas, setContas] = useState([]);
  const [cartaoId, setCartaoId] = useState('');
  const [contaId, setContaId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [splits, setSplits] = useState(() => (lancamentoEdicao?.splits || []).map((item) => ({
    ...item,
    valor: Number(item.valor).toFixed(2).replace('.', ','),
  })));
  const [tagsDisponiveis, setTagsDisponiveis] = useState([]);
  const [tagsSelecionadas, setTagsSelecionadas] = useState(() => lancamentoEdicao?.tags || []);
  const [novaTag, setNovaTag] = useState('');
  const [corNovaTag, setCorNovaTag] = useState('#000000');

  const [erros, setErros] = useState({});
  const [mensagem, setMensagem] = useState('');
  const [chaveRequisicao, setChaveRequisicao] = useState(gerarChaveRequisicao);
  const [enviando, setEnviando] = useState(false);
  const [erroServidor, setErroServidor] = useState('');
  const ehEdicao = Boolean(lancamentoEdicao);

  useEffect(() => {
    buscarTagsLancamento().then(setTagsDisponiveis).catch(() => setTagsDisponiveis([]));
    buscarFinanceiro().then((dados) => { setCartoes(dados.cartoes || []); setContas(dados.contas || []); }).catch(() => { setCartoes([]); setContas([]); });
  }, []);

  // Campos calculados (derivados dos dados do formulário)
  const dadosDaCategoria = buscarCategoria(categoria) || { grupo: lancamentoInicial?.grupo || '—', descricaoGrupo: '' };
  const mesCalculado = mesAbreviadoDaData(data);
  const valorNumerico = converterTextoParaNumero(valor);
  const quantidadeNumerica = Number(quantidade);
  const ehSerie = formaPagamento !== 'Unico';
  const precisaConta = formaPagamento === 'Unico' && (tipo === 'Entrada' || (tipo === 'Saida' && ['Pix', 'Dinheiro', 'Cartao_Debito', 'Transferencia'].includes(meioPagamento)));

  const quantidadeValida =
    ehSerie &&
    Number.isInteger(quantidadeNumerica) &&
    quantidadeNumerica >= 2 &&
    quantidadeNumerica <= LIMITE_DA_QUANTIDADE[formaPagamento];

  // Prévia do que será criado (a mesma conta que o servidor faz)
  const previa =
    quantidadeValida && data && valorNumerico > 0
      ? gerarOcorrencias({ data, valor: valorNumerico, formaPagamento, quantidade: quantidadeNumerica })
      : null;

  // Entrada só combina com a categoria Renda; Saída, com todas as outras
  const escolherTipo = (novoTipo) => {
    if (novoTipo === tipo) return;
    setTipo(novoTipo);
    setCategoria(novoTipo === 'Entrada' ? 'Renda' : 'Mercado');
    setSplits((atuais) => atuais.map((item) => ({ ...item, categoria: novoTipo === 'Entrada' ? 'Renda' : 'Mercado' }))); 
  };

  const escolherCategoria = (nome) => {
    setCategoria(nome);
    setTipo(buscarCategoria(nome).tipo);
    setSplits((atuais) => atuais.map((item) => ({ ...item, categoria: buscarCategoria(item.categoria)?.tipo === buscarCategoria(nome).tipo ? item.categoria : nome })));
  };

  const escolherForma = (forma) => {
    setFormaPagamento(forma);
    setQuantidade(forma === 'Parcelado' ? '2' : forma === 'Fixo' ? '12' : '');
    setErros((atuais) => ({ ...atuais, quantidade: undefined, splits: undefined }));
  };

  const limpar = () => {
    setData(dataDeHoje());
    setDescricao('');
    setCategoria('Mercado');
    setTipo('Saida');
    setValor('');
    setFormaPagamento('Unico');
    setMeioPagamento('Pix');
    setCartaoId('');
    setContaId('');
    setQuantidade('');
    setSplits([]);
    setTagsSelecionadas([]);
    setNovaTag('');
    setErros({});
    setErroServidor('');
    setChaveRequisicao(gerarChaveRequisicao());
  };

  const cancelarEdicao = () => {
    limpar();
    onCancelarEdicao?.();
  };

  const salvar = async (evento) => {
    evento.preventDefault();
    if (enviando) return;

    const novosErros = {};
    if (!data) novosErros.data = 'Informe a data.';
    if (!descricao.trim()) novosErros.descricao = 'Informe a descrição.';
    if (valorNumerico <= 0) novosErros.valor = 'Informe um valor maior que zero.';
    if (tipo === 'Saida' && meioPagamento === 'Cartao_Credito' && !cartaoId) novosErros.cartaoId = 'Selecione o cartão utilizado.';
    if (precisaConta && !contaId) novosErros.contaId = 'Selecione a conta bancária utilizada.';
    if (ehSerie && !quantidadeValida) {
      novosErros.quantidade =
        formaPagamento === 'Parcelado' ? 'Informe de 2 a 72 parcelas.' : 'Informe de 2 a 60 meses.';
    }
    if (!ehSerie && splits.length) {
      const somaSplits = splits.reduce((soma, item) => soma + converterTextoParaNumero(item.valor), 0);
      if (Math.abs(somaSplits - valorNumerico) > 0.009) novosErros.splits = 'A soma das divisões precisa ser igual ao valor total.';
      if (splits.some((item) => !item.descricao.trim() || !item.categoria || converterTextoParaNumero(item.valor) <= 0)) novosErros.splits = 'Preencha descrição, categoria e valor de todas as divisões.';
    }
    if (formaPagamento === 'Parcelado' && quantidadeValida && Math.floor((valorNumerico * 100) / quantidadeNumerica) < 1) {
      novosErros.valor = 'O valor é pequeno demais para esse número de parcelas.';
    }
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setErroServidor('');
    setEnviando(true);
    try {
      await onSalvar({
        chaveRequisicao,
        data,
        descricao: descricao.trim(),
        categoria,
        tipo,
        valor: valorNumerico,
        formaPagamento,
        meioPagamento: tipo === 'Saida' ? meioPagamento : undefined,
        cartaoId: tipo === 'Saida' && meioPagamento === 'Cartao_Credito' ? Number(cartaoId) : undefined,
        contaId: precisaConta ? Number(contaId) : undefined,
        quantidade: ehSerie ? quantidadeNumerica : undefined,
        splits: ehSerie ? [] : splits.map((item) => ({ ...item, valor: converterTextoParaNumero(item.valor) })),
        tags: tagsSelecionadas,
      });
      setMensagem(
        ehEdicao
          ? 'Alterações salvas com sucesso.'
          : ehSerie
            ? `${quantidadeNumerica} lançamentos criados, a partir de ${mesCalculado}.`
            : `Lançamento salvo em ${mesCalculado}.`
      );
      setTimeout(() => setMensagem(''), 4000);
      limpar();
    } catch (erro) {
      setErroServidor(erro.message);
    } finally {
      setEnviando(false);
    }
  };

  const adicionarSplit = () => setSplits((atuais) => [...atuais, { categoria, subcategoria: '', descricao: '', valor: '' }]);
  const atualizarSplit = (indice, campo, valorCampo) => setSplits((atuais) => atuais.map((item, i) => i === indice ? { ...item, [campo]: valorCampo } : item));
  const removerSplit = (indice) => setSplits((atuais) => atuais.filter((_, i) => i !== indice));
  const alternarTag = (id) => setTagsSelecionadas((atuais) => atuais.includes(id) ? atuais.filter((item) => item !== id) : [...atuais, id]);
  const adicionarTag = async () => {
    if (!novaTag.trim()) return;
    try {
      const tag = await criarTagLancamento({ nome: novaTag.trim(), cor: corNovaTag });
      setTagsDisponiveis((atuais) => [...atuais, tag].sort((a, b) => a.nome.localeCompare(b.nome)));
      setTagsSelecionadas((atuais) => [...atuais, tag.id]);
      setNovaTag('');
    } catch (erro) { setErroServidor(erro.message); }
  };

  const rotuloDoValor =
    formaPagamento === 'Parcelado' ? 'Valor total (R$)' : formaPagamento === 'Fixo' ? 'Valor mensal (R$)' : 'Valor (R$)';

  const somaDivisoes = Math.round(splits.reduce((soma, item) => soma + converterTextoParaNumero(item.valor), 0) * 100) / 100;
  const restante = Math.round((valorNumerico - somaDivisoes) * 100) / 100;
  const rateado = valorNumerico > 0 && restante === 0;
  const precisaCartao = tipo === 'Saida' && meioPagamento === 'Cartao_Credito';
  const mensagemMeio = ehEdicao
    ? 'A edição não registra pagamentos. Use a ação de pagamento para dar baixa.'
    : precisaCartao ? 'Compra vinculada à fatura do cartão selecionado.'
    : ehSerie ? 'Lançamentos da série ficam previstos até o pagamento.'
    : tipo === 'Saida' && precisaConta ? 'Pagamento registrado automaticamente.'
    : tipo === 'Saida' ? 'Ficará previsto até registrar o pagamento.' : '';

  return (
    <section id="bloco-cadastro" className="lc-painel lc-sombra p-4 sm:p-5 lg:p-6 scroll-mt-20">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-black text-white font-mono font-bold"><Icone nome={ehEdicao ? 'edit' : 'add'} className="text-lg" /></span>
          <div><h2 className="font-heading text-xl font-bold uppercase tracking-tight">{ehEdicao ? 'Editar lançamento' : 'Cadastrar novo lançamento'}</h2><p className="lc-nota">{ehEdicao ? 'Atualize os dados permitidos' : 'Registro de fluxo de caixa // cálculo automático'}</p></div>
        </div>
        <span className="lc-etiqueta bg-[#ebedee]">Regra 50/30/20</span>
      </header>
      <form onSubmit={salvar} noValidate className="space-y-3">
        <div className="lc-grid-principal">
          <Campo rotulo={ehSerie ? '01. Data inicial *' : '01. Data *'} htmlFor="campoData" erro={erros.data}>
            <input id="campoData" type="date" className={CAMPO} value={data} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <Campo rotulo="02. Descrição *" htmlFor="campoDescricao" erro={erros.descricao}>
            <input id="campoDescricao" className={CAMPO} maxLength={150} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: Mercado semanal" />
          </Campo>
          <Campo rotulo="03. Categoria *" htmlFor="campoCategoria">
            <select id="campoCategoria" className={CAMPO} value={categoria} disabled={ehEdicao} onChange={(e) => escolherCategoria(e.target.value)}>
              {!buscarCategoria(categoria) && <option value={categoria}>{categoria}</option>}
              {CATEGORIAS.map((item) => <option key={item.nome} value={item.nome}>{item.nome}</option>)}
            </select>
          </Campo>
          <div className="min-w-0"><span className="lc-rotulo">04. Tipo de fluxo *</span><div className="lc-grupo" role="group" aria-label="Tipo de fluxo">
            {[['Entrada', 'Entrada'], ['Saida', 'Saída']].map(([id, rotulo]) => <button key={id} type="button" disabled={ehEdicao} aria-pressed={tipo === id} className={BOTAO_TIPO} onClick={() => escolherTipo(id)}>{rotulo}</button>)}
          </div></div>
          <Campo rotulo={`05. ${rotuloDoValor} *`} htmlFor="campoValor" erro={erros.valor}>
            <input id="campoValor" inputMode="decimal" className={`${CAMPO} font-heading font-bold tabular-nums`} value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
          </Campo>
        </div>
        <div className="lc-grid-secundario">
          <div className="min-w-0"><span className="lc-rotulo">06. Recorrência *</span><div className="lc-grupo" role="group" aria-label="Recorrência">
            {FORMAS_DE_PAGAMENTO.map((forma) => <button key={forma.valor} type="button" disabled={ehEdicao} aria-pressed={formaPagamento === forma.valor} className={BOTAO_TIPO} onClick={() => escolherForma(forma.valor)}>{forma.rotulo}</button>)}
          </div></div>
          {ehSerie && <Campo rotulo={formaPagamento === 'Parcelado' ? '07. Nº de parcelas' : '07. Nº de meses'} htmlFor="campoQuantidade" erro={erros.quantidade}>
            <input id="campoQuantidade" type="number" min="2" max={LIMITE_DA_QUANTIDADE[formaPagamento]} className={CAMPO} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
          </Campo>}
          {tipo === 'Saida' && <Campo rotulo="Meio de pagamento *" htmlFor="campoMeioPagamento">
            <select id="campoMeioPagamento" className={CAMPO} value={meioPagamento} disabled={ehEdicao && Number(lancamentoInicial?.totalPago) > 0} onChange={(e) => setMeioPagamento(e.target.value)}>
              {[['Pix','Pix'],['Dinheiro','Dinheiro'],['Cartao_Debito','Cartão de débito'],['Cartao_Credito','Cartão de crédito'],['Transferencia','Transferência bancária'],['Boleto','Boleto']].map(([id, rotulo]) => <option key={id} value={id}>{rotulo}</option>)}
            </select>
          </Campo>}
          {precisaCartao && <Campo rotulo="Cartão utilizado *" htmlFor="campoCartaoCredito" erro={erros.cartaoId}>
            <select id="campoCartaoCredito" className={CAMPO} value={cartaoId} onChange={(e) => setCartaoId(e.target.value)}><option value="">Selecione um cartão</option>{cartoes.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select>
            {!cartoes.length && <p className="lc-erro">Cadastre um cartão em Contas e cartões.</p>}
          </Campo>}
          {precisaConta && <Campo rotulo={tipo === 'Entrada' ? 'Conta que recebeu *' : 'Conta de onde saiu *'} htmlFor="campoContaBancaria" erro={erros.contaId}>
            <select id="campoContaBancaria" className={CAMPO} value={contaId} onChange={(e) => setContaId(e.target.value)}><option value="">Selecione uma conta</option>{contas.map((item) => <option key={item.id} value={item.id}>{item.nome} — {item.instituicao || 'Conta'}</option>)}</select>
            {!contas.length && <p className="lc-erro">Cadastre uma conta em Contas e cartões.</p>}
          </Campo>}
        </div>
        {mensagemMeio && <p className="lc-nota">{mensagemMeio}</p>}
        {ehSerie && <div className="flex flex-wrap items-center justify-between gap-2 border border-black bg-[#ebedee] px-3 py-2">
          <div><p className="lc-nota">Prévia automática</p><p className="font-heading text-sm font-bold">{previa ? (formaPagamento === 'Parcelado' ? `${previa.length}x · ${formatarReal(Math.min(...previa.map((item) => item.valor)))}${previa.some((item) => item.valor !== previa[0].valor) ? ` a ${formatarReal(Math.max(...previa.map((item) => item.valor)))}` : ""}` : `${formatarReal(valorNumerico)} por mês · ${previa.length} meses`) : 'Informe data, valor e quantidade.'}</p></div>
          {previa && <p className="lc-nota">{formatarDataBR(previa[0].data)} — {formatarDataBR(previa[previa.length - 1].data)}</p>}<span className="lc-etiqueta bg-white">Sistema</span>
        </div>}
        {!ehSerie && <section className="space-y-2 border-t border-black/20 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h3 className="lc-rotulo !mb-0">Divisão do lançamento (opcional)</h3><span className="lc-nota">Rateio por categoria</span></div><button type="button" className="lc-botao-preto" onClick={adicionarSplit} disabled={splits.length >= 30}>+ Adicionar divisão</button></div>
          {splits.length > 0 && <div className="space-y-2">
            {splits.map((item, indice) => <div key={indice} className="lc-grid-divisao border border-black bg-[#ebedee] p-2.5">
              <Campo rotulo="Descrição" htmlFor={`split-desc-${indice}`}><input id={`split-desc-${indice}`} className={`${CAMPO} !bg-white`} maxLength={150} value={item.descricao} onChange={(e) => atualizarSplit(indice, 'descricao', e.target.value)} placeholder="Ex.: Alimentos" /></Campo>
              <Campo rotulo="Categoria" htmlFor={`split-cat-${indice}`}><select id={`split-cat-${indice}`} className={`${CAMPO} !bg-white`} value={item.categoria} onChange={(e) => atualizarSplit(indice, 'categoria', e.target.value)}>{CATEGORIAS.filter((c) => c.tipo === tipo).map((c) => <option key={c.nome} value={c.nome}>{c.nome}</option>)}</select></Campo>
              <Campo rotulo="Subcategoria" htmlFor={`split-sub-${indice}`}><input id={`split-sub-${indice}`} className={`${CAMPO} !bg-white`} maxLength={50} value={item.subcategoria || ''} onChange={(e) => atualizarSplit(indice, 'subcategoria', e.target.value)} placeholder="Opcional" /></Campo>
              <Campo rotulo="Valor (R$)" htmlFor={`split-valor-${indice}`}><input id={`split-valor-${indice}`} className={`${CAMPO} !bg-white`} inputMode="decimal" value={item.valor} onChange={(e) => atualizarSplit(indice, 'valor', e.target.value)} placeholder="0,00" /></Campo>
              <button type="button" className="lc-botao h-10 self-end" onClick={() => removerSplit(indice)}>× Remover</button>
            </div>)}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-black px-3 py-2 font-mono text-[11px] uppercase"><span>Total das divisões: <strong>{formatarReal(somaDivisoes)}</strong> // {restante < 0 ? 'Excedente' : 'Restante'}: <strong>{formatarReal(Math.abs(restante))}</strong></span><span className={`lc-etiqueta ${rateado ? 'bg-black text-white' : 'bg-[#ebedee]'}`}>{rateado ? '100% rateado' : 'Conferir valores'}</span></div>
            {erros.splits && <p className="lc-erro">{erros.splits}</p>}
          </div>}
        </section>}
        
        {/* SECÇÃO TAGS ACTUALIZADA COM FORÇA NO CSS INLINE E BORDA CONSISTENTE */}
        <section className="space-y-2 border-t border-black/20 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="lc-rotulo !mb-0">Tags classificatórias</h3>
            <span className="lc-nota">Clique para selecionar ou remover</span>
          </div>
          
          {tagsDisponiveis.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tagsDisponiveis.map((tag) => { 
                const ativa = tagsSelecionadas.includes(tag.id); 
                const corFundo = tag.cor || '#FFFFFF';
                const corTexto = ativa ? calcularCorTexto(corFundo) : '#000000';

                return (
                  <button 
                    key={tag.id} 
                    type="button" 
                    aria-pressed={ativa} 
                    onClick={() => alternarTag(tag.id)}
                    className={
                      ativa
                        // Removidas as classes de hover para evitar conflitos quando ativo
                        ? 'px-3 py-1.5 border border-black font-mono text-xs uppercase font-bold tracking-wider flex items-center gap-1.5 transition-all'
                        : 'px-3 py-1.5 bg-white text-black border border-black font-mono text-xs uppercase font-bold tracking-wider hover:bg-black hover:text-white transition-colors'
                    }
                    style={ativa ? { backgroundColor: corFundo, color: corTexto } : {}}
                  >
                    {/* Renderiza o texto com a cor forçada e o X para remover */}
                    {ativa ? (
                      <span style={{ color: corTexto }}>[#{tag.nome}] ✕</span>
                    ) : (
                      <span>+ [#{tag.nome}]</span>
                    )}
                  </button>
                ); 
              })}
            </div>
          )}
          
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[150px] flex-1 sm:max-w-xs">
              <Campo rotulo="Nova tag" htmlFor="novaTag">
                <input id="novaTag" className={CAMPO} maxLength={50} value={novaTag} onChange={(e) => setNovaTag(e.target.value)} placeholder="Ex.: Viagem" />
              </Campo>
            </div>
            <Campo rotulo="Cor" htmlFor="corNovaTag">
              <input id="corNovaTag" type="color" className="h-10 w-12 cursor-pointer border border-black bg-white p-1" value={corNovaTag} onChange={(e) => setCorNovaTag(e.target.value)} />
            </Campo>
            <button type="button" className="lc-botao-preto h-10" onClick={adicionarTag} disabled={!novaTag.trim()}>
              + Adicionar tag
            </button>
          </div>
        </section>
        
        {mensagem && <p role="status" className="border border-black bg-white px-3 py-2 text-xs font-bold">✓ {mensagem}</p>}
        {erroServidor && <p role="alert" className="lc-erro">{erroServidor}</p>}
        <div className="lc-rodape-form border-t-2 border-black bg-[#ebedee] p-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2"><span className="lc-nota font-bold">// Cálculo instantâneo</span><span className="lc-etiqueta bg-white">Mês: <strong>{mesCalculado}</strong></span><span className="lc-etiqueta bg-white">Grupo: <strong>{dadosDaCategoria.grupo}</strong>{dadosDaCategoria.descricaoGrupo ? ` · ${dadosDaCategoria.descricaoGrupo}` : ''}</span></div>
          <div className="lc-acoes-form"><button type="button" className="lc-botao h-10" onClick={ehEdicao ? cancelarEdicao : limpar}>{ehEdicao ? 'Cancelar edição' : 'Limpar campos'}</button><button type="submit" disabled={enviando} className="lc-botao-preto lc-sombra-sm h-10"><Icone nome="check" className="text-base" />{enviando ? 'Salvando...' : ehEdicao ? 'Salvar alterações' : 'Salvar lançamento'}</button></div>
        </div>
      </form>
    </section>
  );
}
