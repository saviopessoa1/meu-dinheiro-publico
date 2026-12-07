import { calcularPercentual } from './resumoCalculos';

const arredondar = (numero) => Math.round(numero * 100) / 100;

// Meses de calendário entre hoje e a data alvo (datas AAAA-MM-DD). Mínimo de 1.
export function mesesAteDataAlvo(dataAlvo, hoje) {
  const [anoAlvo, mesAlvo] = dataAlvo.split('-').map(Number);
  const [anoHoje, mesHoje] = hoje.split('-').map(Number);
  return Math.max(1, (anoAlvo - anoHoje) * 12 + (mesAlvo - mesHoje));
}

// Falta, prazo restante, quanto guardar por mês e % concluído de uma meta
export function calcularMeta(meta, hoje) {
  const falta = Math.max(0, arredondar(meta.valorAlvo - meta.guardado));
  const prazoMeses = mesesAteDataAlvo(meta.dataAlvo, hoje);
  const concluida = falta === 0;

  return {
    ...meta,
    falta,
    prazoMeses,
    concluida,
    porMes: concluida ? 0 : falta / prazoMeses,
    percentual: Math.min(100, calcularPercentual(meta.guardado, meta.valorAlvo)),
  };
}

export const somarPorMes = (metas) => metas.reduce((total, meta) => total + meta.porMes, 0);

// Meta mínima = custo essencial x meses mínimos do perfil; máxima usa os meses máximos
export function calcularReserva({ custoEssencial, perfil, guardado, aporteMensal }) {
  const mesesMinimos = perfil?.mesesMinimos ?? 0;
  const mesesMaximos = perfil?.mesesMaximos ?? 0;
  const metaMinima = custoEssencial * mesesMinimos;
  const metaMaxima = custoEssencial * mesesMaximos;
  const falta = Math.max(0, arredondar(metaMinima - guardado));

  return {
    mesesMinimos,
    mesesMaximos,
    metaMinima,
    metaMaxima,
    falta,
    mesesParaCompletar: falta > 0 && aporteMensal > 0 ? Math.ceil(falta / aporteMensal) : null,
    percentual: Math.min(100, calcularPercentual(guardado, metaMinima)),
  };
}

const ICONES_POR_PALAVRA = [
  ['viagem', 'flight'],
  ['curso', 'school'],
  ['faculdade', 'school'],
  ['carro', 'directions_car'],
  ['moto', 'two_wheeler'],
  ['casa', 'home'],
  ['celular', 'smartphone'],
  ['notebook', 'laptop'],
  ['reserva', 'health_and_safety'],
];

export function escolherIconeDaMeta(nome) {
  const texto = nome.toLowerCase();
  const encontrado = ICONES_POR_PALAVRA.find(([palavra]) => texto.includes(palavra));
  return encontrado ? encontrado[1] : 'flag';
}