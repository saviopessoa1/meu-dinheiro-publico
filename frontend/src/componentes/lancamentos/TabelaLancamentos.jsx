import Icone from '../Icone';
import { ROTULO_TIPO, buscarCategoria } from '../../constantes/categorias';
import { formatarDataBR, formatarReal, mesAbreviadoDaData } from '../../utilitarios/formatadores';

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

const MEIOS = { 
  Pix: 'Pix', 
  Dinheiro: 'Dinheiro', 
  Cartao_Debito: 'Débito', 
  Cartao_Credito: 'Crédito', 
  Pix_Credito: 'Pix no crédito', 
  Transferencia: 'Transferência', 
  Boleto: 'Boleto',
  Nao_Informado: 'Não Informado'
};

function LinhaLancamento({ lancamento, onPagar, onEditar, onExcluir, carregandoEdicaoId }) {
  const entrada = lancamento.tipo === 'Entrada';
  const grupo = lancamento.grupo ?? buscarCategoria(lancamento.categoria)?.grupo ?? '—';
  const pendente = Number(lancamento.valorPendente) > 0.001;
  const editar = lancamento.podeEditar && carregandoEdicaoId !== lancamento.id;

  return (
    <tr className="hover:bg-[#F4F4F5] transition-colors border-b border-[#D4D4D8]">
      
      {/* DATA */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top font-mono font-bold text-black whitespace-nowrap">
        {formatarDataBR(lancamento.data)}
      </td>

      {/* DESCRIÇÃO E TAGS */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top">
        <div className="font-sans font-bold text-sm text-black">
          {lancamento.descricao}
        </div>

        {/* Badges do sistema */}
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {/* Meio de pagamento */}
          {lancamento.meioPagamento && (
            <span className="px-1.5 py-0.5 bg-[#EBEDEE] border border-black font-mono text-[10px] font-bold uppercase text-black">
              {MEIOS[lancamento.meioPagamento]?.toUpperCase() || String(lancamento.meioPagamento).toUpperCase()}
            </span>
          )}

          {/* Status do pagamento */}
          {lancamento.tipo === 'Saida' && (
            <span
              className={`px-1.5 py-0.5 border border-black font-mono text-[10px] font-bold uppercase ${
                !pendente
                  ? 'bg-black text-white'
                  : 'bg-white text-black'
              }`}
            >
              {!pendente
                ? 'PAGO'
                : Number(lancamento.totalPago) > 0
                  ? 'PARCIAL'
                  : 'PENDENTE'}
            </span>
          )}

          {/* Divisões do lançamento */}
          {lancamento.possuiDetalhes && (
            <span className="px-1.5 py-0.5 bg-white border border-black font-mono text-[10px] font-bold uppercase text-black">
              DIVIDIDO
            </span>
          )}

          {/* Lançamento parcelado */}
          {lancamento.formaPagamento === 'Parcelado' && (
            <span className="px-1.5 py-0.5 bg-white border border-black font-mono text-[10px] font-bold uppercase text-black">
              PARCELA {lancamento.parcelaNumero}/{lancamento.parcelaTotal}
            </span>
          )}

          {/* Lançamento fixo */}
          {lancamento.formaPagamento === 'Fixo' && (
            <span className="px-1.5 py-0.5 bg-white border border-black font-mono text-[10px] font-bold uppercase text-black">
              FIXO
            </span>
          )}
        </div>

        {/* Tags reais do usuário COM CONSTRASTE DINÂMICO */}
        {Array.isArray(lancamento.tags) && lancamento.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {lancamento.tags.map((tag, indice) => {
              const isString = typeof tag === 'string';
              const nomeTag = String(isString ? tag : tag.nome || '').trim().replace(/^#+/, '');
              
              const corFundo = !isString && tag.cor ? tag.cor : '#FFFFFF';
              const corTexto = calcularCorTexto(corFundo);

              if (!nomeTag) return null;

              return (
                <span
                  key={tag.id ?? `${nomeTag}-${indice}`}
                  className="inline-block border border-black px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-tight hover:brightness-90 transition-all cursor-default"
                  style={{ backgroundColor: corFundo, color: corTexto }}
                >
                  [#{nomeTag.replace(/\s+/g, '_').toUpperCase()}]
                </span>
              );
            })}
          </div>
        )}
      </td>

      {/* CATEGORIA */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top font-mono uppercase text-black">
        {lancamento.categoria}
      </td>
      
      {/* TIPO */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top">
        <span className={`inline-block border border-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-tight ${entrada ? 'bg-white text-black' : 'bg-black text-white'}`}>
          {entrada ? '↑' : '↓'} {ROTULO_TIPO[lancamento.tipo]}
        </span>
      </td>
      
      {/* VALOR */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top whitespace-nowrap text-right font-heading text-sm font-black tabular-nums text-black">
        {entrada ? '+' : '−'} {formatarReal(lancamento.valor)}
      </td>
      
      {/* MÊS */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top whitespace-nowrap text-center font-mono text-[11px] text-zinc-600 font-bold uppercase">
        {mesAbreviadoDaData(lancamento.data)}
      </td>
      
      {/* GRUPO 50/30/20 */}
      <td className="px-4 py-3.5 border-r border-black/20 align-top text-center">
        <span className="inline-block bg-[#EBEDEE] border border-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-black tracking-tight">
          {grupo}
        </span>
      </td>
      
      {/* AÇÕES */}
      <td className="px-4 py-3.5 align-top text-center">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {!entrada && pendente && lancamento.podePagarManual && (
            <button type="button" title="Registrar pagamento" aria-label={`Registrar pagamento de ${lancamento.descricao}`} className="p-1 border border-black hover:bg-black hover:text-white transition-colors text-black" onClick={() => onPagar(lancamento)}>
              <Icone nome="payments" className="text-base" />
            </button>
          )}
          
          {lancamento.vinculadoFatura && pendente && (
            <span className="font-mono text-[9px] uppercase border border-black bg-white px-1 py-0.5 text-zinc-600 font-bold" title="Este valor será baixado ao pagar a fatura">
              PELA FATURA
            </span>
          )}
          
          <button type="button" disabled={!editar} title={lancamento.podeEditar ? 'Editar lançamento' : 'Este lançamento não pode ser editado.'} aria-label={`Editar ${lancamento.descricao}`} className="p-1 border border-black hover:bg-black hover:text-white transition-colors text-black disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-black cursor-pointer disabled:cursor-not-allowed" onClick={() => onEditar(lancamento)}>
            <Icone nome={carregandoEdicaoId === lancamento.id ? 'progress_activity' : 'edit'} className="text-base" />
          </button>
          
          <button type="button" disabled={!lancamento.podeExcluir} title={lancamento.podeExcluir ? 'Excluir lançamento' : (lancamento.motivoExclusao || 'Este lançamento não pode ser excluído.')} aria-label={`Excluir ${lancamento.descricao}`} className="p-1 border border-black hover:bg-black hover:text-white transition-colors text-black disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-black cursor-pointer disabled:cursor-not-allowed" onClick={() => onExcluir(lancamento)}>
            <Icone nome="delete" className="text-base" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function TabelaLancamentos({ lancamentos, onPagar, onEditar, onExcluir, carregandoEdicaoId }) {
  return (
    <div className="w-full overflow-x-auto border-2 border-black bg-white">
      <table className="w-full min-w-[940px] border-collapse text-left text-xs">
        <thead className="bg-[#EBEDEE] border-b-2 border-black">
          <tr>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20 w-28">DATA</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20">DESCRIÇÃO E TAGS</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20 w-36">CATEGORIA</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20 w-28">TIPO</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20 w-36 text-right">VALOR (R$)</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20 w-24 text-center">MÊS</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black border-r border-black/20 w-32 text-center">GRUPO</th>
            <th className="py-3.5 px-4 font-mono text-[11px] font-black uppercase tracking-wider text-black w-24 text-center">AÇÕES</th>
          </tr>
        </thead>
        <tbody className="font-sans text-xs">
          {lancamentos.map((l) => (
            <LinhaLancamento 
              key={l.id} 
              lancamento={l} 
              onPagar={onPagar} 
              onEditar={onEditar} 
              onExcluir={onExcluir} 
              carregandoEdicaoId={carregandoEdicaoId} 
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}