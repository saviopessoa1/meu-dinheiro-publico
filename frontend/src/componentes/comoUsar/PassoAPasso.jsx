import Icone from '../Icone';

// Passos 1 a 4: cada um leva para uma tela. O "id" é o mesmo usado no menu.
const PASSOS = [
  {
    numero: 1,
    id: 'lancamentos',
    titulo: 'Lançamentos',
    icone: 'receipt_long',
    descricao: 'Apague os exemplos e registre suas entradas e saídas (data, descrição, categoria, tipo e valor).',
  },
  {
    numero: 2,
    id: 'resumo',
    titulo: 'Resumo',
    icone: 'dashboard',
    descricao: 'Escolha o mês e veja entradas, saídas, sobra e a comparação com a regra 50/30/20.',
  },
  {
    numero: 3,
    id: 'metas-e-reserva',
    titulo: 'Metas e Reserva',
    icone: 'savings',
    descricao: 'Informe seu custo essencial e defina metas com valor e prazo determinados.',
  },
  {
    numero: 4,
    id: 'dividas',
    titulo: 'Dívidas',
    icone: 'save_as',
    descricao: 'Liste o que você deve e veja qual pagar primeiro (estratégia bola de neve ou avalanche).',
  },
];

export default function PassoAPasso({ onNavegar }) {
  return (
    <section className="flex flex-col gap-space-md">
      <div className="flex flex-col gap-space-xs">
        <span className="font-label-md text-label-md text-primary uppercase tracking-wider">Fluxo Recomendado</span>
        <h2 className="font-headline-md text-headline-md text-on-surface">Passo a passo</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Siga as 5 etapas para estruturar sua vida financeira sem pular etapas essenciais.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter mt-space-sm">
        {PASSOS.map((passo) => (
          <button
            key={passo.id}
            type="button"
            onClick={() => onNavegar(passo.id)}
            className="group relative flex flex-col justify-between text-left bg-surface-container-lowest rounded-xl p-space-lg shadow-sm hover:shadow-md hover:bg-surface-container-low transition-all duration-200"
          >
            <div className="flex flex-col gap-space-md">
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-label-lg text-label-lg flex items-center justify-center shadow-sm">
                  {passo.numero}
                </span>
                <div className="w-10 h-10 rounded-lg bg-surface-container-low text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                  <Icone nome={passo.icone} className="text-[22px]" />
                </div>
              </div>
              <div className="flex flex-col gap-space-xs">
                <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors">
                  {passo.titulo}
                </h3>
                <p className="font-body-md text-body-md text-on-surface-variant">{passo.descricao}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 font-label-lg text-label-lg text-primary pt-space-lg group-hover:translate-x-1 transition-transform">
              <span>Ir para {passo.titulo}</span>
              <Icone nome="arrow_forward" className="text-[18px]" />
            </div>
          </button>
        ))}

        {/* Passo 5: hábito semanal (não leva a nenhuma tela) */}
        <div className="lg:col-span-2 relative flex flex-col justify-between bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
          <div className="flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <span className="w-8 h-8 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center shadow-sm">
                  5
                </span>
                <span className="bg-secondary-fixed text-on-secondary-fixed px-space-sm py-0.5 rounded-full font-label-sm text-label-sm">
                  Hábito recomendado
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-low text-primary flex items-center justify-center">
                <Icone nome="schedule" className="text-[22px]" />
              </div>
            </div>
            <div className="flex flex-col gap-space-xs">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Toda semana, 15 minutos</h3>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-xl">
                Reserve um momento tranquilo para lançar o que faltou, conferir seu saldo real contra o planejado e
                ajustar apenas uma coisa simples no orçamento.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-space-xs font-label-md text-label-md text-secondary pt-space-md">
            <Icone nome="check_circle" className="text-[18px]" />
            <span>Consistência traz tranquilidade duradoura</span>
          </div>
        </div>
      </div>
    </section>
  );
}
