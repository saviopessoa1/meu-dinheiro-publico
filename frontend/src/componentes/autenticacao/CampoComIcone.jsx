import Icone from '../Icone';

// Mantém a mesma interface de propriedades usada pela tela de autenticação.
export default function CampoComIcone({
  id, rotulo, icone, valor, aoMudar, tipo = 'text', placeholder,
  autoComplete, maxLength, acaoDireita, rotuloDireita, dica,
}) {
  return (
    <div className="autenticacao-campo space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="font-mono text-[12px] font-medium uppercase tracking-wider text-on-surface-variant">
          {rotulo}
        </label>
        {rotuloDireita}
      </div>
      <div className="autenticacao-caixa-campo relative flex min-h-[60px] items-center rounded border border-outline-variant bg-surface-container-lowest transition-colors focus-within:border-[#059669] focus-within:ring-1 focus-within:ring-[#059669]/30">
        <span className="flex pl-4 pr-3 text-on-surface-variant" aria-hidden="true">
          <Icone nome={icone} className="text-[21px]" />
        </span>
        <input
          id={id}
          type={tipo}
          value={valor}
          onChange={(evento) => aoMudar(evento.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          className="w-full min-w-0 bg-transparent py-3.5 pr-11 text-[17px] text-on-surface outline-none placeholder:text-outline"
        />
        {acaoDireita}
      </div>
      {dica && <p className="text-xs leading-relaxed text-on-surface-variant">{dica}</p>}
    </div>
  );
}
