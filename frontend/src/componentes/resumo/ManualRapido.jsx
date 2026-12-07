import Icone from '../Icone';

const CORES_FINANCEIRAS = [
  {
    titulo: 'Verde (+ R$)',
    descricao: 'Entradas, receitas e saldos positivos',
    icone: 'trending_up',
    fundoIcone: 'bg-secondary-container',
    corIcone: 'text-on-secondary-container',
    corTitulo: 'text-secondary',
  },
  {
    titulo: 'Vermelho (- R$)',
    descricao: 'Saídas, contas a pagar e despesas',
    icone: 'trending_down',
    fundoIcone: 'bg-error-container',
    corIcone: 'text-error',
    corTitulo: 'text-tertiary',
  },
  {
    titulo: 'Amarelo (Alerta)',
    descricao: 'Limites de gastos e atenção ao prazo',
    icone: 'warning',
    fundoIcone: 'bg-[#FEF3C7]',
    corIcone: 'text-[#D97706]',
    corTitulo: 'text-[#D97706]',
  },
];

export default function ManualRapido() {
  return (
    <section className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-lg relative overflow-hidden">
      <div className="absolute -right-16 -top-16 w-56 h-56 bg-primary-fixed/30 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
        <div>
          <div className="flex items-center gap-space-xs text-primary font-semibold font-label-lg text-label-lg">
            <Icone nome="menu_book" className="text-[20px]" />
            <span>Manual Rápido do Sistema</span>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
            Entenda como nosso design simplifica sua rotina e evita dúvidas na hora de planejar.
          </p>
        </div>
        <span className="self-start sm:self-auto px-3 py-1 rounded-full font-label-sm text-label-sm bg-primary-fixed text-on-primary-fixed font-semibold tracking-wide uppercase">
          Regra de Ouro
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
        <div className="bg-surface-container-low/70 rounded-xl p-space-md flex flex-col gap-space-sm transition-all hover:bg-surface-container-low">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-label-sm text-label-sm font-semibold bg-primary-fixed text-on-primary-fixed">
              <Icone nome="edit" className="text-[15px]" />
              Campo Editável (Você preenche)
            </span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Fundo Azul Suave</span>
          </div>
          <div className="bg-[#EFF6FF] border border-[#93C5FD] rounded-lg p-3 text-on-surface flex items-center justify-between">
            <span className="font-body-md text-body-md text-[#1E3A8A] font-medium">Ex: R$ 1.500,00</span>
            <Icone nome="keyboard" className="text-[#3B82F6] text-[18px]" />
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Sempre que o campo estiver com tonalidade azul clara, indica que a sua digitação é esperada aqui. É
            livre para alterar!
          </p>
        </div>

        <div className="bg-surface-container-low/70 rounded-xl p-space-md flex flex-col gap-space-sm transition-all hover:bg-surface-container-low">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-label-sm text-label-sm font-semibold bg-surface-container-highest text-on-surface">
              <Icone nome="lock" className="text-[15px]" />
              Campo Calculado (Automático)
            </span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Fundo Cinza Neutro</span>
          </div>
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 text-on-surface-variant flex items-center justify-between cursor-default">
            <span className="font-body-md text-body-md text-on-surface-variant font-semibold">Ex: R$ 300,00</span>
            <div className="flex items-center gap-1 text-[#64748B]">
              <Icone nome="lock" className="text-[16px]" />
              <span className="font-label-sm text-[11px] font-medium uppercase tracking-wider">Auto</span>
            </div>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Campos acinzentados com o ícone de cadeado são protegidos. O Meu Dinheiro faz a matemática sozinho
            para você não errar a conta.
          </p>
        </div>
      </div>

      <div className="bg-surface-container-lowest pt-space-xs">
        <h2 className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider mb-space-sm">
          Semântica de Cores Financeiras
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm">
          {CORES_FINANCEIRAS.map((cor) => (
            <div key={cor.titulo} className="flex items-center gap-space-sm p-space-sm rounded-lg bg-surface-container-low">
              <div className={`w-8 h-8 rounded-full ${cor.fundoIcone} flex items-center justify-center shrink-0`}>
                <Icone nome={cor.icone} className={`${cor.corIcone} text-[18px]`} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className={`font-label-md text-label-md ${cor.corTitulo} font-bold`}>{cor.titulo}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{cor.descricao}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
