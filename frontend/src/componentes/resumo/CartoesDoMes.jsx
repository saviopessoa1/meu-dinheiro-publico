import { formatarPercentual, formatarReal } from '../../utilitarios/formatadores';

function Indicador({ rotulo, valor, descricao, cor = 'padrao', destaque = false }) {
  return (
    <div className={`resumo-indicador ${destaque ? 'resumo-indicador-destaque' : ''}`}>
      <div className="resumo-indicador-topo">
        <span>{rotulo}</span>
        <span className={`resumo-ponto resumo-ponto-${cor}`} aria-hidden="true" />
      </div>
      <div>
        <p className={`resumo-indicador-valor resumo-valor-${cor}`} title={String(valor)}>{valor}</p>
        <p className="resumo-indicador-descricao">{descricao}</p>
      </div>
    </div>
  );
}

export default function CartoesDoMes({ entradas, saidas, categoriasComGasto, percentualSobra, saldoContas = 0, creditoComprometido = 0, saldoDisponivel = 0 }) {
  const sobra = entradas - saidas;
  return (
    <section className="resumo-indicadores" aria-label="Indicadores do mês">
      <Indicador rotulo="Entradas" valor={formatarReal(entradas)} descricao="Receitas do período" cor="verde" />
      <Indicador rotulo="Saídas" valor={formatarReal(saidas)} descricao={`Gastos em ${categoriasComGasto} ${categoriasComGasto === 1 ? 'categoria' : 'categorias'}`} cor="vermelho"/>
      <Indicador rotulo="Sobra do mês" valor={formatarReal(sobra)} descricao="Entradas menos saídas" cor={sobra >= 0 ? 'verde' : 'vermelho'} destaque />
      <Indicador rotulo="Comprometido no crédito" valor={formatarReal(creditoComprometido)} descricao="Faturas e parcelas não pagas" cor="ambar" />
      <Indicador rotulo="Saldo disponível real" valor={formatarReal(saldoDisponivel)} descricao={`Contas (${formatarReal(saldoContas)}) menos crédito pendente`} cor={saldoDisponivel < 0 ? 'vermelho' : 'padrao'} destaque />
      <Indicador rotulo="% da renda que sobrou" valor={formatarPercentual(percentualSobra)} descricao="Percentual das receitas" cor={percentualSobra >= 0 ? 'verde' : 'vermelho'} />
    </section>
  );
}
