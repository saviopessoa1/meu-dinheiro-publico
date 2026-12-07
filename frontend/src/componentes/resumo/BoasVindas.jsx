import Icone from '../Icone';

export default function BoasVindas({ usuario, periodo }) {
  const primeiroNome = usuario.nome.split(' ')[0];

  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-space-md pt-space-xs">
      <div className="flex flex-col">
        <div className="flex items-center gap-space-xs mb-1">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label-sm text-label-sm bg-surface-container text-primary font-medium">
            Painel Modelo • {usuario.perfil}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm bg-secondary-container text-on-secondary-container font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
            Finanças sob controle
          </span>
        </div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface flex items-center gap-2">
          Olá, {primeiroNome}!{' '}
          <span className="inline-block transform hover:rotate-12 transition-transform cursor-default">👋</span>
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant mt-1 max-w-2xl">
          Bem-vindo ao Meu Dinheiro. Aqui está o padrão visual e o guia do seu novo controle financeiro
          descomplicado.
        </p>
      </div>

      <div className="flex items-center gap-space-sm self-start md:self-auto bg-surface-container-lowest p-1.5 rounded-xl shadow-sm">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-container-low rounded-lg text-on-surface">
          <Icone nome="calendar_month" className="text-[18px] text-primary" />
          <span className="font-label-md text-label-md">
            {periodo.mes} de {periodo.ano}
          </span>
        </div>
        <button
          type="button"
          title="Informações do Guia"
          className="flex items-center justify-center p-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary transition-colors"
        >
          <Icone nome="help_outline" className="text-[20px]" />
        </button>
      </div>
    </header>
  );
}
