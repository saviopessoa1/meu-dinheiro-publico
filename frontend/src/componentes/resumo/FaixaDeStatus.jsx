import Icone from '../Icone';
import { formatarReal } from '../../utilitarios/formatadores';

const ESTILOS = {
  verde: { icone: 'check_circle', titulo: 'Balanço favorável', texto: 'Sobrou dinheiro neste mês. Considere direcionar parte da sobra para sua reserva e suas metas.' },
  vermelho: { icone: 'warning', titulo: 'Atenção ao orçamento', texto: 'As despesas ultrapassaram as receitas deste mês. Reveja seus compromissos.' },
  cinza: { icone: 'info', titulo: 'Aguardando receitas', texto: 'Registre uma entrada para acompanhar seu balanço mensal.' },
};

export default function FaixaDeStatus({ status, sobra }) {
  const estilo = ESTILOS[status] ?? ESTILOS.cinza;
  const detalhe = status === 'verde' ? `Sobra apurada: ${formatarReal(sobra)}.` : status === 'vermelho' ? `Despesas acima da renda: ${formatarReal(-sobra)}.` : 'Os cálculos são atualizados automaticamente.';
  return (
    <section className={`resumo-alerta resumo-alerta-${status} flex items-start gap-3 p-4 rounded border`}>
      <Icone nome={estilo.icone} className="text-[19px] shrink-0 mt-0.5" />
      <div className="text-xs sm:text-sm leading-relaxed">
        <p><strong>{estilo.titulo}:</strong> {estilo.texto}</p>
        <p className="mt-1 opacity-75 text-xs">{detalhe}</p>
      </div>
    </section>
  );
}
