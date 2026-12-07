const PILARES = [
  {
    titulo: 'Planejamento 50/30/20',
    texto: 'Acompanhe como a renda é distribuída entre necessidades, desejos e futuro.',
  },
  {
    titulo: 'Faturas e cartões',
    texto: 'Controle compras, vencimentos e pagamentos sem confundir crédito com renda.',
  },
  {
    titulo: 'Metas e reserva',
    texto: 'Planeje aportes e acompanhe o progresso dos seus objetivos.',
  },
];

export default function PainelInstitucional() {
  return (
    <aside className="autenticacao-painel flex h-full flex-col justify-between gap-9 border-b border-white/10 bg-[#0b1c30] p-8 text-white sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:border-r-white/10 lg:p-12 xl:p-14">
      <div className="autenticacao-painel-conteudo space-y-9">
        <div className="inline-flex items-center gap-2 rounded border border-white/25 bg-white/5 px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.09em] text-[#8ce7bd]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#54d6a0]" />
          Organização financeira pessoal
        </div>

        <div className="autenticacao-painel-apresentacao space-y-5">
          <h1 className="autenticacao-painel-titulo font-serif text-[38px] font-normal leading-[1.13] tracking-tight text-white sm:text-[43px] xl:text-[46px]">
            Seu dinheiro com mais{' '}
            <em className="font-normal text-[#8ce7bd]">clareza</em>, menos improviso e mais controle.
          </h1>
          <p className="autenticacao-painel-descricao text-[16px] leading-[1.75] text-[#d0dae7]">
            Entradas, saídas, cartões e objetivos organizados em um único lugar,
            com informações claras para suas decisões.
          </p>
        </div>

        <div className="space-y-0">
          {PILARES.map((pilar, indice) => (
            <div key={pilar.titulo} className="autenticacao-pilar flex items-start gap-4 border-b border-white/15 py-5 first:pt-0 last:border-b-0">
              <span className="min-w-[25px] pt-0.5 font-mono text-[14px] font-semibold text-[#8ce7bd]">
                {String(indice + 1).padStart(2, '0')}
              </span>
              <div className="space-y-1.5">
                <h2 className="font-mono text-[12px] font-semibold uppercase tracking-[0.08em] text-white">
                  {pilar.titulo}
                </h2>
                <p className="text-[14px] leading-[1.65] text-[#d0dae7]">{pilar.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="autenticacao-painel-rodape pt-6 font-mono text-[10px] uppercase tracking-wider text-[#abb9cc]">
        Planejamento financeiro com simplicidade
      </p>
    </aside>
  );
}
