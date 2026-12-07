import { useEffect, useRef } from 'react';
import Icone from '../Icone';
import { COR_DO_GRUPO, GRUPOS_DA_REGRA, ICONE_DA_CATEGORIA, ICONE_PADRAO } from '../../constantes/resumo';
import { formatarPercentual, formatarReal } from '../../utilitarios/formatadores';
import { calcularPercentual } from '../../utilitarios/resumoCalculos';

const CATEGORIAS_VISIVEIS = 5;

function LinhaCategoria({ categoria, renda, onMudarGrupo }) {
  const percentual = calcularPercentual(categoria.total, renda);
  const temGasto = categoria.total > 0;

  return (
    <div className="grid grid-cols-12 items-center py-3 px-4 hover:bg-[#fafaf9] transition-colors">
      <div className="col-span-4 font-semibold text-on-surface flex items-center gap-2.5">
        <span className="w-8 h-8 rounded bg-[#f1f5f9] text-[#334155] flex items-center justify-center shrink-0">
          <Icone nome={ICONE_DA_CATEGORIA[categoria.categoria] ?? ICONE_PADRAO} className="text-[18px]" />
        </span>
        {categoria.categoria}
      </div>
      <div className="col-span-3">
        <label className="sr-only" htmlFor={`grupo-${categoria.categoria}`}>
          Grupo de {categoria.categoria}
        </label>
        <select
          id={`grupo-${categoria.categoria}`}
          value={categoria.grupoEfetivo}
          onChange={(evento) => onMudarGrupo(categoria.categoria, evento.target.value)}
          className="resumo-grupo-select bg-[#f7f7f5] text-[#334155] border border-[#e3e3dc] font-medium text-xs rounded px-2.5 py-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#94a3b8]"
        >
          {GRUPOS_DA_REGRA.map((grupo) => (
            <option key={grupo} value={grupo}>
              {grupo}
            </option>
          ))}
        </select>
      </div>
      <div
        className={`col-span-2 text-right font-headline-sm text-headline-sm ${
          temGasto ? 'text-on-surface' : 'text-on-surface-variant'
        }`}
      >
        {formatarReal(categoria.total)}
      </div>
      <div className="col-span-3 flex items-center justify-end gap-2 pr-1">
        <div className="w-24 bg-surface-container rounded-full h-2 overflow-hidden">
          <div
            className={`h-2 rounded-full ${temGasto ? COR_DO_GRUPO[categoria.grupoEfetivo] : 'bg-surface-variant'}`}
            style={{ width: `${Math.min(100, percentual)}%` }}
          ></div>
        </div>
        <span
          className={`font-label-md text-label-md min-w-[42px] text-right ${
            temGasto ? 'font-semibold text-on-surface' : 'font-medium text-on-surface-variant'
          }`}
        >
          {formatarPercentual(percentual)}
        </span>
      </div>
    </div>
  );
}

export default function GastoPorCategoria({ categorias, renda, totalSaidas, onMudarGrupo }) {
  const temMais = categorias.length > CATEGORIAS_VISIVEIS;
  const secaoRef = useRef(null);
  const listaRef = useRef(null);

  useEffect(() => {
    const secao = secaoRef.current;
    const lista = listaRef.current;
    if (!secao || !lista) return;

    const bloquearScrollExterno = (evento) => {
      // Impede que a página de fora role enquanto o mouse estiver dentro do card
      evento.preventDefault();
      // Faz a lista de categorias rolar mesmo se o mouse estiver no cabeçalho ou no rodapé do card
      lista.scrollTop += evento.deltaY;
    };

    // passive: false é obrigatório para o preventDefault() funcionar no evento de scroll do mouse
    secao.addEventListener('wheel', bloquearScrollExterno, { passive: false });

    return () => {
      secao.removeEventListener('wheel', bloquearScrollExterno);
    };
  }, []);

  return (
    <section
      ref={secaoRef}
      className="resumo-categorias bg-white border border-[#e4e7ec] rounded p-4 lg:p-5 flex flex-col gap-4"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h2 className="resumo-subtitulo">Gasto por categoria</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
            Calculado a partir dos lançamentos. A coluna <span className="font-semibold text-primary">Grupo</span> pode
            ser ajustada nos campos azuis.
          </p>
        </div>
        <div className="flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm bg-surface-container-low px-3 py-1.5 rounded-lg">
          <Icone nome="edit_note" className="text-[16px] text-primary" />
          <span>Campos destacados em azul são interativos</span>
        </div>
      </div>

      <div className="overflow-x-auto overflow-y-hidden -mx-space-md lg:mx-0 px-space-md lg:px-0">
        <div className="min-w-[620px] flex flex-col">
          {/* Cabeçalho fixo */}
          <div className="grid grid-cols-12 bg-[#fafaf9] border-y border-[#e4e7ec] text-[#64748b] font-mono text-[10px] uppercase tracking-wider py-3 px-4 select-none">
            <div className="col-span-4">Categoria</div>
            <div className="col-span-3">Grupo (Ajustável)</div>
            <div className="col-span-2 text-right">Gasto no mês</div>
            <div className="col-span-3 text-right pr-2">% da Renda</div>
          </div>

          {/* Só esta parte rola: altura de 5 linhas */}
          <div className="relative">
            <div
              ref={listaRef}
              className="rolagem-categorias overflow-y-auto overscroll-contain max-h-[285px] divide-y divide-surface-container font-body-md text-body-md pr-1"
            >
              {categorias.map((categoria) => (
                <LinhaCategoria
                  key={categoria.categoria}
                  categoria={categoria}
                  renda={renda}
                  onMudarGrupo={onMudarGrupo}
                />
              ))}
            </div>
            {temMais && (
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-surface-container-lowest to-transparent"></div>
            )}
          </div>

          {temMais && (
            <div className="flex items-center justify-between px-4 py-2 text-on-surface-variant font-label-sm text-label-sm border-t border-outline-variant/20">
              <div className="flex items-center gap-1">
                <Icone nome="swap_vert" className="text-[14px] text-outline" />
                <span>
                  Mostrando {CATEGORIAS_VISIVEIS} de {categorias.length} categorias. Role para ver mais.
                </span>
              </div>
              <span className="text-[10px] text-outline uppercase tracking-wider font-semibold">
                {categorias.length} categorias
              </span>
            </div>
          )}

          {/* Total */}
          <div className="grid grid-cols-12 items-center bg-[#fafaf9] border-t border-[#e4e7ec] text-[#111317] text-sm py-4 px-4 mt-2">
            <div className="col-span-7 font-bold">Total de saídas</div>
            <div className="col-span-2 text-right font-bold text-[#111317]">{formatarReal(totalSaidas)}</div>
            <div className="col-span-3 text-right font-medium text-[#475569] pr-2">
              {formatarPercentual(calcularPercentual(totalSaidas, renda))} da renda
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}