export default function MarcaMeuDinheiro({ tamanho = 40, mostrarNome = false }) {
  return (
    <div className="inline-flex items-center gap-3">
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-lg bg-on-surface"
        style={{ width: tamanho, height: tamanho }}
        aria-hidden="true"
      >
        <svg width="75%" height="75%" viewBox="0 0 58 58" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="29" cy="29" r="19" stroke="#334155" strokeWidth="1.6" strokeDasharray="2.5 3.5" />
          <path d="M 17 41 L 17 21 L 29 33" stroke="#f8fafc" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 29 33 L 41 21" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 31 21 L 41 21 L 41 31" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="17" cy="16.5" r="2.2" fill="#10b981" />
        </svg>
      </span>
      {mostrarNome && (
        <span className="flex flex-col text-left">
          <span className="font-serif text-[24px] font-semibold leading-none tracking-tight text-on-surface">Meu Dinheiro</span>
          <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-on-surface-variant">Sistema pessoal</span>
        </span>
      )}
    </div>
  );
}
